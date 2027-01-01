import assert from 'node:assert/strict'
import {openGame} from '../browser.mjs'
import {controls,findSeed} from './navigation.mjs'
const [tag='survey',variant='9',mode='hard',sizes='390x844,320x568,568x320,768x768,1280x720']=process.argv.slice(2)
const view=sizes.split(',').map(s=>s.split('x').map(Number))
const id='resurvey-'+variant
const {seed,card,trip}=findSeed(id,mode==='hard')
const url=process.argv.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const env=await openGame('edu-'+tag+'-'+variant+'-'+mode,{url,seed,offline:true,touch:true,gpu:true,width:view[0][0],height:view[0][1]})
const {page,tick,state,close,check,write}=env
const {tap,buoy,stepUntil,capture,focused}=controls(env)
const proof=[],failures=[]
async function measure(part,[width,height]){
  const label='stage'+part+'-'+width+'x'+height
  await page.setViewportSize({width,height})
  if((await state()).mode==='pause')await tap('resume')
  await tick(1800)
  for(let n=0;n<6;n++){
    if(n===1)await capture(label)
    const row=await page.evaluate(()=>{
      function rect(q){
        const b=q.getBoundingClientRect()
        return {x:b.left,y:b.top,b:b.bottom,r:b.right,text:q.textContent.trim()}
      }
      const ui=['.lesson-voice','.survey-log','.help-bar','.learn-actions'].map(s=>rect(document.querySelector(s)))
      const targets=[...document.querySelectorAll('.buoy:not([hidden])')].map(rect)
      const errors=[],all=ui.concat(targets)
      for(let i=0;i<all.length;i++){
        const a=all[i]
        if(a.x<-.5||a.y<-.5||a.r>innerWidth+.5||a.b>innerHeight+.5)errors.push(['clip',i])
        for(let j=i+1;j<all.length;j++){
          const b=all[j]
          const dx=Math.min(a.r,b.r)-Math.max(a.x,b.x),dy=Math.min(a.b,b.b)-Math.max(a.y,b.y)
          if(dx>2&&dy>2)errors.push(['overlap',i,j,Math.round(dx),Math.round(dy)])
        }
      }
      return {ui,targets,errors}
    })
    proof.push({label,n,...row})
    for(const error of row.errors)failures.push([label,n,...error])
    await tick(523)
  }
}
try{
  await tap('mute');await focused(trip)
  let residents
  assert.equal((await state()).school.id,id)
  for(const [i,part] of card.steps.entries()){
    const st=(await state()).school
    assert.equal(st.part,i)
    if(i<2){
      const fish=st.sites.map(x=>[x.key,x.direction])
      if(!i)residents=fish
      else assert.deepEqual(fish,residents)
      assert.equal(await page.locator('.survey-log i').count(),0)
    }
    if(!i){
      const bad=part.picks.find(p=>!part.required.includes(p.id))
      await buoy(bad.id);await stepUntil(s=>s.school.status==='try')
      assert.equal(await page.locator('.survey-log i').count(),0)
      await tick(500)
    }
    if(i===2)assert.equal(await page.locator('.survey-log i').count(),residents.length*2)
    for(const dims of view)await measure(i,dims)
    for(const [j,pick] of part.required.entries()){
      await buoy(pick);await stepUntil(s=>s.school.taken.length===j+1,4600,110)
      if(i<2){
        const complete=j===part.required.length-1
        assert.equal(await page.locator('.survey-log i').count(),complete?residents.length:j+1)
        if(j===0||complete)await capture('collect-'+i+'-'+j)
        await tick(208)
      }
    }
    if(i!==2)await stepUntil(s=>s.school.part===i+1)
  }
  assert.equal((await state()).school.status,'win')
  assert.equal((await state()).study.total,1)
  await capture('win')
  check()
}finally{
  await write('results',{id,seed,proof,failures})
  await close()
  console.log('Checkpoints',proof.length,'issues',failures.length,failures.slice(0,4))
}
assert.equal(failures.length,0)
