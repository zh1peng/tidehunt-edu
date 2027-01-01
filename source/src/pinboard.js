import {clamp,fishes} from './catalog.js'
import {bodyPoint,lungeSpeed,lungeDuration,jawRadius} from './hunt.js'
import {contours,proportions} from './contours.js'

// Keep each mark over the animal that owns it. In a crowd a pointer may slide
// towards the head or tail, but a marker must not jump between fish each frame.
const sites=[
  [0,-1,0],[.181,-1,.52],[-.19,-1,.72],[.305,-1,1.26],[-.323,-1,1.73],
  [.052,1,3.32],[.238,1,3.79],[-.237,1,4.19]
]
function hull(f,s,role=0){
  const width=(f.visLen||f.len)*s
  const v=bodyPoint(f,.41)
  return {id:f.id,role,x:f.x*s,y:f.y*s,dx:(v.x-f.x)*s,dy:(v.y-f.y)*s,
    radius:width*(.04+fishes[f.key].height*.424),w:width}
}
function backHeight(f,at,side,r,arc){
  const outline=contours[f.key]
  const n=(outline.length>>1)-1
  const field=(.5-at)*n,atU=Math.round(field)
  const offset=Number(side===1)
  const around=Math.max(1,Math.min(8,Math.ceil(n*(r+3)/Math.max(80,arc))))
  let edge=0
  for(let i=atU-around;i<=atU+around;i++){
    const v=outline[2*i+offset]*.001
    edge=Math.max(edge,(v-.5)*side)
  }
  return Math.max(.053,edge*proportions[f.key])
}
const pad=(x,y,rx,ry=rx,role=1)=>({x,y,rx,ry,role})
function boxCost(x,y,r,p){
  const dx=Math.abs(x-p.x)-p.rx-r,dy=Math.abs(y-p.y)-p.ry-r
  const margin=Math.max(dx,dy)
  return margin>4?0:p.role*(6+Math.min(47,4-margin)*1.6)
}
function fishCost(x,y,r,cap){
  const dx=x-cap.x,dy=y-cap.y
  const t=clamp((dx*cap.dx+dy*cap.dy)/(cap.dx*cap.dx+cap.dy*cap.dy+.0001),-1,1)
  const a=dx-cap.dx*t,b=dy-cap.dy*t
  const limit=cap.radius*(1-.391*t*t)+r+4
  const d2=a*a+b*b
  if(d2>limit*limit)return 0
  return (3+(limit-Math.sqrt(d2))*1.62)*(cap.role||1)
}
export class Pinboard{
  constructor(){
    this.last=new WeakMap()
    this.fish=[];this.avoid=[]
  }
  begin(w,s,space,crest){
    this.w=w.width*s;this.h=w.height*s;this.scale=s
    this.clock=w.clock;this.fish.length=0;this.avoid.length=0
    this.fish.push(hull(w.player,s,2.55))
    if(w.boss)this.fish.push(hull(w.boss,s,1.54))
    this.avoid.push(pad(crest.x,crest.y,crest.w*.55,crest.h*.61,3.1))
    for(const f of w.fish){
      if(f.gone||f.x<-.55*f.len||f.x>w.width+f.len*.55)continue
      this.fish.push(hull(f,s))
      if(f.mode==='windup'){
        const v=bodyPoint(f,.355),span=lungeSpeed(f,w)*lungeDuration(f)*s*.5
        const dx=f.aimX*span,dy=f.aimY*span
        this.fish.push({id:f.id,x:v.x*s+dx,y:v.y*s+dy,dx,dy,radius:jawRadius(f)*s*1.53,role:1.04})
      }
    }
    for(const a of w.hazards){
      if(a.type==='jelly'){
        this.avoid.push(pad(a.x*s,(a.y+13)*s,44*s,57*s,2.32))
        if(a.available||a.sting)this.avoid.push(pad(a.x*s,(a.y-41)*s-7,12,13,2.31))
      }else if(a.type==='shell'){
        this.avoid.push(pad(a.x*s,a.y*s,49*s,36*s))
        if(a.available)this.avoid.push(pad(a.x*s,(a.y-42)*s-7,12,13,1.91))
      }else if(a.type==='vent'&&!a.erupt){
        this.avoid.push(pad(a.x*s,this.h*.5,38*s,this.h*.5,.41))
      }
    }
    for(const [key,b] of Object.entries(space.box)){
      if(!b||space.nodes[key]?.hidden)continue
      this.avoid.push(pad(b.x+(key==='mission'?space.offset:0),b.y,b.w*.5,b.h*.5,key==='notice'?.61:1.45))
    }
  }
  position(f,armed=false){
    const s=this.scale,arc=f.len*s
    const prev=this.last.get(f)
    const r=armed?clamp(this.w*.0172,19,34)*.77:clamp(this.w*.0142,16,28)*.52
    const v=bodyPoint(f,1)
    const ax=(v.x-f.x)*s,ay=(v.y-f.y)*s
    let candidate=null
    for(let i=0;i<sites.length;i++){
      const [at,side,penalty]=sites[i]
      const x0=f.x*s+at*ax
      const y0=f.y*s+at*ay
      const height=backHeight(f,at,side,r,arc)*arc
      const delta=height+r+clamp(arc*.019,2.5,9)+Math.abs(f.pitch)*arc*.094
      const x=clamp(x0,r+4,this.w-r-4)
      const y=clamp(y0+delta*side,r+4,this.h-r-4)
      let cost=penalty+Math.abs(x0-x)+Math.abs(y-y0-delta*side)*1.74
      for(const a of this.avoid)cost+=boxCost(x,y,r,a)
      for(const b of this.fish)if(f.id!==b.id)cost+=fishCost(x,y,r,b)
      if(i===prev?.at)cost-=this.clock<prev.until?6.4:1.53
      if(!candidate||cost<candidate.cost){
        const targetX=f.x*s+at*.835*ax
        const targetY=f.y*s+at*.835*ay+height*side*.82
        candidate={at:i,x,y,cost,dx:targetX-x,dy:targetY-y,r}
      }
      // The preferred mark is clear. No need to evaluate the other stations.
      if(!i&&cost<=0&&(!prev?.at||this.clock>=prev.until))break
    }
    const p=candidate
    this.last.set(f,{at:p.at,until:p.at===prev?.at?prev.until:this.clock+.228})
    this.avoid.push(pad(p.x,p.y,r+2,r+2,2.96))
    return p
  }
}
export function leader(node,p){
  const guide=p.at!==0&&Math.hypot(p.dx,p.dy)>p.r+3
  if(guide){
    if(!node.hasAttribute('data-led'))node.dataset.led='true'
    node.style.setProperty('--pin-axis',Math.atan2(p.dy,p.dx).toFixed(3)+'rad')
    node.style.setProperty('--pin-span',Math.round(Math.hypot(p.dx,p.dy))+'px')
  }else if(node.hasAttribute('data-led'))delete node.dataset.led
}
