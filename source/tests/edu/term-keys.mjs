import {openGame} from '../browser.mjs'
import {controls} from './navigation.mjs'
import {makeCard,prepare} from '../../src/school/program.js'
import {readLedger} from '../../src/school/ledger.js'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const url=args.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
// Find an authentic first trip with a two-digit product and an ambiguous
// numeric prefix. Never assume a fixed card position in the database.
const ledger=readLedger()
const scenarios=[]
for(let seed=1;seed<=6000&&scenarios.length<4;seed++){
  const [a,c]=prepare(ledger,{track:'mix',term:true,challenge:true},seed)
  if(a.skill!=='soundcase'||!c.convoy||c.convoy.total!==63||c.convoy.answers[0][0]!==9&&c.concept===0)continue
  if(c.concept&&(c.convoy.answers[0][2]!==9||!c.steps[0].picks.some(p=>p.label==='6')))continue
  if(scenarios.some(v=>!!v[2].concept===!!c.concept))continue
  scenarios.push([seed,false,c],[seed,true,c])
}
assert.equal(scenarios.length,4)
for(const [seed,pad,c] of scenarios){
  const tag=(args[0]||'hardware')+'-'+seed+(pad?'-numpad':'')
  const env=await openGame('edu-'+tag,{url,gpu:true,offline:true,seed,reduce:true})
  const {page,press,state,tick,close,check}=env
  const {capture,tap,buoy,eat,stepUntil}=controls(env)
  try{
    if(args.includes('--quiet'))await tap('mute')
    await tap('term-sail')
    await eat()
    let s=(await state()).school
    const r=makeCard(s.id,true).steps[0]
    for(const id of r.required)await buoy(s.sites.find(t=>t.label===r.picks[id].label).index)
    await stepUntil(x=>x.school.kind==='formula',18000)
    s=(await state()).school
    const n=c.concept!==0
    assert.equal(s.id,c.id)
    await capture('problem')
    const input=async key=>press(pad?('*'===key?'NumpadMultiply':'/'===key?'NumpadDivide':'Numpad'+key):key)
    if(n){
      await input('6')
      await tick(2350)
      assert.equal((await state()).school.numberEntry,'6')
      await press('Backspace')
      await tick(75)
      assert.equal((await state()).school.numberEntry,undefined)
      for(const key of ['6','3','/','9'])await input(key)
    }else{
      for(const key of ['9','*','7'])await input(key)
      const pending=await state()
      if(pending.school.numberEntry){
        assert.equal(pending.school.numberEntry,'7')
        await tick(2600)
        assert.match(await page.locator('.help-bar span').innerText(),/回车/)
        await capture('confirm')
        await press(pad?'NumpadEnter':'Enter')
      }
    }
    await stepUntil(x=>x.school.kind==='numeral',14000)
    await input(n?'7':'6');await tick(250)
    await capture('first-digit')
    if(!n)await input('3')
    await stepUntil(x=>x.school.kind==='fleet',9000)
    await capture('meaning')
    const lastStep=c.steps.at(-1)
    const destination=(await state()).school.sites.find(t=>t.label===lastStep.picks[lastStep.required[0]].label)
    await buoy(destination.index)
    await stepUntil(x=>x.school.status==='win',9000)
    await capture('answer')
    const last=(await state()).school
    assert.equal(last.attemptsToRetry,0)
    assert.match(last.message,n?/＝ 7 [条颗]/:/＝ 63 颗/)
    check()
    console.log(tag,last.message,'retries',last.attemptsToRetry)
  }catch(e){await capture('failed');throw e}finally{await close()}
}
