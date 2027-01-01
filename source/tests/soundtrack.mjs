// Probe Web Audio transport from the browser; no gameplay hook sets time.
// Use a complete temporary save to unlock the deep combat and rhythm courses.
import {openGame} from './classic.mjs'
import {SAVE,defaults} from '../src/catalog.js'
import {musicTime,errorTime,raceLength,repeatFrom} from '../src/score.js'
import assert from 'node:assert/strict'

const {page,state,click,press,check,wait,close,write}=await openGame(process.argv[2]||'soundtrack',{real:true})
try{
  const p=defaults()
  p.medals=p.medals.map(()=>[true,true,true])
  await page.addInitScript(([key,val])=>{
    localStorage.setItem(key,JSON.stringify(val))
    window.beds=[]
    const make=AudioContext.prototype.createBufferSource
    AudioContext.prototype.createBufferSource=function(){
      const player=make.call(this),start=player.start.bind(player)
      window.bus=this
      player.start=(...args)=>{
        if(player.loop)window.beds.push({at:args[0],offset:args[1],repeat:player.loopStart,len:player.buffer.duration})
        return start(...args)
      }
      return player
    }
  },[SAVE,p])
  await page.reload();await wait()
  const listen=async name=>page.waitForFunction(x=>JSON.parse(render_game_to_text()).layers.includes(x),name)
  await click('trials')
  await listen('harbor')
  await click('track:3')
  await click('race:3')
  await listen('race')
  const data=[]
  async function sample(tag){
    const q=await page.evaluate(()=>{
      const context=window.bus,s=JSON.parse(render_game_to_text())
      return {bed:window.beds.at(-1),lag:Math.min(.23,(context.outputLatency||0)+(context.baseLatency||0)),
        t:context.currentTime,beds:window.beds.length,clock:s.time,ready:s.ready,mode:s.mode}
    })
    const err=errorTime(q.t-q.bed.at+q.bed.offset,musicTime(q,q.lag))
    assert(Math.abs(q.bed.len-raceLength)<.01)
    data.push({...q,tag,error:err})
    return Math.abs(err)
  }
  await page.waitForTimeout(643)
  await sample('countdown')
  await page.waitForFunction(()=>JSON.parse(render_game_to_text()).time>=2.09)
  const e1=await sample('bell')
  await press('Escape')
  const a=await state()
  await page.waitForTimeout(1077)
  assert.equal((await state()).time,a.time)
  await press('Escape')
  await page.waitForTimeout(816)
  const e2=await sample('resume')
  await page.waitForFunction(()=>JSON.parse(render_game_to_text()).time>=4.79)
  const e3=await sample('second bell')
  await write('phase',data)
  console.log('absolute music-to-bell offsets in ms',[e1,e2,e3].map(q=>Math.round(1000*q)))
  assert(Math.max(e1,e2,e3)<.135)
  await press('Escape')
  await click('home')
  await listen('harbor')
  await click('trials')
  await click('track:5')
  await click('race:5')
  await listen('apex')
  const shark=await page.evaluate(()=>window.beds.at(-1))
  assert(Math.abs(shark.repeat-repeatFrom.apex)<.001)
  assert(Math.abs(shark.len-shark.repeat-41.25)<.02)
  await press('Escape');await click('retry')
  const resumed=await page.evaluate(()=>window.beds)
  assert(resumed.at(-1).at>shark.at)
  await write('loops',resumed)
  assert(!(await state()).audioFailed)
  check()
}finally{await close()}
