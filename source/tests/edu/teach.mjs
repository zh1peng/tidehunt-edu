import {openGame} from '../browser.mjs'
import {controls} from './navigation.mjs'
import {howSounds} from '../../src/school/views.js'
import assert from 'node:assert/strict'

const args=process.argv.slice(2)
const url=args.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const env=await openGame('edu-'+(args[0]||'teach'),{url,gpu:true,offline:true,touch:true,seed:null})
const {tap,eat,capture}=controls(env)
const {page,tick,state,check,write,close}=env
try{
  await tick(520)
  await tap('how')
  await tick(320)
  const checks=[]
  const read=async (i)=>{
    await tap('howread:'+i)
    await page.waitForFunction(w=>{
      const v=JSON.parse(window.render_game_to_text()).narration
      if(v.failed)throw Error('Audio unavailable')
      return v.speaking&&v.parts.join('|')===w.join('|')
    },howSounds[i],{timeout:8000})
  }
  for(const [width,height] of [[1280,720],[320,568],[568,320],[390,844],[1024,768],[1920,1080]]){
    await page.setViewportSize({width,height})
    await tick(200)
    const scroll=async(to)=>page.locator('.how-scroll').evaluate((e,to)=>{e.scrollTop=to?e.scrollHeight:0},to)
    await scroll(false);await tick(170)
    await capture('intro-'+width)
    await scroll(true);await tick(300)
    await capture('finals-'+width)
    const report=await page.evaluate(()=>{
      const all=[...document.querySelectorAll('.how-scroll article,.how-scroll button,.example-route,.learning-wrap')]
      const r=all.flatMap(e=>{
        const b=e.getBoundingClientRect()
        return b.left<-1||b.right>innerWidth+1||e.scrollWidth>e.clientWidth+5?[e.className+'/'+e.textContent.slice(0,24)]:[]
      })
      const start=document.querySelector('[data-do="term-sail"]').getBoundingClientRect()
      return {issue:r,lastVisible:start.y>=0&&start.bottom<=innerHeight+2}
    })
    checks.push({width,height,...report})
    if(!report.lastVisible||report.issue.length)console.log(width,report)
    if(width===390&&!args.includes('--quiet'))for(let i=0;i<5;i++)await read(i)
  }
  await write('geometry',checks)
  await tap('term-sail')
  await eat();await tick(660)
  assert.equal((await state()).school.trip.term,true)
  await capture('first')
  check()
  console.log('Reached the end-of-term route from instructions')
  assert.ok(checks.every(x=>x.lastVisible&&!x.issue.length))
}catch(e){await capture('problem');throw e}
finally{await close()}
