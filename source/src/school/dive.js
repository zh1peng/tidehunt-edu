import {launchLetter} from './term/skiff.js'
import {boatEnd,watchBoat} from './term/stationery.js'
import {tray,proofPort} from './term/strand.js'
import {Hunt,bodyPoint,swept} from '../hunt.js'
import {clamp,damp,distance,fishes,mix} from '../catalog.js'
import {setTurn,bankRate} from '../steering.js'
import {Run} from './cards.js'
import {newShow,playBeats,actorSize,sendLines,frontRow,showFrame} from './term/show.js'
import {launchFleet,formation,approach} from './term/formation.js'
import {pilotReminder,compassStep} from './term/pilot.js'
import {geometry,startTide,shiftTide} from './currents.js'
import {prepare,makeCard} from './program.js'
import {updateTrip} from './term/planner.js'
import {chartBy} from './term/routes.js'
import {landing,goalName,goalLine,takeAlong,guideAlong,returnToLight,harbourPoint,escort,throughGate} from './term/landfall.js'
import {routes} from './topics.js'
import {keepsakes} from './keepsakes.js'
import {oneLeft} from './spoken.js'
import {anchor,shoalOffset,siteRadius,origin,grid,mooring} from './waterway.js'

const food=[
 ['sprat','anthias','fusilier','butterfly','clown','tang'],
 ['clown','butterfly','fusilier','mahi','parrot','mackerel'],
 ['sprat','clown','anthias','fusilier','emperor','tang'],
 ['lantern','hatchet','hatchet','sprat','mackerel','tang'],
 ['clown','lantern','hatchet','sprat','mackerel','tuna'],
 ['sprat','lantern','anthias','butterfly','tang','mahi']
]
const hunts=[
  ['追上巨石斑','个头够大了，吃掉这条大鱼！',['grouper']],
  ['跟上金鳍鱼','点两条金色的鱼，顺着水流游。',['mahi','mahi']],
  ['打开宝贝壳','找两颗闪光的珍珠。',['shell','shell']],
  ['点亮水母','碰一碰两只水母的光。',['jelly','jelly']],
  ['穿过暖流','跟着两条旗鱼，穿过水流。',['marlin','marlin']],
  ['白鲨送星','碰两次白鲨尾巴上的星光。',['star']]
]
const schoolKinds=new Set(['glyph','fish','word','root','school','sort','survey','tone','digits','quota','retrieve','phonics','parcel'])
const objects=new Set(['shell','jelly','weed','fan'])
const lessonFish=['butterfly','clown','anthias','fusilier','sprat']
const fly=(a,dt)=>{a.phase+=dt*(2.83+Math.min(4,Math.abs(a.vx)*.027));a.age+=dt;a.turn=Math.max(0,a.turn-dt*bankRate(a))}
const activeMooring=w=>w.leg==='gift'?w.sites.some(t=>t.hazard&&!t.gone):
  w.leg==='task'&&['sort','survey','school','cast','fleet','proof','path','quota','lamp','shell','census','gate','recipient','spell','digits','ripple','word','operation','numeral','formula','retrieve','phonics'].includes(w.currentStep?.kind)
const pluck=(e)=>({x:e.x,y:e.y})

// This is a separate rule set on the same swimming, turning, eating, frenzy,
// species, effects and camera system. Time never advances an unsolved task.
// No damage / hurry-up / death paths are called from the school ocean.
export class Dive extends Hunt{
  initArea(){
    this.fish=[];this.hazards=[];this.boss=null;this.current=null
    this.shocks=this.scalds=0;this.firstPearl=false
  }
  constructor(config){
    super({...config,level:config.trip.level,endless:false,trial:false,difficulty:'calm'})
    this.school=true
    this.keepsake=keepsakes[config.data.charm]||null
    this.trip={...config.trip}
    this.itinerary=this.trip.term&&chartBy(this.trip.chart)||null
    this.cards=prepare(config.data,this.trip,this.seed)
    this.mission=routes[this.level]
    this.config={...super.cfg,goals:[8,23,43]}
    this.turns=[];this.gathered=0;this.wakes=0;this.hand=0
    this.sites=[];this.queued=[];this.sequence=0;this.revision=0
    this.modeTime=0;this.recent='';this.last='';this.pointer=null
    this.lingering=false;this.leg='free';this.completed=0;this.target=null;this.started=false
    this.total=this.cards.length
    this.summaryLine='';this.lastCue=[]
    this.player.x=this.width*.27;this.player.y=this.height*.54
    this.player.speed=clamp(this.width*.362,327,488)
    this.catchGoal=this.trip.focus||this.trip.review?2:4
    this.huntCount=0;this.meals=0
    this.player.immune=0
    this.intro=!config.data.maps&&!config.data.total
    for(let i=0;i<4;i++){
      const pt=[[.462,.52],[.598,.465],[.697,.54],[.824,.499]][i]
      this.newFood(this.width*pt[0],this.height*pt[1],i,true)
    }
    for(let i=0;i<7;i++)this.newFood(this.width*((i%4)*.236+.088),this.height*(i<4?.31:.748),i)
    this.announce(this.itinerary?['先抓小鱼，长大后去寻宝。',this.itinerary.name+'。',this.total===6?'语文和数学轮流来，一共六个任务。':'按顺序完成四个任务。']:this.trip.spaced&&this.cards.length>1?['先练别的本领，再回来试一试。']:this.trip.term?['期末复习。先看问题，慢慢想。','先抓小鱼，长大后去寻宝。']:this.intro?['你是橙色的大鱼。','点一下小鱼，追上它！']:['快去吃小鱼，长大吧！'])
  }
  get top(){return this.height*.218}
  get bottom(){return this.height*.793}
  get cfg(){return this.config||super.cfg}
  get currentCard(){return this.run?.card}
  get currentStep(){return this.run?.step}
  get allowSelect(){return !this.done&&!this.wait&&!this.delay}
  get hasTargets(){return this.leg!=='free'}
  get isLesson(){return this.leg==='task'}
  get title(){
    if(this.leg==='free')return this.freeMid?'追上发光的小鱼':'吃小鱼，长大'
    if(this.landing)return goalName(this)
    if(this.leg==='gift')return hunts[this.level][0]+(this.catchGoal>1?'　'+this.gathered+' / '+this.catchGoal:'')
    if(this.currentStep?.reverse&&this.run.taken.length)return '从'+this.currentStep.reverse.place+'游回去'
    return this.run?.segment?.title||this.currentStep?.ask||''
  }
  get instruction(){
    if(this.leg==='free')return this.huntCount+' / '+this.catchGoal
    if(this.landing&&this.last!=='finish')return goalLine(this)
    if(this.leg==='gift')return this.last==='finish'?'找到啦！':this.gathered?oneLeft[this.level]:hunts[this.level][1]
    if(this.currentStep?.reverse&&this.run.taken.length)return this.currentStep.reverse.ask+'？'
    return this.run?.segment?.cue||this.currentStep?.cue||''
  }
  announce(parts){
    this.lastCue=parts||[]
    this.respond(parts,true)
  }
  respond(parts,transition=false){
    // Short encouragement is transient. A requested method can be replayed.
    if(parts?.length)this.emit('narrate',{parts,transition})
  }
  get repeatLines(){
    const r=this.run
    if(!r?.show||!r.left.length||r.done||!r.card.term)return this.lastCue
    // Keep the clue. A child who has explicitly asked for help can listen
    // to the method again, without having to request an automatic swim.
    const method=r.guideVoice
    if(!method?.length||method.every(t=>this.lastCue.includes(t)))return this.lastCue
    return [...this.lastCue,...method]
  }
  repeat(){if(this.lastCue.length)this.emit('narrate',{parts:this.repeatLines})}
  // Re-use the classic growth thresholds' animation, with a much shorter
  // curve. Final size also requires hauling the current expedition's lanterns.
  nourish(amount){
    const max=this.leg==='gift'||this.completed>=this.total?Number.MAX_VALUE:
      this.completed>=Math.min(2,this.total)?42:this.completed>=1?22:11
    super.nourish(Math.min(amount,Math.max(0,max-this.xp)))
  }
  startBoss(){} // The last gift has a gentle, repeatable tail-star encounter.
  newFood(x,y,i,first=false){
    const kinds=food[this.level].filter(k=>fishes[k].len<=this.player.len*.94)
    const key=first?['butterfly','clown','anthias','fusilier'][i]:this.pick(kinds)
    const a=this.spawn(key,x,y,first?-1:this.rng()<.5?1:-1,{ambient:true,opening:first,base:y,homeX:x,age:3})
    a.len=Math.min(a.len*(first?1.12:1),this.player.len*.87)
    a.speed=first?19+3*i:this.random(44,78)
    a.vx=a.speed*a.dir;a.vy=0
    a.light=first||this.freeMid
    return a
  }
  resize(w,h){
    const kx=w/this.width,ky=h/this.height
    // The compass is a square in two different aspect ratios. Scaling it
    // by the entire viewport would put the fish on a different map point.
    const originBefore=this.compassMode&&grid(this,0,0)
    const spacing=originBefore&&grid(this,1,0).x-originBefore.x
    const gx=originBefore&&(this.player.x-originBefore.x)/spacing
    const gy=originBefore&&(this.player.y-originBefore.y)/spacing
    if(this.pointer){this.pointer.x*=kx;this.pointer.y*=ky}
    for(const f of this.fish)if(f.homeX!=null)f.homeX*=kx
    const boss=this.boss
    this.boss=null
    super.resize(w,h)
    this.boss=boss
    if(originBefore){
      const p=this.player,at=grid(this,gx,gy)
      p.x=p.px=clamp(at.x,p.len*.4,w-p.len*.4)
      p.y=p.py=clamp(at.y,this.top+20,this.bottom-20)
      p.mouth=bodyPoint(p)
    }
    if(this.tide)this.tide.frame=geometry(this)
    this.player.speed=clamp(w*.362,327,488)
    this.align(0)
    this.revision++
  }
  stop(){
    if(this.queued.length||this.target)this.revision++
    this.queued.length=0
    this.target=null;this.pointer=null;this.arm=0;this.dragging=false
    this.auto=false
  }
  clearBoard(){
    this.numberEntry='';this.recountAt=null;this.performance=null;this.carried=null;this.byKey=false;this.lastGift=null;this.harvestedAt=null;this.pickedAt=null;this.postedAt=null;this.mailFlight=null
    this.fish=this.fish.filter(f=>f.ambient&&!f.gone)
    this.hazards=[];this.boss=null;this.current=null;this.tide=null
    this.sites=[]
    this.stop();this.tapeMark=null;this.lampChoice=null;this.notice='';this.last='';this.summaryLine=''
    this.delay=0;this.wait=0;this.lingering=false;this.modeTime=0;this.lastSite=null
    this.sequence++;this.revision++
    this.park=null;this.parkCooldown=0;this.actorHeader=0;this.proofTop=0;this.shopHead=0;this.tightSea=false;this.faceFloor=0;this.proofGlints=[]
    this.lock=0;this.returningToFlag=false;this.gridHeld=false
  }
  replan(data){updateTrip(this,data,makeCard)}
  openCard(){
    this.run=new Run(this.cards[this.completed])
    this.leg='task'
    this.populate()
  }
  populate(){
    const carried=this.currentStep.flow&&this.run.part?this.tide?.flock:null
    const recast=(this.currentStep.kind==='census'||this.currentStep.cast)&&this.run.part===1?this.sites:null
    this.clearBoard()
    const {kind,picks,voice,useExpression}=this.currentStep
    if(useExpression!=null&&this.run.expressions[useExpression]){
      this.currentStep.cue=this.run.expressions[useExpression].join(' ')+' ＝ ？'
    }
    if(recast)for(const t of recast)t.pick=picks[t.i]
    for(const a of this.fish){a.light=false;a.opening=false;a.gold=false}
    this.sites=recast||picks.map((p,i)=>this.makeSite(kind,p,i,picks.length))
    if(this.currentStep.flow)this.tide=startTide(this,carried)
    if(recast){
      // The new grouping uses the same physical individuals and headings.
      // Retain their meshes and IDs, including the ones already observed.
      for(const t of recast){this.fish.push(...t.flock);t.dodge=0}
    }
    this.align(0)
    this.returningToFlag=['compass','seamap','ruler','line'].includes(kind)
    if(this.returningToFlag){this.player.dash=0;this.dashBuffer=0}
    this.announce(this.currentCard.scheduled&&!this.run.part?[this.currentCard.returning?'换个例子，再试一次。':'用这道新题，再练一次。',...voice]:voice)
  }
  swimBreak(){
    this.clearBoard()
    this.run=null
    this.leg='free';this.freeMid=true
    this.huntCount=0;this.catchGoal=this.trip.challenge?6:4
    for(const f of this.fish){f.light=true;f.gold=this.level===1}
    this.reinforce(true)
    if(this.level===1)this.makeCurrent()
    this.announce(['再吃几条小鱼吧！'])
  }
  bigCatch(){
    this.clearBoard();this.run=null
    this.leg='gift'
    while(this.tier<3)this.nourish(this.growthTarget+1)
    this.gathered=0
    this.fish=this.fish.slice(0,4)
    for(const a of this.fish){a.light=false;a.opening=false;a.gold=false}
    const cast=hunts[this.level][2]
    this.catchGoal=this.level===5?2:cast.length
    if(this.level===1)this.makeCurrent()
    if(this.level===4){
      for(let i=0;i<2;i++)this.hazards.push({type:'vent',id:this.nextId(),x:this.width*(.32+i*.35),y:this.bottom+49,t:i*.69,warn:1.1,until:2.63})
    }
    if(this.level===5){
      super.startBoss()
      Object.assign(this.boss,{mode:'weak',dir:1,hp:2,weakPeriod:2.4,wait:2,entryDir:0,pitch:0})
    }
    this.sites=cast.map((k,i)=>this.makeSite(k==='shell'?'findShell':'hunt',{id:i,art:k,label:''},i,cast.length,true))
    this.align(0)
    this.announce([hunts[this.level][1]])
    this.emit('awaken',{...pluck(this.sites[0]),key:cast[0]})
  }
  makeSite(kind,pick,i,n,final=false){
    const t={i,kind,pick,n,flock:[],gone:false,offset:this.random(0,6.28),dodge:0,final}
    const key=pick.art||pick.key
    t.carrier=kind==='numeral'||kind==='formula'&&pick.role==='value'
    if(key==='star')t.boss=true
    else if(kind==='shell'||key==='shell'||key==='jelly'){
      const h={type:key==='jelly'?'jelly':'shell',x:0,y:0,id:this.nextId(),available:kind!=='shell',open:true,phase:1.5*i,tick:0,rare:final,size:final?141:115}
      t.hazard=h;this.hazards.push(h)
    }else if(key&&objects.has(key)){
      t.decoration=key
    }else if(t.carrier||schoolKinds.has(kind)||key&&fishes[key]){
      const count=pick.count||1
      for(let j=0;j<count;j++){
        const species=key||lessonFish[(i+this.sequence)%lessonFish.length]
        const f=this.spawn(species,0,0,pick.heading||(i%2?1:-1),{tagged:true,site:i,age:2,mark:true,gold:final&&this.level===1})
        f.len=final?Math.min(f.len,this.power*.91):count>1?shoalOffset(this,t,count,j).len:kind==='path'||kind==='sort'||kind==='census'||kind==='quota'?Math.min(this.power*.88,109):Math.min(this.power*.8,86)
        if(t.carrier){
          f.len=Math.min(this.width*.088,this.height*.125,109)
          f.dir=kind==='numeral'&&i>=5?1:-1
          f.courier=true
        }
        f.speed=22;f.vx=f.dir*22
        f.ownLength=f.len
        t.flock.push(f)
      }
      t.prey=t.flock[0]
    }
    return t
  }
  align(dt){
    const time=this.modeTime,run=this.run
    shiftTide(this,dt,fly)
    escort(this,dt,fly)
    if(this.boss){
      const b=this.boss
      b.len=this.bossLength()
      b.x=this.width*(.5+.124*Math.sin(time*.77))
      b.y=this.height*(.511+.131*Math.sin(time*.85+.74))
      b.phase+=dt*3.46
      b.wait=1.1+Math.sin(time*1.31)*.72
      b.pitch=.058*Math.sin(time*1.72)
    }
    for(const t of this.sites){
      if(t.gone)continue
      t.dodge=Math.max(0,t.dodge-dt)
      if(t.kind==='haven'){Object.assign(t,harbourPoint(this,t));continue}
      const pos=anchor(this,t.kind,t.pick,t.n,t.i)
      t.hidden=!!pos.hidden||t.kind==='compass'&&!!run?.done
      let {x,y}=pos
      if(t.boss)({x,y}=bodyPoint(this.boss,-.315))
      else if(t.final){
        if(!t.hazard){
          const size=t.prey.len
          const amp=Math.max(0,Math.min(t.n===1?.24:.13,.22-size/this.width*.42))
          x=this.width*((t.n===1?.56:.287+.426*t.i)+amp*Math.sin(time*(.74+.13*t.i)+t.offset))
          y=this.height*(.52+.157*Math.sin(.94*time+.7+3*t.i))
          const face=Math.cos(time*(.74+.13*t.i)+t.offset)
          if(Math.abs(face)>.3)setTurn(t.prey,Math.sign(face))
        }else if(t.hazard.type==='jelly'){
          y=this.height*(.53+.113*Math.sin(time*.8+t.offset))
          x+=this.width*.047*Math.sin(time*.67+t.offset)
        }
      }else if(t.carrier){
        x+=this.width*.004*Math.sin(time*.84+t.offset)
        y+=this.height*.002*Math.sin(time+t.offset)
      }else if(t.kind==='parcel'){
        x+=this.width*.006*Math.sin(time+t.offset)
        y+=this.height*.006*Math.sin(time+t.offset)
      }else if(t.kind==='cast'){
        y+=this.height*.003*Math.sin(time*.83+t.offset)
        y-=Math.sin(t.dodge*5.2)*9
      }else if(t.flock.length&&t.kind!=='seamap'&&t.kind!=='fleet'&&run?.step?.mail!=='format'){
        // Slow breathing room. All tags are readable indefinitely, without
        // the player having to keep up with a moving timer.
        const scale=this.trip.challenge?1:.58
        x+=this.width*.022*Math.sin(time*.84+t.offset)*scale
        y+=this.height*.019*Math.sin(time+t.offset)*scale
        y-=Math.sin(t.dodge*5.2)*11
      }
      // Keep the speech panel clear even at the highest phase of
      // a swimming stroke. This moves the mesh, DOM target and bite
      // point together, never just the rendered letters.
      if(this.mailFlight?.site===t){
        const dst=boatEnd(this),age=clamp((this.clock-this.mailFlight.at)/1.05)
        const k=age*age*(3-2*age)
        x=mix(this.mailFlight.x*this.width,dst.x,k)+.012*this.width*Math.sin(time*1.31)*k
        y=mix(this.mailFlight.y*this.height,dst.y,k)+.009*this.height*Math.cos(time*1.84)*k
      }else if(this.faceFloor)y=Math.max(y,this.height*this.faceFloor)
      t.x=x;t.y=y
      if(t.hazard){
        const a=t.hazard
        a.x=x;a.y=y
        if(t.kind==='seamap')a.size=Math.min(this.width*.15,this.height*.105,97)
        if(t.kind==='proof'){
          const slot=tray(this,t.pick)
          // A decorative pearl in the shell would change the answer.
          a.size=Math.min(slot.width*.86,slot.height*1.03)
          a.delivered=0;a.shelf=true
          a.available=run.taken.includes(t.i)
        }
        if(t.kind==='recipient')a.size=Math.min(this.width*.194,this.height*.16,133)
        if(t.kind==='shell'){
          a.size=Math.min(148,this.width*(t.n===4?.196:.223),this.height*.205)
          a.delivered=run.count(t.i)*run.step.carry
          a.available=a.delivered>0
        }
      }
      for(let j=0;j<t.flock.length;j++){
        const a=t.flock[j],row=t.flock.length
        const d=t.kind==='fleet'?formation(this,t,row,j):row===1?{x:0,y:0}:shoalOffset(this,t,row,j)
        if(t.kind==='cast'){
          a.len=actorSize(this,t.i)
        }
        if(this.mailFlight?.site===t){
          a.len=Math.min(this.width*.265,this.height*.227,226)
          a.dir=-1
        }
        if(t.kind==='seamap')a.len=Math.min(this.width*.186,this.height*.128,129)
        if(t.kind==='parcel')a.len=Math.min(this.width*.128,this.height*.113,104)
        if(t.carrier){
          const portrait=this.width/this.height<.91
          const shop=t.kind==='formula'&&this.currentStep.shop!=null
          a.len=shop?Math.min(this.width*.186,this.height*.155,167):Math.min(this.width*.09,this.height*.137,109)
          if(portrait){
            d.x=a.len*.36*Math.cos(time*.6+t.offset)
            d.y=this.height*.055+a.len*.028*Math.sin(time*1.2+t.offset)
          }else{
            d.x=-a.dir*Math.min(this.width*(shop?.122:.074),a.len*.487+this.height*.046)
            d.y=Math.sin(t.offset+time*1.52)*a.len*.062
          }
        }
        a.px=a.x;a.py=a.y;a.x=x+d.x;a.y=y+d.y
        if(row>1)a.len=d.len
        a.pitch=(t.final?.14:.054)*Math.sin(a.phase*.67+t.offset)
        if(t.kind==='cast')a.pitch+=.125*(showFrame(this,t.i)?.power||0)
        fly(a,dt)
      }
    }
    for(const h of this.hazards)if(h.type==='vent'){
      h.t=(h.t+dt)%h.until
      h.erupt=h.t>=h.warn
    }
  }
  advance(){
    if(this.last==='land'){returnToLight(this);return}
    if(this.last==='finish'){this.finishLesson();return}
    if(this.leg==='free'){this.openCard();return}
    if(this.leg==='task'&&this.run.done){
      if(this.completed===this.total){this.bigCatch();return}
      if(this.completed===2&&!this.freeMid&&this.total>3&&!this.trip.review){this.swimBreak();return}
      this.openCard()
    }else if(this.run?.next())this.populate()
  }
  finishLesson(){
    if(this.done)return
    this.done={won:true,education:true,medals:[true,true,true],clock:this.clock,score:this.score,
      meals:this.meals,stops:this.completed,treasure:this.mission.treasure,turns:this.turns.slice()}
    this.emit('end',this.done)
  }
  // Aim at an actual swimming fish, socket, compass point or graduation. A
  // click only steers. Contact is resolved during fixed-rate physics ticks.
  get pilotMode(){return this.currentStep?.kind==='seamap'}
  get compassMode(){return this.currentStep?.kind==='compass'}
  get flag(){
    if(this.compassMode){
      const {x,y}=origin(this.run.taken)
      return grid(this,x,y)
    }
    const step=this.currentStep
    if(this.pilotMode){
      const t=this.sites[this.run.taken.at(-1)??step.start]
      return t&&{x:t.x,y:t.y}
    }
    if(step?.kind==='line'){
      if(this.width/this.height<1.12)return {x:this.width*.775,y:this.height*.572}
      return {x:this.width*.47,y:this.height*.731}
    }
    if(step?.draw)return {x:this.width*.50,y:this.height*.742}
    const startSite=this.sites[step?.start]
    return startSite?{x:startSite.x,y:this.height*.742}:null
  }
  get mapSide(){
    const point=this.flag
    // Keep the learner's fish in open water beside the current station.
    // Parking in the centre hides a small fish underneath a grown hunter.
    const spacing=this.sites[1].x-this.sites[0].x
    const offset=Math.min(spacing*.492,this.player.len*.55+this.height*.044)
    return {x:point.x+(point.x>this.width*.6?-1:1)*offset,
      y:point.y-Math.min(this.height*.060,this.player.len*.61)}
  }
  mapReminder(){
    if(this.pilotMode&&!this.wait&&!this.target){
      this.notice='从小旗出发，横着或竖着游一格。'
      this.last='mapHint';this.revision++
      if(this.clock-(this.mapTime??-5)>1.6){
        this.respond([pilotReminder]);this.mapTime=this.clock
      }
      return
    }
    if(!this.compassMode||this.wait||this.target)return
    this.notice='点小旗旁的光圈，选方向。'
    this.last='mapHint';this.revision++
    if(this.clock-(this.mapTime??-5)>1.6){
      this.respond(['从小旗出发，点一点旁边的光圈。'])
      this.mapTime=this.clock
    }
    this.emit('mapPulse')
  }
  steerGrid(x,y){
    // One physical key press = one adjacent point on the map. A held
    // direction must never submit the following move or count as a retry.
    if(!(this.compassMode||this.pilotMode)||this.gridHeld||!x&&!y||this.wait)return
    this.gridHeld=true
    const id=Math.abs(x)>Math.abs(y)?x>0?1:3:y>0?2:0
    if(this.pilotMode){
      const next=compassStep(this.run.segment.start,id)
      if(next<0)this.mapReminder()
      else this.select(next)
      return
    }
    if(this.sites[id]?.hidden){this.notice='这里到边了，看看小旗旁的光圈。';this.revision++;return}
    this.select(id)
  }
  get independentTargets(){
    const s=this.currentStep
    return !!s&&!s.order&&s.required.length>1&&['root','sort','school','census'].includes(s.kind)
  }
  get pending(){
    return this.target&&!this.target.ambient?[this.target.i,...this.queued]:this.queued
  }
  availableAt(id){
    const reserved=this.pending.filter(k=>k===id).length
    return this.run.left.filter(k=>k===id).length-reserved
  }
  undo(){
    if(this.numberEntry){this.numberEntry='';this.notice='';this.revision++;return true}
    const r=this.run
    if(!this.wait&&!this.done&&this.tapeMark!=null){
      this.tapeMark=null;this.last='step';this.notice='直接点终点的刻度。'
      this.respond([this.notice])
      this.revision++;return true
    }
    if(this.wait||this.done||!(r?.step.recipes||r?.step.board))return false
    if(this.queued.length)this.queued.pop()
    else if(this.target)this.stop()
    else if(!r.undo())return false
    if(r.step.board)this.proofGlints=[]
    if(r.step.cast){this.lastGift=null;sendLines(this,true)}
    this.notice='';this.last='';this.revision++
    return true
  }
  select(id,dispatch=false){
    if(!dispatch)this.numberEntry=''
    const t=this.sites[id]
    // Deliberate flag tap opens a measuring preview. A child may
    // point at every tick. Only a second tap on the chosen endpoint
    // sends the fish to the mark, with no answer check until contact.
    if(this.currentStep?.repair&&t&&!this.wait&&!this.done&&!dispatch){
      const start=this.currentStep.start
      if(id===start){
        this.stop()
        this.tapeMark=this.tapeMark===start?null:start
        this.last='step'
        this.notice=this.tapeMark==null?'直接点终点的刻度。':'可以一格一格点。再点一次确定。'
        this.respond([this.notice])
        this.revision++
        return true
      }
      if(this.tapeMark!=null&&this.tapeMark!==id){
        this.tapeMark=id
        this.last='step';this.notice='再点一次 '+id+' 确定。也可以改选。'
        this.revision++
        return true
      }
      if(this.tapeMark===id)this.tapeMark=null
    }
    if(t?.kind==='ruler'&&!this.currentStep?.draw&&id===this.currentStep?.start&&!this.wait){
      this.notice=this.currentStep.west?'对，从这里向左数格子。':'对，从这里向右数格子。';this.last='step';this.revision++;return true
    }
    if(t?.kind==='shell'&&!this.wait&&!this.run?.usable(id)){
      this.last='step';this.notice='这只已经够了，给别的贝壳吧。'
      this.revision++
      return false
    }
    if(this.done||this.wait||!t||t.gone||t.hidden||this.run&&!this.run.usable(id))return false
    if(t.kind==='seamap'){
      // This clue is for one leg only. Never score taps meant for the
      // current clue against an instruction which has not appeared yet.
      if(this.delay||this.target)return false
      if(id===this.run.segment?.start){this.repeat();return true}
      this.returningToFlag=false
    }
    if(!dispatch&&this.run?.step.board){
      const busy=this.pending,send=this.run.step.board.send
      if(busy.includes(id)||busy.includes(send))return false
      // A child can signal all four groups and the seal in one sweep.
      // The seal is processed after all the physical destinations.
      if(this.delay||this.target||busy.length){
        this.queued.push(id)
        this.notice='';this.last=''
        this.revision++;return true
      }
    }
    if(!dispatch&&this.run?.step.recipes){
      const count=this.run.taken.length+this.pending.length
      if(this.pending.length>=this.run.left.length)return false
      if((this.run.step.cast||this.run.step.mail)&&this.pending.includes(id))return false
      if(this.run.step.retell&&(this.pending.includes(id)||this.run.taken.includes(id))){
        this.notice='这块已经选过了，想换就点撤回。'
        this.last='step';this.revision++
        return false
      }
      if(t.kind==='formula'&&(t.pick.role==='op')!==(count%2===1)){
        this.last='step'
        this.notice=count%2===1?'这一步要选运算符号。':'这一步要选一个数。'
        this.revision++
        if((this.roleAt??-2)<this.clock-.8){this.respond([this.notice]);this.roleAt=this.clock}
        return false
      }
    }
    // A rapid sweep across two different final targets is intentional.
    // Keep both taps. A double tap on the same object never counts twice.
    if(t.final&&this.target){
      if(this.pending.includes(id)||this.pending.length>=this.catchGoal-this.gathered)return false
      this.queued.push(id);this.revision++;return true
    }
    if(t.boss&&this.delay&&this.gathered===1){
      if(this.queued.length)return false
      this.queued.push(id);this.revision++;return true
    }
    // A child can point out a whole word or route faster than the fish can
    // swim it. Buffer destinations, never answers. Every visit still needs
    // actual physical contact. Steering by hand always cancels this path.
    if(!dispatch&&this.run&&(this.delay||this.target&&this.run.step.required.length>1||this.queued.length)){ 
      const pending=this.pending
      if(t.kind==='shell'){
        if(this.availableAt(id)<=0){
          this.last='step'
          this.notice=pending.length>=this.run.left.length?'已经点齐，等我送完。':'这只够了，点别的贝壳吧。'
          this.revision++
          return false
        }
      }else if(!this.independentTargets&&pending.length>=Math.min(6,this.run.left.length))return false
      if(!this.run.step.recipes&&!['word','digits','shell','compass','metre'].includes(t.kind)&&pending.includes(id))return false
      this.queued.push(id)
      if(t.kind==='shell')this.notice=''
      this.revision++;return true
    }
    if(!this.allowSelect)return false
    if(t.kind==='cast'){t.byHand=false;this.byKey=false}
    this.target=t;this.pointer=null;this.auto=false
    this.notice='';this.last='';this.revision++
    return true
  }
  get handOff(){
    if(!(this.currentStep?.cast||this.currentStep?.board)||this.wait||this.done||this.target||this.queued.length||this.delay)return null
    return this.nearest(this.player,1.31)
  }
  nearest(pos,scale=1){
    let best=Infinity,spot=null
    for(const t of this.sites)if(!t.gone&&!t.hidden&&(!this.run||this.run.usable(t.i))){
      const k=Math.min(distance(pos,t)/(siteRadius(this,t)*scale),t.carrier?distance(pos,t.prey)/(.414*t.prey.len*scale):Infinity)
      if(k<=1&&k<best){spot=t;best=k}
    }
    return spot
  }
  aimAt(pos,drag=false){
    if(this.done||this.wait)return false
    this.started=true
    // The two fleet frames are the whole answer surface. The player
    // in the narrow channel between them is not a third answer button.
    if(this.currentStep?.fleet||this.currentStep?.cast&&!drag)return false
    if(this.pilotMode){
      if(drag)return false
      const t=this.nearest(pos,1.32)
      if(t)return this.select(t.i)
      this.mapReminder()
      return false
    }
    if(this.compassMode){
      if(drag)return false
      const square=this.nearest(pos,1.67)
      const spacing=grid(this,1,0).x-grid(this,0,0).x
      if(square&&distance(pos,square)<spacing*.373)return this.select(square.i)
      this.mapReminder()
      return false
    }
    if(!drag){
      const site=this.nearest(pos,1.6)
      if(site)return this.select(site.i)
      if(this.leg==='free'){
        const target=this.fish.filter(a=>a.ambient&&!a.gone).map(a=>({a,d:Math.hypot(a.x-pos.x,(a.y-pos.y)*1.26)}))
          .sort((a,b)=>a.d-b.d)[0]
        if(target&&target.d<Math.max(72,target.a.len*.8)){this.target=target.a;this.pointer=null;return true}
      }
    }
    if(this.target||this.queued.length)this.stop()
    this.target=null;this.pointer=pos
    return true
  }
  // The reef stays animated while reviewing a route. Staying to look or
  // listen never counts as a hint or changes any journal entry.
  encore(manual=false){
    if(!this.performance||!this.wait||this.last!=='win')return false
    // A replay is play only. Never reopen the task, award growth or
    // write the journal a second time.
    this.lingering=true
    const at=manual?((this.performance.manual??-1)+1)%3:null
    newShow(this,0,at)
    this.revision++
    return true
  }
  relight(){
    // Both methods are valid. Replay one complete string in either
    // colour. This is a reward and never reopens the committed record.
    if(this.last!=='win'||!this.wait||this.lampChoice==null)return false
    this.lampChoice=1-this.lampChoice
    this.litAt=this.clock;this.lingering=true;this.revision++
    this.emit('landmark',{x:this.width*.5,y:this.height*.5})
    return true
  }
  linger(){
    if(this.last!=='win'||!this.wait)return
    this.lingering=!this.lingering
    if(!this.lingering)this.wait=.18
    this.revision++
  }
  hint(){
    this.tapeMark=null
    this.numberEntry=''
    // A touch on the lamp right after a miss is still intentional.
    if(this.wait||this.done)return
    const r=this.run
    if(!r){
      if(this.leg==='free'){
        const f=this.fish.filter(f=>f.ambient&&!f.gone).sort((a,b)=>distance(this.player,a)-distance(this.player,b))[0]
        if(f){this.started=true;this.target=f;this.pointer=null}
        return
      }
      this.select(this.sites.find(t=>!t.gone)?.i)
      return
    }
    if(r.step.kind==='parcel'){this.select(0);return}
    const delivering=r.step.kind==='shell'
    const next=delivering?r.possible().find(id=>this.availableAt(id)>0):r.possible()[0]
    if(delivering&&next==null){this.notice='已经点齐，等我送完。';this.revision++;return}
    if(!delivering)this.stop()
    if(r.show){
      if(r.step.recipes)r.hint()
      const guided=delivering?next:r.possible()[0]
      if(guided!=null){this.select(guided);this.auto=true}
      return
    }
    r.hint();this.notice=r.guidance;this.last='guide';this.revision++
    this.respond(r.guideVoice)
  }
  collide(t){
    if(!this.allowSelect||t.gone||t.hidden)return
    if(t.kind==='ruler'&&this.tapeMark!=null)return
    if(t.kind==='ruler'&&!this.currentStep.draw&&t.i===this.currentStep.start){
      this.lastSite=t;this.last='step';this.notice=this.currentStep.repair?'直接点终点的刻度。':this.currentStep.west?'对，从这里向左数格子。':'对，从这里向右数格子。';this.revision++
      return
    }
    this.target=null;this.pointer=null;this.lastSite=t
    this.arm=0
    this.lock=.15
    this.player.vx*=.18;this.player.vy*=.18
    this.player.dash=0
    const r=this.run
    if(r){
      const slot=r.taken.length
      const ev=r.reach(t.i)
      if(!ev)return
      if(ev.empty||ev.rewrite){
        this.notice=ev.detail;this.last='step';this.respond([ev.detail])
        this.revision++;return
      }
      if(ev.hesitate){this.last='step';this.notice=ev.detail;this.revision++;return}
      if(!ev.ok){
        this.last=r.show?'guide':'try'
        // With no prescribed order an unrelated wrong fish does not
        // cancel the other fish that the child has already pointed to.
        if(!this.independentTargets)this.queued.length=0
        this.returningToFlag=['compass','seamap','ruler','line'].includes(r.step.kind)
        this.notice=r.show?r.guidance:r.step.echo&&r.taken.length?'还差一条。再听读音。':ev.detail
        t.dodge=.61;this.delay=this.queued.length?.62:.27
        if(r.step.cast){
          this.lastGift=null;sendLines(this)
          // Repeat the story along with the follow-up for a partially
          // correct attempt. The clue never asks for a locked role.
          if(!r.show&&r.kept.length)this.lastCue=[r.step.voice[r.step.ordering?0:1],ev.detail]
        }
        this.emit('rethink',{...pluck(t)})
        this.respond(r.show?r.guideVoice:r.retryVoice(t.i))
        this.revision++;return
      }
      if(t.kind==='shell'){
        this.align(0)
        this.parkCooldown=.36
      }
      if(this.compassMode&&!ev.complete){
        this.align(0);this.returningToFlag=true
        if(r.step.reverse||r.step.atlas)this.announce(r.step.nextVoice)
      }
      if(t.kind==='seamap'){
        this.player.glow=.19
        this.emit('landmark',pluck(t))
        this.score+=75
        this.returningToFlag=true
        if(!ev.complete)this.announce(r.segment.voice)
      }
      if(t.kind==='cast'){
        this.player.glow=.12
        t.prey.glow=.25
        if(!r.step.ordering){
          this.lastGift={t:this.clock,slot,x:this.player.x/this.width,y:this.player.y/this.height}
          if(!ev.complete)sendLines(this,true)
        }else if(!ev.complete){
          if(r.step.orderSlots)sendLines(this,true)
          else this.lastCue=r.step.voice
        }
      }
      if(r.step.board&&!ev.complete){
        this.player.glow=.13
        this.proofGlints[t.i]={at:this.clock,lit:ev.lit}
        this.emit('observe',{...pluck(t),n:Math.max(1,r.taken.length)})
        this.last='step';this.notice=''
        this.delay=.103
        this.revision++;return
      }
      if(t.kind==='fleet')launchFleet(this,t)
      const fixed=r.step.mail||['cast','compass','fleet','proof','seamap','shell','ruler','census','lamp'].includes(r.step.kind)
      if(t.kind==='lamp'){
        if(r.card.decision===2&&r.step.lightCount)this.lampChoice=r.card.context
        this.litAt=this.clock
        this.emit('landmark',pluck(t))
      }
      if(t.kind==='census'){
        this.score+=75
        this.player.glow=.15
        this.emit('observe',{...pluck(t),n:r.taken.length,species:t.pick.key})
      }
      if(r.step.post){
        if(!ev.complete)this.pickedAt=this.clock
        else this.postedAt=this.clock
      }
      if(!fixed&&!r.usable(t.i)){
        if(guideAlong(this,t))this.reward(t,false)
        else this.removeSite(t)
      }
      if(t.kind!=='seamap'&&!t.flock.length&&(!r.step.recipes||ev.complete))this.reward(t,r.step.kind==='shell')
      if(r.step.recipes&&!ev.complete){
        this.player.glow=.13
        this.emit('observe',{...pluck(t),n:r.taken.length})
      }
      if(t.kind==='parcel')this.emit('cargo',{...pluck(t),n:r.step.parcels.each})
      if(r.step.slots&&t.kind!=='parcel'&&!r.step.cast)this.emit('arrange',{...pluck(t),label:t.pick.label,slot,complete:ev.complete})
      if(['compass','path','metre','ruler'].includes(t.kind))this.emit('landmark',pluck(t))
      if(r.step.echo&&!ev.complete)this.lastCue=r.step.nextVoice
      if(r.step.kind==='digits'&&!ev.complete)this.lastCue=['再找个位。']
      if(r.step.kind==='ripple'){
        if(!ev.complete)this.lastCue=r.step.nextVoice
        this.nourish(1)
        this.emit('tidePair',{...pluck(t),count:r.step.jump,half:!ev.complete})
      }
      this.notice=ev.detail||''
      this.last='step'
      this.delay=r.step.kind==='shell'?.26:.21
      if(ev.complete){
        this.stop()
        if(r.done){
          this.completed++
          this.nourish(10)
          this.score+=500
          this.last='win'
          this.summaryLine=r.card.solution
          const rest=r.outcome==='own'?0:1.35
          this.wait=(r.card.example?Math.min(4.85,2.35+r.card.example.length*.14):this.trip.challenge?2.24:2.54)+rest
          if(r.card.term){
            if(r.card.annotated||r.card.proof||r.card.explain||r.card.convoy)this.wait=5.9+rest
            else this.wait=Math.max(this.wait,3.8+rest)
            if(r.card.steps[0].kind==='formula'&&(r.card.steps.length===2||r.step.kind==='recipient'||r.step.fleet||r.step.board)&&r.expressions[0]){
              const unit=r.step.unitAfter||''
              this.summaryLine=r.expressions[0].join(' ')+' ＝ '+r.step.answer+(unit?' '+unit:'')
              if(r.step.kind==='recipient'||r.step.fleet)this.summaryLine+='　'+r.card.meaning
            }
          }
          const fields=[...r.supported]
          this.turns.push({id:r.card.id,outcome:r.outcome,...(r.card.term?{fields,goal:r.card.goal,scheduled:r.card.scheduled}:{})})
          this.emit('stopComplete',{card:r.card,result:r.outcome,fields})
          this.emit('special',{...pluck(t),rare:true})
          if(r.card.mail){
            this.summaryLine=r.card.mail.from+'给'+r.card.mail.to+'的留言条'
            this.wait=13.45+rest
            launchLetter(this)
            this.emit('landmark',pluck(t))
            this.announce(r.card.successVoice)
          }else if(r.step.cast){
            newShow(this,rest)
          }else if(r.step.retell){
            this.summaryLine=r.expressions[r.part].join('')+'。'
            this.announce([this.summaryLine])
          }else this.announce(r.card.successVoice||[])
        }else{
          this.last='through';this.wait=r.step.mail?1.27:r.step.cast?1.53:r.step.post?1.68:r.step.signal?1.28:r.step.lanternStart?1.7:r.step.lampChart?1.34:r.step.manifest==='teams'?1.91:t.kind==='parcel'?1.06:t.kind==='shell'?2.14:t.kind==='census'?1.86:t.kind==='operation'?2.03:.89
          if(t.kind==='operation')this.emit('shoalShift',{...pluck(t),divide:r.step.flow.divide})
        }
      }
    }else{
      this.gathered++
      if(t.boss){
        this.boss.hp=2-this.gathered
        this.emit('counter',{...pluck(t)})
        this.reward(t,true)
        if(this.gathered<2){
          this.boss.dir=-this.boss.dir
          this.boss.turn=0;this.delay=.76
          this.announce(['还有一颗星。'])
        }
      }else{
        const followed=takeAlong(this,t)
        if(!followed)this.removeSite(t)
        if(followed||!t.flock.length)this.reward(t,true)
        if(this.gathered<this.catchGoal){
          this.lastCue=[oneLeft[this.level]]
          if(!this.queued.length)this.respond(this.lastCue,true)
        }
      }
      if(this.gathered>=this.catchGoal){
        this.lastCue=[]
        this.stop()
        if(landing(this)&&!this.landing){
          this.last='land';this.wait=.48
        }else{
          this.score+=1500;this.last='finish'
          this.celebrate=this.trip.term?(this.landing?2.17:1.39):.65
          this.wait=this.celebrate
        }
      }
    }
    this.revision++
  }
  reward(t,pearl){
    this.score+=100;this.player.glow=.22
    const deposit=t.kind==='shell'
    const complete=deposit&&!this.run.usable(t.i)
    this.emit(pearl?'cargo':'special',{...pluck(t),n:Math.min(3,this.run?.taken.length||1),deposit,complete,id:t.i})
  }
  removeSite(t){
    t.gone=true
    for(const a of t.flock)this.eat(a)
    if(t.hazard)this.hazards=this.hazards.filter(a=>a!==t.hazard)
  }
  reinforce(initial=false){
    if(this.leg!=='free'||this.wait)return
    const count=this.fish.filter(a=>a.ambient&&!a.gone).length
    const cap=this.width/this.height<.8?9:13
    for(let i=0;i<(initial?cap-count:Math.min(1,cap-count));i++){
      const x=this.player.x<this.width*.5?this.random(.62,.9):this.random(.1,.38)
      const f=this.newFood(this.width*x,this.height*this.random(.295,.75),0)
      if(this.freeMid&&this.level===1)f.gold=true
    }
  }
  drift(dt){
    const p=this.player,free=this.leg==='free'
    for(const f of this.fish){
      if(f.gone||!f.ambient)continue
      f.px=f.x;f.py=f.y;fly(f,dt)
      let vx=f.speed*f.dir
      if(!free)vx*=.68
      if(this.target===f)vx*=.56
      if(f.opening&&!this.started){
        f.x=f.homeX+Math.sin(this.clock*.79+f.id)*11
        vx=0
      }
      const edge=Math.min(this.width*.115,f.len*.58+22)
      if(f.x<edge&&vx<0||f.x>this.width-edge&&vx>0){
        setTurn(f,-f.dir)
        vx*=-1
      }
      const bob=Math.sin(this.clock*.822+.7*f.phase)*12
      const base=free?f.base:this.height*(f.id%2?.27:.788)
      f.vx=vx;f.vy=(base+bob-f.y)*1.42
      f.x+=vx*dt;f.y+=f.vy*dt
      f.pitch=damp(f.pitch,clamp(f.vy*.004,-.26,.26),8,dt)
      f.distant=!free
      if(!free||!this.started||this.wait||p.len<f.len)continue
      const mouth=p.mouth,before=p.beforeMouth
      const close=distance(p,f)
      const radius=f.len*.15+p.len*.131+(this.fever?48:9)
      if(swept(before.x-f.px,before.y-f.py,mouth.x-f.x,mouth.y-f.y,radius)||
          (this.target===f&&close<Math.max(p.len*.324,34))||
          (close<radius*.82&&Math.hypot(p.vx,p.vy)>20)){
        if(this.target===f)this.target=null
        this.eat(f)
        this.huntCount++
        this.revision++
        if(this.huntCount>=this.catchGoal){
          this.wait=.77;this.stop()
          this.last='through';this.revision++
        }
      }
    }
    this.fish=this.fish.filter(f=>!f.gone)
    this.reinforce()
  }
  step(dt,input={}){
    if(this.done)return
    this.clock+=dt;this.waveClock+=dt;this.modeTime+=dt
    for(const k of ['delay','lock','growTime','fever','chain'])this[k]=Math.max(0,(this[k]||0)-dt)
    if(!this.chain){this.combo=0;this.rush=0}
    if(this.current){this.current.timer-=dt;if(this.current.timer<=0)this.makeCurrent()}
    if(this.wait>0&&!this.lingering){
      this.wait=Math.max(0,this.wait-dt)
      if(!this.wait){this.advance();if(this.done)return}
    }
    this.align(dt)
    if(this.performance)playBeats(this)
    const gridMode=this.compassMode||this.pilotMode
    if(gridMode){
      if(input.x||input.y)this.steerGrid(input.x,input.y)
      else this.gridHeld=false
      input={sensitivity:input.sensitivity}
    }
    if(this.currentStep?.cast&&this.target?.byHand)input={sensitivity:input.sensitivity}
    const moving=!!(input.x||input.y)
    if(moving&&this.currentStep?.cast)this.byKey=true
    if(moving||input.boost){
      this.started=true
      if(moving){
        if(this.tapeMark!=null){this.tapeMark=null;this.notice='';this.revision++}
        if(this.target||this.queued.length)this.stop()
        this.target=null;this.pointer=null}
    }
    if(this.allowSelect&&this.hasTargets&&!this.target&&this.queued.length){
      while(!this.target&&this.queued.length){
        const next=this.queued.shift()
        this.revision++
        this.select(next,true)
      }
    }
    const p=this.player
    if(activeMooring(this)&&!this.wait&&!moving&&!this.target&&!this.pointer&&!this.queued.length){
      if(this.currentStep?.cast||this.currentStep?.board){this.park=mooring(this);this.parkCooldown=.32}
      this.parkCooldown-=dt
      if(this.park&&distance(p,this.park)<17)this.park=null
      if(!this.park&&this.parkCooldown<=0){
        this.park=mooring(this)
        this.parkCooldown=.65
      }
    }else this.park=null
    const shouldReturn=(this.returningToFlag||gridMode&&!this.target)&&(!this.wait||this.pilotMode)
    const returnPath=shouldReturn?(this.pilotMode?this.mapSide:this.flag):null
    if(returnPath&&distance(p,returnPath)<15)this.returningToFlag=false
    const lead=this.target?.kind==='fleet'?approach(this,this.target.i):
      this.currentStep?.board&&this.target?.pick?.kind==='seal'?{x:this.target.x,y:this.height*.759}:null
    const steer=this.returningToFlag&&returnPath?returnPath:lead||this.target||this.pointer||returnPath||this.park
    const sight=!!(this.allowSelect&&this.target&&!moving&&!this.returningToFlag)
    const active=!!(this.allowSelect&&!this.returningToFlag&&!gridMode&&(moving||this.pointer||input.boost))
    const intentional=!!(this.allowSelect&&this.target&&!this.returningToFlag)
    const slow=this.lock>0||this.wait||this.delay
    if(active||intentional)this.arm=(this.arm||0)+dt
    else this.arm=0
    const previous=pluck(p)
    const clearing=this.last==='through'&&this.currentStep?.kind==='shell'
    const gathered=this.last==='win'&&this.currentStep?.fleet
    const field=this.mailFlight&&this.wait?{pointer:watchBoat(this),sensitivity:1.44}:
      this.last==='win'&&this.currentStep?.board?{pointer:proofPort(this),sensitivity:1.35}:this.performance?{pointer:frontRow(this),sensitivity:1.34}:gathered?{pointer:{x:this.width*.5,y:this.height*.818},sensitivity:1.4}:
      clearing?{pointer:{x:clamp(p.x,this.width*.19,this.width*.81),y:this.height*.431},sensitivity:1.28}:
      returnPath&&this.returningToFlag?{pointer:returnPath,sensitivity:1.95}:
      slow?{}:{...input,pointer:steer,sensitivity:steer?1.46:input.sensitivity}
    const normalSpeed=p.speed
    if(this.park&&(this.currentStep?.cast||this.currentStep?.board)){
      const transit=distance(p,this.park)
      p.speed=normalSpeed*(1+1.45*clamp((transit-43)/230))
    }
    if(intentional&&(this.currentStep?.recipes||this.currentStep?.board||this.pilotMode)){
      // Ease out of long crossings before reaching the selected animal.
      const gap=distance(p,this.target)
      p.speed=normalSpeed*(1+.89*clamp((gap-68)/Math.min(this.width*.36,440)))
    }
    this.control(field,dt)
    throughGate(this,dt)
    if(this.landing&&this.last==='finish')p.mouth=bodyPoint(p)
    p.speed=normalSpeed
    if(this.pointer&&distance(p,this.pointer)<9)this.pointer=null
    this.drift(dt)
    if(this.hasTargets&&this.allowSelect&&!this.returningToFlag){
      let chosen=null
      if(sight&&this.target&&!this.target.ambient){
        const t=this.target,to=lead||t,d=distance(to,p)
        const radius=lead?Math.min(46,this.width*.062):siteRadius(this,t)
        if(distance(to,p.mouth)<radius*.85||d<Math.min(radius*.81+2,p.len*.324+6)||
          (Math.abs(to.x-p.x)<p.len*.31&&Math.abs(to.y-p.y)<16&&this.arm>.5)||
          swept(previous.x-to.x,previous.y-to.y,p.x-to.x,p.y-to.y,radius*.46))chosen=t
      }else if(!this.target&&active&&!this.currentStep?.fleet&&!this.currentStep?.board&&!this.currentStep?.cast&&!returnPath&&this.arm>.09&&this.modeTime>.25){
        const t=this.nearest(p.mouth,.95)||this.nearest(p,.68)
        if(t&&t!==this.lastSite)chosen=t
        if(!t)this.lastSite=null
      }
      if(chosen)this.collide(chosen)
    }
  }
  snapshot(){
    const run=this.run,st=run?.step
    return {trip:this.trip,leg:this.leg,trail:this.keepsake?.color||'',title:this.title,cue:this.instruction,completed:this.completed,total:this.total,
      id:run?.card.id,skill:run?.card.skill,task:run?.card.title,part:run?.part,kind:st?.kind,steps:run?.card.steps.length,
      flow:this.tide?{total:this.tide.flock.length,fraction:this.tide.fraction,
        source:this.tide.frame.before.nets.length,destination:this.tide.frame.after.nets.length}:undefined,
      mailBoat:this.mailFlight?{to:this.mailFlight.site.pick.label,art:this.mailFlight.site.pick.art,item:this.currentCard.mail.item,age:this.clock-this.mailFlight.at}:undefined,
      seats:st?.orderSlots||undefined,performance:this.performance?{telling:this.performance.manual,actor:showFrame(this)?.part.slot,time:this.clock-this.performance.start,beats:this.performance.parts.map(p=>p.next)}:undefined,
      lampChoice:this.lampChoice??undefined,tapeMark:this.tapeMark??undefined,kept:run?.kept.length?run.kept:undefined,numberEntry:this.numberEntry||undefined,scheduled:run?.card.scheduled,trial:run?.trial||undefined,actions:run?.expressions,fields:run?[...run.supported]:undefined,
      taken:run?.taken,centimetres:st?.cap?run.centimetres:undefined,need:st?.required.length,left:run?.left.length,assisted:run?.helped,attemptsToRetry:run?.misses,
      landing:this.landing?.pick.art,escorts:this.fish.filter(f=>f.escort).length,
      catchGoal:this.catchGoal,caught:this.leg==='free'?this.huntCount:this.gathered,
      sequence:this.sequence,actionable:this.allowSelect,flag:this.compassMode||this.pilotMode?this.flag:undefined,returningToFlag:this.returningToFlag,focus:this.target?.i??null,queued:this.queued.slice(),
      inTransit:st?.kind==='shell'?this.pending.length*st.carry:undefined,
      unassigned:st?.kind==='shell'?(run.left.length-this.pending.length)*st.carry:undefined,
      message:this.summaryLine||this.notice,status:this.last,spoken:this.lastCue,lingering:this.lingering,
      sites:this.sites.filter(t=>!t.gone&&!t.hidden).map(t=>({index:t.i,label:t.pick.label,shape:t.pick.shape,art:t.pick.art,
        key:t.prey?.key,count:t.flock.length,batch:t.pick.batch,direction:t.pick.heading,pearls:t.hazard?.delivered,x:Math.round(t.x),y:Math.round(t.y),cm:t.pick.cm,helped:run?.show&&!((st?.cast||st?.mail||st?.board)&&this.pending.length)&&run.beacons().includes(t.i)}))}
  }
}
