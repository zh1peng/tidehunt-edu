import {mailPort} from './term/stationery.js'
import {tray,proofPort} from './term/strand.js'
import {clamp} from '../catalog.js'
import {station,approach} from './term/formation.js'
import {directions} from './numbers.js'

// Shared geometry for the simulation, WebGL models, DOM labels, taps, and
// replay diagnostics. A resize keeps the same node IDs and outstanding goals.
import {stagePoint,frontRow} from './term/show.js'
export function point(w,x,y){return {x:w.width*x,y:w.height*y}}
export function regular(w,n,i){
  const tall=w.width/w.height<.91
  const a=tall?[
    [[.5,.6]],
    [[.265,.43],[.73,.64]],
    [[.26,.39],[.74,.49],[.34,.705]],
    [[.255,.408],[.745,.408],[.255,.694],[.745,.694]],
    [[.225,.36],[.73,.36],[.495,.536],[.24,.709],[.76,.709]],
    [[.22,.35],[.74,.35],[.22,.54],[.74,.54],[.22,.732],[.74,.732]]
  ]:[
    [[.63,.55]],
    [[.285,.55],[.72,.53]],
    [[.184,.57],[.5,.435],[.815,.57]],
    [[.145,.46],[.385,.64],[.62,.44],[.855,.615]],
    [[.177,.414],[.50,.41],[.823,.414],[.33,.69],[.67,.69]],
    [[.18,.417],[.5,.417],[.82,.417],[.18,.69],[.5,.69],[.82,.69]]
  ]
  const [x,y]=a[n-1]?.[i]||[(i+.5)/n,.57]
  return point(w,x,y)
}

export function grid(w,dx,dy){
  const sz=Math.min(w.width*.302,w.height*(w.tightSea&&w.currentStep?.atlas?.158:.198))
  return {x:w.width*.5+dx*sz,y:w.height*.534+dy*sz}
}
export function origin(path){
  let x=0,y=0
  for(const j of path){x+=directions[j].dx;y+=directions[j].dy}
  return {x,y}
}
export function rulerX(w,index,max){
  return w.width*(.09+.82*index/max)
}
export function anchor(w,kind,pick,n,i){
  if(w.currentStep?.mail==='format')return mailPort(w,i)
  if(kind==='proof')return tray(w,pick)
  if(kind==='cast')return stagePoint(w,i)
  if(kind==='fleet')return station(w,i)
  if(kind==='seamap'){
    // Reserving two rows of water for ordinary swimming would leave no
    // space for an actual north/south comparison. Keep a fixed 3x3 chart.
    const narrow=w.width/w.height<.91
    const dx=narrow?.309:Math.min(.282,.481*w.height/w.width)
    const dy=narrow?w.tightSea?.147:.176:.194
    return point(w,.5+dx*(i%3-1),.527+(Math.floor(i/3)-1)*dy)
  }
  if(kind==='compass'){
    const prev=origin(w.run.taken)
    const x=prev.x+pick.dx,y=prev.y+pick.dy
    return {...grid(w,x,y),hidden:Math.abs(x)>1||Math.abs(y)>1}
  }
  if(kind==='ruler')return {x:rulerX(w,i,w.run.step.max),y:w.height*.606}
  if(kind==='metre')return point(w,.115+.77*i/(n-1),.60)
  if(kind==='lamp'){
    return w.width/w.height<.91?point(w,...[[.246,.414],[.754,.414],[.5,w.tightSea?.606:.665]][i]):
      point(w,.191+.309*i,i===1?.47:.56)
  }
  if(kind==='recipient'){
    const narrow=w.width/w.height<.91
    return narrow?point(w,...[[.249,.464],[.751,.464],[.5,.68]][i]):point(w,(i+.5)/n,.59)
  }
  if(kind==='parcel'){
    const narrow=w.width/w.height<.91,rows=narrow&&n>=7?3:2
    const col=Math.ceil(n/rows),row=Math.floor(i/col),span=Math.min(n-row*col,col)
    const y=rows===3?.376+row*.166:.436+row*.232
    return point(w,.04+.92*((i%col+.5)/span),y)
  }
  if(kind==='numeral'||kind==='formula'){
    const n1=kind==='formula'?w.run.step.picks.filter(p=>p.role==='value').length:5
    const row=i<n1?0:1,cols=row?n-n1:n1,col=row?i-n1:i
    const span=cols<=2?.63:cols===3?.793:.91
    if(kind==='formula'&&w.currentStep.shop!=null&&w.trip.challenge&&!w.run.show){
      const y=w.height>w.width?.427:.464
      return point(w,.5+(row?.91:.876)*((col+.5)/cols-.5),row?.68:Math.max(y,(w.shopHead||0)+.092))
    }
    return point(w,.5+span*((col+.5)/cols-.5),row?w.tightSea?.67:.715:.535)
  }
  if(kind==='retrieve'||kind==='phonics'||w.run?.step.definition){
    if(n<=3)return point(w,(i+.5)/n,.561+.028*(i%2))
    const cols=Math.ceil(n/2),row=i>=cols?1:0
    return point(w,((i%cols)+.5)/(row?n-cols:cols),row?.709:.472)
  }
  if(w.run?.step?.signal){
    if(n===3)return point(w,(i+.5)/3,.532+.101*(i%2))
    return point(w,.239+.522*(i%2),i<2?.457:.687)
  }
  if(kind==='path'){
    if(n===4){
      // Preserve two clear lines for the speaker, listener and quote.
      const quoted=(w.run?.step?.post||w.run?.card?.skill==='signal')&&w.width/w.height<.96
      return point(w,.243+.513*(i%2),quoted?(i<2?.507:.721):(i<2?.451:.697))
    }
    const tall=w.width/w.height<.91
    const pt=tall?(n===3?[[.248,.463],[.745,.532],[.35,.717]]:[[.265,.469],[.733,.673]]):
      (n===3?[[.196,.59],[.50,.517],[.808,.604]]:[[.279,.55],[.729,.58]])
    return point(w,...pt[i])
  }
  if(w.currentStep?.flow){
    const tall=w.width/w.height<.91
    if(tall||n>=3)return point(w,(i+.5)/n,kind==='digits'?.684:.652)
    return point(w,.262+.476*i,.64)
  }
  if(kind==='census'){
    const narrow=w.width/w.height<.91
    const r=narrow?2:Math.ceil(n/2),rows=Math.ceil(n/r),row=Math.floor(i/r)
    return point(w,((i%r)+.5)/Math.min(r,n-row*r),rows===2?.487+row*.197:.433+row*.139)
  }
  if(kind==='quota'){
    const narrow=w.width/w.height<.91
    if(narrow){
      if(n===2)return point(w,.26+.48*i,.617)
      return point(w,...[[.25,.484],[.75,.491],[.49,.693]][i])
    }
    return point(w,n===2?.302+.396*i:.186+.314*i,i===1&&n===3?.655:.608)
  }
  if(kind==='line'){
    if(w.width/w.height<1.12)return point(w,.335,.35+i*.184+(n===2?.063:0))
    return point(w,(i+.5)/n,.54)
  }
  if(kind==='shell'||kind==='findShell')return point(w,.17+.66*i/(n-1),.667-.08*(i%2))
  if(kind==='hunt'&&n===1)return point(w,.70,.5)
  const p=regular(w,n,i)
  const s=w.run?.step
  if(s?.rows)return point(w,(i+.5)/n,.665)
  if((s?.bars&&kind==='gate')||s?.units||s?.lineup||s?.estimate||s?.tape){
    if(w.width/w.height<.91){
      if(n<=3)return point(w, (i+.5)/n,.62)
      return point(w,.24+.52*(i%2),i<2?.518:.716)
    }
    p.y=w.height*(.61+Math.cos(i*2)*.047)
  }
  return p
}
export function shoalOffset(w,site,n,i){
  const cols=n===4?2:Math.min(3,n)
  const rows=Math.ceil(n/cols),row=Math.floor(i/cols),onRow=Math.min(cols,n-row*cols)
  if(site.kind==='quota'){
    const tall=w.width/w.height<.91
    const gap=clamp(Math.min(w.width*(tall?.37:.227)/cols,w.height*.091),28,68)
    const dy=clamp(Math.min(gap*.67,w.height*(tall?.043:.055)),19,37)
    return {x:(i%cols-(onRow-1)/2)*gap,y:(row-(rows-1)/2)*dy+(i%2?1.6:-1.6),len:gap*.9}
  }
  const gap=clamp(w.width*.189/cols,39,68)
  return {x:(i%cols-(onRow-1)/2)*gap,y:(row-(rows-1)/2)*39+(i%2?3:-3),len:gap*.92}
}
export function siteRadius(w,t){
  if(t.kind==='proof'){
    const box=tray(w,t.pick)
    return Math.min(56,box.width*.416,box.height*.453)
  }
  if(t.kind==='fleet')return Math.min(w.width*.149,w.height*.104)
  if(t.kind==='seamap')return Math.min(w.width*.115,w.height*.074,71)
  if(t.kind==='lamp')return Math.min(w.width*.108,w.height*.127,93)
  if(t.kind==='haven')return Math.min(83,w.height*.11,w.width*.122)
  if(t.boss)return 49
  if(['numeral','formula'].includes(t.kind))return Math.min(48,w.height*.08,w.width*.081)
  if(t.kind==='quota')return Math.min(86,w.width*(w.width/w.height<.91?.17:.105))
  if(t.kind==='ruler')return Math.min(37,w.width*.372/w.run.step.max)
  if(t.kind==='compass')return Math.min(44,w.height*.064)
  if(t.kind==='metre')return Math.min(47,w.width*.076)
  if(t.flock?.length>1)return Math.min(86,w.width*.11)
  if(t.hazard)return 57
  if(t.prey)return clamp(t.prey.len*.358,36,78)
  return Math.min(52,w.width*.089)
}

// The protagonist is larger than an individual fish in a counted school.
// If it stops over those fish, move it the shortest safe distance away.
// Never move the objective, or accept contact during this automatic glide.
export function mooring(w){
  const p=w.player,wide=w.width/p.len
  if(w.leg==='gift'){
    const over=w.sites.some(t=>!t.gone&&t.hazard&&
      Math.abs(t.x-p.x)<(p.len*.52+t.hazard.size*.49)&&Math.abs(t.y-p.y)<p.len*.244+t.hazard.size*.57)
    if(!over)return null
    return point(w,.5,w.width/w.height<.96?.406:.47)
  }
  const activity=w.currentStep
  if(activity?.board){
    const place=proofPort(w)
    return Math.hypot(p.x-place.x,p.y-place.y)>11?place:null
  }
  if(activity?.cast){
    const place=frontRow(w)
    return Math.hypot(p.x-place.x,p.y-place.y)>11?place:null
  }
  if(activity?.fleet){
    const good=approach(w)
    return Math.hypot(p.x-good.x,p.y-good.y)>19?good:null
  }
  if(activity?.kind==='formula'||activity?.kind==='numeral'){
    // Keep the hunter out from under the chart while waiting.
    const panel=activity.shop!=null&&(!w.trip.challenge||w.run.show)||activity.lampChart||activity.bars||activity.manifest||activity.visual||activity.wordIndex||activity.dataRows||activity.scale||
      activity.matrix||activity.subgroup||(activity.model||activity.addends)&&(w.run.show||!w.trip.challenge)
    const y=panel?(w.width/w.height<.91?.639:.624):.359
    const pos=point(w,p.x<w.width*.5?.44:.56,y)
    return Math.hypot(p.x-pos.x,p.y-pos.y)>21?pos:null
  }
  if(w.tide){
    const nearTarget=w.sites.some(t=>!t.gone&&Math.abs(t.x-p.x)<p.len*.52+w.width*.086&&
      Math.abs(t.y-p.y)<Math.max(w.height*.095,p.len*.35))
    if(p.y>w.height*.485&&!nearTarget)return null
    return point(w,.5,w.height>w.width?.518:.49)
  }
  const school=w.sites.flatMap(t=>t.gone||t.hidden?[]:
    ['gate','lamp','spell','ripple','operation','formula','numeral'].includes(t.kind)?[{x:t.x,y:t.y,len:Math.min(w.width*.25,w.height*.16)}]:
    t.kind==='shell'?[{x:t.x,y:t.y-w.height*.035,len:t.hazard.size*.82}]:
    t.kind==='path'?[{x:t.x,y:t.y-w.height*.027,len:w.height*.163}]:t.flock).filter(a=>!a.gone)
  if(!school.length)return null
  const diagram=w.currentStep?.flow||w.currentStep?.units||w.currentStep?.bars||w.currentStep?.rows||['shell','census'].includes(w.currentStep?.kind)
  const narrow=w.width/w.height<.91
  const reserved=q=>{
    if(!diagram)return Infinity
    const x=w.width*.5
    // Leave a lane between the body of the player and the counting panels,
    // including a little breathing room for the star along the dorsal fin.
    const dx=Math.abs(q.x-x)/(w.width*(narrow?.45:.369)+p.len*.45)
    const centre=w.tide?.367:narrow?.317:.329
    const dy=Math.abs(q.y-w.height*centre)/(w.height*(w.tide?.083:narrow?.049:.078)+p.len*.28)
    return Math.max(dx,dy)
  }
  const space=q=>school.reduce((a,f)=>{
    const dx=(q.x-f.x)/(p.len*.55+f.len*.6+11)
    const dy=(q.y-f.y)/(p.len*.21+f.len*.39+19)
    return Math.min(a,Math.hypot(dx,dy))
  },reserved(q))
  if(space(p)>1.12)return null
  let best=-Infinity,empty=null
  const edge=clamp(.41/wide,.09,.25)
  for(const row of [.45,.535,.65,.738,.366,.304,.412,.49,.58,.697,.778]){
    for(let i=0;i<=10;i++){
      const q=point(w,edge+(1-edge*2)*i/10,row)
      const room=space(q)
      const cost=Math.hypot(q.x-p.x,q.y-p.y)
      const reward=Math.min(1.55,room)*318-cost*.49-(row<.38&&diagram?180:0)
      if(room>1.2&&reward>best){best=reward;empty=q}
    }
  }
  return empty
}
