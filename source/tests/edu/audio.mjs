// Decode the actual uncompressed byte ranges embedded in the release in a
// disposable browser with its network disabled. Replay the very same visible
// controls a child uses. The recorder taps output only. No microphone input.
import {openGame} from '../browser.mjs'
import {controls} from './navigation.mjs'
import {cues} from '../../src/school/voice-index.js'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const env=await openGame('edu-audio-'+(process.argv[2]||'actual'),{
  seed:null,width:1280,height:720,offline:true,gpu:true,
  init:()=>{
    window.capture={requests:0,mic:0,osSpeech:0,voiceBytes:0}
    if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=()=>{capture.mic++;throw Error('Not allowed')}
    if(window.speechSynthesis)speechSynthesis.speak=()=>{capture.osSpeech++;throw Error('Not allowed')}
    const original=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(...args){
      const o=original.apply(this,args)
      if(args[0]===this.context.destination&&this instanceof DynamicsCompressorNode){
        const stream=this.context.createMediaStreamDestination()
        original.call(this,stream)
        capture.rec=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000})
        capture.blobs=[]
        capture.rec.ondataavailable=e=>capture.blobs.push(e.data)
        capture.rec.start(300)
        capture.start=this.context.currentTime
        capture.out=this
      }
      return o
    }
    const request=fetch
    window.fetch=(url,opts)=>{
      if(!String(url).startsWith('blob:'))capture.requests++
      return request(url,opts)
    }
  }
})
const {page,ctx,press,tick,state,button,write,check,close,folder}=env
const {tap,capture,stepUntil,eat}=controls(env)
const readings=[]
async function record(name){
  const s=await state(),p=await page.evaluate(()=>window.capture.out?.context.currentTime-window.capture.start)
  readings.push({name,t:p,items:s.narration?.parts,speaking:s.narration?.speaking,muted:s.muted})
  assert.equal(s.narration.failed,false)
}
const voice=async(item)=>{
  await page.waitForFunction(item=>{
    const n=JSON.parse(render_game_to_text()).narration
    return n.speaking&&(!item||n.parts.some(p=>p===item))
  },item,{timeout:6500})
  await record(item)
}
async function quiet(){
  await page.waitForFunction(()=>!JSON.parse(render_game_to_text()).narration.speaking,null,{timeout:12400})
}
try{
  await page.evaluate(()=>document.fonts.ready)
  const bank=await readFile('media/voice/guide.bin')
  const hash=createHash('sha256').update(bank).digest('hex')
  const full=await page.evaluate(async table=>{
    const url=TIDE_FILES['voice/guide.bin']
    if(!url)throw Error('Voice not embedded')
    const x=url.slice(url.indexOf(',')+1)
    const b=Uint8Array.fromBase64?Uint8Array.fromBase64(x):Uint8Array.from(atob(x),v=>v.charCodeAt(0))
    const rows=Object.entries(table)
    const hex=buf=>Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('')
    const check=hex(await crypto.subtle.digest('SHA-256',b))
    const offline=new OfflineAudioContext(1,48000,48000)
    let offset=0,min=Infinity,max=0,count=0,error=0,sum=0,minLevel=1,peak=0
    for(const [name,[at,n,seconds]] of rows){
      if(at!==offset||!(n>0))throw Error('Overlap at '+name)
      const audio=await offline.decodeAudioData(b.buffer.slice(at,at+n))
      const delta=Math.abs(audio.duration-seconds)
      if(delta>.15||audio.numberOfChannels!==1)throw Error(name+' '+delta)
      const data=audio.getChannelData(0)
      let active=0,local=0
      for(let i=0;i<data.length;i++){
        if(!Number.isFinite(data[i]))throw Error('NaN '+name)
        local=Math.max(local,Math.abs(data[i]))
        if(Math.abs(data[i])>.0096)active++
      }
      if(active<.025*48000)throw Error('Empty '+name)
      offset+=n;count++;sum+=audio.duration
      minLevel=Math.min(minLevel,local);peak=Math.max(peak,local)
      min=Math.min(min,audio.duration);max=Math.max(max,audio.duration);error=Math.max(error,delta)
    }
    return {count,offset,length:b.byteLength,check,min,max,sum,error,minLevel,peak,policy:document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content}
  },cues)
  assert.equal(full.check,hash)
  assert.equal(full.length,bank.length);assert.equal(full.offset,bank.length)
  assert.equal(full.count,Object.keys(cues).length)
  assert.ok(full.policy.includes("connect-src blob:"))
  await write('verified-all',full)
  console.log('Browser decoded',full)
  await tap('sail')
  await voice('你是橙色的大鱼。')
  await tick(731);await capture('intro')
  await quiet();await record('after intro')
  await eat()
  await tick(250)
  await voice('@hǎi')
  await capture('hǎi')
  await quiet();await press('v');await voice('@hǎi')
  await quiet()
  const wrong=(await state()).school.sites.find(s=>s.label!=='海')
  await tap('buoy:'+wrong.index)
  await stepUntil(s=>s.school.status==='try')
  await voice('这次要找。')
  await tick(514);await quiet()
  await press('h');await voice('@hǎi')
  await quiet()
  await press('v');await voice('@hǎi')
  await press('m');await record('muted')
  assert.equal((await state()).narration.speaking,false)
  assert.equal((await state()).muted,true)
  await tap('repeat-voice');assert.ok(await button('enable-voice').count())
  await tap('no-voice');assert.equal((await state()).muted,true)
  await tap('repeat-voice');await tap('enable-voice');await voice('@hǎi')
  assert.equal((await state()).muted,false)
  await press('Escape');assert.equal((await state()).narration.speaking,false)
  await tap('speak-edu')
  await tap('resume')
  assert.equal((await state()).narration.enabled,false)
  await tap('repeat-voice');await voice('@hǎi')
  await tap('pause');await tap('home');await tap('album')
  await tap('letter:6')
  await voice('@hǎi')
  await quiet()
  await tap('unit:8');await tap('letter:191');await voice('@pí')
  await quiet()
  await tap('close')
  await tap('chart');await tap('treasures');await tap('gem:2');await tap('chat-clue')
  await voice('把六颗珍珠平均分给两只贝壳。每只分几颗？')
  await quiet();await record('case read')
  const data=await page.evaluate(async()=>{
    const x=window.capture
    if(x.rec.state==='recording'){
      const done=new Promise(r=>x.rec.onstop=r)
      x.rec.stop();await done
    }
    const out=await new Blob(x.blobs).arrayBuffer()
    const bytes=new Uint8Array(out)
    let s=''
    for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.slice(i,i+16384))
    return {mic:x.mic,osSpeech:x.osSpeech,contended:x.requests,data:btoa(s)}
  })
  const audio=Buffer.from(data.data,'base64')
  await writeFile(folder+'recorded.webm',audio)
  assert.ok(audio.length>50000)
  assert.equal(data.mic+data.osSpeech+data.contended,0)
  delete data.data
  await write('listening',{readings,requests:data,bytes:audio.length})
  check()
  console.log('Output',audio.length,readings.length,'checkpoints')
}finally{
  await write('last',{readings,state:await state().catch(()=>null)})
  await close()
}
