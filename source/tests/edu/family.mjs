// A fresh browser, no seed and no prefilled storage. Only the public file URL,
// physical fish controls, normal menus and the visible parent journal are used.
import {openGame} from '../browser.mjs'
import {controls} from './navigation.mjs'
import {STUDY} from '../../src/school/ledger.js'
import {details,transfer} from '../../src/school/term/profile.js'
import {makeCard} from '../../src/school/program.js'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const url=args.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const [width,height]=(args[1]||'390x844').split('x').map(Number)
const e=await openGame('edu-'+(args[0]||'family'),{url,offline:true,gpu:true,touch:true,seed:null,width,height})
const {tap,buoy,stepUntil,eat,capture}=controls(e)
const {page,tick,state,check,close,write}=e
const history=[]
const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),STUDY)
const s=async()=>(await state()).school
const goHome=async()=>{if((await state()).mode==='play')await tap('pause');await tap('home');await tick(320)}
const focus=async key=>{await tap('term');await tick(470);await tap('term-focus:'+key)}
async function play(wrong=false,expectId){
  await eat()
  await tick(851)
  let a=await s()
  if(a.skill==='balance'&&a.part===0){
    const card=makeCard(a.id,a.trip.challenge,0)
    const st=card.steps[0]
    const sign=st.picks[st.required[0]].label
    await buoy(a.sites.find(t=>t.label===sign).index)
    await stepUntil(y=>y.school.id===a.id&&y.school.part===1,15000,215)
    a=await s()
  }
  if(expectId)assert.equal(a.id,expectId)
  assert.equal(a.kind,'numeral')
  const answer=makeCard(a.id,a.trip.challenge,0).steps[a.part].answer
  const choose=async v=>{
    for(const n of String(v).padStart(String(answer).length,'0')){
      const dest=a.sites.find(t=>t.label===n)
      assert.ok(dest,'missing digit '+n)
      await buoy(dest.index)
    }
  }
  if(wrong){
    await capture('01-unassisted')
    await choose(answer%10===9?answer-1:answer+1)
    await stepUntil(z=>z.school.attemptsToRetry>0,12000,185)
    await tick(590)
    await capture('02-wrong')
  }
  await choose(answer)
  await stepUntil(z=>z.school.status==='win',13500,185)
  await tick(230)
  const data=await read()
  history.push({task:a.id,answer,level:a.trip.challenge,when:data.total,current:data.goals[details(a.id).goal]})
  check()
  return a.id
}
async function finish(){
  await stepUntil(z=>z.school.leg==='gift',17000,350)
  for(let i=0;i<6;i++){
    const x=await state()
    if(x.mode!=='play'||x.school.status==='finish')break
    if(x.school.sites.length&&x.school.actionable)await buoy(x.school.sites[0].index)
    await tick(470)
    await stepUntil(z=>z.mode!=='play'||z.school.status==='finish'||z.school.caught>x.school.caught,13000,207)
    await tick(840)
  }
  await stepUntil(z=>z.mode==='result',10000,260)
}
async function weak(){
  await tap('term');await tick(501)
  await tap('term-weak')
}
try{
  assert.equal(new URL(page.url()).search,'')
  assert.equal(await read(),null)
  await tap('track-edu:math')
  if(args.includes('--quiet'))await tap('mute')
  await focus('missing')
  const a=await play(true)
  const goal=details(a).goal
  const info=async()=> (await read()).goals[goal]
  assert.equal((await info()).anchor,a)
  await goHome()
  if(args.includes('--tabs')){
    await capture('03-home')
    await tap('lab')
    await tick(470)
    await capture('03-lab')
    await tap('labtab:cn')
    assert.match(await page.locator('.term-bridge').innerText(),/选考点/)
    await tap('labtab:math')
    assert.match(await page.locator('.term-bridge').innerText(),/再练 1 项/)
    await tap('term:math')
    await tick(360)
    const y=()=>page.locator('.term-scroll').evaluate(q=>q.scrollTop)
    const down=()=>page.locator('.term-scroll').evaluate(q=>q.scrollTop=q.scrollHeight)
    await capture('03-link')
    assert.equal(await y(),0)
    await down()
    await tap('track-edu:cn')
    assert.equal(await y(),0)
    await down()
    await tap('track-edu:cn')
    assert.equal(await y(),0)
    await tap('track-edu:math')
    await down()
    const btn=page.locator('.term-scroll .choose-point').last()
    await btn.scrollIntoViewIfNeeded()
    const before=await y()
    await btn.tap()
    assert.ok(await page.locator('.drill-page').count())
    await tap('close')
    assert.equal(await y(),before)
    await capture('03-restored')
    await tap('track-edu:math')
    assert.equal(await y(),0)
    await tap('close')
    await tap('close')
  }
  await page.reload({waitUntil:'domcontentloaded'})
  await e.wait()
  await tap('parents');await tick(420)
  const open=page.locator('.parent-note summary').first()
  await open.tap()
  await page.locator('.parent-note').first().evaluate(a=>a.scrollIntoView({block:'center',behavior:'instant'}))
  await tick(440)
  await capture('03-journal')
  assert.ok(await page.locator('.parent-note').first().isVisible())
  await page.locator('.parent-example [data-do="recall:'+a+'"]').tap()
  await play(false,a)
  assert.equal((await info()).anchor,a)
  await goHome()
  await weak()
  const b=await play()
  assert.ok(transfer(a,details(b)))
  assert.equal((await info()).checks,0)
  await finish()
  await capture('04-early')
  assert.match(await page.locator('.reflection').innerText(),/过几题/)
  await goHome()
  await tap('term');await tap('term-pace:0');await tap('term-weak')
  await play()
  await goHome()
  await weak()
  await play()
  assert.equal((await info()).anchor,a)
  await goHome()
  await tap('term');await tick(520)
  await capture('05-guided')
  assert.equal((await info()).since,(await read()).total)
  if(args.includes('--once')){
    await tap('close')
    await tap('parents')
    await tick(440)
    const checkNow=page.locator('[data-do="term-once:'+goal+'"]')
    await checkNow.scrollIntoViewIfNeeded()
    await tick(260)
    await capture('05-once')
    assert.match(await checkNow.innerText(),/自己闯一次/)
    await checkNow.tap()
    await tick(600)
    assert.equal((await s()).trip.challenge,true)
    assert.equal((await s()).trip.spaced,true)
    assert.equal((await read()).termHard,false)
  }else{
    await tap('term-pace:1')
    await tap('term-spaced:'+goal)
  }
  for(let j=0;j<3;j++){
    const divert=await play()
    assert.notEqual(details(divert).goal,goal)
    assert.equal((await info()).checks,0)
    await stepUntil(z=>z.school.status!=='win',15000,350)
  }
  const c=await play()
  assert.ok(transfer(a,details(c)))
  assert.equal((await info()).checks,1)
  await finish()
  await capture('06-transfer')
  assert.match(await page.locator('.reflection').innerText(),/换题/)
  await goHome()
  if(args.includes('--once')){
    await page.reload({waitUntil:'domcontentloaded'})
    await e.wait()
    assert.equal((await read()).termHard,false)
    await tap('term-sail')
    await tick(550)
    assert.equal((await s()).trip.challenge,false)
    await goHome()
    await tap('term');await tap('term-pace:1');await tap('close')
  }
  if(args.includes('--spaced')){
    for(let j=0;j<3;j++){
      await focus('broken')
      for(let i=0;i<4;i++){
        await play()
        if(i<3)await stepUntil(z=>z.school.status!=='win',13500,350)
      }
      await goHome()
    }
    await tap('term-sail')
    await eat()
    await tick(534)
    const x=await s()
    assert.equal(details(x.id).goal,goal)
    assert.ok(x.scheduled)
    await capture('07-later')
    const d=await play()
    assert.ok(transfer(c,details(d)))
    assert.equal((await info()).delayed,1)
    await goHome()
  }
  if(args.includes('--tabs')){
    await tap('lab')
    await tap('labtab:math')
    await tick(360)
    await capture('07-no-longer-due')
    assert.match(await page.locator('.term-bridge').innerText(),/选考点/)
    await tap('close')
  }
  await page.reload({waitUntil:'domcontentloaded'})
  await e.wait()
  assert.equal((await info()).anchor,undefined)
  await tap('parents');await tick(480)
  await page.locator('.end-stats').first().evaluate(a=>a.scrollIntoView({block:'start',behavior:'instant'}))
  await tick(470);await capture('08-reload')
  const content=await page.locator('.parents-page').innerText()
  assert.match(content,/换题独立完成/)
  if(args.includes('--spaced'))assert.match(content,/隔段再答对/)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
  check()
  console.log('Family journal + transfer',history.length,'tasks,',a,b,c)
}catch(err){console.error(e.errors);await capture('failure');throw err}
finally{await write('steps',history);await close()}
