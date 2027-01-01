import {icon} from '../../icons.js'
import {picture} from '../../assets.js'

// Coordinates come from the same anchors as fish motion and pointer hits.
// Showing an example route never exposes the leg the child will have to sail.
const compassRose=(show,done)=>`<button type="button" class="pilot-rose ${show?'expanded':''}" ${done?'disabled':'data-do="map-reminder"'} aria-label="北在上方，听行走说明">
  <svg viewBox="-30 -30 60 60" aria-hidden="true">
    <circle r="28" fill="#002038b0" stroke="#7cdbed" stroke-width=".9"/>
    <circle r="24" fill="none" stroke="#ceffffa6" stroke-width="2.5" stroke-dasharray="1 5.28"/>
    <path d="M0 -20 5 -5 20 0 5 5 0 20 -5 5 -20 0 -5 -5Z" fill="#9be0eb" stroke="#113d5d" stroke-width=".5"/>
    <path d="M0 -20 0 0 6 5Z M-20 0 0 0 -5 5Z M20 0 0 0 5 -5Z M0 20 0 0 -5 -5Z" fill="#3187a6"/>
    <path d="M0 -24 8 9 0 4 -8 9Z" fill="#ffe1a4"/>
    <path d="M0 -24 0 4 8 9Z" fill="#fea744"/>
    <circle r="2.8" fill="#fffce7" stroke="#eeb35b"/>
  </svg>
  <b>北</b>${show?'<i>东</i><i>南</i><i>西</i>':''}
</button>`

export function mapNodes(w,t){
  const r=w.run
  const origin=r.taken.at(-1)??r.step.start
  const current=t.i===origin
  const visited=r.taken.flatMap((x,i)=>t.i===x?[i+1]:[])
  const hint=!w.trip.challenge||r.wrong>=0||r.show
  const role=hint&&r.segment?.example?.indexOf(t.i)
  const image=t.decoration?`<img class="chart-photo" src="${picture(t.decoration)}" alt="" draggable="false">`:''
  const mark=visited.length>1?visited.join('·'):current?(r.done?icon('check'):icon('flag')):visited.join('')
  const label=visited.length?'第 '+visited.join('、')+' 站':''
  return `<span class="chart-disc${role===0?' lead-in':role===1?' lead-out':''}">${image}</span>
    <span class="chart-name">${t.pick.label}</span>${mark?`<span class="pilot-flag" aria-label="${label}">${mark}</span>`:''}`
}
export function chart(w){
  const r=w.run,s=r.step
  const pos=i=>[w.sites[i].x/w.width*1000,w.sites[i].y/w.height*1000]
  const points=ids=>ids.map(i=>pos(i).join(',')).join(' ')
  const mesh=[[0,2],[3,5],[6,8],[0,6],[1,7],[2,8]]
  const trail=[s.start,...r.taken]
  const detailed=!w.trip.challenge||r.show
  const sample=!r.done&&(detailed||r.wrong>=0)&&r.segment?.example
  const equal=(a,b,x,y)=>a===x&&b===y||a===y&&b===x
  const edges=[]
  for(const [j,stop] of trail.slice(1).entries()){
    const prev=trail[j]
    if(sample&&equal(prev,stop,...sample))continue
    edges.push([prev,stop])
  }
  // An out-and-back must show two directions. Offset both the shafts
  // and arrowheads perpendicular to the course, in screen-space units.
  const lane=(a,b,model)=>{
    if(model||!edges.some(([x,y])=>a===y&&b===x))return [0,0]
    const gap=Math.min(w.width,w.height)*.024
    return Math.abs(a-b)===3?[Math.sign(b-a)*gap*1000/w.width,0]:[0,Math.sign(a-b)*gap*1000/w.height]
  }
  const line=(a,b,model=false)=>{
    const [x,y]=pos(a),[u,v]=pos(b),t=x===u?.31:.205
    const path=[[x+(u-x)*t,y+(v-y)*t],[u+(x-u)*t,v+(y-v)*t]]
    const [dx,dy]=lane(a,b,model)
    return `<polyline transform="translate(${dx} ${dy})" class="${model?'model-way':'sail-wake'}" points="${path.map(p=>p.join(',')).join(' ')}"/>`
  }
  const lead=sample?line(...sample,true):''
  const mid=(a,b,model=false)=>{
    const [x,y]=pos(a),[x1,y1]=pos(b)
    const angle=b-a===1?0:b-a===3?90:b-a===-1?180:-90
    const [dx,dy]=lane(a,b,model)
    const at='left:'+((x+x1+2*dx)/20)+'%;top:'+((y+y1+2*dy)/20)+'%;rotate:'+angle+'deg'
    return `<i class="sail-arrow ${model?'outward':''}" data-link="${a}-${b}" style="${at}"></i>`
  }
  const travelled=edges.map(([a,b])=>mid(a,b)).join('')
  return `<div class="pilot-map${r.done?' illuminated':''}">
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">
      ${mesh.map(e=>`<polyline class="grid-line" points="${points(e)}"/>`).join('')}
      ${edges.map(e=>line(...e)).join('')}
      ${lead}
    </svg>${travelled}${sample?mid(...sample,true):''}
  </div>${compassRose(detailed,r.done)}`
}

