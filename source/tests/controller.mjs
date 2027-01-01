import assert from 'node:assert/strict'
import {openGame} from './classic.mjs'
const env=await openGame(process.argv[2]||'controller')
const {page,check,close,press,shot,state,tick,write}=env
try{
  // Only override the external input device. No game functions or saves are
  // changed. The app continues to poll the Gamepad API on animation frames.
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'getGamepads',{value:()=>window.pads||[]})
  })
  async function move(held=[],axes=[0,0,0,0],frames=2){
    return page.evaluate(async({held,axes,frames})=>{
      window.pads=held===null?[]:[{index:0,axes,mapping:'standard',connected:true,
        buttons:Array.from({length:17},(_,i)=>({value:+held.includes(i),pressed:held.includes(i)}))}]
      for(let i=0;i<frames;i++)await new Promise(r=>requestAnimationFrame(r))
    },{held,axes,frames})
  }
  const tap=async key=>{await move([key]);await move()}
  const focus=()=>page.evaluate(()=>document.activeElement?.dataset?.do||document.activeElement?.id)
  const select=async name=>{
    for(let i=0;i<22;i++){
      if(await focus()===name)return
      await tap(5)
    }
    throw Error('Could not find '+name+' via controller. Focus '+await focus())
  }
  await move()
  assert.equal((await state()).input,'mouse/keyboard')
  await tap(3)
  assert.equal((await state()).screen,'guide')
  assert.match(await page.locator('.lesson-body').innerText(),/摇杆/)
  await tap(5)
  assert.match(await page.locator('.lesson-body').innerText(),/扳机/)
  await tap(1)
  assert.equal(await focus(),'play')
  await tap(13)
  await select('map')
  await tap(0)
  assert.equal((await state()).screen,'map')
  await tap(5)
  assert.equal((await state()).selected,2)
  await move([], [0,0,.94,-.21],6)
  await tick(220)
  assert((await state()).display.angle>.06)
  await move()
  await shot('orbit')
  await tap(1)
  await select('settings')
  await tap(0)
  assert.equal(await focus(),'music')
  await tap(14)
  assert.equal(await page.locator('#music').inputValue(),'53')
  await select('toggle:motion')
  await tap(0)
  assert.equal(await focus(),'toggle:motion')
  await shot('mix')
  await tap(1)
  await select('play')
  await shot('home')
  await tap(0)
  assert.equal((await state()).mode,'play')
  const initial=(await state()).player
  await move([],[.65,.2,0,0])
  await tick(250)
  const p=(await state()).player
  assert(p.x>initial.x+17&&p.x<initial.x+78)
  await move([7],[.9,0,0,0])
  await tick(80)
  assert((await state()).player.dash>0)
  await shot('dash')
  await tick(1610)
  assert.equal((await state()).player.dash,0)
  await move()
  await tap(2)
  assert.equal((await state()).screen,'camera')
  assert.equal(await focus(),'plate:shoot')
  await tap(5)
  await tap(5)
  assert.equal((await state()).camera.zoom,1.5)
  await move([],[0,0,.9,-.21],5)
  await move()
  await tap(3)
  const frame=(await state()).camera
  assert.ok(frame.centre[0]>.46)
  assert.ok(Math.abs(frame.centre[0]-frame.focus[0])<.01)
  await shot('viewfinder')
  await tap(1)
  assert.equal((await state()).mode,'play')
  await tap(9)
  assert.equal(await focus(),'resume')
  await tap(0)
  assert.equal((await state()).mode,'play')
  await move(null)
  assert.equal((await state()).mode,'pause')
  assert.equal((await state()).input,'mouse/keyboard')
  await shot('disconnect')
  await press('Escape')
  await press('Escape')
  await press('ArrowDown')
  assert.equal(await focus(),'retry')
  await press('ArrowRight')
  assert.equal(await focus(),'home')
  await press('Enter')
  assert.equal((await state()).mode,'menu')
  assert.equal((await state()).input,'mouse/keyboard')
  await press('ArrowDown')
  await shot('keyboard')
  await write('final',await state())
  check()
  console.log('Standard pad controls, orbit, menu, range, hold, disconnect pause and keyboard fallback OK')
} catch(e) {
  await write('aborted',await state())
  await shot('aborted')
  console.log((await state()).focus,env.errors)
  throw e
} finally{await close()}
