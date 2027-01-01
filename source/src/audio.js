import {soundtrack,musicTime,repeatFrom,errorTime,keys} from './score.js'
import {cues} from './cues.js'
import {accents} from './school/foley.js'
import {src} from './assets.js'
import {clamp} from './catalog.js'

// All music and recorded sounds are bundled. Short pitch envelopes and filtered
// wake noise layer over a single shared sample bank without a per-event decode.
export class Soundscape{
  constructor(prefs){
    this.prefs=prefs
    this.ctx=null;this.buffers={};this.loops={};this.loading={}
    this.wanted='harbor';this.paused=false;this.rush=false;this.world=false
    this.game=null;this.manual=false;this.brass=false;this.nextCheck=0
    this.growthAt=-1;this.bossAt=-1;this.warnUntil=-1;this.specialAt=-1;this.ventAt=-1
    this.lastBite=-1;this.lastWave=-1;this.off=false;this.unavailable=false;this.isReady=false
  }
  get now(){return this.ctx?.currentTime||0}
  init(){
    if(this.ctx){
      if(this.ctx.state==='suspended'&&!this.off)this.ctx.resume().catch(()=>{})
      return
    }
    try{
      const c=this.ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'})
      const out=this.out=c.createDynamicsCompressor()
      out.threshold.value=-10;out.ratio.value=5;out.attack.value=.004;out.release.value=.22;out.knee.value=8
      out.connect(c.destination)
      this.master=c.createGain();this.master.connect(out)
      this.fx=c.createGain();this.fx.connect(this.master)
      this.music=c.createGain();this.music.connect(this.master)
      this.filter=c.createBiquadFilter();this.filter.type='lowpass';this.filter.Q.value=.45
      this.space=c.createGain()
      this.filter.connect(this.space).connect(this.music)
      this.ambient=c.createGain();this.ambient.connect(this.master)
      const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
      const a=n.getChannelData(0)
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
      this.noise=n
      this.update(true)
      c.resume().catch(()=>{})
      this.load('cues').then(ok=>{
        if(!ok)return
        this.isReady=true
        if(this.now<1.5)this.cue('glint',.17,.96)
      })
      this.load('learning')
      this.load('ambient').then(ok=>{if(ok)this.loop('ambient',1)})
      this.song(this.wanted)
    }catch{this.unavailable=true}
  }
  async load(name){
    if(!this.ctx)return false
    if(this.buffers[name])return true
    if(!this.loading[name]){
      this.loading[name]=(async()=>{
        try{
          const url=src('sound/'+name+(name==='cues'||name==='learning'?'.wav':'.mp3'))
          const data=await (await fetch(url)).arrayBuffer()
          this.buffers[name]=await this.ctx.decodeAudioData(data)
          this.limitTracks()
          return true
        }catch(err){
          this.unavailable=true
          console.warn('Sound could not load',name,err.message)
          return false
        }
      })()
    }
    return this.loading[name]
  }
  limitTracks(){
    // Long stereo tracks decode to tens of MiB. Retain the sounding
    // track and the next request, continuing to share the compressed URL.
    for(const name of keys){
      if(!this.buffers[name]||name===this.wanted||this.loops[name])continue
      delete this.buffers[name]
      delete this.loading[name]
    }
  }
  update(sync=false){
    if(!this.ctx||!this.master)return
    const p=this.prefs
    const set=(param,n,k=.065)=>sync?param.setValueAtTime(n,this.now):param.setTargetAtTime(n,this.now,k)
    set(this.master.gain,p.muted||this.off?0:.89,.026)
    set(this.fx.gain,p.sound/100*.97*(this.narrating?.37:1))
    set(this.ambient.gain,(p.ambient??p.sound)/100*.31*(this.narrating?.4:1))
    set(this.music.gain,p.music/100*(this.brass?.59:this.paused?.26:this.world?.69:.81)*(this.narrating?.27:1),this.narrating?.047:.18)
    set(this.filter.frequency,this.brass?7400:this.paused?730:this.rush?16500:this.world?12300:7200,.19)
  }
  phase(game,pause=false,manual=false){
    const song=soundtrack(game),fever=!!game?.fever,brass=song==='laurel'
    const fresh=game!==this.game
    const reset=fresh||this.paused!==pause||manual!==this.manual
    this.manual=manual;this.game=game
    if(this.world!==!!game||this.paused!==pause||this.rush!==fever||this.brass!==brass){
      this.world=!!game;this.paused=pause;this.rush=fever;this.brass=brass
      this.update()
    }
    if(this.wanted!==song)this.song(song)
    else if(song==='apex'&&fresh&&this.loops.apex){
      this.fade('apex',.12);this.loop('apex',1)
    }
    if(song==='race'&&!pause&&!manual)this.align(reset)
  }
  get latency(){
    if(!this.ctx)return 0
    return clamp((this.ctx.outputLatency||0)+(this.ctx.baseLatency||0),0,.23)
  }
  align(reset){
    const track=this.loops.race,g=this.game,t=this.now
    if(!g||g.done||!track||this.off||!reset&&t<this.nextCheck)return
    this.nextCheck=t+.4
    const offset=musicTime(g,this.latency)
    const drift=errorTime(t-track.start+track.offset,offset)
    // The game pauses without silencing the sea. Rejoin the physical
    // clock on resume, even if paused for more than one entire loop.
    if(Math.abs(drift)>(reset?.04:.089)){
      this.fade('race',.031)
      this.loop('race',1,.041)
    }
  }
  duck(level,duration){
    if(!this.space)return
    const t=this.now,param=this.space.gain
    param.cancelScheduledValues(t)
    param.setTargetAtTime(level,t,.021)
    param.setTargetAtTime(1,t+duration,.148)
  }
  visibility(hidden){
    this.off=hidden
    if(!this.ctx)return
    this.update()
    if(hidden)this.ctx.suspend().catch(()=>{})
    else this.ctx.resume().catch(()=>{})
  }
  async song(name){
    this.wanted=name
    if(!this.ctx||!await this.load(name)||this.wanted!==name)return
    for(const key of Object.keys(this.loops)){
      if(key!=='ambient'&&key!==name)this.fade(key,name==='laurel'?.13:name==='apex'?.32:.264)
    }
    this.loop(name,1,name==='laurel'?.19:name==='apex'?.12:.43)
    this.limitTracks()
  }
  fade(key,duration){
    const {player,gain}=this.loops[key]
    const t=this.now
    gain.gain.setTargetAtTime(.0001,t,duration)
    player.stop(t+6*duration)
    player.onended=()=>{player.disconnect();gain.disconnect()}
    delete this.loops[key]
  }
  loop(name,level,fade=.55){
    if(this.loops[name]||!this.buffers[name])return
    const c=this.ctx,player=c.createBufferSource(),gain=c.createGain()
    const start=this.now
    const offset=name==='race'&&this.game?musicTime(this.game,this.latency):0
    player.buffer=this.buffers[name];player.loop=true
    player.loopStart=repeatFrom[name]||0
    player.connect(gain).connect(name==='ambient'?this.ambient:this.filter)
    gain.gain.value=0;gain.gain.setTargetAtTime(level,start,fade)
    player.start(start,offset)
    this.loops[name]={player,gain,start,offset}
  }
  sound(node,amp,life,pan,start=0,attack=.005,fade=.05){
    const c=this.ctx,t=this.now+start
    const gain=c.createGain()
    const a=gain.gain
    a.setValueAtTime(.0001,t)
    a.linearRampToValueAtTime(amp,t+attack)
    a.setValueAtTime(amp,t+Math.max(attack,life-fade))
    a.exponentialRampToValueAtTime(.0001,t+life)
    node.connect(gain)
    if(Math.abs(pan)>.01&&c.createStereoPanner){
      const stereo=c.createStereoPanner()
      stereo.pan.value=clamp(pan,-1,1)
      gain.connect(stereo).connect(this.fx)
    }else gain.connect(this.fx)
    return t
  }
  cue(key,amp=1,rate=1,pan=0,delay=0,trim=5){
    const bank=Object.hasOwn(accents,key)?'learning':'cues'
    if(!this.buffers[bank]||this.prefs.muted||this.off)return
    const player=this.ctx.createBufferSource()
    if(key==='dash'){
      if(this.now-this.lastWave<.25)amp*=.36
      this.lastWave=this.now
    }
    const [begin,len]=(bank==='learning'?accents:cues)[key],dur=Math.min(len,trim)
    player.buffer=this.buffers[bank];player.playbackRate.value=rate
    const t=this.sound(player,amp,dur/rate,pan,delay,.002,Math.min(.072,dur/rate*.38))
    player.start(t,begin,dur)
  }
  // Short non-musical pitch sweeps give each submerged contact body.
  bubble(hz,end,len,amp,pan=0,delay=0){
    if(!this.ctx||this.off||this.prefs.muted)return
    const osc=this.ctx.createOscillator()
    const time=this.sound(osc,amp,len,pan,delay,.006,len*.86)
    osc.frequency.setValueAtTime(hz,time)
    osc.frequency.exponentialRampToValueAtTime(end,time+len*.74)
    osc.start(time);osc.stop(time+len)
  }
  sweep(a,b,length,amp,pan=0){
    if(!this.ctx||!this.noise||this.prefs.muted||this.off)return
    const c=this.ctx,src=c.createBufferSource(),filter=c.createBiquadFilter()
    src.buffer=this.noise
    filter.type='bandpass';filter.Q.value=1.21
    filter.frequency.setValueAtTime(a,this.now)
    filter.frequency.exponentialRampToValueAtTime(b,this.now+length)
    src.connect(filter)
    const t=this.sound(filter,amp,length,pan,0,.024,length*.7)
    src.start(t,.18*Math.random(),length)
  }
  click(back=false){this.cue(back?'pop':'nip',.43,back?.94:1.32);this.bubble(back?470:582,back?218:826,.084,.055)}
  trophies(row){
    // Each material strike follows its own reveal, left to right.
    row.forEach((lit,i)=>{
      if(!lit)return
      const delay=.172+i*.146
      this.cue('glint',.144+i*.023,.924+.139*i,(i-1)*.33,delay,.387)
      this.cue('pop',.151,1.27+i*.053,(i-1)*.33,delay,.124)
    })
  }
  // One bite can trigger growth, frenzy and the shark approach on the same
  // simulation tick. Keep all three signals but reserve room for the largest.
  prepare(events){
    for(const e of events){
      if(e.type==='grow')this.growthAt=this.now
      if(e.type==='boss')this.bossAt=this.now
      if(e.type==='warn')this.warnUntil=this.now+(e.kind==='boss'?.82:.54)
    }
  }
  event(e,world){
    if(!this.ctx||this.off||this.prefs.muted)return
    const pan=((e.x??world.player.x)/world.width-.5)*1.14
    const beforeAttack=this.now<this.warnUntil
    const crescendo=this.now-this.bossAt<.27?.36:this.now-this.growthAt<.126?.46:1
    const wave=(m=1)=>{
      m*=beforeAttack?.51:world.trial?.765:1
      if(this.now-this.lastWave<.62)m*=.53
      this.sweep(1430,203,.49,.325*m,pan);this.cue('dash',.42*m,1.085,pan)
    }
    switch(e.type){
      case 'eat':{
        const many=this.now-this.lastBite<.059
        const rate=(e.big?.8:1)*(.95+Math.random()*.15)
        this.cue(e.big?'snap':['gulp','nip','pop'][e.combo%3],many?.29:.69,rate,pan)
        if(!many){
          this.bubble(e.big?212:310,e.big?59:94,.115,.16,pan)
          this.bubble(419+Math.min(11,e.combo)*51,950+Math.min(11,e.combo)*83,.081,.053,pan,.041)
          if(e.heal||e.gold||e.special)this.cue('glint',.246,1.21,pan,.031)
        }
        this.lastBite=this.now
        break
      }
      case 'starter':this.bubble(e.n?384:461,e.n?256:929,e.n?.11:.24,.127,0);if(!e.n)this.cue('glint',.25,1.21);break
      case 'relay':this.bubble(436,772,.105,.084,pan);break
      case 'cargo':
        if(e.deposit){
          this.cue('pearl',.33,e.complete?1.04:.92,pan)
          if(e.complete)this.cue('beads',.43,1.1,pan,.051)
        }else{this.cue('pop',.34,1.3+e.n*.09,pan);this.cue('glint',.22,1.77,pan)}
        break
      case 'arrange':
        this.cue('letter',.29,e.complete?1.19:.97,pan*.33,.191)
        break
      case 'tidePair':
        this.cue('turn',.32,e.half?.84:1.08,pan,.045)
        break
      case 'shoalShift':
        this.sweep(e.divide?231:1200,e.divide?1670:283,1.17,.197,pan)
        this.cue('beads',.29,e.divide?.948:1.061,pan*.28,.84)
        break
      case 'performance':{
        const level={pennant:.32,drum:.36,bell:.24,bounce:.48,lantern:.244}[e.sound]
        if(level)this.cue(e.sound,level,e.hit?1.105:1,pan)
        break
      }
      case 'observe':this.cue('letter',.29,.945+e.n*.049,pan);break
      case 'landmark':this.cue('turn',.32,.938,pan);break
      case 'beat':this.bubble(283,527,.137,.112,pan);this.bubble(482,782,.075,.052,pan,.219);break
      case 'lastSeconds':this.cue('pop',.21,e.n===1?.62:.92,0);break
      case 'ignite':this.cue('glint',.33,1.34,pan);break
      case 'scoreTrial':
        this.cue('glint',e.rank?.45:.23,e.by>1?.96:1.33,pan)
        this.bubble(427,868,.19,.087,pan)
        if(e.rank)this.cue('raise',.37,.91+.089*e.rank,0)
        break
      case 'dash':wave(1);this.bubble(266,76,.263,.16,pan);break
      case 'evade':this.cue('glint',.38,1.47,pan);this.sweep(1150,214,.38,.25,pan);break
      case 'crossing':this.sweep(420,1910,.35,.16,pan);this.cue('glint',.34,1.6,pan);break
      case 'returning':this.bubble(234,65,.38,.18,pan);break
      case 'warn':{
        const king=e.kind==='boss'
        this.duck(king?.54:.78,king?.52:.23)
        this.bubble(166,87,.286,.22,pan)
        this.bubble(196,118,.21,.163,pan,.26)
        if(king){
          this.bubble(128,66,.48,.204,pan,.456)
          this.bubble(392,246,.117,.077,pan,.542)
          this.sweep(110,538,.71,.28,pan)
        }
        break
      }
      case 'lunge':this.sweep(204,950,.46,.375,pan);this.cue('dash',.22,.76,pan,0,.66);break
      case 'awaken':this.cue('glint',.42*crescendo,.76,pan);this.sweep(160,1350,1.01,.24*crescendo,pan);break
      case 'special':{
        const weight=(this.now-this.specialAt<.52?.53:1)*(beforeAttack?.76:1)
        this.specialAt=this.now
        this.cue('glint',.42*weight,1.14,pan);this.cue('pop',.35*weight,1.9,pan)
        break
      }
      case 'vent':{
        const weight=this.now-this.ventAt<.15?.48:1
        this.ventAt=this.now
        this.sweep(98,615,1.41,.63*weight,pan);this.cue('dash',.36*weight,.55,pan)
        break
      }
      case 'hit':
        this.duck(.64,.28)
        if(e.shield)this.cue('glint',.4,.68,pan)
        else{this.bubble(190,34,.48,.44);this.cue('snap',.93,.44,pan);this.sweep(750,88,.54,.75)}
        break
      case 'choose':this.sweep(2120,460,.63,.18);this.cue('glint',.231,.793);break
      case 'adapt':this.cue('raise',.32,1.213);this.bubble(560,1130,.25,.086);break
      case 'proc':this.cue('glint',.22,e.points?1.24:1.07,pan);break
      case 'grow':case 'wave':{
        const weight=this.now-this.bossAt<.27?.62:1
        this.cue('raise',.38*weight,1+world.tier*.058);this.sweep(127,1630,.75,.31*weight)
        break
      }
      case 'fever':this.cue('glint',.425*crescendo,.871);this.sweep(155,1430,.81,.267*crescendo,pan);break
      case 'boss':this.sweep(330,65,1.64,.88);this.bubble(97,37,1.39,.31);break
      case 'weak':this.cue('glint',.23,1.24,pan);break
      case 'counter':this.duck(.72,.18);this.cue('snap',.79,.63,pan);this.cue('raise',.24,1.3,pan);break
      case 'end':
        if(e.won){this.cue('raise',.58,.92,0,.33);this.cue('glint',.35,1.15,0,1.13)}
        else{this.sweep(400,74,1.65,.61);this.cue('dash',.31,.48,0,.24)}
        break
    }
  }
}
