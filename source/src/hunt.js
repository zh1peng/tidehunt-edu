import { fishes, playerLengths, reefs, rnd, TAU, clamp, damp, distance, mix, trialLimit } from './catalog.js'

import {Evolution,migrationProgress} from './evolution.js'
import {Trial,trialSeed} from './trials.js'
import {setTurn,bankRate,bankHunter,heading,splitSchool,thermalCurrent,bankFromPlume} from './steering.js'

const sq = v => v*v
const sign = (v,d=1)=>v===0?d:Math.sign(v)
export const STEP = 1/120
export const clearBonus=h=>h.player.hp*350+Math.round(Math.max(0,h.limit-h.clock))*15
export const isThreat = (p, f)=>f.len>p.len
export const comboLimit = skin => skin===3?3.1:2.1
export const boostTime = skin => skin===2?1.08:1.55
// The view uses these same radii for its soft outer warning band. A fish
// touching the hard inner band with its flank can also be hurt.
export const ventRadius=p=>38+p.len*.058
export const ventRise=a=>Math.max(0,(a.t-a.warn)*(a.course?a.y*3.5:1250))
export const inJet=(a,p)=>a.erupt&&a.t<a.until-.22&&Math.abs(p.x-a.x)<ventRadius(p)&&p.y>a.y-ventRise(a)
export const jawRadius=f=>f.len*(f.key==='cuda'?.068:.091)*(f.boss?1.38:1)
export const biteRadius=(p,f)=>p.len*.108+jawRadius(f)
export const sprintHunter=key=>key==='cuda'||key==='marlin'||key==='shark'||key==='viper'
export const lungeSpeed=(f,h)=> (sprintHunter(f.key)?634:482)*h.scale*Math.min(1.28,h.heat)
export const lungeDuration=f=>sprintHunter(f.key)?.82:.72

// Ensure every indicated escape route is physically wide enough for the
// largest playable body. When the display is unusually narrow only use one.
export function ventXs(w,player,tier){
  const len=playerLengths[playerLengths.length-1]
  const safety=ventRadius({len}),edge=Math.max(w*.13,len*.37+safety+22)
  const minGap=2*safety+46
  if(2*edge>=w)return [w*.5]
  const x=clamp(player.x+player.vx*.37,edge,w-edge)
  if(tier<2||w-edge*2<minGap)return [x]
  const spacing=Math.min(w-edge*2,Math.max(.35*w,minGap))
  const side=x>w*.5?-1:1
  const other=clamp(x+side*spacing,edge,w-edge)
  return [other-side*spacing,other]
}
import {gate,harvestStage,awaken,rareItem} from './objectives.js'
export {gate,objectives,goalText} from './objectives.js'
// Distance to a swept mouth in the moving target's frame. A pass between two
// simulation ticks must have the same result as direct contact.
export function swept(ax,ay,bx,by,r) {
  const dx=bx-ax,dy=by-ay
  const t=clamp(-(ax*dx+ay*dy)/(dx*dx+dy*dy+.000001))
  return sq(ax+dx*t)+sq(ay+dy*t)<=r*r
}
const edibleKeys=(lvl,len)=>reefs[lvl].food.filter(k=>fishes[k].len<=len)
export function bodyPoint(f,t=.38) {
  const side=heading(f),theta=f.pitch*side
  return {x:f.x+Math.cos(theta)*f.dir*f.len*t*side,y:f.y+Math.sin(theta)*f.len*t*side}
}
function creature(id,key,x,y,dir,phase,scale=1) {
  const {len,speed}=fishes[key]
  return {id,key,x,y,dir,phase,speed,len:len*scale,px:x,py:y,vx:dir*speed,vy:0,pitch:0,
    turn:0,bite:0,spurt:0,mode:'patrol',cool:2.5+phase*.55,wait:0,age:0,gold:false,mark:false}
}
export class Hunt {
  constructor({level=0,endless=false,width=1280,height=720,seed=12345,skin=0,difficulty='normal',trial=false}={}){
    if(trial){endless=false;skin=0;seed=trialSeed(level);difficulty='normal'}
    this.trial=trial?new Trial(level):null
    this.rng=rnd(seed)
    this.seed=seed
    this.width=width;this.height=height
    this.skin=skin
    this.level=level
    this.limit=trialLimit(level,height)
    this.endless=endless
    this.difficulty=difficulty
    this.evo=endless?new Evolution(seed):null
    this.easy=difficulty==='calm'
    this.hard=difficulty==='wild'
    this.scale=this.easy?.8:this.hard?1.17:1
    this.maxHp=this.easy?5:this.hard?2:3
    this.player={...creature(0,'sunfin',width*.39,height*.5,1,0),hp:this.maxHp,immune:2.4,shield:0,
      speed:364,vx:0,visLen:94,dash:0,boost:0,dx:1,dy:0,knock:0,feed:0,blink:0,glow:0}
    this.clock=0;this.spawnId=1;this.wave=1;this.score=0;this.meals=0;this.combo=0
    this.bestCombo=0;this.chain=0;this.fever=0;this.rush=0;this.hits=0;this.bossHits=0;this.special=0
    this.waveClock=0;this.events=[];this.done=null;this.hunger=100;this.boss=null;this.lastCause=''
    this.caught={};this.seen=new Set(['sunfin']);this.dashes=0;this.evades=0;this.crossings=0;this.navTime=0
    this.dashBuffer=0;this.tier=0;this.xp=0;this.growTime=0;this.delay=0
    this.initArea()
    this.trial?.start(this)
  }
  get cfg(){return reefs[this.level]}
  get power(){return this.player.len}
  get top(){return Math.min(96,this.height*.122)}
  get bottom(){return this.height-Math.min(83,this.height*.112)}
  get heat(){return this.endless?Math.min(2.05,1+(this.wave-1)*.135+this.waveClock*.0018):1+this.level*.048}
  get entryXp(){return this.tier?this.cfg.goals[this.tier-1]:0}
  get growthXp(){return Math.max(0,this.xp-this.entryXp)}
  get growthTarget(){return this.tier>=3?0:this.cfg.goals[this.tier]-this.entryXp}
  get progress(){return this.tier>=3?1:this.growthXp/this.growthTarget}
  emit(type,data={}){ this.events.push({type,...data}) }
  pop(){const events=this.events;this.events=[];return events}
  random(lo,hi){return lo+(hi-lo)*this.rng()}
  pick(arr){return arr[Math.floor(this.rng()*arr.length)]}
  nextId(){return this.spawnId++}
  resize(w,h){
    const ax=w/this.width,ay=h/this.height
    const run=this.boss&&this.trial?{...this.boss,buoyY:this.trial.target.y,width:this.width}:null
    for(const f of [this.player,...this.fish,...this.hazards,this.boss].filter(Boolean)){
      f.x*=ax;f.y*=ay;f.px=f.x;f.py=f.y
      if(f.base)f.base*=ay
      if(f.anchor)f.anchor*=ax
      if(f.joinX!=null){f.joinX*=ax;f.joinY*=ay}
      if(f.stop)f.stop*=ax
      if(f.type==='shell')f.y=h-Math.min(83,h*.112)-(f.x>w*.4&&f.x<w*.6?88:65)-Math.max(0,h-820)*.15
      if(f.type==='vent')f.y=h-Math.min(83,h*.112)+20
    }
    if(this.current)this.current.y*=ay
    this.width=w;this.height=h
    this.trial?.resize(this)
    const vents=this.hazards.filter(a=>a.type==='vent')
    if(vents.length&&!this.trial){
      const xs=ventXs(w,{x:vents[0].x,vx:0},vents.length>1?3:1)
      const shifted=xs.some((x,i)=>Math.abs(vents[i].x-x)>5)
      for(let i=0;i<vents.length;i++){
        if(i===xs.length){this.hazards=this.hazards.filter(a=>a!==vents[i]);break}
        vents[i].x=xs[i]
        vents[i].passage=null
        if(shifted){vents[i].t=0;vents[i].erupt=false}
      }
    }
    if(this.boss){
      const b=this.boss
      b.len=this.bossLength()
      if(run){
        // Preserve the locked lane and time to impact. Re-aiming on a resize
        // would allow the shark to cancel a dodge and skip the last buoy.
        const along=(actor,W,half)=>actor.dir>0?half:W-half
        const entrance=(actor,W,windup)=>along(actor,W,-actor.len*.37+36*windup)
        b.y=clamp(this.trial.target.y+run.y-run.buoyY,this.top+47,this.bottom-42)
        if(b.mode==='windup'||b.mode==='charge'){
          b.stop=along(b,w,w-b.len*.46)
          if(b.mode==='windup')b.x=entrance(b,w,b.warningTime-b.wait)
          else{
            const start=entrance(b,w,b.warningTime)
            const progress=clamp((run.x-entrance(run,run.width,run.warningTime))/(run.stop-entrance(run,run.width,run.warningTime)))
            b.x=mix(start,b.stop,progress)
            b.passSpeed=Math.abs(b.stop-start)/1.42
          }
        }
        if(b.mode==='exit')b.x=along(b,w,w+(along(run,run.width,run.x)-run.width)*b.len/run.len)
      }else if(b.mode==='windup'||b.mode==='charge')this.telegraph(b,b.dir)
      if(b.mode==='weak'){
        b.x=b.dir>0?w-b.len*.46:b.len*.46
        b.y=clamp(b.y,this.top+47,this.bottom-42)
      }
    }
  }
  initArea(){
    this.fish=[];this.hazards=[];this.boss=null;this.current=null
    this.evo?.resetWave()
    this.tier=0;this.xp=0;this.player.len=playerLengths[0]
    if(this.wave>1)this.player.visLen=this.player.len
    this.special=0;this.awakeAt=null;this.firstPearl=false;this.shocks=0;this.scalds=0;this.waveClock=0;this.reinforce=0;this.specialTimer=2.6;this.shoal=11
    this.attackTimer=5.5;this.ventTimer=5.6;this.ventCount=0;this.healTimer=12
    const w=this.width,h=this.height,p=this.player,L=this.level
    const basics=edibleKeys(L,this.power)
    for(let i=0;i<4;i++){
      const x=clamp(p.x+104+i*55,36,w-35)
      this.spawn(i<3?'sprat':basics[basics.length-1],x,p.y+[-7,22,-29,-7][i],-1,{age:2,cool:4,learner:true})
    }
    const opening=['grouper','cuda','tuna','angler','marlin','grouper'][L]
    this.spawn(opening,.83*w,.29*h,-1,{age:1.6,cool:6,mark:L===0||L===4})
    this.spawn(L===0?'tang':L===1?'parrot':L===2?'lion':L===3?'tuna':'grouper',w*.16,h*.73,1,{age:1.6,cool:8})
    if(L>=2)this.spawn(L===3?'viper':L===4?'angler':'tang',w*.88,h*.72,-1,{age:1.6,cool:7})
    if(L>=4)this.spawn('shark',w*1.12,h*.48,-1,{cool:6})
    const count=this.desiredCount()
    for(let i=this.fish.length;i<count;i++){
      const key=this.pick(basics)
      for(let t=0;t<60;t++){
        const x=this.random(33,w-33),y=this.random(this.top+20,this.bottom-10)
        if((Math.hypot(p.x-x,p.y-y)>132 && this.fish.every(f=>Math.hypot(f.x-x,(f.y-y)*1.5)>(f.len+fishes[key].len)*.5+23))||t===59){
          this.spawn(key,x,y,this.rng()>.5?1:-1,{age:2})
          break
        }
      }
    }
    if(L===1)this.makeCurrent()
    if(L===2)for(let i=0;i<3;i++){
      const x=(.17+.33*i)*w
      this.hazards.push({type:'shell',x,y:this.bottom-(i===1?88:65)-Math.max(0,h-820)*.15,id:this.nextId(),phase:2.4*i,open:false,cool:0})
    }
    if(L===3)for(let i=0;i<(this.width<860?2:3);i++){
      const base=h*(i%2?.36:.67),anchor=w*(i+.5)/(this.width<860?2:3)
      this.hazards.push({type:'jelly',x:anchor,y:base,base,anchor,id:this.nextId(),phase:1.9*i,open:false,cool:0})
    }

  }
  desiredCount(){
    return Math.round(this.cfg.count*clamp(Math.sqrt(this.width*this.height/921600),.8,1.27))-Math.min(3,this.tier)+(this.endless?Math.min(3,this.wave-1):0)
  }
  spawn(key,x,y,dir,extra={}){
    const f=creature(this.nextId(),key,x,y,dir,this.random(0,TAU),this.random(.957,1.04))
    f.speed*=this.random(.89,1.13)*(f.len>this.power?this.scale:1)
    f.baseSpeed=f.speed
    f.vx=f.speed*dir
    Object.assign(f,extra)
    this.fish.push(f)
    return f
  }
  enter(key,extra={},dir=this.rng()>.5?1:-1,overrideY){
    const p=this.player,w=this.width,len=fishes[key].len
    if(len>p.len&&((dir===1&&p.x<230)||(dir===-1&&p.x>w-230)))dir*=-1
    let y=overrideY??this.random(this.top+30,this.bottom-30)
    for(let i=0;i<10;i++){
      if(!this.fish.some(f=>Math.abs(f.y-y)<(f.len+len)*.18+7 && (dir===1?f.x<w*.17:f.x>w*.83)))break
      if(overrideY!==undefined)break
      y=this.random(this.top+30,this.bottom-30)
    }
    return this.spawn(key,dir===1?-len*.52:w+len*.52,y,dir,extra)
  }
  replenish(dt){
    this.reinforce-=dt;this.specialTimer-=dt;this.shoal-=dt;this.healTimer-=dt
    const L=this.level,p=this.player,ng=this.fish.filter(f=>f.len>p.len).length
    // Wild difficulty at the fissure already has the active thermal front.
    // Keep one path open to the next shoal, especially at 16:9.
    const rift=this.hard&&L===4&&!this.endless
    const limit=this.trial?[1,2,2,1,2,0][L]:Math.min(6,2+Math.floor(L*.52)+(this.hard&&!rift?1:0)+(this.endless?Math.min(3,this.wave):0))
    if(this.boss){
      if(this.reinforce<=0&&this.fish.length<8){this.enter(this.pick(['sprat','butterfly','tang']));this.reinforce=.8}
      return
    }
    if(this.specialTimer<=0){
      if(L===0&&!this.fish.some(f=>f.key==='grouper'))this.enter('grouper',{mark:true})
      if(L===1){
        if(this.fish.filter(f=>f.gold).length<3){
          const dir=this.current.dir
          this.enter(this.rng()>.42?'butterfly':'clown',{gold:true,speed:124},dir,this.current.y+this.random(-42,42))
        }
      }
      if(L===4 && this.fish.filter(f=>f.key==='marlin').length<(this.tier===3?2:1))this.enter('marlin',{mark:true})
      this.specialTimer=L===1?4.7:2.1
    }
    if(this.reinforce<=0){
      const food=this.fish.length-ng
      const must=this.fish.length<this.desiredCount() || food<9
      const threats=this.cfg.danger.filter(k=>fishes[k].len>p.len && (k!=='shark'||!this.fish.some(f=>f.key==='shark')) && (k!=='grouper'||L!==0)&&
        (k!=='marlin'||L!==4||!this.fish.some(f=>f.key==='marlin')))
      if(ng<limit && threats.length && (must || ng===0 || this.waveClock>6&&this.rng()<.075) && (ng===0||this.rng()<.4)){
        const key=this.pick(threats)
        this.enter(key,{mark:L===4&&key==='marlin'})
        this.reinforce=1.6
      }else if(must) {
        const keys=edibleKeys(L,p.len)
        if(this.tier>=2)keys.push(...this.cfg.danger.filter(k=>fishes[k].len<=p.len && fishes[k].len<180))
        if(this.tier>=3&&L>=2)keys.push(L===3||L===4?'angler':'grouper')
        if(rift&&this.tier>=1)keys.push('mackerel','mahi','mahi')
        if(this.endless&&this.wave>=3&&this.tier>=1)keys.push('mackerel','emperor','parrot','mahi')
        const key=this.pick(keys)
        this.enter(key,{gold:this.rng()<.045})
        this.reinforce=this.random(.43,.68)
      }else this.reinforce=.32
    }
    if(this.shoal<=0){
      const dir=this.rng()<.5?-1:1,y=this.random(this.top+72,this.bottom-72)
      const driftFish=this.endless&&this.tier>=1&&((!this.hard&&!this.easy&&L===4)||this.wave>=3)
      const key=driftFish?this.pick(L===3?['mackerel','mackerel','emperor']:['mackerel','mackerel','mahi']):L===3?'lantern':this.pick(['anthias','sprat','sprat'])
      const count=Math.min(7,this.desiredCount()+6-this.fish.length)
      for(let i=0;i<count;i++){
        const f=this.enter(key,{school:this.spawnId-i,speed:132,sway:this.waveClock, gold:L===1&&i===3},dir,y+this.random(-47,47))
        f.x-=dir*i*39
      }
      this.shoal=this.random(14,21)
    }
    if(this.healTimer<=0){
      if(p.hp<this.maxHp && !this.fish.some(f=>f.heal))this.enter('butterfly',{heal:true})
      this.healTimer=this.easy?10:this.hard?24:13
    }
  }
  makeCurrent(){
    const prev=this.current
    this.current={dir:prev?-prev.dir:1,y:this.height*(prev?.dir===1?.67:.34),timer:10.5,force:140}
  }
  flow(y){
    if(!this.current)return 0
    const c=this.current
    return c.dir*c.force*clamp(1-(Math.abs(y-c.y)-30)/58)*clamp(Math.min(c.timer,10.5-c.timer))
  }
  // The extra time from a rare find belongs only to the chain already
  // in progress. It cannot start or stack a new multiplier by itself.
  holdChain(seconds){
    if(!this.combo||!this.chain)return
    this.chain=Math.max(this.chain,Math.min(this.chain+seconds,comboLimit(this.skin)+seconds*.65))
    this.chainMax=Math.max(this.chainMax||comboLimit(this.skin),this.chain)
  }
  // Enter a live column with a dash. The brief grace applies only to this
  // column and never protects against a predator or a second eruption.
  crossVent(a,p){
    const r=ventRadius(p),x=p.x-a.x
    if(a.passage){
      const run=a.passage
      const ahead=x*run.dir
      const out=ahead>=run.radius
      if(out&&a.t-run.time<=.31&&!a.rewarded){
        this.crossings++;this.score+=350
        this.evo?.escape(this)
        this.trial?.ignite(this,run.dir)
        p.boost=Math.min(p.boost,.43)
        p.glow=Math.max(.22,p.glow)
        this.holdChain(1.1)
        this.emit('crossing',{x:p.x,y:p.y,pts:350,dir:run.dir})
        a.rewarded=true
      }
      if(out||a.t-run.time>.31||ahead< -run.radius-2)a.passage=null
      else return
    }
    // A timed gate opens when the warning ends. Accept a clean crossing
    // through its marker immediately, even above the ascending hot front.
    // Only the visible hot water itself is allowed to hurt the swimmer.
    const hot=inJet(a,p)
    if(!hot&&!(a.course&&a.erupt&&a.t<a.until-.22&&Math.abs(x)<r))return
    const dir=Math.sign(p.vx)
    // Score only a complete traversal from outside the actual hot core.
    // A dash begun inside the jet can escape but earns no crossing bonus.
    if(p.dash>0&&Math.abs(p.vx)>408&&p.bx*dir>.42&&(p.px-a.x)*dir<=-r+.0001){
      a.passage={time:a.t,dir,radius:r}
      return
    }
    if(hot)this.damage(a,'热泉喷发')
  }
  nextVent(){
    this.ventCount++
    const xs=ventXs(this.width,this.player,this.tier)
    const pressure=this.easy?1.23:this.hard?1.61:1.38
    for(const x of xs){
      const warn=1.65
      this.hazards.push({type:'vent',id:this.nextId(),x,y:this.bottom+20,t:0,warn,until:warn+pressure+.22})
    }
    this.ventTimer=this.random(7.6,9.18)/this.scale
    this.emit('warn',{kind:'vent',x:xs[0],y:this.bottom})
  }
  hazardsStep(dt){
    if(this.current){
      this.current.timer-=dt
      if(this.current.timer<=0)this.makeCurrent()
    }
    if(this.level===4&&!this.trial){
      this.ventTimer-=dt
      if(this.ventTimer<=0)this.nextVent()
    }
    const p=this.player
    if(this.awakeAt===null&&harvestStage(this)==='rare')awaken(this)
    for(const a of this.hazards){
      if(a.type==='vent'){
        a.t+=dt
        if(a.t>=a.warn&&!a.erupt){
          a.erupt=true;this.emit('vent',{x:a.x,y:a.y})
          this.evo?.seedSupply(this)
        }
        if(a.erupt)this.crossVent(a,p)
        if(a.t>=a.until)a.gone=true
        continue
      }
      const jelly=a.type==='jelly'
      if(jelly&&this.trial){
        if(a.available&&Math.min(distance(p,a),distance(p.mouth,a))<39+p.len*.08)this.trial.harvest(this,a)
        else if(a.sting&&distance(p,a)<32+p.len*.08)this.damage(a,'水母放电')
        continue
      }
      const t=this.waveClock+a.phase
      const stage=harvestStage(this)
      const joined=this.awakeAt!==null
      const since=joined?this.waveClock-this.awakeAt:0
      if(jelly){
        if(joined){
          // A new bloom swims in from the reefs, then circles in synchrony.
          // It cannot sting the player during the transition.
          const k=clamp(since/1.2)
          const u=k*k*(3-2*k)
          const theta=a.orbit+since*.278
          a.x=mix(a.joinX,this.width*(.5+.32*Math.cos(theta)+.024*Math.sin(t*.94)),u)
          a.y=mix(a.joinY,this.height*(.502+.246*Math.sin(theta)+.025*Math.sin(t*1.32)),u)
        }else{
          a.x=a.anchor+Math.cos(t*.69)*this.width*.067
          a.y=a.base+Math.sin(t*.94)*this.height*.135
        }
      }
      a.cool=Math.max(0,a.cool-dt)
      const cycle=jelly?6.5:6.2,on=jelly?2.95:2.4
      const phase=joined?(jelly?Math.max(0,since-.73)+on+.074:since+on-.83):t
      a.tick=cycle-phase%cycle
      a.open=a.tick<cycle-on
      a.sting=jelly&&!a.open&&a.tick<cycle-.46
      a.pulse=jelly&&a.open&&a.tick<.76
      // Closed shells wait on the seafloor. Resting jellyfish keep pulsing
      // but carry no pickup until a new bloom or wave wakes them.
      if(!jelly&&(stage==='wait'||joined&&(!a.rare||a.spent)))a.open=false
      const target=stage==='free'||stage==='gather'||stage==='rare'&&!!a.rare
      a.available=!!(target&&a.open&&!a.cool&&!a.spent&&(!joined||since>(jelly?1.16:.79)))
      if(this.trial){
        if(this.trial.cargo>=3)a.available=false
        if(a.available&&Math.min(distance(p,a),distance(p.mouth,a))<34+p.len*.08)this.trial.harvest(this,a)
        continue
      }
      const d=Math.min(distance(a,p),distance(a,bodyPoint(p)))
      if(a.available&&d<(jelly?39:34)+p.len*.08){
        this.special++
        a.available=false
        a.cool=a.tick+.04
        const rare=!!a.rare
        if(rare){
          a.spent=true
          this.holdChain(jelly?1.4:2.25)
        }
        // First opening runs from .83 s after awakening until the shell
        // closes at the next cycle boundary. A miss can still clear the bay.
        const first=rare&&!jelly&&phase<cycle
        if(first)this.firstPearl=true
        const bonus=first?2500:0
        const value=bonus+(rare?(jelly?850:1250):450)
        const gain=this.endless?0:rare?(jelly?13:23):(jelly?6:10)
        this.score+=value
        p.boost=0
        this.hunger=Math.min(100,this.hunger+9)
        this.emit('special',{x:a.x,y:a.y,key:a.type,n:this.special,score:value,rare,bonus,item:rare?rareItem[this.level]:null,gain})
        if(gain)this.nourish(gain)
      }else if(a.sting&&distance(a,p)<32+p.len*.08){
        this.damage(a,'水母放电')
      }
    }
    this.hazards=this.hazards.filter(a=>!a.gone)
  }
  hurtCheck(f){
    const p=this.player
    if(p.immune>0||f.age<.53||f.bite>.23||f.mode==='windup'||f.bankDelay>0||f.turn>.18)return
    const m=bodyPoint(f,.355)
    const eye=bodyPoint(p,.23)
    const r=biteRadius(p,f)
    if((distance(m,p)<r || distance(m,eye)<r*.95) && m.x>8 && m.x<this.width-8){
      if(this.damage(m,f.boss?'白鲨之王':fishes[f.key].name)){
        f.bite=.36;f.cool=4
        if(!f.boss){f.mode='recover';f.wait=.64;f.vx*=.53;f.vy*=.42}
      }
    }
  }
  damage(a,cause){
    const p=this.player
    if(p.immune>0||this.done)return false
    // Dodge only when the fish would have been bitten. Merely spending
    // a dash near an enemy gives no points, and hazards are not predators.
    if(p.dash>.058 && cause!=='饥饿'){
      if(cause!=='水母放电'&&cause!=='热泉喷发'){
        this.evades++;this.score+=500
        this.evo?.escape(this)
        p.immune=.78;p.glow=.18;p.boost=Math.min(p.boost,.31)
        this.holdChain(1.1)
        this.emit('evade',{x:p.x,y:p.y,pts:500})
      }
      return false
    }
    const shield=p.shield>0
    if(shield)p.shield=0
    else{
      if(this.boss)this.bossHits++
      this.hits++
      if(cause==='热泉喷发')this.scalds++
      if(cause==='水母放电')this.shocks++
      p.hp--
      this.trial?.damage(this)
      this.combo=0;this.chain=0;this.rush=0
    }
    p.immune=shield?1.3:2.38;p.knock=.13
    this.lastCause=cause
    const d=Math.max(1,distance(p,a))
    p.vx=(p.x-a.x)/d*440;p.vy=(p.y-a.y)/d*440
    p.boost=0
    this.emit('hit',{x:p.x,y:p.y,sx:a.x,sy:a.y,shield,cause,hp:p.hp})
    if(p.hp===0)this.finish(false)
    else if(!shield)this.evo?.restore(this)
    return true
  }
  control(input,dt){
    const p=this.player
    p.px=p.x;p.py=p.y;p.beforeMouth=bodyPoint(p)
    for(const k of ['dash','boost','immune','bite','knock','feed','glow'])p[k]=Math.max(0,p[k]-dt)
    if(input.boost)this.dashBuffer=.15
    let dx=input.x||0,dy=input.y||0
    const pointer=input.pointer
    let force=Math.min(1,Math.hypot(dx,dy))
    if(pointer) {
      dx=pointer.x-p.x;dy=pointer.y-p.y
      const d=Math.hypot(dx,dy)
      force=clamp((d-3.5)/(86/(input.sensitivity||1)))
    }
    const l=Math.hypot(dx,dy)||1
    dx/=l;dy/=l
    if(force>.04){
      p.dx=dx;p.dy=dy;this.navTime+=dt
      if(Math.abs(dx)>.105 && (force>.16 || !pointer))setTurn(p,sign(dx,p.dir))
    }
    if(this.dashBuffer>0 && !p.boost&&!p.knock){
      this.dashes++
      p.dash=.199;p.boost=boostTime(this.skin)
      this.evo?.dash()
      this.dashBuffer=0
      p.bx=p.dx;p.by=p.dy
      this.emit('dash',{x:p.x,y:p.y,dx:p.dx,dy:p.dy})
    }
    this.dashBuffer=Math.max(0,this.dashBuffer-dt)
    const max=(p.speed+this.tier*10)*(this.fever>0?1.106:1)
    const accel=force>.01?17.6:22
    let vx=max*dx*force,vy=max*dy*force
    if(p.dash>0){
      // Front-loaded impulse, smooth steering during the tail of a dash.
      const elapsed=1-p.dash/.2
      const control=force*elapsed*.53
      const speed=(1230+this.tier*68)*(1-.48*elapsed*elapsed)
      p.vx=mix(p.bx,dx,control)*speed;p.vy=mix(p.by,dy,control)*speed
    }else{
      const k=p.knock>0?4:accel
      p.vx=damp(p.vx,vx,k,dt);p.vy=damp(p.vy,vy,k,dt)
      if(pointer && force<.36 && !p.knock){
        const limit=Math.max(0,l-2)*8.5
        const speed=Math.hypot(p.vx,p.vy)
        if(speed>limit && speed>0){p.vx*=limit/speed;p.vy*=limit/speed}
      }
    }
    const drift=this.flow(p.y)*(pointer?clamp(l/55):1)
    const mx=p.len*.37,my=p.len*.115
    p.x=clamp(p.x+(p.vx+drift)*dt,mx,this.width-mx)
    p.y=clamp(p.y+p.vy*dt,this.top-17+my,this.bottom+31-my)
    const target=Math.atan2(p.vy,Math.abs(p.vx)+107)
    p.pitch=damp(p.pitch,clamp(target,-1.09,1.09),15,dt)
    p.turn=Math.max(0,p.turn-dt*bankRate(p))
    p.visLen=damp(p.visLen,p.len,6,dt)
    p.phase+=dt*(3.1+Math.min(18,Math.hypot(p.vx,p.vy)*.024))
    p.mouth=bodyPoint(p)
  }
  fishStep(f,dt){
    const p=this.player,w=this.width
    const threat=isThreat(p,f)
    const prevThreat=f.threat
    f.threat=threat
    if(prevThreat&&!threat){f.mode='patrol';f.cool=0;f.bite=0;f.wait=0}
    f.age+=dt;f.cool-=dt;f.wait-=dt
    f.bite=Math.max(0,f.bite-dt);f.turn=Math.max(0,f.turn-bankRate(f)*dt)
    if(f.bankDelay>0)f.bankDelay=Math.max(0,f.bankDelay-dt)
    f.edgeIn=0
    f.px=f.x;f.py=f.y
    const dx=p.x-f.x,dy=p.y-f.y,d=Math.max(1,Math.hypot(dx,dy))
    const speed=threat?f.speed*this.heat:f.speed
    const school=f.school!==undefined
    let vx=f.dir*speed,vy=Math.sin(f.phase*.134+f.age*.79)*speed*.37
    let rate=3.1
    if(!threat){
      const flee=Math.max(0,1-(d-p.len*.28)/(f.gold?184:128))
      const safe=f.learner && this.waveClock<4
      if(f.key==='hatchet')vy+=Math.sin(f.age*2.7+f.id)*63
      if(f.key==='mackerel')vy+=Math.cos(f.age*2.34+f.id)*26
      if(flee>0 && !safe){
        if(f.cool<0 && f.dir*dx>18 && flee>.28){setTurn(f,sign(-dx));f.cool=1.1}
        vx=f.dir*speed*(1+flee*(f.gold?1.32:1.05))
        vy-=dy/d*speed*flee*.93
        rate=6
      }
      if(school){
        const rank=f.id-f.school-1
        const beat=this.waveClock-f.sway-rank*.129
        vy+=Math.cos(beat*1.14)*29+7.11*Math.sin(2.24*beat+rank)
        vx*=1+.109*Math.sin(beat*1.66)
      }
      if(safe){vx*=.52;vy*=.21}
      const suction=this.fever>0?1:p.dash>0?.54:0
      if(suction>0){
        const d2=distance(p.mouth,f)
        const reach=(p.len*.235+93*suction)*(p.dash>0&&this.evo?.jet?1.4:1)
        const gain=clamp(1-d2/reach)
        if(gain>0){vx+=(p.mouth.x-f.x)*gain*13;vy+=(p.mouth.y-f.y)*gain*13;rate=17}
      }
    }else{
      const fast=sprintHunter(f.key)
      // On narrow screens two vents can temporarily divide the field into
      // three small lanes. Do not line up a fresh sprint on the rising front.
      const rising=this.level===4&&this.hazards.some(a=>a.type==='vent'&&
        a.t-a.warn>-(fast?1.04:.89)&&a.t-a.warn<(a.course?1.47:w<900?.91:.44))
      if(f.mode==='patrol' && f.cool<=0 && f.age>1.1 && this.attackTimer<=0 && !rising && d>f.len*.47+85 && d<Math.min(625,w*.6)
          && f.x>f.len*.31 && f.x<w-f.len*.31 && p.immune<.28 && Math.abs(dy)<d*.78){
        f.mode='windup';f.warningTime=f.wait=(fast?.9:.77)/this.scale
        f.aimX=dx/d;f.aimY=dy/d
        setTurn(f,sign(dx,f.dir))
        this.attackTimer=(this.level===0?7.25:this.random(3.3,4.6))/(this.scale*this.heat)
        this.emit('warn',{kind:'fish',x:f.x,y:f.y})
      }
      if(f.mode==='windup'){
        rate=10
        vx=-f.aimX*38;vy=-f.aimY*38
        if(f.wait<=0){
          f.mode='charge';f.wait=lungeDuration(f)
          this.emit('lunge',{x:f.x,y:f.y})
        }
      }else if(f.mode==='charge'){
        rate=22
        const speed=lungeSpeed(f,this)
        vx=f.aimX*speed;vy=f.aimY*speed
        if(f.wait<=0){f.mode='recover';f.wait=.82;f.cool=4.1}
      }else if(f.mode==='recover'){
        vx*=.31;vy*=.25;rate=7
        if(f.wait<0)f.mode='patrol'
      }else if(f.dir*dx>f.len*.44 && d<390 && this.waveClock>2.8){
        vy+=clamp(dy*.47,-.64*speed,.64*speed)
      }
    }
    if(f.mode==='patrol'){
      let steer=splitSchool(this,f,vx,vy,rate)
      if(!threat&&this.level===4&&this.hazards.length)
        steer=thermalCurrent(this,f,steer.vx,steer.vy,steer.rate)
      if(threat&&this.trial&&this.level===4)steer=bankFromPlume(this,f,steer)
      vx=steer.vx;vy=steer.vy;rate=steer.rate
      if(f.mark&&f.age>.87){
        const room=(f.dir<0?f.x:w-f.x)-f.len*.37
        if(room<speed*.56){
          f.edgeIn=clamp(1-room/(speed*.56))
          vx*=1-.44*f.edgeIn*f.edgeIn
        }
      }
    }
    f.vx=damp(f.vx,vx,rate,dt);f.vy=damp(f.vy,vy,rate,dt)
    f.x+=(f.vx+this.flow(f.y)*.47)*dt
    f.y=clamp(f.y+f.vy*dt,this.top+2,this.bottom-5)
    const pitch=f.mode==='windup'?Math.asin(f.aimY):Math.atan2(f.vy,Math.abs(f.vx)+34)
    f.pitch=damp(f.pitch,clamp(pitch,-.98,.98),8,dt)
    f.phase+=dt*(3.2+Math.min(15,Math.hypot(f.vx,f.vy)*3.2/f.len))*(1.+.092*Math.sin(f.id*71.4))
    if(f.x>-f.len*.3 && f.x<w+f.len*.3)this.seen.add(f.key)
    if(f.mark&&f.mode==='patrol' && f.age>1.3 && ((f.x<f.len*.37&&f.dir<0)||(f.x>w-f.len*.37&&f.dir>0))){
      bankHunter(f)
    }
    if(f.age>1 && (f.dir===-1&&f.x< -f.len*.6 || f.dir===1&&f.x>w+f.len*.6))f.gone=true
    if(threat)this.hurtCheck(f)
    else{
      const m=p.mouth,pm=p.beforeMouth
      const r=p.len*.136+f.len*.225+(p.dash>0?10:4)
      const near=distance(f,p)<p.len*.133+f.len*.127
      if(f.x>-5&&f.x<w+5&&(near||swept(pm.x-f.px,pm.y-f.py,m.x-f.x,m.y-f.y,r))){
        this.eat(f)
      }else if(distance(f,m)<r+33)p.bite=Math.max(p.bite,.085)
    }
  }
  eat(f){
    if(this.done||this.evo?.pending||f.gone)return
    f.gone=true
    const p=this.player, xp=fishes[f.key].xp+(f.gold?4:0)
    p.bite=.235;p.feed=.24
    this.caught[f.key]=(this.caught[f.key]||0)+1;this.seen.add(f.key)
    this.meals++;this.combo++
    this.bestCombo=Math.max(this.bestCombo,this.combo)
    this.chain=this.chainMax=Math.max(this.chain,comboLimit(this.skin))
    const streak=Math.min(this.combo-1,9)*.22*(this.skin===3?1.25:1)
    const pts=Math.round((xp*22+12)*(1+streak)*(p.dash>0?(this.skin===2?2:1.5):1)*(this.fever>0?2:1)*(f.gold?1.55:1)/5)*5
    this.score+=pts
    this.hunger=Math.min(100,this.hunger+3.9+xp*.4)
    const special=this.level===0&&f.key==='grouper'||this.level===1&&f.gold||this.level===4&&f.key==='marlin'
    if(special)this.special++
    if(f.heal)p.hp=Math.min(this.maxHp,p.hp+1)
    if(f.gold)p.boost=0
    this.emit('eat',{x:f.x,y:f.y,dir:f.dir,pitch:f.pitch,len:f.len,phase:f.phase,key:f.key,pts,gold:f.gold,heal:f.heal,special,combo:this.combo,dash:p.dash>0,big:f.len>=112})
    this.evo?.eat(this,f)
    if(this.trial&&this.level===0)this.trial.relay(this,f)
    if(this.fever===0){
      this.rush+=1+(f.gold?2:0)+(p.dash>0?.35:0)
      if(this.rush>=10){
        this.rush=0;this.fever=this.skin===0?5.5:3.5
        this.evo?.frenzy(this)
        this.emit('fever',{x:p.x,y:p.y})
      }
    }
    if(!this.trial)this.nourish(xp)
  }
  nourish(xp){
    const p=this.player
    this.xp+=xp
    if(this.tier<3 && this.xp>=this.cfg.goals[this.tier]){
      this.tier++;this.growTime=1.6
      p.len=playerLengths[this.tier];p.glow=.62
      p.immune=Math.max(p.immune,1.16)
      if(this.skin===1)p.shield=1
      if(!this.hard && this.tier===2 && p.hp<this.maxHp){p.hp++;this.emit('heal',{x:p.x,y:p.y})}
      p.boost=0
      this.emit('grow',{x:p.x,y:p.y,tier:this.tier,len:p.len})
      if(this.tier===3){
        if(this.evo)this.evo.peak=this.waveClock
        if(this.level===0||this.level===4)this.specialTimer=0
        if(!this.endless&&this.level===5)this.startBoss()
      }
    }
  }
  startBoss(){
    this.fish=this.fish.filter(f=>!f.gone&&f.len<140).slice(0,8)
    const b=creature(this.nextId(),'shark',-330,this.height*.5,1,0)
    Object.assign(b,{mode:'approach',hp:3,wait:2.15,boss:true,len:this.bossLength(),age:5,repeat:false,entryDir:this.player.x>this.width*.5?1:-1})
    this.boss=b
    const p=this.player
    if(!this.hard && p.hp===1){p.hp++;this.emit('heal',{x:p.x,y:p.y})}
    p.immune=2.1
    this.seen.add('shark')
    this.emit('boss',{x:b.x,y:b.y})
  }
  bossLength(){return clamp(this.width*.52,325,468)}
  telegraph(b,keepDirection){
    const p=this.player,w=this.width
    b.dir=keepDirection||b.entryDir||(b.repeat?-b.dir:(p.x>w*.5?1:-1))
    b.entryDir=0
    b.len=this.bossLength()
    b.x=b.dir===1?-b.len*.37:w+b.len*.37
    b.stop=b.dir===1?w-b.len*.46:b.len*.46
    const top=this.top+47,bot=this.bottom-42
    const target=clamp(this.trial?p.y:p.y+p.vy*.16,top,bot)
    const run=Math.max(Math.abs(b.stop-b.x),80)
    const range=clamp(Math.abs(p.x-b.x),170,run)
    const angle=b.hp===2||b.repeat?(target>this.height*.5?1:-1):0
    b.y=clamp(target-angle*range*.335,top,bot)
    const slope=clamp((target-b.y)/range,(top-b.y)/run,(bot-b.y)/run)
    b.pitch=Math.atan(slope)
    b.aimX=b.dir*Math.cos(b.pitch);b.aimY=Math.sin(b.pitch)
    b.mode='windup'
    b.warningTime=b.wait=(b.repeat?1.08:1.46-(3-b.hp)*.117)/this.scale
    this.emit('warn',{x:b.x,y:b.y,kind:'boss',twice:b.hp===1&&!b.repeat,repeat:b.repeat})
  }
  bossStep(dt){
    const b=this.boss,p=this.player,w=this.width
    b.wait-=dt;b.age+=dt;b.phase+=dt*(b.mode==='charge'?9:3.5)
    b.bite=Math.max(0,b.bite-dt)
    if(b.mode==='approach'){
      if(b.wait<=0)this.telegraph(b)
    }else if(b.mode==='windup'){
      b.x+=b.aimX*dt*36;b.y+=b.aimY*dt*36
      if(b.wait<=0){
        b.mode='charge'
        if(this.trial)b.passSpeed=Math.abs(b.stop-b.x)/(Math.abs(b.aimX)*1.42)
        this.emit('lunge',{x:b.x,y:b.y,boss:true})
      }
    }else if(b.mode==='charge'){
      const progress=dt*(this.trial?b.passSpeed:(790+81*(3-b.hp))*this.scale)
      b.x+=b.aimX*progress;b.y+=b.aimY*progress
      this.trial?.collideShark(this,b,bodyPoint(b,.365))
      this.hurtCheck(b)
      if(this.done)return
      if(b.dir*(b.stop-b.x)<=0){
        if(b.hp===1&&!b.repeat){
          b.mode='exit';b.repeat=true
          this.emit('returning',{x:b.x,y:b.y})
        }else{
          b.x=b.stop;b.mode='weak';b.weakPeriod=b.wait=this.trial?2.48:(3.25-(3-b.hp)*.33)/this.scale
          b.repeat=false
          this.emit('weak',bodyPoint(b,-.315))
        }
      }
    }else if(b.mode==='weak'){
      b.y+=Math.sin(b.phase)*dt*11
      b.pitch=damp(b.pitch,0,3,dt)
      const point=bodyPoint(b,-.315)
      if((distance(p.mouth,point)<66 || distance(p,point)<53)&&(!this.trial||this.navTime>this.trial.roundNav)){
        if(this.trial)this.trial.counter(this,point)
        else b.hp--
        p.bite=.25;this.special++;p.glow=.32
        this.score+=1500;this.player.immune=1.35;this.player.boost=0
        this.emit('counter',{x:point.x,y:point.y,hp:b.hp,score:1500})
        if(b.hp===0){
          p.len=b.len+32;this.caught.shark=1;this.meals++
          this.emit('eat',{...b,pts:3000,combo:++this.combo,big:true,special:true})
          this.bestCombo=Math.max(this.bestCombo,this.combo)
          this.score+=3000
          this.boss=null
          return
        }
        b.mode='exit'
      }else if(b.wait<=0)b.mode='exit'
    }else if(b.mode==='exit'){
      b.x+=b.dir*dt*(this.trial?b.len/.588:b.repeat?940:472)
      if(b.x< -b.len*.54 || b.x>w+b.len*.54){
        b.mode='approach';b.wait=b.repeat?.28:1.06
        this.trial?.returnShark(this,b)
      }
    }
  }
  finish(won){
    if(this.done)return
    if(this.trial){
      const {rank,points}=this.trial
      this.done={won:rank>0,trial:true,points,rank,score:points,clock:this.clock,medals:[false,false,false]}
      this.emit('end',this.done)
      return
    }
    const medals=won?[true,this.clock<=this.limit+1e-7,this.cfg.test(this)]:[false,false,false]
    if(won)this.score+=clearBonus(this)
    this.done={won,medals,score:this.score,clock:this.clock}
    this.emit('end',this.done)
  }
  step(dt,input={}){
    if(this.done||this.evo?.pending)return
    this.clock+=dt;this.waveClock+=dt
    this.attackTimer-=dt
    this.trial?.tick(this)
    this.growTime=Math.max(0,this.growTime-dt)
    this.fever=Math.max(0,this.fever-dt)
    if(this.chain>0){
      this.chain=Math.max(0,this.chain-dt)
      if(!this.chain){this.combo=0;this.rush=0}
    }
    this.control(input,dt)
    this.hazardsStep(dt)
    if(this.done)return
    if(this.boss){
      this.bossStep(dt)
      if(this.done)return
      if(!this.boss&&this.special>=gate[this.level]){
        this.finish(true)
        return
      }
    }
    const population=this.fish
    for(const f of population){
      this.fishStep(f,dt)
      if(this.done)return
      if(this.fish!==population)break
    }
    this.fish=this.fish.filter(f=>!f.gone)
    this.replenish(dt)
    if(this.trial)this.trial.update(this)
    else if(this.endless){
      this.hunger=Math.max(0,this.hunger-dt*(5.5+Math.min(5.4,this.wave*.6))*this.scale*(1-.13*clamp((this.height-820)/640)))
      // No nutrition is awarded for remaining immune. At zero, the fish
      // can still find food before protection expires. Pay once on a real hit.
      if(!this.hunger&&this.damage({x:this.player.x,y:this.player.y+10},'饥饿'))this.hunger=25
      if(this.done)return
      if(this.tier===3&&migrationProgress(this)>=1){
        const restored=this.player.hp<this.maxHp
        this.wave++;this.level=(this.level+1)%reefs.length
        this.player.immune=3;this.player.hp=Math.min(this.player.hp+1,this.maxHp)
        this.score+=2200;this.hunger=100
        this.initArea()
        this.emit('wave',{level:this.level,wave:this.wave,restored})
        if(this.wave===2||this.wave%2===1)this.evo.draw(this,'migration')
      }else this.evo.update(this,dt)
    }else if(this.tier===3 && this.special>=gate[this.level])this.finish(true)
  }
}

