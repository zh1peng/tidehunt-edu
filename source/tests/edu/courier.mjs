// Every visible pearl must change hands exactly once per delivery. Replay a
// repeated-character word quickly to ensure motion and queues work together.
import {openGame} from '../browser.mjs'
import {controls,findSeed} from './navigation.mjs'
import assert from 'node:assert/strict'
const [tag='travel',dims='1280x720',items='words-148,share-7,packs-6']=process.argv.slice(2)
const [width,height]=dims.split('x').map(Number)
const source=process.argv.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
for(const id of items.split(',')){
 const {seed,trip,card}=findSeed(id)
 const env=await openGame('edu-'+tag+'-'+dims+'-'+id,{url:source,seed,gpu:true,offline:true,touch:true,width,height})
 const {page,state,close,check,tick,write}=env
 const {tap,buoy,focused,stepUntil,capture}=controls(env)
 const proof=[]
 try{
   await tap('mute')
   await focused(trip)
   assert.equal((await state()).school.id,id)
   const s=card.steps[0]
   if(s.kind==='shell'){
     const audit=async()=>{
       const a=await page.evaluate(()=>{
         const n=q=>document.querySelectorAll(q).length
         return {stock:n('.to-share .bead-row i:not(.in-transit)'),moving:n('.pearl-carrier:not([hidden]) i'),
          shells:[...document.querySelectorAll('.delivery b')].reduce((a,e)=>a+Number(e.textContent),0),reserved:n('.in-transit')}
       })
       const shown=(await state()).school.sites.map(t=>t.pearls)
       assert.equal(a.shells,shown.reduce((a,b)=>a+b,0))
       proof.push({...a,shown})
       assert.equal(a.moving,a.reserved)
       assert.equal(a.stock+a.moving+a.shells,s.total)
       return a
     }
     const order=s.required.slice().sort((a,b)=>b-a)
     assert.equal((await audit()).stock,s.total)
     for(const [index,to] of order.entries()){
       await stepUntil(x=>x.school.actionable)
       await buoy(to);await tick(21)
       let a=await audit()
       if(index===0){
         assert.equal(a.moving,s.carry)
         await tick(194)
         await capture('out')
       }
       await stepUntil(x=>x.school.taken.length>index,5000,143)
       a=await audit()
       assert.equal(a.shells,(index+1)*s.carry)
       if(index===0)await capture('first')
     }
     await tick(980)
     await capture('arrived')
     await stepUntil(x=>x.school.part===1)
     for(const dest of card.steps[1].required){
       await buoy(dest);await tick(1640)
     }
     await stepUntil(x=>x.school.status==='win')
   }else{
     for(const dest of s.required)await buoy(dest)
     await stepUntil(x=>x.school.taken.length>0,3000,80)
     await tick(128)
     const flying=await page.locator('.caught-letter').allTextContents()
     proof.push({flying})
     assert.equal(flying[0],card.word[0])
     await capture('in-flight')
     await stepUntil(x=>x.school.status==='win',10000,111)
     await tick(451)
     assert.equal(await page.locator('.caught-letter').count(),0)
   }
   const a=await state()
   assert.equal(a.study.total,1);assert.equal(a.school.attemptsToRetry,0)
   await capture('success')
   check()
   console.log(id,dims,proof.length,'conserved')
 }finally{
   await write('path',proof)
   await close()
 }
}
