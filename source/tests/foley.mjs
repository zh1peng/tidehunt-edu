// Render the very same voice layers as play, free of wall-clock drifts
// from slow PNG writes. Keep score and ambience separate until mastering.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {plan,duration,fps,frames} from './edit-list.mjs'
import {timeline} from './takes.mjs'
import {musicTime} from '../src/score.js'
import {strict as assert} from 'node:assert'

const root='output/'+(process.argv[2]||'film-1')+'/'
await mkdir(root,{recursive:true})
const sound=await build({stdin:{contents:"import {Soundscape} from './src/audio.js';window.Film=Soundscape",resolveDir:process.cwd()},bundle:true,format:'iife',write:false})
const bank=(await readFile('media/sound/cues.wav')).toString('base64')
const all=[],runs={}
function push(t,e){all.push({t,...e})}
for(const {id,start,key,from,count} of plan){
  if(key){
    const log=runs[key]??=timeline(+key[1],key[0]==='t').events
    for(const e of log){
      if(e.tick<from||e.tick>=from+count*2)continue
      push(start+(e.tick-from)/120,{...e,trial:key[0]==='t'})
    }
  }
  if(id==='opening')push(.19,{type:'unlock'})
  if(id==='shoal')push(start-.12,{type:'click'})
  if(id==='focus'){
    push(start,{type:'click'});push(start+119/fps,{type:'shutter'})
  }
  if(id==='adapt')push(start,{type:'choose'})
  if(id==='trials'){push(start,{type:'click'});push(start+63/fps,{type:'click'})}
  if(id==='victory')push(start+2.0,{type:'trophy'})
  if(id==='crown')push(start,{type:'pin'})
  if(id==='return')push(start,{type:'back'})
}
all.sort((a,b)=>a.t-b.t)
const rhythm=plan.find(c=>c.id==='rhythm')
const offsets={rhythm:musicTime({clock:rhythm.from/120,ready:0}),
  boss:all.find(e=>e.type==='boss').t,victory:all.find(e=>e.type==='end').t}
const rate=48000
await writeFile(root+'edit.json',JSON.stringify({rate,frames,duration,fps,plan,offsets,events:all},null,2))
const browser=await chromium.launch({headless:true})
try{
  const page=await browser.newPage()
  await page.addScriptTag({content:sound.outputFiles[0].text})
  const raw=await page.evaluate(async ({bank,all,rate,length})=>{
    let rng=12917
    Math.random=()=>{rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}
    class Foley extends window.Film {get now(){return this.stamp||0}}
    const s=new Foley({muted:false,sound:78})
    const c=s.ctx=new OfflineAudioContext(2,length,rate)
    s.buffers.cues=await c.decodeAudioData(Uint8Array.from(atob(bank),a=>a.charCodeAt(0)).buffer)
    s.noise=c.createBuffer(1,rate*2,rate)
    const a=s.noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
    s.fx=c.createGain()
    s.fx.gain.value=.78*.97*.89
    const compressor=c.createDynamicsCompressor()
    compressor.threshold.value=-10;compressor.ratio.value=5;compressor.attack.value=.004
    compressor.release.value=.22;compressor.knee.value=8
    s.fx.connect(compressor).connect(c.destination)
    for(const e of all){
      s.stamp=e.t
      s.prepare(all.filter(other=>other.t===e.t))
      switch(e.type){
        case 'click':s.click();break
        case 'back':s.click(true);break
        case 'unlock':s.cue('glint',.17,.96);break
        case 'pin':s.cue('raise',.28,1.04);break
        case 'trophy':s.trophies([true,true,true]);break
        case 'shutter':
          s.sweep(1920,338,.096,.32)
          s.cue('nip',.46,1.292)
          s.cue('pop',.275,.773,0,.092)
          break
        default:s.event(e,{width:1280,player:{x:e.fx??640},tier:e.tier,trial:e.trial})
      }
    }
    const buf=await c.startRendering()
    const a0=buf.getChannelData(0),a1=buf.getChannelData(1)
    const pcm=new Int16Array(a0.length*2)
    let peak=0,energy=0
    for(let i=0;i<a0.length;i++){
      peak=Math.max(peak,Math.abs(a0[i]),Math.abs(a1[i]))
      pcm[2*i]=Math.round(32767*a0[i]);pcm[2*i+1]=Math.round(32767*a1[i])
      energy+=a0[i]**2+a1[i]**2
    }
    const u=new Uint8Array(pcm.buffer)
    const chunks=[]
    for(let i=0;i<u.length;i+=32766){
      chunks.push(btoa(String.fromCharCode(...u.subarray(i,i+32766))))
    }
    return {chunks,peak,rms:Math.sqrt(energy/pcm.length)}
  },{bank,all,rate,length:Math.round(rate*duration)})
  assert.ok(raw.peak<1)
  const data=Buffer.from(raw.chunks.join(''),'base64')
  assert.equal(data.length,4*Math.round(rate*duration))
  await writeFile(root+'foley.raw',data)
  console.log(frames+' frames, '+all.length+' sound events',offsets,'fx peak',raw.peak,'rms',raw.rms)
}finally{await browser.close()}
