import assert from 'node:assert/strict'
import {openGame} from './classic.mjs'
import {voyage} from './voyage.mjs'
import {playback} from './playback.mjs'
import {mutations} from '../src/evolution.js'

const seed=80357,attempt=1
const count=process.env.TIDE_SHORT?2:5
const {stops}=voyage(seed,count,attempt)
assert.equal(stops.length,count)
const env=await openGame(process.argv[2]||'migration',{seed,dpr:+process.env.TIDE_DPR||1})
const {page,press,click,tick,write,shot,state,check,close}=env
const replay=playback(page)
try {
  await click('endless')
  const log=[]
  for(const [i,stop] of stops.entries()){
    const {path,chosen,keys,score,time,wave,triggers,bonuses,next}=stop
    for(let t=0;t<path.length;t+=32){
      await replay(path.slice(t,t+32))
      const s=await state()
      if(t+32<path.length){
        assert.equal(s.mode,'play')
        if(t===32)await shot('chapter-'+i)
        if(i===4&&s.fish.some(f=>f.supply)&&!log.some(v=>v.supply)){
          log.push({supply:s.time})
          await shot('violet')
        }
      }
    }
    const s=await state()
    log.push({wave,time,score,traits:s.evolution})
    assert.equal(s.mode,'choice')
    assert.equal(s.wave,wave)
    assert.equal(s.time,time)
    assert.equal(s.score,score)
    assert.deepEqual(s.evolution.triggers,triggers)
    assert.deepEqual(s.evolution.score,bonuses)
    assert.deepEqual(s.evolution.offer.keys,keys)
    const names=await page.locator('.trait-body strong').allTextContents()
    assert.deepEqual(names,keys.map(id=>mutations[id].name))
    await shot('choice-'+i)
    await tick(5300)
    if(i===0||i===3){
      await press('Escape')
      assert.equal((await state()).mode,'pause')
      await shot('pause-'+i)
      await click('guide')
      assert.equal((await state()).selected,6)
      await tick(850)
      await press('Escape')
      await press('Escape')
    }
    const still=await state()
    for(const key of ['time','hunger','mode','score','evolution','player'])assert.deepEqual(still[key],s[key])
    if(i%2===0)await press(String(chosen+1))
    else await click('evolve:'+chosen)
    const live=await state()
    assert.equal(live.mode,'play')
    assert.deepEqual(live.evolution.active,next)
    assert.equal(live.evolution.offer,null)
    await shot('chosen-'+i)
    console.log(wave,time,score,next,triggers)
  }
  await tick(1730)
  await press('Escape')
  await shot('pause-live')
  await click('traits')
  const bank=(await state()).time
  await click('trait:surge')
  assert.match(await page.locator('.trait-rank').innerText(),/额外得分/)
  await tick(1390)
  assert.equal((await state()).time,bank)
  await shot('traits-live')
  await press('Escape')
  await click('resume')
  await tick(147000)
  const f=await state()
  assert.equal(f.mode,'result')
  assert.equal(f.result.won,false)
  assert.equal(f.voyages.normal.high,f.score)
  assert.equal(f.voyages.normal.wave,f.wave)
  await shot('wreck')
  await click('traits')
  await click('trait:surge')
  if(!process.env.TIDE_SHORT)assert.match(await page.locator('.trait-call').innerText(),/已替换/)
  await shot('traits-end')
  await click('close')
  await write('voyage',{log,final:f})
  await click('retry')
  const fresh=await state()
  assert.deepEqual(fresh.evolution.active,[])
  assert.equal(fresh.wave,1)
  assert.equal(fresh.score,0)
  await press('Escape')
  await click('home')
  const home=await state()
  assert.equal(home.best,f.score)
  assert.equal(home.stars,0)
  await shot('return')
  check()
} catch(e){
  console.error(env.errors)
  await write('aborted',await state())
  await shot('aborted')
  throw e
} finally{await close()}
