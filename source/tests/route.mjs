// Choose a successful sequence of ordinary pointer movements for a repeatable
// end-to-end regression. Only decisions and input timing can vary between runs.
// Neither the page nor the simulation exposes a way to grant score or progress.
import {Hunt, STEP, bodyPoint} from '../src/hunt.js'
import {clamp, rnd} from '../src/catalog.js'
import {decide,pilots} from './pilot.mjs'
export const actionTicks=18
const pilot={...pilots.find(c=>c.name==='practised'),avoid:.98,noise:5,route:true}
export function trace(level,seed,attempt=0,skin=0,opts={}){
  const h=new Hunt({level,seed,skin,...opts})
  const random=rnd((seed*3+491*attempt+1019)>>>0),memory={}
  const path=[],attacks=[],weak=[],evades=[],wake=[]
  while(h.clock<170&&!h.done){
    const cmd=decide(h,pilot,random,memory)
    const p=h.player,b=h.boss
    if(b){
      if(b.mode==='windup'||b.mode==='charge'){
        const lane=b.y+(p.x-b.x)*b.aimY/b.aimX
        if(!memory.line||b.mode==='windup'){
          memory.line=lane<h.height*.5?h.bottom-21:h.top+33
        }
        cmd.pointer={x:p.x,y:memory.line}
        cmd.boost=false
      }else if(b.mode==='weak'){
        const goal=bodyPoint(b,-.315)
        cmd.pointer=goal
        cmd.boost=!p.boost&&Math.hypot(goal.x-p.x,goal.y-p.y)>308
      }else{
        cmd.boost=false
        cmd.pointer={x:h.width*.52,y:h.height*.51}
      }
    }
    const x=clamp(Math.round(cmd.pointer.x),5,h.width-5)
    const y=clamp(Math.round(cmd.pointer.y),h.top+2,(x>h.width-153?h.height-160:h.bottom))
    const pointer={x,y}
    const index=path.length
    path.push([x,y,+!!cmd.boost])
    for(let i=0;i<actionTicks;i++){
      h.step(STEP,{pointer,boost:!i&&cmd.boost})
      for(const e of h.pop()){
        if(e.type==='warn'&&e.kind==='boss')attacks.push(index)
        if(e.type==='weak')weak.push(index)
        if(e.type==='evade')evades.push(index)
        if(e.type==='awaken')wake.push(index)
      }
    }
  }
  return {path,level:level+1,skin,seed,attempt,attacks,weak,evades,wake,score:h.score,time:+h.clock.toFixed(3),
    hits:h.hits,bossHits:h.bossHits,combo:h.bestCombo,medals:h.done?.medals??[false,false,false]}
}
export function route(level,seed,skin=0,opts={},attempts=24){
  let best=null
  for(let i=0;i<attempts;i++){
    const r=trace(level,seed,i,skin,opts)
    if(r.medals.every(Boolean))return r
    if(!best||r.medals.filter(Boolean).length>best.medals.filter(Boolean).length)best=r
  }
  return best
}
