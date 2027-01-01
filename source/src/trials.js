import {betterRecord,validSplits} from './pace.js'
import {period,beatWindow} from './score.js'
import {clamp,playerLengths,distance,rnd,unlocked} from './catalog.js'

// Fixed physical rules and a separate award table for the six time trials.
// Neither a campaign medal, nor an endless trait, changes their score.
export const trials=[
 {name:'双色接力',en:'Reef relay',unit:'组',duration:45,tier:1,threshold:[3,18,40],specimen:'anthias',
  description:'先吃银鳀，再吃紫霞花鮨。每凑成一组记 1 组，立即恢复冲刺。其他鱼不打断接力。',
  lesson:'跟着金色菱形吃，银鳀和紫霞花鮨交替',
  tactic:'别追落单的小鱼。找两种鱼混游的地方，吃完一组立刻冲向下一条。'},
 {name:'追潮穿环',en:'Slipstream',unit:'环',duration:54,tier:1,threshold:[8,24,50],specimen:'butterfly',
  description:'按箭头方向游过亮环，每穿一环恢复冲刺。远处的细环是下一道门，洋流会跟着路线换向。',
  lesson:'看箭头，从正确的一侧游穿亮环',
  tactic:'水环只认通过时的方向。错过就绕回箭尾一侧，再沿箭头冲刺。'},
 {name:'满载归舱',en:'Pearl courier',unit:'分',duration:66,tier:2,threshold:[5,14,30],specimen:'shell',
  description:'开贝取珠，游到上方的金色收集环交货。一次带回 1、2、3 颗分别记 1、3、6 分。受伤会掉光随身珍珠。',
  lesson:'收集珍珠，送到上方金环。满载交货得 6 分',
  tactic:'珍珠越多，单颗越值钱。看到天敌逼近，可以先带一两颗回去。'},
 {name:'荧潮节拍',en:'Bloom cadence',unit:'分',duration:54,tier:1,threshold:[6,15,28],specimen:'jelly',
  description:'找收缩的光环，触碰蓝色水母得 1 分。两圈重合发出金光时触碰，得 3 分。避开粉色伞盖。',
  lesson:'蓝色可采，等双环重合得 3 分',
  tactic:'采完先游到三只水母之间偏下的位置。等双环靠近，再向水母冲刺。'},
 {name:'穿泉取珠',en:'Thermal diver',unit:'珠',duration:66,tier:2,threshold:[2,5,8],specimen:'marlin',
  description:'靠近热泉一侧，喷发后横向冲刺穿过去。穿越成功时紫珠点亮，2.5 秒内触碰它才得分。',
  lesson:'等热泉喷发，横向冲刺穿过，再取紫珠',
  tactic:'取珠后离开中线，游到追兵身后。下次预警再游回来，留出一个身位横冲。'},
 {name:'诱鲨破标',en:'Shark bait',unit:'分',duration:75,tier:3,threshold:[4,11,17],specimen:'shark',
  description:'共 9 轮。与浮标齐平诱导白鲨，红线锁定后上下躲开。撞破浮标和咬住尾部弱点各得 1 分。',
  lesson:'先与浮标齐平，红线出现再上下躲开',
  tactic:'提前停在浮标同一高度，让红线穿过浮标。即使浮标没破，仍能咬住鱼尾得分。'}
]
export const metals=['未获牌','铜牌','银牌','金牌']
export const trialSeed=level=>(0x5e101f+level*196613)>>>0
export const rankFor=(level,n)=>trials[level].threshold.filter(t=>n>=t).length
export const bestFor=(p,i)=>p.trials?.[i]?.best||0
export const visibleTrial=(p,i)=>Number.isInteger(i)&&i>=0&&i<trials.length&&
  (i<=unlocked(p)||i>0&&rankFor(i-1,bestFor(p,i-1))>0)
export function suggestTrial(p){
  const i=trials.findIndex((_,i)=>visibleTrial(p,i)&&rankFor(i,bestFor(p,i))===0)
  if(i>=0)return i
  const next=trials.findIndex((_,i)=>visibleTrial(p,i)&&rankFor(i,bestFor(p,i))<3)
  return Math.max(0,next)
}
export function fileTrial(p,t){
  const r=p.trials[t.level]
  const old=r.best
  const candidate={best:t.points}
  if(validSplits(t.splits,t.points,t.level))candidate.pace=t.splits.slice()
  if(betterRecord(r,candidate)===candidate){
    r.best=candidate.best
    if(candidate.pace)r.pace=candidate.pace
    else delete r.pace
  }
  r.runs++
  return {record:t.points>old,old,better:rankFor(t.level,old)<t.rank}
}

const schedule=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const hunterOrder=['sprat','anthias']
export const delivery=[0,1,3,6]
const sizeOfLane=h=>Math.min(h.height-2*h.top-66,723)
const lane=(h,q)=>h.height*.5+sizeOfLane(h)*(q-.5)
const inReach=(p,a,r)=>distance(p,a)<r||p.mouth&&distance(p.mouth,a)<r
const closeTo=(p,a)=>inReach(p,a,33+p.len*.116)
const predict=(side)=>side>0?'向右':'向左'

// Course anchors have their own immutable sequence. Fish AI, hit effects
// and extra meals may change the hunt but cannot reshuffle the course.
export class Trial{
  constructor(level){
    this.level=level;this.cfg=trials[level]
    this.splits=[]
    this.points=0;this.index=0;this.cargo=0;this.lastHit=-1
    this.quarry=hunterOrder[0];this.marked=new Set()
    this.target=null;this.ahead=null;this.warning=0;this.armed=0
    this.loom=-1;this.fails=0;this.perfect=0;this.collected=0
    this.crossed=0;this.tail=0;this.buoys=0;this.lastSound=null
    this.cardinal=1;this.saved=0
    const r=rnd(trialSeed(level)^0x7684)
    this.course=schedule(128,i=>({x:r(),y:r(),z:r(),dir:i%2?1:-1}))
  }
  get rank(){return rankFor(this.level,this.points)}
  get next(){return this.cfg.threshold[this.rank]||this.cfg.threshold[2]}
  get progress(){return clamp(this.points/this.next)}
  remaining(h){return Math.max(0,this.cfg.duration-h.clock)}
  start(h){
    h.tier=this.cfg.tier;h.limit=this.cfg.duration
    h.player.len=h.player.visLen=playerLengths[h.tier]
    h.player.immune=2.8
    h.fish=h.fish.filter(f=>!f.mark&&f.key!=='shark')
    for(const f of h.fish)f.gold=false
    h.specialTimer=Infinity
    if(this.level===0){
      h.fish=h.fish.filter(f=>hunterOrder.includes(f.key)||f.len>h.player.len)
      for(let i=0;i<6;i++){
        const a=this.course[i]
        h.spawn(hunterOrder[i%2],h.width*(.13+.74*a.x),lane(h,.12+a.y*.76),a.dir,{age:2})
      }
      this.findPrey(h)
    }else if(this.level===1){
      h.player.x=h.width*.14;h.player.y=lane(h,.37)
      this.showGate(h)
    }else if(this.level===2){
      this.showDock(h)
    }else if(this.level===3){
      h.hazards=[]
      this.bloom(h)
    }else if(this.level===4){
      // Two warm-up crossings. The first angler arrives on the high shelf
      // before joining the hunt, away from the second waiting lane.
      for(const f of h.fish)if(f.key==='angler'){
        f.y=f.py=lane(h,.21)
        f.cool=11.62
      }
      this.showGem(h)
    }else if(this.level===5){
      h.startBoss()
      h.boss.wait=2.95
      this.roundNav=0
      this.showBuoy(h)
    }
  }
  resize(h){
    if(this.level===1){this.showGate(h);this.lastGate=null}
    if(this.level===2)this.showDock(h)
    if(this.level===3)this.bloom(h)
    if(this.level===4){
      this.showGem(h)
      for(const a of h.hazards)if(a.course){a.x=h.width*.5;a.passage=null}
    }
    if(this.level===5)this.showBuoy(h)
  }
  reward(h,by,at,verb){
    if(h.done||h.clock>h.limit+1e-6)return
    const before=this.rank
    this.points+=by
    for(let n=0;n<by;n++)this.splits.push(Math.round(h.clock*1000))
    this.lastHit=h.clock
    h.player.glow=Math.max(h.player.glow,.31)
    h.player.boost=0
    h.emit('scoreTrial',{x:at.x,y:at.y,by,verb,unit:this.cfg.unit,rank:this.rank>before?this.rank:0})
  }
  findPrey(h){
    this.marked.clear()
    const p=h.player
    let n=0
    const choices=[]
    for(const f of h.fish){
      if(f.key!==this.quarry||f.gone||f.x<12||f.x>h.width-12)continue
      const d=distance(f,p)
      choices.push({id:f.id,d})
    }
    choices.sort((a,b)=>a.d-b.d)
    for(const f of choices){this.marked.add(f.id);if(++n>=3)break}
  }
  relay(h,f){
    if(f.key!==this.quarry)return
    this.index++
    this.quarry=hunterOrder[this.index%2]
    if(this.index%2===0)this.reward(h,1,f,'接力')
    else h.emit('relay',{x:f.x,y:f.y})
    this.loom=-1
  }
  gate(h,i){
    const a=this.course[i%128],dir=Math.floor(i/3)%2?-1:1
    const pos=dir>0?i%3:2-i%3
    const x=h.width*.5+Math.min(1124,h.width*.815)*[-.362,.014,.362][pos]
    const y=lane(h,(dir>0?.26:.74)+.174*(a.y-.5)+.028*Math.sin(h.clock*.82+i*2.5))
    return {x,y,dir,r:clamp(h.width*.069,65,92)}
  }
  showGate(h){
    this.target=this.gate(h,this.index)
    this.ahead=this.gate(h,this.index+1)
    const c=h.current
    c.dir=this.target.dir;c.y=this.target.y;c.force=96;c.timer=5
  }
  ring(h){
    const g=this.target,p=h.player
    const before=(p.px-g.x)*g.dir,now=(p.x-g.x)*g.dir
    if(before<=0&&now>0&&Math.abs(p.y-g.y)<g.r){
      this.lastGate={...g,hit:Math.atan2(g.y-p.y,-g.dir*g.r*.52)}
      this.reward(h,1,g,'穿环')
      this.index++
      this.showGate(h)
    }
  }
  showDock(h){
    this.target={x:h.width*.5+Math.sin(h.clock*.44)*Math.min(112,h.width*.19),y:lane(h,.13)+Math.sin(h.clock*.81)*11,r:69}
  }
  dock(h){
    if(this.cargo&&inReach(h.player,this.target,this.target.r)){
      const n=this.cargo
      this.collected+=n;this.cargo=0
      if(n===3)this.perfect++
      this.reward(h,delivery[n],this.target,'交货')
    }
  }
  damage(h){
    // Leave a recovery crossing after a failed approach. Nearby jaws and
    // the vent are still dangerous; only new aimed lunges are delayed.
    if(this.level===4)h.attackTimer=Math.max(h.attackTimer,7.74)
    if(this.cargo){
      this.fails+=this.cargo
      h.emit('drop',{x:h.player.x,y:h.player.y,count:this.cargo})
      this.cargo=0
    }
  }
  bloom(h){
    // Keep a triangular stage on phones and ultrawide monitors alike.
    // The next jelly is announced by a shrinking ring with a bright rim.
    const w=h.width,height=h.height
    if(!h.hazards.length){
      for(let j=0;j<3;j++)h.hazards.push({type:'jelly',id:h.nextId(),phase:1.9*j,beat:-1,rest:0,cool:0})
    }
    const cycle=period
    const idx=Math.floor((h.clock+1e-7)/cycle),phase=h.clock-idx*cycle
    const i=[1,0,1,2,0,2,1,2,0,1][idx%10]
    const sw=Math.min(841,w*.72)
    const targetTime=beatWindow
    for(let j=0;j<3;j++){
      const a=h.hazards[j]
      a.x=w*.5+(j-1)*sw*.418+.039*sw*Math.cos(.71*h.clock+j)
      a.y=lane(h,j===1?.31:.63)+Math.sin(h.clock*.9+j*2.07)*Math.min(55,height*.076)
      const focus=j===i&&a.beat!==idx
      a.open=focus&&phase>.65
      a.sting=!a.open&&a.beat!==idx&&a.rest<h.clock&&(!focus||phase<.39)
      a.tick=cycle-phase;a.available=a.open
      a.pulse=a.open&&phase>1.85
      a.beatPeak=a.open&&Math.abs(phase-targetTime)<.255
      a.focus=focus
      a.r=47
    }
    this.index=idx
    this.target=h.hazards[i]
    this.untilBeat=targetTime-phase
    this.radial=clamp(this.untilBeat/targetTime)
    if(this.lastSound!==idx&&this.untilBeat<=.48&&this.target.focus){
      h.emit('beat',{x:this.target.x,y:this.target.y})
      this.lastSound=idx
    }
  }
  harvest(h,a){
    a.available=false
    h.player.boost=0
    if(this.level===2){
      a.cool=a.tick+.04
      this.cargo++
      h.emit('cargo',{x:a.x,y:a.y,n:this.cargo})
      return
    }
    a.beat=this.index;a.focus=false;a.open=false;a.rest=h.clock+1.18
    if(a.beatPeak)this.perfect++
    this.collected++
    this.reward(h,a.beatPeak?3:1,a,a.beatPeak?'合拍':'荧光')
  }
  showGem(h){
    const a=this.course[this.index%128]
    this.target={x:h.width*.5+this.cardinal*Math.min(314,h.width*.327),y:lane(h,.24+a.y*.52),r:41}
  }
  thermal(h){
    const at=h.clock
    if(at>=1.15+this.index*6.48){
      this.index++
      this.cardinal=h.player.x<h.width*.5?1:-1
      this.showGem(h)
      h.ventCount++
      h.hazards.push({type:'vent',x:h.width*.5,y:h.bottom+20,id:h.nextId(),t:0,warn:2.05,until:3.97,course:true})
      h.emit('warn',{kind:'vent',x:h.width*.5,y:h.bottom})
      this.armed=0
    }
    if(this.armed&&this.armed<at){
      this.fails++;this.armed=0
    }
  }
  ignite(h,dir){
    this.crossed++
    this.armed=h.clock+2.5
    this.cardinal=dir
    this.showGem(h)
    h.emit('ignite',{x:this.target.x,y:this.target.y})
  }
  catchGem(h){
    if(this.armed&&h.clock<=this.armed&&closeTo(h.player,this.target)){
      this.armed=0
      this.reward(h,1,this.target,'取珠')
    }
  }
  showBuoy(h){
    const a=this.course[this.index%128]
    // Offset every buoy from the stationary spawn lane. A player has to
    // guide each attack; an idle start cannot earn a medal by accident.
    const band=this.index%2?.702+.133*a.y:.298-.133*a.y
    this.target={x:h.width*(.47+.06*a.x),y:lane(h,band),r:clamp(h.height*.092,69,88)}
  }
  collideShark(h,b,head){
    if(this.shattered||b.mode!=='charge'||!this.target)return
    if(distance(head,this.target)<this.target.r){
      this.buoys++;this.shattered=true
      this.reward(h,1,this.target,'破标')
    }
  }
  counter(h,point){
    this.tail++;this.reward(h,1,point,'咬尾')
  }
  returnShark(h,b){
    this.index++
    if(this.index>=9){this.complete=true;h.finish(this.rank>0);return}
    this.shattered=false
    this.roundNav=h.navTime
    this.showBuoy(h)
    // Each of the nine attack windows starts at the same course time on
    // every aspect ratio. A quick counter earns more time to set up.
    b.wait=Math.max(.6,2.95+this.index*8.21-h.clock)
  }
  tick(h){
    const remain=Math.ceil(this.remaining(h)-1e-7)
    if(remain<=5&&remain>0&&this.warning!==remain){
      this.warning=remain;h.emit('lastSeconds',{n:remain})
    }
    if(this.level===1)this.showGate(h)
    if(this.level===2)this.showDock(h)
    if(this.level===3)this.bloom(h)
    if(this.level===4)this.thermal(h)
  }
  update(h){
    if(this.level===0){
      if(h.clock>this.loom){
        this.loom=h.clock+.126
        this.findPrey(h)
      }
      if(h.clock>=this.saved){
        this.saved=h.clock+.73
        for(const key of hunterOrder){
          if(h.fish.filter(f=>f.key===key).length<5){
            const laneSide=(h.player.x>h.width*.5)?-1:1
            const a=this.course[(this.index+Math.floor(h.clock*3))%128]
            h.enter(key,{speed:128},laneSide,lane(h,.08+.84*(key==='sprat'?a.y:a.x)))
          }
        }
      }
    }
    if(this.level===1)this.ring(h)
    if(this.level===2)this.dock(h)
    if(this.level===4)this.catchGem(h)
    if(h.clock+1e-7>=h.limit)h.finish(this.rank>0)
  }
  goal(h){
    const a=this.target,b=h.boss
    if(this.level===0)return this.quarry==='sprat'?'先吃银鳀':'再吃紫霞花鮨'
    if(this.level===1){
      const wrong=(h.player.x-a.x)*a.dir>0
      return wrong?(a.dir>0?'先绕回亮环左侧':'先绕回亮环右侧'):predict(a.dir)+'穿过亮环'
    }
    if(this.level===2)return this.cargo===3?'满载！回金环交货':'随身珍珠 '+this.cargo+' / 3'
    if(this.level===3)return !a.focus?'准备下一拍':!a.available?'等水母变蓝':a.beatPeak?'合拍！快触碰':this.untilBeat<0?'蓝色仍可采':'还有 '+this.untilBeat.toFixed(1)+' 秒合拍'
    if(this.level===4){
      if(this.armed)return '取紫珠　'+Math.max(0,this.armed-h.clock).toFixed(1)+' 秒'
      const jet=h.hazards[0]
      if(h.clock-this.lastHit<2.46&&this.lastHit>=0)return '避开追兵，等待下轮'
      if(!jet||jet.rewarded||jet.t>=jet.until-.22)return '靠近中线，准备冲刺'
      return jet.erupt?'横向冲刺穿过热泉':'等喷发，再横冲'
    }
    if(b?.mode==='weak')return '咬住金色弱点'
    if(b?.mode==='windup'||b?.mode==='charge')return '红线锁定，快躲开'
    return b?.mode==='exit'?'准备下一轮':(this.index+1)+' / 9　与浮标齐平'
  }
  state(h){
    const a=this.target
    const target=q=>q?{x:Math.round(q.x),y:Math.round(q.y),r:q.r,dir:q.dir}:undefined
    return {id:this.level+1,name:this.cfg.name,unit:this.cfg.unit,points:this.points,rank:this.rank,
      thresholds:this.cfg.threshold,remain:+this.remaining(h).toFixed(2),goal:this.goal(h),target:target(a),next:target(this.ahead),
      quarry:this.level===0?this.quarry:undefined,marked:[...this.marked],cargo:this.cargo,
      beat:this.untilBeat,active:a?.focus,armed:this.armed?this.armed-h.clock:0,shattered:!!this.shattered,
      perfect:this.perfect,delivered:this.collected,crossings:this.crossed,tail:this.tail,buoys:this.buoys}
  }
}
