// Real-time offline screen recording. No game-state writes, screenshot
// substitution, synthetic voice track, microphone or OS capture. The only
// audio is copied directly from the Web Audio master output by Playwright.
import {openGame} from '../browser.mjs'
import {recordMix,saveMix} from './output-bus.mjs'
import {controls} from './navigation.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {makeCard} from '../../src/school/program.js'
import assert from 'node:assert/strict'

const [tag='lesson-film',seed='17',focus='note']=process.argv.slice(2)
const rehearsal=process.argv.includes('--quiet')
const app=await openGame('edu-'+tag,{seed:Number(seed),init:recordMix,real:true,offline:true,gpu:true,width:1280,height:720})
const {page,ctx,button,state,check,write,close,folder}=app
const {swim}=controls(app)
const dir=folder+'frames/'
await mkdir(dir,{recursive:true})
const cdp=await ctx.newCDPSession(page)
const frames=[],pending=new Set(),scenes=[]
let frame=0,failed
cdp.on('Page.screencastFrame',({data,metadata,sessionId})=>{
  cdp.send('Page.screencastFrameAck',{sessionId}).catch(()=>{})
  if(!metadata.timestamp)return
  const name=String(++frame).padStart(5,'0')+'.jpg'
  const t=metadata.timestamp
  const save=writeFile(dir+name,Buffer.from(data,'base64')).catch(e=>{failed=e}).finally(()=>pending.delete(save))
  pending.add(save)
  frames.push([name,t])
})
const delay=ms=>page.waitForTimeout(ms)
const mark=async name=>{
  const s=await state()
  const values=await page.evaluate(()=>{
    const x=window.capture
    return [Date.now()/1000,x.out?x.out.context.currentTime-x.start:null]
  })
  const log={name,time:values[0],audio:values[1],frame,mode:s.mode,id:s.school?.id,part:s.school?.part,
    misses:s.school?.attemptsToRetry,voice:s.narration?.parts,speaking:s.narration?.speaking}
  console.log(name,log.id,log.part,frame,log.misses,log.audio?.toFixed(2))
  scenes.push(log)
}
async function until(predicate,max=14500){
 const end=Date.now()+max
 while(Date.now()<end){
    const s=await state()
    if(predicate(s))return s
    await delay(99)
 }
 throw Error('did not reach '+String(predicate))
}
const hit=async id=>{
 const el=button(id)
 await el.waitFor({state:'visible',timeout:9500})
 for(let i=0;i<25&&!await el.isEnabled();i++)await delay(100)
 const b=await el.boundingBox()
 assert.ok(b)
 await page.mouse.click(b.x+b.width*.5,b.y+b.height*.5)
}
async function getFood(){
 for(let n=0;n<24;n++){
    const s=await state()
    if(s.school?.leg!=='free')return
    if(!s.school.actionable){await delay(250);continue}
    const dist=f=>Math.hypot(f.x-s.player.x,f.y-s.player.y)
    const list=s.fish.filter(f=>f.edible&&f.x>s.width*.10&&f.x<s.width*.91&&f.y>s.height*.29&&f.y<s.height*.74)
    const target=list.sort((a,b)=>dist(a)-dist(b))[0]||s.fish.find(f=>f.edible)
    assert.ok(target)
    await swim(target)
    await delay(680)
 }
 throw Error('free hunt')
}
const listen=async(ms=1000)=>{
 await delay(rehearsal?600:ms)
 if(!rehearsal){
   const s=await until(s=>!s.narration?.speaking,24500)
   assert.ok(!s.narration.failed)
   await delay(290)
 }
}
async function choose(ids,gap=424){
 for(const [j,i] of ids.entries()){
    if(j)await delay(rehearsal?237:gap)
    await hit('buoy:'+i)
 }
}
try{
 if(rehearsal){
    await hit('term');await delay(458)
    await hit('speak-edu');await delay(250);await hit('close')
 }
 await delay(650)
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:93,maxWidth:1280,maxHeight:720,everyNthFrame:1})
 await mark('start')
 await delay(1600)
 await hit('term')
 await mark('topic')
 await delay(1700)
 const el=button('term-focus:'+focus)
 await el.scrollIntoViewIfNeeded()
 await delay(790);await hit('term-focus:'+focus)
 await until(s=>s.school?.leg==='free')
 await mark('swimming')
 await delay(660)
 await getFood()
 const s=await until(s=>s.school?.leg==='task'&&s.school.id)
 const card=makeCard(s.school.id,true,773)
 assert.equal(card.skill,focus)
 let expected=0
 for(const [n,step] of card.steps.entries()){
    const {school:q}=await until(t=>t.school?.part===n&&t.school.actionable)
    await mark('begin-'+n)
    await listen(n?880:1270)
    const ids=step.required.map(i=>q.sites.find(t=>t.label===step.picks[i].label).index)
    await mark('answer-'+n)
    if(step.mail==='body'&&step.old){
      const wrong=[...ids]
      wrong[card.mail.change-1]=q.sites.find(t=>t.label===step.old).index
      await choose(wrong)
      expected++
      const r=await until(y=>y.school.attemptsToRetry===expected)
      assert.equal(r.school.kept.filter(x=>x!=null).length,2)
      await mark('repair')
      await listen(1340)
      await choose(ids.filter(i=>!r.school.kept.includes(i)))
    }else await choose(ids,step.mail==='format'?672:478)
    const r=await until(t=>['through','win'].includes(t.school.status)||t.school.part!==n,18500)
    assert.equal(r.school.attemptsToRetry,expected)
    if(n===card.steps.length-1){
      assert.equal(r.school.status,'win')
      assert.equal(r.school.mailBoat?.item,card.mail?.item)
      await mark('result')
      if(focus==='note'){
        await listen(3450)
        await delay(770)
      }else await delay(3910)
    }
 }
 await mark('end')
 await cdp.send('Page.stopScreencast')
 const audio=await saveMix(app)
 await Promise.all([...pending])
 if(failed)throw failed
 check()
 const seconds=frames.at(-1)[1]-frames[0][1]
 console.log('Recorded',frames.length,seconds,'seconds',frames.length/seconds,'fps')
 assert.ok(frames.length>140)
 await write('capture',{audio,frames,scenes,seconds,id:card.id,version:await page.title(),seed})
}catch(e){
 await app.shot('error')
 await write('problem',{state:await state(),scenes})
 throw e
}finally{await close()}

