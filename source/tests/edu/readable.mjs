// Real file layout sweep. Use --staged to preview a quiet design build,
// otherwise tests the released, double-clickable offline page.
import {openGame} from '../browser.mjs'
import {controls} from './navigation.mjs'
import {alphabet} from '../../src/school/lexicon.js'
import assert from 'node:assert/strict'
const [tag='words',sizes='1280x720,320x568,568x320,390x844,768x768,768x1024,1366x768']=process.argv.slice(2)
const frames=sizes.split(',').map(n=>n.split('x').map(Number))
const shell=process.argv.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const wide=process.argv.includes('--all')
const quick=process.argv.includes('--fast')
const env=await openGame('edu-'+tag,{url:shell,seed:null,touch:true,width:frames[0][0],height:frames[0][1],gpu:true,offline:true,reduce:true})
const {page,close,state,tick,shot,write,check,button}=env
const {tap}=controls(env)
const rows=[],problems=[]
async function snapshot(label,record=true,extras=[]){
 const data=await page.evaluate(extra=>{
  const visible=sel=>Array.from(document.querySelectorAll(sel)).filter(el=>el.getClientRects().length)
  const metrics=e=>{
    const {x,y,width:w,height:h,right,bottom}=e.getBoundingClientRect()
    const name=e.dataset.do||e.className
    const overflow=e.scrollWidth-e.clientWidth>3&&!(e.tagName==='BUTTON'&&e.querySelector('svg, ruby'))
    const clipped=x<-.75||y<-.75||right>innerWidth+.75||bottom>innerHeight+.75
    return {name,x,y,w,h,clipped,overflow,scrollY:e.scrollHeight-e.clientHeight}
  }
  const elements=visible('.learning-page [data-do],.learning-page .letter-grid,.learning-page .letter-paper,.learning-page .letter-display,'+extra.join(',')+(extra.length?',':'')+'.learning-page .letter-split').map(metrics)
  const collisions=[]
  const ok=elements.filter(x=>x.name&&!x.name.includes('letter-')&&x.w&&x.h)
  for(const [i,a] of ok.entries())for(const b of ok.slice(i+1)){
    if(a.name.startsWith('letter:')&&b.name.startsWith('letter:'))continue
    const ox=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)
    const oy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)
    if(ox>4&&oy>4)collisions.push([a.name,b.name,Math.round(ox),Math.round(oy)])
  }
  return {items:elements.length,clipped:elements.filter(x=>x.clipped||x.overflow),collisions,inner:elements.filter(x=>x.name==='letter-split'||x.name==='letter-display')}
 },extras)
 const s={label,...data}
 rows.push(s)
 if(s.clipped.length||s.collisions.length||s.inner.some(x=>x.scrollY>3)){
   problems.push(s)
   console.log(label,JSON.stringify(s.clipped.map(x=>[x.name,Math.round(x.x),Math.round(x.y+x.h)])),s.collisions,'scroll',s.inner.map(x=>x.scrollY))
 }
 if(record)await shot(label)
}
async function size([width,height]){
  await page.setViewportSize({width,height})
  await page.evaluate(()=>document.fonts.ready)
  await tick(200)
  await page.waitForTimeout(130)
}
try{
 await tap('mute')
 if(!quick){
  await tap('chart')
  await tap('island:5')
  for(const view of frames){
    await size(view)
    await snapshot('chart-'+view.join('x'))
  }
  await tap('treasures');await tap('gem:5')
  for(const view of frames.slice().reverse()){
    await size(view)
    await snapshot('gem-'+view.join('x'))
  }
  await tap('close');await tap('close')
 }
 await tap('album')
 const units=[0,4,81,148,164,191]
 for(const v of frames){
   await size(v)
   const names=wide?alphabet.map(a=>a.id):units
   let last=-1
   for(const id of names){
     const x=alphabet[id]
     if(last!==x.unit){await tap('unit:'+x.unit);last=x.unit}
     // Use touch on representative entries and the page's normal click
     // handler when exhaustively checking all other entries.
     if(units.includes(id))await tap('letter:'+id)
     else await button('letter:'+id).evaluate(el=>el.click())
     if(await button('no-voice').count())await tap('no-voice')
     assert.equal((await button('say-example:'+id).textContent()).trim(),x.example)
     await snapshot(v.join('x')+'-'+id,units.includes(id)&&id!==4&&id!==164)
   }
 }
 check()
}finally{
 await write('layout',{frames,problems,rows})
 console.log(rows.length,'layouts,',problems.length,'suspected overflows')
 await close()
}

