// This test taps only the Web Audio output mixed by the game.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
export const recordMix=()=>{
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
export async function saveMix({page,folder}){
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
  return {...data,bytes:audio.length}
}
