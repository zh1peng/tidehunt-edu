// Start with a completely fresh browser, play all six levels with ordinary
// pointer movements and Space. The browser is only observed via the published
// accessibility/debug text and real UI. No storage edits or state writes.
import assert from 'node:assert/strict'
import {openGame} from './classic.mjs'
import {playback} from './playback.mjs'
import {route} from './route.mjs'
import {fishKeys} from '../src/catalog.js'

const seed=Number(process.env.TIDE_SEED)||80357
const dpr=Number(process.env.TIDE_DPR)||.56
const shots=process.env.TIDE_SHOTS!=='0'
const list=Array.from({length:6},(_,l)=>route(l,seed,l?1:0))
const logs=[]
const folder=process.argv[2]||'campaign'
const env=await openGame(folder,{seed,dpr})
const {state,click,shot,tick,page,write,check,close,wait}=env
const replay=playback(page)
try {
  assert.equal((await state()).unlocked,1)
  assert.equal((await state()).stars,0)
  if(shots)await shot('home')
  await click('play')
  let stars=0
  for(const r of list){
    const level=r.level
    const info=await state()
    assert.equal(info.mode,'play')
    assert.equal(info.level,level)
    assert.equal(info.seed,seed)
    assert.equal(info.skin,r.skin)
    assert.equal(info.width,1280)
    assert.equal(info.height,720)
    assert.equal(info.player.hp,3)
    const snaps=new Map()
    if(shots){
      snaps.set(20,'start')
      snaps.set(93,'reef')
      snaps.set(Math.round(r.path.length*.7),'hunt')
      if(level===3)snaps.set(38,'pearls')
      if(level===4)snaps.set(68,'jelly')
      if(level===5){snaps.set(41,'warning');snaps.set(55,'vent')}
      for(const j of r.wake){snaps.set(j+8,'awaken');snaps.set(j+14,'rare')}
      if(r.attacks.length){
        snaps.set(r.attacks[0]-10,'arrival')
        snaps.set(r.attacks[0]-7,'shadow')
        snaps.set(r.attacks[0]+11,'strike')
        snaps.set(r.attacks[0]+14,'rush')
      }
      r.attacks.forEach((i,j)=>snaps.set(i+4,'aim-'+(j+1)))
      r.weak.forEach((i,j)=>snaps.set(i+1,'weak-'+(j+1)))
      if(r.evades.length)snaps.set(r.evades[0]+1,'dodge')
    }
    // Batching calls removes test-runner overhead. Every movement still goes
    // through the game's actual event handlers and the fixed-step simulation.
    let i=0
    while(i<r.path.length){
      let end=Math.min(i+20,r.path.length)
      for(const s of snaps.keys())if(s+1>i&&s+1<end)end=s+1
      await replay(r.path.slice(i,end))
      const s=await state()
      if(snaps.has(end-1))await shot(level+'-'+snaps.get(end-1))
      if(s.mode!=='play'&&end<r.path.length){
        await write('divergence',s)
        throw Error('Level '+level+' ended at '+end+' / '+r.path.length+' in '+s.mode)
      }
      i=end
    }
    const raw=await state()
    await write('finish-'+level,raw)
    assert(raw.result?.won,'must be a complete run on level '+level+' at '+raw.time+' s')
    assert.equal(raw.score,r.score)
    assert.deepEqual(raw.result.medals,r.medals)
    assert.equal(raw.perfectDodges,r.evades.length)
    stars+=r.medals.filter(Boolean).length
    assert.equal(raw.stars,stars)
    if(shots){
      for(let frame=0;frame<11;frame++)await tick(30)
      await shot(level+'-finish',380)
      if(level===6){
        for(let frame=0;frame<22;frame++)await tick(40)
        await shot('6-victory')
      }
    }
    await tick(1800)
    const done=await state()
    assert.equal(done.mode,'result')
    assert.equal(done.unlocked,Math.min(level+1,6))
    if(shots){
      if(level===6)await shot('6-transfer')
      for(let i=0;i<7;i++)await tick(90)
      await shot(level+'-result',300)
    }
    const row={level,time:done.time,score:done.score,meals:done.meals,combo:done.bestCombo,dodges:done.perfectDodges,stars,found:done.found.length,attacks:r.attacks.length,counters:r.weak.length,song:done.layers}
    logs.push(row);console.log(JSON.stringify(row))
    check()
    if(level===1){
      await click('skins');await click('skin:1')
      if(shots)await shot('award')
      await click('wear:1')
      assert.equal((await state()).skin,1)
    }
    if(level<6)await click('next')
  }
  await click('home')
  await page.reload()
  await wait()
  const saved=await state()
  assert.equal(saved.mode,'menu')
  assert.equal(saved.stars,stars)
  assert.equal(saved.unlocked,6)
  assert.equal(saved.skin,1)
  assert.equal(saved.best,Math.max(...logs.map(r=>r.score)))
  if(shots)await shot('completed-home')
  await click('map')
  if(shots)await shot('completed-map')
  await click('close')
  await click('book')
  await click('specimen:shark')
  if(shots)await shot('completed-book',200)
  assert(saved.found.includes('shark'))
  await click('close')
  await click('skins')
  await click('skin:3')
  await click('wear:3')
  assert.equal((await state()).skin,3)
  await click('cabinet')
  await click('honor:0')
  assert.equal((await state()).honors.display.earned,true)
  await click('pin:0')
  assert.equal((await state()).honors.worn,'珊瑚新秀')
  await page.keyboard.press('ArrowDown')
  assert.equal((await state()).selected,4)
  await click('honor:8');await click('trials')
  assert.equal((await state()).screen,'trials')
  await click('close')
  assert.equal((await state()).screen,'cabinet')
  assert.equal((await state()).selected,8)
  await click('honor:5');await tick(860)
  if(shots)await shot('completed-case')
  await page.keyboard.press('j')
  assert.equal((await state()).mode,'menu')
  await page.reload();await wait()
  await page.keyboard.press('j')
  assert.equal((await state()).honors.worn,'珊瑚新秀')
  check()
  console.log('Campaign complete · '+stars+'/18 stars · '+saved.found.length+'/'+fishKeys.length+' species · no network or page errors.')
} catch(e) {
  await shot('failure').catch(()=>{})
  await write('failure',await state())
  throw e
} finally {
  await write('summary',logs)
  await close()
}

