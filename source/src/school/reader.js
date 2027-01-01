import {src} from '../assets.js'
import {cues} from './voice-index.js'

// The byte ranges are independent, gapless mono recordings. A reader owns a
// single gain bus and a short decoded cache. No speech API or input devices.
export function lengthOf(parts=[]){
  return parts.reduce((n,s)=>n+(cues[s]?.[2]||0)+.118,0)
}
export class Reader{
  constructor(mixer,ledger){
    this.mixer=mixer
    this.ledger=ledger
    this.cache=new Map()
    this.active=[]
    this.parts=[]
    this.ticket=0
    this.pending=null;this.ends=0
    this.bad=false
  }
  get audible(){return this.ledger.value.speak&&!this.mixer.prefs.muted&&this.ledger.value.voice>0}
  get volume(){return this.ledger.value.voice*.0122}
  adjust(){
    if(this.speaking)this.bus.gain.setTargetAtTime(this.volume,this.mixer.now,.03)
  }
  get speaking(){return this.active.length>0}
  // Let the final syllable finish before an automatic page change.
  // A new intentional tap, mute, or pause still acts immediately.
  get tail(){
    const left=this.speaking?this.ends-this.mixer.now:0
    return left>0&&left<=.95?left:0
  }
  async decode(key){
    const rec=cues[key]
    if(!rec)throw Error('Missing cue '+key)
    if(this.cache.has(key)){
      const ready=this.cache.get(key)
      this.cache.delete(key)
      this.cache.set(key,ready)
      return ready
    }
    this.bytes??=fetch(src('voice/guide.bin')).then(r=>{
      if(!r.ok)throw Error('Audio bank unavailable')
      return r.arrayBuffer()
    })
    const [base,len]=rec
    const job=this.bytes.then(bank=>this.mixer.ctx.decodeAudioData(bank.slice(base,base+len)))
    this.cache.set(key,job)
    if(this.cache.size>28)this.cache.delete(this.cache.keys().next().value)
    return job
  }
  duck(on){
    if(this.mixer.narrating!==on){
      this.mixer.narrating=on
      this.mixer.update()
    }
  }
  stop(){
    this.ticket++
    this.parts=[]
    this.pending=null;this.ends=0
    if(this.active.length){
      const group=this.active.splice(0)
      const t=this.mixer.now
      this.bus.gain.setTargetAtTime(0,t,.006)
      for(const node of group){
        node.onended=null
        try{node.stop(t+.04)}catch{}
      }
      const old=this.bus
      setTimeout(()=>old.disconnect(),120)
    }
    this.duck(false)
  }
  async say(parts,force=false,preserve=false,onStart=null){
    if(preserve&&!force&&this.tail&&this.audible&&parts?.length){
      // Only the latest request should survive. Never leave a backlog
      // after several fast touches or an explicit replay.
      this.pending={parts,onStart}
      return true
    }
    this.stop()
    if(!parts?.length||(!force&&!this.audible)||this.mixer.prefs.muted||this.mixer.off)return false
    if(!Object.keys(cues).length)return false
    this.mixer.init()
    const ctx=this.mixer.ctx
    if(!ctx)return false
    const tag=this.ticket
    this.parts=parts.slice()
    try{
      const clips=await Promise.all(parts.map(s=>this.decode(s)))
      if(this.ticket!==tag||this.mixer.off||this.mixer.prefs.muted)return false
      const bus=this.bus=ctx.createGain()
      bus.connect(this.mixer.master)
      bus.gain.value=this.volume
      this.duck(true)
      let t=this.mixer.now+.056
      for(const clip of clips){
        const source=ctx.createBufferSource()
        source.buffer=clip;source.connect(bus)
        source.start(t)
        this.active.push(source)
        t+=clip.duration+.118
        source.onended=()=>{
          source.disconnect()
          if(this.ticket!==tag)return
          this.active=this.active.filter(a=>a!==source)
          if(!this.active.length){
            bus.disconnect()
            this.parts=[]
            const next=this.pending
            this.pending=null
            if(next)this.say(next.parts,false,false,next.onStart)
            else this.duck(false)
          }
        }
      }
      this.ends=t-.118
      onStart?.(this.ends-this.mixer.now)
      return true
    }catch(e){
      if(this.ticket===tag)this.stop()
      if(!this.bad)console.warn('Narration unavailable',e.message)
      this.bad=true
      return false
    }
  }
  state(){
    return {enabled:this.ledger.value.speak,speaking:this.speaking,parts:this.parts,failed:this.bad,cache:this.cache.size}
  }
}
