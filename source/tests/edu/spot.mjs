import {openGame} from '../browser.mjs'
import {findSeed,controls} from './navigation.mjs'
import assert from 'node:assert/strict'
const [id='times-8',level='easy',sizes='1280x720,390x844,568x320,320x568',tag='test',action='solve']=process.argv.slice(2)
const options=sizes.split(',').map(x=>x.split('x').map(Number))
const {seed,trip,card}=findSeed(id,level==='hard')
const host=await openGame(`edu-spot-${tag}-${id}`,{seed,gpu:true,offline:true,width:options[0][0],height:options[0][1],touch:options[0][0]<680})
const {capture,focused,tap,buoy,stepUntil}=controls(host)
const {state,page,tick,close,check}=host
try{
  if(action!=='voice')await tap('mute')
  await focused(trip)
  assert.equal((await state()).school.id,id)
  const s=card.steps[0]
  for(let j=0;j<options.length;j++){
    const [width,height]=options[j]
    if(j){
      await page.setViewportSize({width,height});await tick(740)
      if((await state()).mode==='pause')await tap('resume')
      await tick(920)
    }
    await capture('start-'+width+'x'+height)
  }
  if(action==='miss'){
    const bad=s.picks.find(p=>!s.required.includes(p.id))
    await buoy(bad.id)
    await stepUntil(s=>s.school.status==='try')
    await tick(450);await capture('retry')
  }
  for(let j=0;j<s.required.length;j++){
    await buoy(s.required[j])
    await stepUntil(p=>p.school.taken?.length===j+1)
    await tick(405);await capture('touch-'+j)
  }
  if(card.steps.length===1)assert.equal((await state()).school.completed,1)
  console.log(id,seed,card.solution,(await state()).school.message,host.errors)
  check()
}finally{await close()}
