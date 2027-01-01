import {bodyPoint} from './hunt.js'
import {clamp} from './catalog.js'

const keys={score:'.leftHUD',mission:'.mission',tools:'.tools',growth:'.growth',genes:'.genes',dash:'.dashSlot',notice:'.ann',tip:'.tip'}
const overlap=(a,b,gap=8)=>Math.abs(a.x-b.x)*2<a.w+b.w+gap*2&&Math.abs(a.y-b.y)*2<a.h+b.h+gap*2
const rect=(x,y,w,h=w)=>({x,y,w,h})
const point=(p,s,r)=>rect(p.x*s,p.y*s,r*2)

export function playerPennant(p,scale){
  const size=clamp(innerWidth*.0192,18,42)
  return rect(p.x*scale,(p.y-p.visLen*(.29+.21*Math.abs(Math.sin(p.pitch))))*scale-10,size,size*.78)
}

// Return arrow exclusions in the local coordinates of the tilted lane.
// Using the same spine as combat keeps the eye clear at any aspect ratio.
// Only guide chevrons and the inner hairline are cut. Both danger edges stay.
export function laneCutout(w,scale,x,y,angle,length,size){
  const c=Math.cos(angle),s=Math.sin(angle)
  const p=w.player
  const r=Math.max(11,p.visLen*scale*.21)
  const centers=[]
  for(const at of [-.294,.035,.323]){
    const v=bodyPoint(p,at)
    const dx=v.x*scale-x,dy=v.y*scale-y
    const u=dx*c+dy*s,h=dy*c-dx*s
    if(u<-r||u>length+r||Math.abs(h)>size*.5+r)continue
    centers.push('radial-gradient(circle at '+Math.round(u)+'px '+Math.round(h+size*.5)+'px,transparent '+
      Math.round(r*.76)+'px,#000 '+Math.round(r*1.39)+'px)')
  }
  return centers.join(',')
}
export function liftThermal(x,sourceY,r,boxes){
  let y=sourceY
  for(const k of ['growth','dash','tip']){
    const b=boxes[k]
    if(!b||Math.abs(x-b.x)>b.w*.5+r+4)continue
    const edge=b.y-b.h*.5
    if(y>=edge-r-6)y=edge-r-8
  }
  return Math.max(r+5,y)
}

export function missionSlot(view,areas,focus,current=0){
  const main=areas.mission, gap=14
  if(!main||!main.w||!areas.score||!areas.tools)return 0
  const mid=view*.5
  const leftEdge=areas.score.x+areas.score.w/2+gap
  const rightEdge=areas.tools.x-areas.tools.w/2-gap
  const canFit=x=>x-main.w*.5>=leftEdge&&x+main.w*.5<=rightEdge
  const choices=[current,0,Math.min(view*.716,rightEdge-main.w*.5)-mid,
    Math.max(view*.299,leftEdge+main.w*.5)-mid]
  for(const shift of choices){
    const x=mid+shift
    if((!shift||canFit(x))&&!focus.some(b=>overlap(b,{...main,x},11)))return shift
  }
  return null
}

// Track stable HUD dimensions. Fast frames do not have to measure every element
// or wait for layout. ResizeObserver fires for font and number-width changes too.
export class HudSpace {
  constructor(el){
    this.el=el
    this.box={}
    this.nodes={}
    this.now=0
    this.recoverAt=0
    this.offset=0
    this.tipX=this.tipY=this.noticeY=0
    this.invalid=true
    this.ro=new ResizeObserver(()=>{this.invalid=true})
    for(const [key,selector] of Object.entries(keys)){
      const node=this.nodes[key]=el.querySelector(selector)
      this.ro.observe(node)
    }
  }
  dispose(){this.ro.disconnect()}
  measure(){
    if(!this.invalid||this.el.hidden)return
    this.invalid=false
    for(const [key,node] of Object.entries(this.nodes)){
      const {width:w,height:h,left,top}=node.getBoundingClientRect()
      if(!w||!h){delete this.box[key];continue}
      this.box[key]=rect(key==='mission'?innerWidth/2:left+w*.5,top+h*.5,w,h)
    }
    const {genes,growth:g}=this.box
    if(genes&&g){
      const upper=Math.min(genes.y-genes.h/2,g.y-g.h/2),bottom=g.y+g.h/2
      const l=Math.min(g.x-g.w/2,genes.x-genes.w/2),r=Math.max(g.x+g.w/2,genes.x+genes.w/2)
      this.box.growth=rect((l+r)/2,(upper+bottom)/2,r-l,bottom-upper)
      delete this.box.genes
    }
    const n=this.box.notice
    if(n){
      n.y-=this.noticeY
      this.noticeY=0
      if(!this.el.dataset.ending){
        let min=0
        for(const key of ['tools','score','mission']){
          const box=this.box[key]
          if(!box||Math.abs(box.x-n.x)>(n.w+box.w)*.5+3)continue
          min=Math.max(min,box.y+(n.h+box.h)*.5+6)
        }
        this.noticeY=Math.max(0,min-n.y)
      }
      n.y+=this.noticeY
      this.nodes.notice.style.translate='0 '+Math.ceil(this.noticeY)+'px'
    }
    // Reflow the temporary lesson around both bottom instruments. Measure
    // relative to its unshifted origin so repeated resize never compounds it.
    const {tip,growth,dash}=this.box
    if(tip&&growth&&dash){
      const gap=10
      tip.x-=this.tipX;tip.y-=this.tipY
      const min=growth.x+growth.w*.5+gap+tip.w*.5
      const max=dash.x-dash.w*.5-gap-tip.w*.5
      const ceiling=Math.min(growth.y-growth.h*.5,dash.y-dash.h*.5)-tip.h*.5-gap
      this.tipX=this.tipY=0
      if(tip.y>ceiling){
        if(min<=max)this.tipX=clamp(tip.x,min,max)-tip.x
        else this.tipY=ceiling-tip.y
      }
      tip.x+=this.tipX;tip.y+=this.tipY
      this.nodes.tip.style.translate=this.tipX+'px '+this.tipY+'px'
    }
  }
  focus(w){
    const s=innerWidth/w.width,p=w.player,len=p.visLen*s
    const eye=bodyPoint(p,.336)
    const face=point(eye,s,Math.max(18,len*.13))
    const body=point(p,s,Math.max(13,len*.119))
    // Lead the eye enough to begin moving before the fish reaches the type.
    const ahead={...face,x:face.x+clamp(p.vx*s*.116,-80,80),y:face.y+clamp(p.vy*s*.122,-72,72)}
    const priority=[face,body,ahead,playerPennant(p,s)]
    if(w.boss?.mode==='weak')priority.push(point(bodyPoint(w.boss,-.315),s,Math.max(29,w.boss.len*s*.094)))
    return priority
  }
  zones(w){
    const areas=[]
    for(const [key,b] of Object.entries(this.box)){
      if(!b)continue
      if(key==='notice'&&this.nodes.notice.hidden)continue
      areas.push({...b,x:b.x+(key==='mission'?this.offset:0),w:b.w+15,h:b.h+14,weight:185})
    }
    if(!areas.length)return null
    areas.push(...this.focus(w).map(b=>({...b,weight:99})))
    return areas
  }
  place(w){
    this.measure()
    const boxes=this.box,mission=this.nodes.mission
    if(!boxes.mission||w.done)return
    const focus=this.focus(w),now=w.clock
    const collision=box=>box&&focus.some(b=>overlap(box,b,11))
    if(collision(boxes.mission))this.recoverAt=now+.235
    const shift=now<this.recoverAt?missionSlot(innerWidth,boxes,focus,this.offset):0
    // A narrow phone cannot accommodate a third column. Give the fish priority
    // without moving any touch targets or decreasing the available swim area.
    mission.classList.toggle('shelter',shift===null)
    if(shift!==this.offset){
      this.offset=shift||0
      mission.style.setProperty('--dock',Math.round(this.offset)+'px')
      mission.classList.toggle('docked',!!this.offset)
    }
    for(const k of ['score','growth','tools','dash','tip']){
      const hit=collision(boxes[k])
      if(hit)this[k+'Until']=now+.181
      this.nodes[k].classList.toggle('inWay',now<(this[k+'Until']||0))
    }
    if(!this.nodes.notice.hidden&&boxes.notice){
      const n=boxes.notice
      let quiet=collision(n)
      if(!quiet){
        const scale=innerWidth/w.width
        for(const f of w.fish){
          if(f.len<=w.player.len)continue
          const bite=point(bodyPoint(f,.35),scale,Math.max(13,f.len*scale*.085))
          if(overlap(n,bite,6)){quiet=true;break}
        }
      }
      this.nodes.notice.classList.toggle('inWay',quiet)
    }
  }
}


// One position for the entire countdown. Preserve the eye, pennant and
// the first route even at the narrowest supported size.
export function startSlot(w,view,high,diameter,boxes,focus){
  const s=view/w.width,t=w.trial
  const rects=focus.map(b=>({...b,weight:1e6}))
  for(const b of Object.values(boxes))if(b)rects.push({...b,weight:1e6})
  if(t.target)rects.push({...point(t.target,s,(t.target.r||42)*s+7),weight:28000})
  for(const a of w.hazards){
    rects.push({...point(a,s,52*s),weight:8300})
  }
  for(const f of w.fish){
    const goal=t.marked.has(f.id)
    if(!goal&&f.len<=w.player.len)continue
    rects.push({...rect(f.x*s,f.y*s-12,f.len*s+9,f.len*.48*s+34),weight:goal?32000:810})
  }
  let best
  for(const v of [.263,.306,.351,.669,.733,.55,.414,.79]){
    for(const u of [.5,.374,.626,.29,.71,.21,.79]){
      const b=rect(view*u,high*v,diameter)
      if(b.x<diameter*.54||b.x>view-diameter*.54)continue
      let cost=Math.abs(.5-u)*310+Math.abs(.25-v)*288
      for(const a of rects)if(overlap(a,b,6))cost+=a.weight
      if(!best||cost<best.cost)best={...b,cost}
    }
  }
  return best
}
