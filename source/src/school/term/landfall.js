import {clamp,damp} from '../../catalog.js'
import {setTurn} from '../../steering.js'

// The free swim after learning uses the same movement, camera and body
// physics. Fish met here are companions. Pearls or light stay beside the
// player until the last contact. No time limit, life cost or grade.
const goals=[
 null,
 ['arch','带领金鳍鱼','带小鱼穿过发光的拱门。','点拱门，带它们回家'],
 ['chest','送回珍珠','把珍珠送回宝箱。','点宝箱，放好两颗珍珠'],
 ['beacon','深海灯塔','把光送到灯塔。','点灯塔，把水母的光送过去'],
 ['stream','穿越暖流','跟着水流，穿过光圈。','点光圈，和旗鱼一起冲过去']
]
export const landing=w=>w.trip.term&&goals[w.level]
export const goalName=w=>goals[w.level][1]
export const goalLine=w=>goals[w.level][2]
export const goalTap=w=>goals[w.level][3]

export function takeAlong(w,t){
  if(!landing(w)||!t.final||t.kind==='haven'||!t.flock.length)return false
  return follow(w,t,w.gathered)
}
// In a story or reading task, the marked fish is a guide. The same
// individual joins the party after contact and swims along the route.
export function guideAlong(w,t){
  if(t.kind!=='path'||!t.prey||t.gone)return false
  return follow(w,t,1+w.fish.filter(a=>a.escort).length)
}
function follow(w,t,place){
  const a=t.prey
  t.gone=true
  a.tagged=false;a.light=true;a.mark=false
  a.escort=place
  a.vx=0;a.vy=0
  return true
}
export function returnToLight(w){
  const [art,name,line]=goals[w.level]
  w.stop()
  const sign=w.player.x>w.width*.5?-1:1
  const t={kind:'haven',i:0,final:true,n:1,sign,flock:[],offset:0,dodge:0,pick:{art,label:'',name}}
  w.sites=[t]
  w.landing=t
  w.last='';w.lastSite=null;w.lock=0;w.delay=0;w.park=null;w.parkCooldown=0
  w.catchGoal=w.gathered+1
  w.sequence++;w.revision++
  w.modeTime=0
  w.align(0)
  w.announce([line])
  w.emit('awaken',{x:t.x,y:t.y,key:art})
}

export function harbourPoint(w,t){
  const age=w.modeTime
  const photo=w.width/w.height<.85
  const arc=w.level===1||w.level===4
  const x=.5+t.sign*(photo?.221:.263)
  const h=w.level===2?.601:w.level===3?.507:.488
  const drift=arc?.086*Math.sin(1.46*age):.009*Math.sin(.95*age)
  return {x:w.width*(x+(arc?.029*Math.sin(1.26*age):0)),y:w.height*(h+drift)}
}

export function throughGate(w,dt){
  if(!w.landing||w.last!=='finish'||!(w.level===1||w.level===4))return
  const t=w.landing,p=w.player
  const u=clamp((w.celebrate-w.wait)/1.12)
  const travel=u*u*(3-2*u)
  const exit=clamp(t.x+t.sign*.82*p.len,p.len*.36,w.width-p.len*.36)
  p.x=damp(p.x,t.x+(exit-t.x)*travel,10,dt)
  p.y=damp(p.y,t.y,13,dt)
  p.pitch=damp(p.pitch,0,9,dt)
  setTurn(p,t.sign)
}
export function escort(w,dt,fly){
  const guide=w.currentStep?.kind==='path'
  if(!guide&&(!w.gathered||w.leg!=='gift'||!landing(w)))return
  const p=w.player
  for(const a of w.fish){
    if(!a.escort)continue
    const i=a.escort-1,t=w.modeTime
    const side=i%2?1:-1
    const length=Math.min(p.len*(guide?.58:w.level===4?.875:.688),w.width*(guide?.178:.216))
    a.len=damp(a.len,length,4,dt)
    const receiving=w.landing&&w.last==='finish'
    const u=receiving?clamp((w.celebrate-w.wait)*.93-i*.21-.28):0
    const x=receiving?w.landing.x+w.landing.sign*(u*2-1)*p.len*.75:p.x-p.dir*p.len*(.66+.193*i)
    const y=receiving?w.landing.y+side*p.len*.175:p.y+side*p.len*.282+Math.sin(t*3+i*4.7)*9
    a.px=a.x;a.py=a.y
    a.x=damp(a.x,clamp(x,a.len*.4,w.width-a.len*.4),4.86-i*.76,dt)
    a.y=damp(a.y,clamp(y,w.top+14,w.bottom-14),6.4-i*.53,dt)
    if(dt){a.vx=(a.x-a.px)/dt;a.vy=(a.y-a.py)/dt}
    setTurn(a,Math.abs(a.vx)>38?Math.sign(a.vx):receiving?w.landing.sign:p.dir)
    a.pitch=damp(a.pitch,clamp(-a.vy/690,-.27,.27),6,dt)
    fly(a,dt)
  }
}
