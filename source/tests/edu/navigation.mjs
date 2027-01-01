// Reproduce a requested public lesson using a deterministic random seed.
// Read rendered status & choose visible buttons. No writable globals, no
// hidden level selector or injected learning records.
import {prepare} from '../../src/school/program.js'
import {Ledger} from '../../src/school/ledger.js'
import {homePort,subjectOf} from '../../src/school/topics.js'
import assert from 'node:assert/strict'
export function findSeed(id,challenge=false){
  const data=new Ledger().value
  const focus=id.split('-')[0]
  const trip={level:homePort(focus),track:subjectOf(focus),focus,challenge}
  for(let seed=1;seed<4800;seed++){
    const c=prepare(data,trip,seed)[0]
    if(c.id===id)return {seed,trip,card:c}
  }
  throw Error('No seed for '+id)
}
export function controls(host){
  const {page,button,state,tick,shot,write}=host
  const touch=async()=>host.hasTouch
  async function tap(id){
    const node=button(id)
    if(await touch())await node.tap({timeout:12000})
    else await node.click({timeout:12000})
  }
  async function stepUntil(predicate,budget=5600,dt=270){
    for(let t=0;t<=budget;t+=dt){
      const s=await state()
      if(predicate(s))return s
      await tick(dt)
    }
    const {mode,school}=await state()
    throw Error('Stopped at '+JSON.stringify({mode,school}))
  }
  const capture=async where=>{
    const s=await state()
    await shot(where)
    await write(where,s)
  }
  const swim=async p=>{
    const s=await state()
    const dim=page.viewportSize()
    const args=[p.x/s.width*dim.width,p.y/s.height*dim.height]
    if(await touch())await page.touchscreen.tap(...args)
    else await page.mouse.click(...args)
  }
  async function eat(){
    for(let t=0;t<25;t++){
      const s=await state()
      if(s.school?.leg!=='free')return
      if(!s.school.actionable){await tick(580);continue}
      const dist=a=>Math.hypot(a.x-s.player.x,a.y-s.player.y)
      const target=s.fish.filter(f=>f.edible&&f.x>s.width*.12&&f.x<s.width*.88&&f.y>s.height*.29&&f.y<s.height*.735)
       .sort((a,b)=>dist(a)-dist(b))[0]||s.fish[0]
      await swim(target)
      await tick(831)
    }
    assert.fail('Hunter did not reach a task')
  }
  async function focused(trip){
    await tap('lab')
    if(trip.challenge)await tap('pace:1')
    if(trip.track!=='cn')await tap('labtab:'+trip.track)
    await tap('focus:'+trip.focus)
    await eat()
    await tick(1820)
  }
  async function buoy(index){await tap('buoy:'+index)}
  return {tap,stepUntil,capture,eat,focused,swim,buoy}
}
