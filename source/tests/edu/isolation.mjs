// Test the path used by a family: a directly opened file, no server,
// disposable new profiles and no network. No real save ever enters this test.
import {openGame} from '../browser.mjs'
import {controls} from './navigation.mjs'
import assert from 'node:assert/strict'
import {STUDY} from '../../src/school/ledger.js'
import {SAVE} from '../../src/catalog.js'

const label=process.argv[2]||'isolation'
const old='tidehunt.profile.1',sentinel=JSON.stringify({stars:79843,last:4,muted:true,custom:'unrelated example'})
const expectedKeys=[SAVE,STUDY].sort()
const hostSetup=({old,sentinel,noStore,writeDenied})=>{
  // Instrument the mock device before any game code has run.
  const calls=window.isolationLog={mic:0,osSpeech:0,reads:[],writes:[],deletes:[],transport:[],disabled:noStore||writeDenied}
  const real=Storage.prototype
  const orig={read:real.getItem,write:real.setItem,erase:real.removeItem}
  if(!noStore){
    if(orig.read.call(localStorage,old)===null)orig.write.call(localStorage,old,sentinel)
    real.getItem=function(k){calls.reads.push(k);return orig.read.apply(this,arguments)}
    real.setItem=function(k,v){
      calls.writes.push(k)
      if(writeDenied)throw new DOMException('Storage quota unavailable','QuotaExceededError')
      return orig.write.apply(this,arguments)
    }
    real.removeItem=function(k){calls.deletes.push(k);return orig.erase.apply(this,arguments)}
    window.exampleSave=()=>orig.read.call(localStorage,old)
  }else Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Blocked','SecurityError')}})
  if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{calls.mic++;throw Error('microphone prohibited')}
  if(window.speechSynthesis)speechSynthesis.speak=()=>{calls.osSpeech++;throw Error('system speech prohibited')}
  const native=window.fetch
  window.fetch=(url,options)=>{
    if(!/^(?:data|blob):/.test(String(url)))calls.transport.push(String(url).slice(0,96))
    return native.call(window,url,options)
  }
  Object.defineProperty(navigator,'sendBeacon',{value:()=>{calls.transport.push('sendBeacon');return false}})
}
async function check(mode){
  const noStore=mode==='denied',writeDenied=mode==='full'
  const env=await openGame('edu-'+label+'-'+mode,{width:1240,height:720,gpu:true,seed:null,offline:true,
     init:hostSetup,data:{old,sentinel,noStore,writeDenied}})
  const {state,write,wait,page,press,tick,check,close,button}=env
  const {eat,stepUntil,buoy,tap,capture}=controls(env)
  const logs=[]
  async function audit(observation){
    const c=await page.evaluate(()=>({...isolationLog,prior:window.exampleSave?.()}))
    for(const field of ['reads','writes','deletes']){
      assert.ok(!c[field].includes(old))
      assert.ok(c[field].every(k=>expectedKeys.includes(k)))
    }
    if(!noStore)assert.equal(c.prior,sentinel)
    assert.equal(c.mic+c.osSpeech,0)
    assert.deepEqual(c.transport,[])
    delete c.prior
    logs.push({observation,...c})
  }
  try{
    assert.equal((await state()).mode,'menu')
    assert.equal((await state()).classic,false)
    assert.equal((await state()).muted,false)
    assert.equal((await state()).study.local,!noStore)
    await tap('mute')
    await tap('track-edu:cn')
    await tap('sail');await eat()
    const current=(await state()).school
    assert.equal(current.id,'glyph-6')
    await buoy(current.sites.find(x=>x.label==='海').index)
    await stepUntil(s=>s.school.status==='win')
    await tap('linger')
    await tick(15200)
    assert.equal((await state()).study.total,1)
    await press('Escape');await tap('home')
    await tap('parents')
    const facts=await page.locator('.parents-page').innerText()
    assert.ok(facts.includes(mode==='local'?'仅存本机':'当前页面暂存'))
    assert.ok(facts.includes('海边'))
    assert.ok(facts.includes('不能据此判断掌握程度'))
    await capture('journal')
    await tap('close')
    await audit('after initial visit')
    if(mode==='local'){
      await page.reload();await wait()
      const s=await state()
      assert.equal(s.muted,true)
      assert.equal(s.study.track,'cn')
      assert.equal(s.study.total,1)
      const names=await page.evaluate(()=>Object.keys(localStorage).sort())
      assert.deepEqual(names,[...expectedKeys,old].sort())
      await tap('lab');await tap('review:cn');await eat()
      assert.equal((await state()).school.id,'glyph-6')
      await press('Escape');await tap('home')
      await audit('reloaded and revisited')
    }
    await tap('classic')
    assert.equal((await state()).classic,true)
    await tap('school')
    assert.equal((await state()).study.total,1)
    await tap('parents')
    await tap('erase');await tap('parents')
    assert.equal((await state()).study.total,1)
    await tap('erase');await tap('erase:yes')
    assert.equal((await state()).study.total,0)
    await audit('cleared through user confirmation')
    if(mode==='local'){
      const names=await page.evaluate(()=>Object.keys(localStorage).sort())
      assert.deepEqual(names,[SAVE,old].sort())
      await page.reload();await wait()
      const s=await state()
      assert.equal(s.muted,true)
      assert.equal(s.study.total,0)
      assert.equal(s.study.track,'mix')
      await audit('after reset')
    }
    check()
    console.log('Passed storage mode',mode,logs.length)
  }finally{
    await write('audit',{mode,logs,state:await state().catch(()=>null)})
    await close()
  }
}
for(const mode of process.argv.length>3?process.argv.slice(3):['local','denied','full'])await check(mode)

