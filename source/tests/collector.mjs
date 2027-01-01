// Starting from the same live save after taking the campaign postcards,
// finish all six trials and a migration. No profile is injected.
import assert from 'node:assert/strict'
import {voyage} from './voyage.mjs'
import {runTrial} from './trial-pilot.mjs'
import {playback} from './playback.mjs'
export async function collector(env){
  const {state,shot,click,press,check,page,tick,write,wait}=env
  const replay=playback(page)
  const frames=async(path)=>{
    for(let i=0;i<path.length;i+=27)await replay(path.slice(i,i+27))
  }
  const log=[]
  const visit=async id=>{
    await press('j');await tick(1190)
    const s=await state()
    log.push(s.honors)
    console.log(id,s.honors.earned)
    await write('hall',log)
    await shot('case-'+id)
    check()
    assert.equal(s.honors.photos,63)
    return s
  }
  await click('home')
  const afterCampaign=await visit('campaign')
  assert.equal(afterCampaign.stars,18)
  assert.ok(afterCampaign.honors.earned.includes('白鲨克星'))
  assert.ok(afterCampaign.honors.earned.includes('海域留影'))
  await click('honor:5');await tick(1230)
  await click('pin:5')
  assert.equal((await state()).honors.worn,'白鲨克星')
  await press('Escape');await tick(570)
  await shot('pinned')
  await click('skins');await click('skin:0');await click('wear:0')
  assert.equal((await state()).skin,0)
  await click('trials');await click('track:0');await click('race:0')
  for(let i=0;i<6;i++){
    await tick(2250)
    const r=runTrial(i)
    await frames(r.path)
    await tick(2480)
    const s=await state()
    assert.equal(s.trial.rank,3)
    assert.equal(s.score,r.points)
    console.log('Gold',i+1,r.points,s.ventCrossings)
    if(i<5)await click('race:'+(i+1))
  }
  await click('home')
  const afterTrials=await visit('trials')
  assert.ok(afterTrials.honors.earned.includes('夺金猎手'))
  assert.ok(afterTrials.honors.earned.includes('踏火逐浪'))
  await click('honor:9');await click('endless')
  const {stops}=voyage(80357,5,1)
  for(const stop of stops){
    await frames(stop.path)
    const s=await state()
    assert.equal(s.mode,'choice')
    assert.equal(s.wave,stop.wave)
    console.log('Wave',s.wave,'combo',s.bestCombo,'dodge',s.perfectDodges)
    await press(String(stop.chosen+1))
  }
  await press('Escape');await click('home')
  const afterVoyage=await visit('voyage')
  assert.equal(afterVoyage.honors.earned.length,12)
  await click('honor:11');await tick(1510)
  await click('pin:11')
  for(let i=0;i<12;i++)await click('honor:'+i)
  await tick(1800);await shot('crown')
  await press('j');await tick(5100)
  await shot('home-crown')
  await page.reload({waitUntil:'domcontentloaded'});await wait()
  const s=await visit('restored')
  assert.equal(s.honors.worn,'深海之冠')
  assert.equal(s.honors.earned.length,12)
  assert.equal(s.selected,11)
  assert.equal(s.honors.display.new,false)
  assert.equal(await page.locator('.inlay.new-mark').count(),0)
  console.log('12 / 12 confirmed from an empty browser. Saved, reloaded and re-inspected.')
}
