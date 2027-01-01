import {gate} from '../src/hunt.js'
import {clamp, distance} from '../src/catalog.js'

// Infrequent decisions, imperfect targeting and some misses. The slower
// controller chases whatever seems closest, occasionally forgetting dash.
export const pilots = [
  {name:'casual',period:.31,noise:28,avoid:.53,dash:.25,lead:.06},
  {name:'regular',period:.21,noise:16,avoid:.84,dash:.5,lead:.14},
  {name:'keyboard',period:.21,noise:15,avoid:.84,dash:.5,lead:.14,keys:true},
  {name:'practised',period:.145,noise:8,avoid:.97,dash:.76,lead:.17},
  {name:'deliberate',period:.21,noise:16,avoid:.84,dash:.5,lead:.14,route:true},
  {name:'novice',period:.47,noise:36,avoid:.5,dash:.08,lead:0,pause:true},
  {name:'cruise',period:.25,noise:0,avoid:0,dash:0,lead:0,cruise:true},
  {name:'idle',period:.25,idle:true},
]

// Only consider fish centres on screen and currently readable warnings.
// Controllers never know where a fish will spawn or where it will turn.
export function decide(h,c,rng,memory) {
  const p=h.player,w=h.width,minY=h.top,maxY=h.bottom
  if(c.idle)return {}
  if(c.cruise)return {pointer:{x:w*(.5+.37*Math.sin(h.clock*1.14)),y:h.height*(.52+.32*Math.cos(h.clock*1.94))}}
  if(c.pause&&rng()<.17)return {}
  const rand=()=>2*rng()-1
  const candidates=[]
  const fish=h.fish.filter(f=>f.x>0&&f.x<w)
  const threats=fish.filter(f=>f.len>p.len)
  const missing=h.special<gate[h.level]
  const rank=(f,priority=1,lead=c.lead)=>{
    const x=f.x+(f.vx||0)*lead,y=f.y+(f.vy||0)*lead
    const d=distance({x,y},p)
    const cost=(d+70)*(1+.15*rand())/(priority*(f.id===memory.last?1.24:1))
    candidates.push({x,y,id:f.id,cost})
  }
  for(const f of fish){
    if(f.len>p.len)continue
    let priority=1
    if(f.heal&&p.hp<h.maxHp)priority=3
    if(f.gold)priority=h.level===1&&missing?5:1.8
    if(f.mark&&missing)priority=12
    if(f.len>110)priority*=1.25
    rank(f,priority)
  }
  for(const a of h.hazards){
    if(!missing||!a.open||a.cool||a.available===false||a.type==='vent')continue
    rank(a,a.type==='shell'?3.8:3.1,0)
  }
  candidates.sort((a,b)=>a.cost-b.cost)
  const choice=candidates[0]||{x:w*.5,y:h.height*.5}
  let {x,y}=choice
  memory.last=choice.id
  let evade=false
  if(!p.immune&&rng()<c.avoid){
    let danger=Infinity
    const avoid=(tx,ty,range)=>{
      const d=distance({x:tx,y:ty},p)
      if(d>range||d>danger)return
      danger=d;evade=true
      const dir=p.y<minY+105?1:p.y>maxY-105?-1:p.y<ty?-1:1
      x=p.x+(p.x<tx?-80:80)
      y=p.y+dir*184
    }
    for(const a of h.hazards)if(a.type==='jelly'&&!a.open)avoid(a.x,a.y,100)
    for(const f of threats){
      const rushing=f.mode==='charge'||f.mode==='windup'
      avoid(f.x+f.dir*f.len*.34+f.vx*.12,f.y+f.vy*.12,rushing?240:135)
    }
    for(const a of h.hazards){
      if(a.type!=='vent'||Math.abs(a.x-p.x)>80)continue
      evade=true
      x=a.x+(p.x>a.x&&a.x<w-135||a.x<135?170:-170)
      y=p.y
    }
  }
  const b=h.boss
  if(b?.mode==='windup'||b?.mode==='charge'){
    // A visual warning spans the lane. Sidestep with a margin, without
    // calculating an optimal dash or inferring the eventual weak-spot stop.
    if(rng()<c.avoid){
      evade=true
      y=b.y+(b.y>h.height*.5?-174:174)
      x=p.x
    }
  }else if(b?.mode==='weak'){
    x=b.x-b.dir*b.len*.32;y=b.y
  }
  if(c.route){
    // Stop chasing food across a vent line, stay on the current side.
    for(const a of h.hazards){
      if(a.type==='vent'){
        const side=p.x<a.x?-1:1
        if((x-a.x)*side<100){
          x=a.x+side*120
          if(Math.abs(p.x-a.x)<100)evade=true
        }
      }
      if(a.type==='jelly'&&!a.open&&distance(p,a)<160){
        const dir=p.y<a.y?-1:1
        if((y-a.y)*dir<105)y=a.y+dir*120
      }
    }
  }
  x=clamp(x+rand()*c.noise,0,w)
  y=clamp(y+rand()*c.noise,minY,maxY)
  const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)
  const boost=!p.boost&&d>(evade?130:245)&&rng()<c.dash
  if(!c.keys)return {pointer:{x,y},boost}
  return {x:Math.abs(dx)>d*.37?Math.sign(dx):0,y:Math.abs(dy)>d*.37?Math.sign(dy):0,boost}
}


