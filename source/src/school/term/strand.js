import {clamp} from '../../catalog.js'
import {icon} from '../../icons.js'
import {litTotals} from './proof.js'

// The physical targets, the pearl meshes, their hit rectangles and the
// focus rings all use this one grid. Each box owns an actual shell and a
// separate row of pearls. A two-column view keeps them large on a phone.
export function tray(w,p){
  const s=w.currentStep||w.run.step,{rows,groups,parts,total}=s.board
  const W=w.width,H=w.height,wide=W/H>1.33
  if(p.kind==='seal'){
    const tall=W/H<.91
    return {x:W*(tall?.184:.117),y:H*(tall?.921:wide?.884:.916),
      width:Math.min(W*(tall?.299:.174),H*.312,211),height:Math.min(W*(tall?.155:.104),H*(wide?.138:.113),126)}
  }
  const grid=groups&&wide&&rows>2
  const stack=grid?Math.ceil(rows/2):rows
  const top=Math.max(wide?.239:.282,w.proofTop||0)
  const bottom=wide?.767:.756
  const band=Math.min((bottom-top)/stack,wide?.237:.172)
  const i=p.row
  const level=grid?i%2:i
  const y=H*((top+bottom)*.5+(level-(stack-1)*.5)*band)
  const center=grid?W*(i<2?.278:.722):W*.5
  const span=Math.min(W*(grid?.403:wide?.618:.90),H*(grid?.786:1.15))
  const height=Math.min(band*H*.863,span*.27,156)
  const label=Math.min(span*(wide&&!grid?.224:.257),223)
  const avail=span-label
  const left=center-span/2
  if(p.kind==='clam')return {x:left+label/2,y,width:.90*label,height}
  const slot=avail/total
  const step=parts?slot:avail/p.count
  const count=p.count
  const length=count*step
  const dx=p.col===1?avail-length:0
  const x=left+label+dx+length*.5
  const width=length-Math.min(span*.024,step*.29)
  const gap=Math.min(step*.91,height*.77,span*.107)
  return {x,y,height,width,step,gap,label,left,span}
}
export function proofPort(w){
  const wide=w.width/w.height>1.33
  const down=w.last==='win'
  return {x:w.width*(wide?.084:down?.48:.846),y:w.height*(wide?.484:down?.812:.79)}
}
export function proofFace(w,t){
  const {kind,col,name,count}=t.pick
  if(kind==='seal')return '<span>送出'+icon('check')+'</span>'
  const lit=w.run.taken.includes(t.i)
  const frame=tray(w,t.pick)
  const initials=name&&col!==1?`<span class="strand-title${col===0?' joins-strand':''}" style="width:${frame.label*.927/frame.width*100}%;right:${100+(frame.step*count-frame.width)*.5/frame.width*100}%">${name}</span>`:''
  return initials+`<i aria-hidden="true" class="strand-spot">${lit?icon('check'):''}</i>`
}
export function proofState(w,t,node){
  const r=w.run,p=t.pick,selected=r.taken.includes(t.i)
  const frame=tray(w,p)
  node.style.height=100*frame.height/w.height+'%'
  node.dataset.piece=p.kind
  node.classList.toggle('is-lit',selected)
  node.classList.toggle('sending',w.pending.includes(t.i))
  if(p.kind!=='seal'){
    node.setAttribute('aria-pressed',String(selected))
    const label=p.kind==='clam'?'第'+(p.row+1)+'只贝壳':p.name+(p.name?'，':'')+p.label+'，'+p.count+'颗珍珠'
    node.setAttribute('aria-label',label)
  }
}
export function proofGuide(w){
  const r=w.run,s=r.step
  if(r.show)return r.guidance
  if(w.pending.includes(s.board.send))return '正在送出…'
  const {pearls,shells}=litTotals(s,r.taken)
  if(!pearls&&!shells)return s.board.groups?'点珠串或贝壳，再点送出。':'点亮答案。点亮的地方能取消。'
  const n=[pearls?pearls+' 颗珠':'',shells?shells+' 只贝壳':''].filter(Boolean).join('、')
  return n+' · 再点可取消'
}
export function lightZone(w,t,id){
  const a=w.proofGlints?.[id]
  if(!a)return w.run.taken.includes(id)?1:0
  const time=clamp((t-a.at)/.229)
  return a.lit?time:1-time
}


// DOM tabs and assistive reading follow the visible model. The logical
// indices used for checking a quantity never encode a keyboard shortcut.
export function proofOrder(w){
  return w.sites.map(t=>({i:t.i,...tray(w,t.pick)}))
    .sort((a,b)=>Math.abs(a.y-b.y)>.01?a.y-b.y:a.x-b.x).map(t=>t.i)
}
export function seatProof(w,container,nodes){
  const order=proofOrder(w)
  const active=container.ownerDocument.activeElement
  const keep=container.contains(active)
  for(const [at,i] of order.entries()){
    const next=container.children[at]
    if(next!==nodes[i])container.insertBefore(nodes[i],next)
  }
  if(keep&&active!==container.ownerDocument.activeElement)active.focus({preventScroll:true})
}

