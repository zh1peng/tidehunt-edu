import {openGame} from '../browser.mjs'
import {controls,findSeed} from './navigation.mjs'
import assert from 'node:assert/strict'
const [tag='compass',variant='1',sizes='1280x720,768x768,568x320,390x844,320x568']=process.argv.slice(2)
const views=sizes.split(',').map(x=>x.split('x').map(Number))
const id='returning-'+variant
const {seed,trip,card}=findSeed(id,process.argv.includes('--hard'))
const url=process.argv.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const env=await openGame('edu-'+tag+'-'+variant,{url,gpu:true,offline:true,seed,touch:true,width:views[0][0],height:views[0][1]})
const {page,tick,state,check,write,close}=env
const {tap,buoy,stepUntil,capture,focused}=controls(env)
const {reverse:route,voice,nextVoice}=card.steps[0]
const n=Number(variant)%4,m=(n+2)%4
const results=[]
async function inspect(back,view){
  const [width,height]=view
  const label=(back?'return':'start')+'-'+view.join('x')
  await page.setViewportSize({width,height})
  await page.waitForFunction(()=>{const s=JSON.parse(window.render_game_to_text());return Math.abs(s.width/s.height-innerWidth/innerHeight)<.003},null,{timeout:4000})
  if((await state()).mode==='pause')await tap('resume')
  await tick(1420)
  await capture(label)
  const {school:s,player}=await state()
  assert.ok(Math.hypot(player.x-s.flag.x,player.y-s.flag.y)<18,'stays on the same map point')
  assert.equal(s.id,id)
  assert.deepEqual(s.taken,back?[n]:[])
  assert.deepEqual(s.spoken,back?nextVoice:voice)
  if(back)assert.equal(s.cue,route.ask+'？')
  const markers=await page.evaluate(()=>[...document.querySelectorAll('.charted-place,.map-origin,.buoy:not([hidden])')].map(e=>{
    const {x,y,width,height}=e.getBoundingClientRect()
    return {cls:e.className,x,y,width,height}
  }))
  const places=markers.filter(x=>x.cls==='charted-place')
  assert.equal(places.length,back?2:1)
  if(back){
    const dx=places[1].x-places[0].x,dy=places[1].y-places[0].y
    assert.ok(Math.abs(n%2?dy:dx)<.25,'illustrations must share the same axis')
    assert.equal(Math.sign(n%2?dx:dy),n===0||n===3?-1:1)
  }
  results.push({label,markers})
}
try{
  await tap('mute')
  await focused(trip)
  for(const v of views)await inspect(false,v)
  await page.locator('.map-north').tap()
  await tick(185)
  assert.match((await state()).school.message,/光圈/)
  assert.equal((await state()).school.assisted,false)
  await capture('reminder')
  await buoy(n)
  await stepUntil(s=>s.school.taken.length===1)
  for(const v of views.slice().reverse())await inspect(true,v)
  await page.locator('.charted-place').first().tap()
  await tick(247)
  assert.match((await state()).school.message,/光圈/)
  assert.equal((await state()).school.attemptsToRetry,0)
  await tap('repeat-voice')
  await tick(420);await capture('replay')
  await buoy((m+1)%4)
  const retry=await stepUntil(s=>s.school.status==='try')
  assert.deepEqual(retry.school.taken,[n])
  assert.match(retry.school.message,/往回/)
  await tick(260);await capture('retry')
  await tap('help-edu')
  await tick(660);await capture('guided')
  assert.deepEqual((await state()).school.sites.filter(t=>t.helped).map(t=>t.index),[m])
  await buoy(m)
  const done=await stepUntil(s=>s.school.status==='win')
  assert.deepEqual(done.school.taken,[n,m])
  assert.equal(done.school.message,card.solution)
  assert.deepEqual(done.school.spoken,card.successVoice)
  assert.equal(done.study.total,1)
  assert.equal(done.school.attemptsToRetry,1)
  await capture('done')
  assert.equal(await page.locator('.buoy-compass:visible').count(),0)
  assert.deepEqual(await page.locator('.map-label').allTextContents(),[...['北东南西'[n],'北东南西'[m]]])
  check()
}finally{
  await write('checks',{id,seed,results})
  console.log(id,results.length,'layouts')
  await close()
}
