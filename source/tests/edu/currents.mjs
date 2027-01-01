import {openGame} from '../browser.mjs'
import {controls,findSeed} from './navigation.mjs'
import assert from 'node:assert/strict'

const [tag='flow',variant='18',mode='easy',sizes='1280x720,768x768,568x320,390x844,320x568']=process.argv.slice(2)
const views=sizes.split(',').map(x=>x.split('x').map(Number))
const id='operation-'+variant
const {seed,trip,card}=findSeed(id,mode==='hard')
const url=process.argv.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const env=await openGame('edu-'+tag+'-'+variant+'-'+mode,{url,gpu:true,offline:true,seed,touch:true,width:views[0][0],height:views[0][1]})
const {page,tick,state,check,write,close}=env
const {tap,buoy,stepUntil,capture,focused}=controls(env)
const results=[],bad=[]
const f=card.steps[0].flow
async function inspect(stage,view){
  const [width,height]=view
  const label=stage+'-'+view.join('x')
  await page.setViewportSize({width,height})
  if((await state()).mode==='pause')await tap('resume')
  await tick(1730)
  await capture(label)
  const s=await state()
  assert.equal(s.school.flow.total,f.groups*f.size)
  const x=await page.evaluate(()=>{
    const get=e=>{const {x,y,width,height}=e.getBoundingClientRect();return {x,y,width,height}}
    const nets=[...document.querySelectorAll('.net-row')].filter(e=>Number(getComputedStyle(e).opacity)>.9)
    const nodes=[...document.querySelectorAll('.buoy:not([hidden]) .token-face,.lesson-voice,.help-bar,.learn-actions,.hero-lamp:not([hidden])'),...nets.flatMap(e=>[...e.children])]
    const boxes=nodes.map(e=>({...get(e),label:e.className||'net'})),errors=[]
    for(const [i,a] of boxes.entries()){
      if(a.x<-.6||a.y<-.6||a.x+a.width>innerWidth+.6||a.y+a.height>innerHeight+.6)errors.push([i,'edge'])
      for(let j=0;j<i;j++){
        const b=boxes[j],dx=Math.min(b.x+b.width,a.x+a.width)-Math.max(b.x,a.x)
        const dy=Math.min(b.y+b.height,a.y+a.height)-Math.max(b.y,a.y)
        if(dx>2.5&&dy>2.5)errors.push([a.label,b.label,Math.round(dx),Math.round(dy)])
      }
    }
    return {boxes,errors,bands:nets[0]?.children.length||0}
  })
  if(x.errors.length)bad.push([label,x.errors])
  const split=stage==='question'?!f.divide:f.divide
  assert.equal(x.bands,split?f.groups:1)
  results.push({label,...x})
}
try{
  await tap('mute')
  await focused(trip)
  const part=card.steps[0],q=card.steps[1]
  assert.equal((await state()).school.id,id)
  for(const v of views)await inspect('question',v)
  const label=f.divide?'÷':'×'
  const other=part.picks.find(x=>x.label!==label).id
  await buoy(other)
  await stepUntil(s=>s.school.status==='try')
  assert.equal((await state()).school.flow.fraction,0)
  await tick(480)
  await capture('wrong')
  const correct=part.picks.find(x=>x.label===label).id
  await buoy(correct)
  await stepUntil(s=>s.school.status==='through',5000,64)
  await tick(526)
  const mid=(await state()).school.flow
  assert.ok(mid.fraction>.18&&mid.fraction<.75)
  await capture('moving')
  await tick(917);await capture('formed')
  await stepUntil(s=>s.school.part===1)
  for(const v of views.slice().reverse())await inspect('equation',v)
  for(const [i,p] of q.required.entries()){
    await buoy(p)
    await stepUntil(s=>s.school.taken.length===i+1)
    if(i===0&&q.kind==='digits'){
      assert.deepEqual((await state()).school.spoken,['再找个位。'])
      await capture('ones')
    }
  }
  const done=await state()
  assert.equal(done.school.status,'win')
  assert.equal(done.school.message,card.solution)
  assert.equal(done.study.total,1)
  assert.equal(done.school.attemptsToRetry,1)
  await capture('done');check()
}finally{
  await write('checks',{id,mode,seed,results,bad})
  console.log(id,mode,results.length,'layouts',JSON.stringify(bad.slice(0,5)))
  await close()
}
assert.equal(bad.length,0)
