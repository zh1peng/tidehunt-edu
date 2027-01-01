import {clamp,fishes} from './catalog.js'

// turn is remaining yaw time in normalized units. Complementing it when
// another input arrives preserves the actual direction of gaze instead of
// restarting an entire 180-degree manoeuvre in the middle of the first one.
export function setTurn(f,dir){
  if(dir===f.dir)return false
  f.dir=dir
  f.turn=1-clamp(f.turn||0)
  return true
}
export function turnPhase(remaining){
  return remaining*remaining*(3-2*remaining)
}
export function heading(f){
  return f.turn>0?Math.cos(Math.PI*turnPhase(f.turn)):1
}
export function bankRate(f){
  return f.key==='sunfin'?f.dash>0?10.6:7.8:f.key==='marlin'?4.48:5.03
}

// A threat reverses at the edge after slowing down. Its snout must travel
// around the body before it can inflict contact damage on the return pass.
export function bankHunter(f){
  setTurn(f,-f.dir)
  f.vx*=.36
  f.cool=Math.max(f.cool,1.93)
  f.bankDelay=.364
  f.edgeIn=0
}

export function splitSchool(h,f,vx,vy,rate){
  const n=h.fish.length,threat=f.len>h.power
  const height=fishes[f.key].height*f.len
  let side=0,forward=0,speed=rate
  const closePlayer=!threat&&(h.player.dash>0||h.fever>0)&&
    Math.abs(h.player.x-f.x)<h.player.len*.65+100&&Math.abs(h.player.y-f.y)<118
  const laneMargin=f.y-h.top<48?1:h.bottom-f.y<41?-1:0
  for(let j=0;j<n;j++){
    const o=h.fish[j]
    if(o===f||o.gone)continue
    const x=f.x-o.x,y=f.y-o.y,size=f.len+o.len
    if(Math.abs(x)>.52*size+151||Math.abs(y)>.226*size+78)continue
    const friend=f.school!=null&&o.school===f.school
    const threat2=o.len>h.power
    const horizontal=size*(friend?.437:.513)+7
    const vertical=(height+fishes[o.key].height*o.len)*.48+(friend?6:13)
    const px=x/horizontal,py=y/vertical
    const rx=(f.vx-o.vx)/horizontal,ry=(f.vy-o.vy)/vertical
    // Estimate the instant of closest approach in body-scaled coordinates.
    const look=clamp(-(px*rx+py*ry)/(rx*rx+ry*ry+.0001),0,friend?.263:.416)
    const nearX=px+look*rx,nearY=py+look*ry
    const future=nearX*nearX+nearY*nearY
    if(future>1.25)continue
    const d2=px*px+py*py
    const overlap=clamp(1.-d2)
    const early=clamp(1.-future*.8)*(1.-look*.943)
    const gain=friend?.76:threat&&!threat2?.61:!threat&&threat2?1.25:1.
    const push=gain*(102*overlap+79*early)
    let dir=Math.abs(y)>2?Math.sign(y):f.id>o.id?1:-1
    if(laneMargin&&dir!==laneMargin&&Math.abs(y)<12&&Math.abs(f.vx-o.vx)<87)dir=laneMargin
    side+=dir*push*(Math.abs(px)>.68?.846:1.)
    forward+=Math.sign(x)*push*(f.dir===o.dir?.45:.125)
    speed=Math.max(speed,4.28+overlap*2.6)
  }
  const yieldFactor=closePlayer?.315:1
  vx+=clamp(forward,-92,92)*yieldFactor
  vy+=clamp(side,-162,162)*yieldFactor
  const b=h.boss
  if(b&&b.mode!=='approach'){
    // First part around the incoming shark. The school keeps moving away
    // from its tail during the window when the exposed section can be bitten.
    const angle=b.pitch||0
    const s=Math.sin(angle),c=Math.cos(angle)
    const px=f.x-b.x
    const track=b.y+px*b.dir*s/Math.max(.5,c)
    const gap=f.y-track
    const lane=clamp(b.len*.154+height*.38+61,99,179)
    const ahead=px*b.dir
    const inPath=b.mode==='windup'||b.mode==='charge'
    if(inPath&&ahead>-b.len*.6&&Math.abs(gap)<lane){
      const dir=track<h.top+lane*.75?1:track>h.bottom-lane*.71?-1:gap<0?-1:1
      const push=clamp(1-Math.abs(gap)/lane)
      vy+=dir*(55+189*push)
      vx+=b.dir*s*push*31
      speed=Math.max(speed,6.61)
    }
    let endX=b.x,endY=b.y
    if(inPath&&b.stop!=null){
      endX=b.stop
      endY=b.y+(endX-b.x)*b.dir*s/Math.max(.5,c)
    }
    const dx=f.x-endX+.315*b.len*b.dir*c
    const dy=f.y-endY+.315*b.len*s
    const avoid=147+f.len*.214
    if(b.mode!=='exit'&&dx*dx+dy*dy<avoid*avoid){
      const dist=Math.sqrt(dx*dx+dy*dy)
      const k=clamp(1-dist/avoid)
      const drift=dy<0?-1:1
      vy+=drift*(73+223*k)
      vx+=Math.sign(dx)*(62+177*k)
      speed=Math.max(speed,7.81)
    }
  }
  if(f.y<h.top+60)vy+=clamp((h.top+60-f.y)*1.46,0,115)
  if(f.y>h.bottom-44)vy-=clamp((f.y-h.bottom+44)*1.7,0,115)
  return {vx,vy,rate:speed}
}


// Fish peel away from a warming fissure. A plume which has already
// overtaken a fish carries it briefly upwards, then back into clear water.
export function thermalCurrent(h,f,vx,vy,rate){
  for(const jet of h.hazards){
    if(jet.type!=='vent'||jet.t<.36||jet.t>jet.until-.24)continue
    const d=f.x-jet.x,ax=Math.abs(d)
    if(ax>179)continue
    const side=d<0?-1:1
    const t=clamp((jet.t-.36)/.94)
    const turnAt=64+f.len*.177+clamp(Math.abs(vx)*.21,11,45)
    if(f.dir!==side && ax<turnAt*t && f.heatTurn!==jet.id && f.x>0&&f.x<h.width){
      if(ax>22 && !f.mark && f.cool<2.4){
        setTurn(f,side)
        f.cool=1.07
        vx=side*Math.abs(vx)
      }
      f.heatTurn=jet.id
    }
    const push=clamp(1-ax/(turnAt+17))*t
    if(push>0){
      vx+=side*push*(jet.erupt?154:95)
      vy-=clamp((f.y-h.top)/116)*push*(jet.erupt?216:67)
      rate=Math.max(rate,4.64+push*2.4)
    }
  }
  return {vx,vy,rate}
}


// Trial columns are taller and much hotter than the campaign's fissures.
// A patrolling predator banks early when the plume starts boiling. A lunge
// already in flight remains committed, so the warning outside the vent counts.
export function bankFromPlume(h,f,steer){
  const jet=h.hazards[0]
  if(!jet?.course||jet.t<.19||jet.t>jet.warn+.87)return steer
  const offset=f.x-jet.x,side=offset>=0?1:-1
  const d=Math.abs(offset),first=h.ventCount===1
  const ahead=f.len*.405+Math.abs(f.vx)*.322+(first?169:99)
  if(f.dir===side||d>ahead||f.heatTurn===jet.id||d<24)return steer
  // A tell before the break. Large fish lift their head in the updraft.
  const k=clamp((jet.t-(first?.19:.74))/.72)
  if(!k)return steer
  const force=clamp((ahead-d)/66)*k
  const rate=Math.max(steer.rate,4.2)
  if(d>ahead-21||k<.6)return {vx:steer.vx*(1-.58*force),vy:steer.vy-62*force,rate}
  f.heatTurn=jet.id
  setTurn(f,side)
  f.cool=Math.max(f.cool,1.46)
  return {vx:side*Math.abs(steer.vx)*.91,vy:steer.vy-59,rate:6.55}
}
