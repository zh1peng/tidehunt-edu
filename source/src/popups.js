// Floating score feedback. Work in CSS px so the smallest landscape displays
// have the same separation as a monitor, regardless of rendering resolution.
import {clamp,num} from './catalog.js'
import {mutations} from './evolution.js'
import {objectives,bodyPoint} from './hunt.js'

const intersects=(a,b,pad=0)=>Math.abs(a.x-b.x)*2<a.w+b.w+pad&&Math.abs(a.y-b.y)*2<a.h+b.h+pad

// A new number must be clear for the whole rise, not only at spawn time.
// With many simultaneous hits the lowest-priority entry is folded into its
// neighbour. A pearl or a heart always takes precedence over an ordinary score.
export function popupSlot(from,view,occupied,important){
  const {w,h}=view
  const rise=clamp(h*.056,16,48)
  const textH=from.h,textW=from.w
  const left=textW*.5+7,right=w-left
  const top=textH*.5+rise+6,bottom=h-textH*.5-7
  const dx=textW*.5+12,dy=textH+6
  const gap=from.gap
  const spots=[[0,-gap],[-dx,-gap-dy*.6],[dx,-gap-dy*.6],[0,-gap-dy*1.35],
    [-dx*1.58,-gap*.45],[dx*1.58,-gap*.45],[0,gap+rise],[-dx,gap+dy*.74+rise],[dx,gap+dy*.74+rise],
    [-dx*2.18,-gap-1.56*dy],[dx*2.18,-gap-1.56*dy],[-dx*2.48,gap*.72+rise],[dx*2.48,gap*.72+rise],
    [-dx*3,-gap],[dx*3,-gap],[0,gap+dy*2.16+rise]]
  let best=null,lowest=Infinity
  for(let i=0;i<spots.length;i++){
    let [ox,oy]=spots[i]
    const x=clamp(from.x+ox,left,right),y=clamp(from.y+oy,top,bottom)
    const box={x,y:y-rise*.5,w:textW,h:textH+rise}
    let cost=i*1.17+.08*Math.abs(x-from.x)+.086*Math.abs(y-from.y)
    for(const b of occupied){
      if(intersects(box,b,5))cost+=b.weight??90
    }
    if(cost<lowest){lowest=cost;best={x,y,rise,w:textW,h:textH}}
  }
  if(!important&&lowest>=85)return null
  return best
}

// Keep feedback legible while protecting the swimmer's eyes, the approaching
// mouth of a predator and time-critical UI. A popup can fade where it stands,
// never jump to the opposite side of the screen as the camera moves.
export function quietZone(slot,obstructions){
  let cover=0
  for(const z of obstructions){
    const ax=Math.abs(slot.x-z.x)-(slot.w+z.w)*.5
    const ay=Math.abs(slot.y-z.y)-(slot.h+z.h)*.5
    const gap=Math.max(ax,ay)
    if(gap>13)continue
    const t=clamp((12-gap)/15)
    cover=Math.max(cover,t*t*(3-2*t))
  }
  return 1-.953*cover
}
function reserved(width,height){
  const portrait=width<=height,compact=height<540
  const scoreW=portrait?Math.min(158,width*.44):Math.max(compact?146:224,.221*width)
  const scoreH=portrait?131:compact?92:Math.max(127,height*.167)
  const middleW=portrait?width*.65:Math.max(230,width*.27)
  const missionH=Math.max(64,height*.129)
  const toolsW=portrait?99:compact?103:Math.max(128,width*.12)
  const lowerW=portrait?Math.min(width*.55,215):Math.max(209,.24*width)
  const lowerH=portrait?107:compact?77:Math.max(90,.147*height)
  return [
    {x:scoreW*.5,y:scoreH*.5,w:scoreW,h:scoreH,weight:160},
    {x:width*.5,y:missionH*.5,w:middleW,h:missionH,weight:170},
    {x:width-toolsW*.5,y:missionH*.5,w:toolsW,h:missionH,weight:160},
    {x:lowerW*.5,y:height-lowerH*.5,w:lowerW,h:lowerH,weight:150},
    {x:width-toolsW*.5,y:height-lowerH*.5,w:toolsW,h:lowerH,weight:150}
  ]
}
const progress=(a,clock)=>clamp((clock-a.t)/a.life)
const center=(a,now)=>a.y-progress(a,now)*a.rise

export class Popups {
  constructor(el,options){
    this.el=el
    this.active=[]
    this.options=options
  }
  clear(){
    this.active.length=0
    this.el.replaceChildren()
  }
  push(e,w,announcement,reservations=null){
    const heal=e.type==='heal'||e.heal
    const quest=(!w.endless&&e.special&&!e.boss||e.type==='special')
    const counter=e.type==='counter'
    if(counter&&!e.hp)return
    const important=!!(e.type==='scoreTrial'||e.type==='cargo'||e.type==='proc'||e.type==='supply'||quest||e.gold||e.boss||counter||heal)
    const points=e.boss?e.pts+1500:e.pts
    const wpx=innerWidth,hpx=innerHeight,scale=wpx/w.width
    const px=e.x*scale,py=e.y*scale
    const now=w.clock
    this.expire(now)
    let near=null,best=Infinity
    if(!important){
      for(const a of this.active){
        if(a.important||now-a.t>.49)continue
        const d=Math.hypot(px-a.u,py-a.v)
        if(d<best){best=d;near=a}
      }
    }
    const merge=()=>{
      near.points+=points
      near.el.textContent='+'+num(near.points)
      near.life=Math.min(1.2,near.life+.12)
      this.pop(near.el)
    }
    if(near&&now-near.t<.2&&best<Math.max(63,scale*129)){
      merge()
      return
    }
    const extra=e.id==='school'?'鱼群靠近':e.id==='frenzy'?'+1.2 秒':e.food&&!e.points?'饱食 +'+e.food+'%':'+'+e.points
    const text=e.type==='scoreTrial'?e.verb+' +'+e.by:e.type==='cargo'?'珍珠 '+e.n+' / 3':e.type==='supply'?'饱食 +'+e.food+'%':e.type==='proc'?mutations[e.id].name+' '+extra:heal?'生命 +1':quest?(e.item||objectives[w.level])+' +1':counter?'反击 +1':'+'+num(points||0)
    const font=important?clamp(wpx*.0131,14,26):clamp(wpx*.0156,17,30)
    const size=important?(text.length*.91+.25)*font:font*3.74
    const from={x:px,y:py,w:size,h:font+4,gap:Math.max(31,scale*(w.player.len*.33+29))}
    const box=reservations||reserved(wpx,hpx)
    const lead=bodyPoint(w.player,.326)
    const look=scale*(w.player.dash?.142:.244)
    box.push({x:lead.x*scale+w.player.vx*look,y:lead.y*scale+w.player.vy*look,
      w:clamp(w.player.len*scale*.45,41,177),h:Math.max(39,w.player.len*scale*.34),weight:171})
    box.push({x:w.player.x*scale,y:w.player.y*scale,w:w.player.len*scale*.84,h:w.player.len*scale*.48+9,weight:95})
    if(announcement&&!reservations)box.push({x:wpx*.5,y:hpx*(wpx>hpx?.22:.17),w:Math.min(wpx*.85,Math.max(wpx*.26,211)),h:56,weight:100})
    for(const f of this.active){
      const y=center(f,now),end=f.y-f.rise
      box.push({x:f.x,y:(y+end)/2,w:f.w,h:f.h+y-end,weight:113})
    }
    const slot=popupSlot(from,{w:wpx,h:hpx},box,important)
    if(!slot){
      if(near&&best<Math.max(159,scale*283))merge()
      return
    }
    const el=document.createElement('b')
    el.className=heal?'recover':important?'bonus':''
    el.textContent=text
    if(e.type==='proc')el.style.color=mutations[e.id].hue
    if(e.type==='scoreTrial'||e.type==='cargo')el.className='bonus'
    if(e.type==='supply')el.style.color='#eac4ff'
    this.el.append(el)
    this.active.push({...slot,t:now,u:px,v:py,points,el,important,life:important?1.18:.79})
    this.pop(el)
  }
  pop(el){
    if(!this.options.motion)return
    el.getAnimations().forEach(a=>a.cancel())
    // Scale the inner label around its own centre. Scaling the positioned
    // parent shifts the point of contact on the screen.
    if(!el.firstElementChild){
      const span=document.createElement('span')
      span.textContent=el.textContent
      el.replaceChildren(span)
    }
    el.firstElementChild.animate([{transform:'scale(.79)'},{transform:'scale(1.11)',offset:.38},{transform:'scale(1)'}],{duration:149,easing:'ease-out'})
  }
  expire(now){
    for(let i=this.active.length-1;i>=0;i--){
      const f=this.active[i]
      if(now-f.t>=f.life){f.el.remove();this.active.splice(i,1)}
    }
  }
  render(w,obstructions){
    let now=w.clock+(w.outro||0)
    this.expire(now)
    if(!this.active.length)return
    if(obstructions){
      const s=innerWidth/w.width
      const p=w.player
      obstructions.push({x:p.x*s,y:p.y*s,w:p.visLen*s*.54,h:p.visLen*s*.289})
      for(const f of w.fish){
        if(f.len<=p.len||f.gone)continue
        const bite=bodyPoint(f,.351)
        const r=Math.max(18,f.len*s*.169)
        obstructions.push({x:bite.x*s,y:bite.y*s,w:r,h:r})
      }
    }
    for(const f of this.active){
      const a=progress(f,now)
      const y=this.options.motion?center(f,now):f.y-f.rise*.25
      f.el.style.transform='translate3d('+Math.round(f.x)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%)'
      const clear=obstructions?quietZone({x:f.x,y,w:f.w,h:f.h},obstructions):1
      f.el.style.opacity=clamp((1-a)*2.45)*clear
    }
  }
}

