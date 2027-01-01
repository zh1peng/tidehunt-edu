import {Hunt,STEP,bodyPoint} from '../src/hunt.js'
import {distance,clamp,rnd,fieldHeight} from '../src/catalog.js'
import {actionTicks} from './route.mjs'

// A deliberately approximate navigator using the same visible signals as a
// player. One direction/boost decision per 150 ms. No access to future spawns.
function steer(h,opts){
  const {player:p,trial:t,level:l,width:w,height:H}=h,a=t.target
  let x=p.x,y=p.y,dash=false
  let canEvade=true
  const near=(slots,extra=()=>0)=>{
    let n=Infinity,out
    for(const f of slots){
      const cost=distance(p,f)+extra(f)
      if(cost<n){n=cost;out=f}
    }
    return out
  }
  if(l===0){
    const f=near(h.fish.filter(f=>f.key===t.quarry&&f.x>=0&&f.x<=w))
    if(f){x=f.x+f.vx*.193;y=f.y+f.vy*.193;dash=distance(p,f)>opts.sprint}
    else {x=w*.46;y=H*.46}
  }
  if(l===1){
    const retreat=(p.x-a.x)*a.dir>0
    x=a.x+a.dir*(retreat?-110:137)
    y=a.y
    if(!retreat&&Math.abs(p.y-y)>a.r*.84&&Math.abs(p.x-a.x)<137)x=a.x-104*a.dir
    dash=!retreat&&Math.abs(p.x-a.x)>231&&Math.abs(p.y-a.y)<a.r*.82
  }
  if(l===2){
    const shell=near(h.hazards.filter(q=>q.available),q=>q.tick*24)
    if(t.cargo===3||t.cargo>0&&(!shell||h.limit-h.clock<2.5)){
      x=a.x;y=a.y;dash=distance(p,a)>212
    }else if(shell){x=shell.x;y=shell.y;dash=distance(p,shell)>212}
    else {x=w*.52;y=h.bottom-150}
  }
  if(l===3){
    if(a.focus){
      const reach=distance(p,a)
      if(t.untilBeat>.247&&reach<258){
        x=a.x+Math.sign(p.x-a.x||1)*147
        y=a.y+(p.y<a.y?-51:51)
      }else{
        x=a.x;y=a.y
        dash=reach>345||t.untilBeat<=.247&&reach>90
      }
      if(t.untilBeat<.42)canEvade=false
    }else {x=w*.5;y=H*.51}
  }
  if(l===4){
    const jet=h.hazards[0],side=p.x>=w*.5?1:-1
    x=w*.5+side*129;y=a.y
    if(t.armed){
      x=a.x;y=a.y;dash=distance(p,a)>251;canEvade=false
    }else if(jet?.erupt&&!jet.rewarded&&jet.t-jet.warn>.29){
      if(p.dash||p.boost===0){
        x=w*.5-side*278
        if(p.dash)x=p.x+Math.sign(p.vx)*251
        y=p.y;dash=!p.boost;canEvade=false
      }
    }else if(!jet&&Math.abs(a.y-p.y)>412)dash=true
    if(jet&&!jet.rewarded)canEvade=false
  }
  if(l===5){
    const b=h.boss
    x=a.x;y=a.y
    canEvade=false
    if(b.mode==='windup'||b.mode==='charge'){
      x=w*.5;y=b.y>H*.5?h.top+26:h.bottom-41
    }else if(b.mode==='weak'){
      const point=bodyPoint(b,-.315)
      x=point.x;y=point.y;dash=distance(point,p)>284
    }else if(b.mode==='approach'&&distance(p,a)>324)dash=true
  }
  if(canEvade&&p.immune<=0){
    for(const f of h.fish){
      if(f.len<=p.len||f.x<0||f.x>w)continue
      const m=bodyPoint(f)
      const rush=['charge','windup'].includes(f.mode)
      const range=rush?234:opts.avoid
      if(distance(m,p)<range){
        const top=p.y<h.top+118||p.y<h.bottom-123&&m.y<p.y
        y=p.y+(top?183:-183)
        x=p.x+(m.x<p.x?82:-82)
        dash=rush||distance(m,p)<opts.avoid*.64
      }
    }
  }
  x=clamp(Math.round(x+(opts.random()-.5)*opts.noise),5,w-5)
  y=clamp(Math.round(y+(opts.random()-.5)*opts.noise),h.top+2,x>w-150?H-160:h.bottom)
  return [x,y,+(dash&&!p.boost)]
}
export function tryTrial(level,attempt=0,width=1280,height=720){
  const H=fieldHeight(width,height)
  const h=new Hunt({trial:true,level,width:H*width/height,height:H})
  const opts={avoid:113+(attempt*13)%67,sprint:204+(attempt*29)%116,noise:7+attempt%9,random:rnd(12345+attempt*53)}
  const path=[],flags=[]
  for(let i=0;i<601&&!h.done;i++){
    const [x,y,boost]=steer(h,opts)
    const pointer={x,y}
    path.push([x,y,boost])
    for(let j=0;j<actionTicks;j++){
      h.step(STEP,{pointer,boost:j===0&&boost})
      for(const e of h.pop()){
        if(['scoreTrial','ward','lastSeconds','cargo','drop','beat','ignite','counter','weak','lunge','warn','hit','vent','end'].includes(e.type))
          flags.push({i,event:e.type,verb:e.verb,n:e.by,rank:e.rank})
      }
    }
  }
  const {points,rank}=h.trial
  return {level,points,rank,attempt,duration:+h.clock.toFixed(2),hits:h.hits,reason:h.lastCause,path,flags}
}
export function runTrial(level,limit=16,width=1280,height=720){
  let best
  for(let i=0;i<limit;i++){
    const result=tryTrial(level,i,width,height)
    if(result.rank===3&&result.duration>(level===4?65:44))return result
    if(!best||result.points>best.points)best=result
  }
  return best
}
