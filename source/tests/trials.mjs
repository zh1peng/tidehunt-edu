import assert from 'node:assert/strict'
import {runTrial} from './trial-pilot.mjs'
import {playback} from './playback.mjs'
import {trialSeed} from '../src/trials.js'
import {openGame} from './classic.mjs'

const n=process.env.TIDE_SHORT?1:6
const {state,shot,click,press,check,close,page,tick,write,wait}=await openGame(process.argv[2]||'trials')
const replay=playback(page)
const results=[]
try{
  await shot('home')
  await click('trials')
  assert.equal((await state()).selected,1)
  await shot('chart')
  await click('track:5')
  await press('Enter')
  assert.equal((await state()).screen,'trials')
  assert.equal(await page.locator('[data-do="race:5"]').count(),0)
  await shot('sealed')
  await click('track:0')
  await click('race:0')
  for(let i=0;i<n;i++){
    const r=runTrial(i),id='t'+(i+1)
    const s=await state()
    assert.equal(s.seed,trialSeed(i))
    assert.equal(s.mode,'play')
    assert.equal(s.trial.id,i+1)
    assert.equal(s.ready,2.25)
    assert.equal(s.time,0)
    assert.equal(s.trial.points,0)
    assert.equal(s.stars,0)
    if(!i){
      await tick(760)
      await shot(id+'-starter')
      await press('Escape')
      await tick(5700)
      assert.equal((await state()).ready,1.49)
      await press('Escape')
      await tick(1490)
    }else await tick(2250)
    assert.equal((await state()).ready,0)
    const marks=new Map([[0,'go'],[5,'first'],[16,'field'],[43,'play'],[73,'stage']])
    const done=new Set()
    for(const f of r.flags){
      const key=f.event==='scoreTrial'?f.rank?'rank'+f.rank:f.verb:f.event
      if(!done.has(key)&&f.event!=='end'){
        done.add(key);marks.set(f.i,key)
      }
    }
    for(let j=0;j<r.path.length;){
      let end=Math.min(j+29,r.path.length)
      for(const idx of marks.keys())if(idx+1>j&&idx+1<end)end=idx+1
      await replay(r.path.slice(j,end))
      if(marks.has(end-1))await shot(id+'-'+marks.get(end-1))
      if(end===44){
        const original=await state()
        await press('Escape');await tick(5000)
        assert.equal((await state()).mode,'pause')
        assert.deepEqual((await state()).trial,original.trial)
        await shot(id+'-pause')
        await click('resume')
      }
      j=end
    }
    await tick(2360)
    const final=await state()
    assert.equal(final.mode,'result')
    assert.equal(final.trial.points,r.points)
    assert.equal(final.score,r.points)
    assert.equal(final.trial.rank,3)
    assert.equal(final.trials[i].runs,1)
    assert.equal(final.trials[i].best,r.points)
    assert.equal(final.stars,0)
    assert.equal(final.unlocked,1)
    assert.equal(final.best,0)
    if(i===5){
      assert.equal(final.trial.buoys,9)
      assert.equal(final.trial.tail,9)
    }
    console.log(final.trial.name,final.trial.rank,r.points,final.time)
    results.push({trial:final.trial,score:r.points,time:final.time,seed:final.seed})
    for(let k=0;k<9;k++)await tick(96)
    await shot(id+'-result')
    if(i+1<n)await click('race:'+(i+1))
  }
  await click('retry')
  const retry=await state()
  assert.equal(retry.seed,results.at(-1).seed)
  assert.equal(retry.trial.points,0)
  assert.equal(retry.pace.record,results.at(-1).score)
  assert.equal(retry.pace.lead,'ready')
  await tick(2250)
  const previous=runTrial(n-1)
  for(let i=0;i<60;i+=20)await replay(previous.path.slice(i,i+20))
  const equal=await state()
  assert.ok(equal.trial.points>0)
  assert.equal(equal.pace.then,equal.trial.points)
  assert.equal(equal.pace.lead,'level')
  await shot('pace-replay')
  await press('Escape')
  await tick(16000)
  assert.deepEqual((await state()).pace,equal.pace)
  await press('Escape')
  await tick(4500)
  const fallen=await state()
  assert.ok(fallen.pace.then>=equal.pace.then)
  await shot('pace-rest')
  await press('Escape')
  await click('home')
  await page.reload({waitUntil:'domcontentloaded'});await wait()
  const home=await state()
  assert.deepEqual(home.trials.map(v=>v.best),Array.from({length:6},(_,i)=>results[i]?.score||0))
  assert.equal(home.stars,0)
  assert.equal(home.unlocked,1)
  await click('trials')
  await shot('collection')
  if(n===6)assert.equal(await page.locator('.province .medal.rank3').count(),6)
  await press('Escape')
  await click('play')
  const normal=await state()
  assert.equal(normal.trial,undefined)
  assert.equal(normal.level,1)
  await tick(536)
  await shot('back-to-campaign')
  await write('log',{results,home})
  check()
} catch(e){
  const s=await state()
  await write('aborted',s);await shot('aborted')
  console.log('Aborted',s.time,s.mode,s.screen,s.trial)
  throw e
} finally{await close()}
