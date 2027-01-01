// Inspect actual overlap and reading order on displays with different
// aspect ratios, including the small-screen reports from childdesign.
import {openGame} from '../browser.mjs'
import {controls,findSeed} from './navigation.mjs'
import assert from 'node:assert/strict'
const [tag='clear',id='facts-89',sizes='320x568,568x320,390x844,768x1024,1366x768']=process.argv.slice(2)
const views=sizes.split(',').map(x=>x.split('x').map(Number))
const source=process.argv.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const {seed,trip,card}=findSeed(id,id!=='facts-88')
const env=await openGame('edu-'+tag+'-'+id,{url:source,seed,gpu:true,touch:true,offline:true,width:views[0][0],height:views[0][1]})
const {page,close,shot,write,tick,state,press,check,button}=env
const {tap,focused,buoy,stepUntil,capture}=controls(env)
const proof=[],notes=[]
async function size(view){
  const [width,height]=view
  await page.setViewportSize({width,height})
  await tick(350)
  if((await state()).mode==='pause')await tap('resume')
  await tick(2650)
}
async function measure(view,label){
  await size(view)
  const name=label+'-'+view.join('x'),samples=[]
  for(let i=0;i<7;i++){
    const m=await page.evaluate(()=>{
      const box=e=>{const a=e.getBoundingClientRect();return {x:a.x,y:a.y,w:a.width,h:a.height,b:a.bottom,r:a.right}}
      const rect=s=>{const n=document.querySelector(s);return n&&n.getClientRects().length?box(n):null}
      const overlap=(a,b)=>a&&b&&Math.min(a.r,b.r)>Math.max(a.x,b.x)+1&&Math.min(a.b,b.b)>Math.max(a.y,b.y)+1
      const array=rect('.array-mat'),star=rect('.hero-lamp'),tip=rect('.help-bar'),goal=rect('.lesson-voice')
      const rows=Array.from(document.querySelectorAll('.array-mat>.bead-row')).map(box)
      const dots=Array.from(document.querySelectorAll('.array-mat>.bead-row i')).map(box)
      const slots=Array.from(document.querySelectorAll('.word-assembly>span'),e=>({sound:e.children[0].textContent,top:box(e.children[0]),bottom:box(e.children[1])}))
      const objs=Array.from(document.querySelectorAll('.buoy:not([hidden])'),box)
      const tooClose=objs.filter(t=>overlap(tip,t)||overlap(goal,t))
      const ring=Array.from(document.querySelectorAll('.buoy-quota:not([hidden])'),e=>box(e))
      const diagramBlocked=overlap(array,star)||overlap(array,goal)
      const rowsY=new Set(rows.map(r=>Math.round(r.y+r.h*.5)))
      const inside=t=>t.x>=-.5&&t.y>=-.5&&t.r<innerWidth+.5&&t.b<innerHeight+.5
      const paired=slots.every(p=>inside(p.top)&&inside(p.bottom)&&Math.abs(p.top.x+p.top.w/2-p.bottom.x-p.bottom.w/2)<1.4)
      const oneLine=new Set(slots.map(p=>Math.round(p.top.y))).size<=1
      return {array,star,tip,goal,groups:rows.length,centres:rowsY.size,dots:dots.length,slots,ring,tooClose,diagramBlocked,
        aligned:paired&&oneLine,inFrame:[...rows,...dots,goal,...objs].every(inside)}
    })
    samples.push(m)
    const fail=(issue)=>notes.push({name,frame:i,issue})
    if(!m.inFrame)fail('outside viewport')
    if(m.diagramBlocked)fail('occluded count')
    if(m.centres>1)fail('wrapped equal groups')
    if(!m.aligned)fail('unaligned pinyin')
    if(m.tooClose.length)fail('touch control overlaps advice')
    if(id==='facts-89'&&label==='lamp'){
      assert.equal(m.dots,81);assert.equal(m.groups,9)
    }
    if(id==='words-148'&&label==='read'){
      assert.deepEqual(m.slots.map(p=>p.sound),['máng','máng','dà','hǎi'])
    }
    if(i===2)await shot(name)
    await tick(401)
  }
  proof.push({name,samples})
}
try{
 await tap('mute');await focused(trip)
 assert.equal((await state()).school.id,id)
 if(id==='facts-89'){
   const bad=card.steps[0].picks.find(x=>x.count===8)
   await buoy(bad.id);await stepUntil(s=>s.school.status==='try')
   // Do not wait for the short movement lock to expire.
   await tap('help-edu')
   assert.equal((await state()).school.assisted,true)
   for(const v of views)await measure(v,'lamp')
 }else{
   for(const v of views)await measure(v,'read')
 }
 const step=card.steps[0]
 for(let i=0;i<step.required.length;i++){
   await buoy(step.required[i])
   await stepUntil(s=>s.school.taken.length===i+1)
   if(i===0&&step.required.length>1)await capture('part')
 }
 assert.equal((await state()).school.status,'win')
 await tap('linger')
 assert.equal((await state()).school.lingering,true)
 await tick(14075)
 for(const view of views.slice().reverse()){
  await size(view)
  await capture('result-'+view.join('x'))
 }
 const s=await state()
 assert.equal(s.school.completed,1);assert.equal(s.study.total,1)
 assert.equal(s.school.status,'win')
 assert.deepEqual(s.school.spoken,card.successVoice)
 await press('l')
 await tick(730)
 assert.notEqual((await state()).school.id,id)
 assert.equal((await state()).study.total,1)
 check()
}finally{
 await write('inspection',{id,seed,notes,proof})
 console.log('Checks',id,proof.length*7,'reported',notes.length,notes.slice(0,4))
 await close()
}
assert.equal(notes.length,0)

