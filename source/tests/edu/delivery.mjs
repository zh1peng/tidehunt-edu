// True mouse, touch (including cancellation) and keyboard delivery, using
// only pointer/key input, the public readout, and controlled frame steps.
import {openGame} from '../browser.mjs'
import {controls} from './navigation.mjs'
import assert from 'node:assert/strict'

const [tag='delivery',view='320x480',seed='23']=process.argv.slice(2)
const url=process.argv.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const [width,height]=view.split('x').map(Number)
const env=await openGame('edu-'+tag,{url,gpu:true,offline:true,seed:+seed,touch:true,width,height})
const {page,tick,state,close,check}=env
const {eat,tap,capture,stepUntil}=controls(env)
try{
  await tick(600)
  await tap('term');await tap('speak-edu');await tick(440)
  await tap('term-focus:theatre');await eat();await tick(2750)
  const first=await state()
  console.log('site',first.school.id,first.player.x,first.player.y)
  const actor=i=>first.school.sites[i]
  const at=p=>({x:Math.round(p.x*width/first.width),y:Math.round(p.y*height/first.height)})
  assert.equal(first.school.kind,'cast')
  await capture('idle')
  const cdp=await page.context().newCDPSession(page)
  if(process.argv.includes('--debug')){
    page.on('console',m=>{if(m.text().startsWith('touch'))console.log(m.text())})
    await page.evaluate(()=>{
      for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])addEventListener(type,e=>{
        const {clientX:x,clientY:y}=e
        console.log('touch',type,e.pointerId,e.pointerType,x,y,e.target.tagName,
          document.elementFromPoint(x,y)?.closest('button')?.dataset?.do,document.querySelector('.drop-ready')?.dataset.do)
      })
    })
  }
  const down=async (p,useTouch)=>{
    if(useTouch)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,...p}]})
    else {await page.mouse.move(p.x,p.y);await page.mouse.down()}
  }
  const move=async (p,useTouch)=>{
    if(useTouch)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,...p}]})
    else await page.mouse.move(p.x,p.y,{steps:3})
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  }
  const drop=async (touch,cancel)=>{
    if(touch)await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]})
    else await page.mouse.up()
  }
  async function cast(name,which,touch,cancel=false,miss=false){
    const s=await state()
    const from=at(s.player),to=at(actor(which))
    const cover=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.tagName,from)
    assert.equal(cover,'CANVAS',name+' hero covered '+JSON.stringify(from))
    console.log('drag',name,from,to)
    await down(from,touch)
    await move(at(actor((which+1)%3)),touch)
    await tick(220)
    await move(to,touch)
    await tick(240)
    const hover=page.locator('.buoy-cast.drop-ready')
    if(!await hover.count())await capture(name+'-missing')
    assert.equal(await hover.getAttribute('data-do',{timeout:1600}),'buoy:'+which)
    assert.equal((await state()).school.taken.length,s.school.taken.length,'passed over another actor')
    await capture(name+'-over')
    if(miss)await move({x:16,y:Math.round(height*.42)},touch)
    await drop(touch,cancel)
    await tick(2270)
    const end=await state()
    assert.equal(await hover.count(),0)
    assert.deepEqual(end.school.taken,cancel||miss?s.school.taken:[...s.school.taken,which])
    assert.equal(end.school.attemptsToRetry,0)
    await capture(name+'-after')
    check()
  }
  await cast('cancel',2,true,true)
  await cast('water',0,false,false,true)
  await cast('finger',0,true)
  await cast('mouse',2,false)
  await tap('undo');await tick(2070)
  assert.deepEqual((await state()).school.taken,[0])
  // Reach a neighbouring actor by keys. Merely swimming over the actor
  // does not deliver. Commit explicitly while still holding the key.
  const target=actor(1)
  let held=''
  for(let j=0;j<84;j++){
    const s=await state()
    const dx=target.x-s.player.x,dy=target.y-s.player.y
    if(Math.hypot(dx,dy)<35)break
    const k=Math.abs(dx)>Math.abs(dy)?dx<0?'a':'d':dy<0?'w':'s'
    if(k!==held){if(held)await page.keyboard.up(held);await page.keyboard.down(k);held=k}
    await tick(56)
  }
  const here=await state()
  assert.deepEqual(here.school.taken,[0])
  assert.ok(Math.hypot(here.player.x-target.x,here.player.y-target.y)<43)
  await capture('keyboard-approach')
  await page.keyboard.press('Space')
  await tick(75)
  if(held)await page.keyboard.up(held)
  await stepUntil(s=>s.school.taken.length===2)
  await tick(1360)
  assert.deepEqual((await state()).school.taken,[0,1])
  await capture('keyboard-commit')
  check()
  console.log('OK mouse, touch, cancellation, open water, no passive selection, undo and keyboard')
}finally{await close()}

