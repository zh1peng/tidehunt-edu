import {tray,proofFace} from './term/strand.js'
import {actorLabel} from './term/playbill.js'
import {fleetLabel} from './term/formation.js'
import {chart,mapNodes} from './term/sea-map.js'
import {cargoBeads} from './term/cargo.js'
import {assemblies,showAid,clueWords} from './term/display.js'
import {icon} from '../icons.js'
import {picture} from '../assets.js'
import {clamp} from '../catalog.js'
import {range} from './cards.js'
import {grid,origin} from './waterway.js'
import {toneIndex} from './language.js'
import {censusRow} from './survey.js'
import {rings} from './currents.js'

export const imageOf=(k,cls='')=>`<img alt="" draggable="false" class="${cls}" src="${picture(k)}">`
const at=(x,y)=>`style="left:${100*x}%;top:${100*y}%"`
const beadList=n=>range(n).map(()=>'<i></i>').join('')
const row=(n,cls='')=>`<div class="bead-row ${cls}">${beadList(n)}</div>`
const flag=`<span class="reef-flag">${icon('flag')}</span>`

const toneArt=['M4 6 L39 6','M4 20 L39 4','M4 10 Q19 32 39 4','M4 4 L39 20']
export function waveOf(s){
  const i=toneIndex(s)
  return i<0?'':`<svg viewBox="0 0 44 24" class="voice-wave" aria-hidden="true"><path d="${toneArt[i]}"/></svg>`
}
function lineArt(shape){
  const d={'直':'M10 28H170','折':'M10 28L55 11 132 45 170 28','弯':'M10 28Q46 -9 90 28T170 28'}[shape]
  return `<svg viewBox="0 0 180 56" class="thread" role="img" aria-label="${shape}线">
    <path d="${d}" stroke="currentColor" stroke-width="3" fill="none"/>
    <circle cx="10" cy="28" r="6"/><circle cx="170" cy="28" r="6"/></svg>`
}
const ink={
  '？':'<path d="M9 13Q10 5 20 5Q30 5 30 13C30 21 20 19 20 26"/><path d="M20 34v.25"/>',
  '！':'<path d="M20 5v21M20 34v.25"/>',
  '。':'<circle cx="18" cy="23" r="8.4"/>',
  '，':'<path fill="currentColor" stroke="none" d="M14 34c4-3 6-6 6-8a6 6 0 1 1 8-6c0 6-5 12-12 16Z"/>'
}
export function siteFace(w,t){
  const s=w.run?.step,p=t.pick,k=t.kind
  let html='',label=p.label||''
  if(t.boss)html=icon('star')
  if(s?.board)return proofFace(w,t)
  if(s?.cast)return actorLabel(w,t)
  if(s?.fleet)return fleetLabel(t,w)
  if(s?.pilot)return mapNodes(w,t)
  if(s?.signal)return `<span class="token-face"><svg class="ink" viewBox="0 0 40 40" aria-hidden="true">${ink[label]}</svg></span>`
  if(k==='lamp')return `<span class="token-face sea-lamp-${p.type}">${p.label}</span>`
  if(k==='parcel')return cargoBeads(s.parcels.each,t.i+1)
  if(k==='census'){
    const index=w.run.taken.indexOf(t.i)
    const head=p.heading===1?'→':'←'
    const marked=index>=0
    if(marked)html+='<b class="surveyor-mark">'+(index+1)+icon('check')+'</b>'
    else if(s.groupBy==='heading'&&(!w.trip.challenge||w.run.show))html+='<span class="fin-arrow">'+head+'</span>'
  }
  if(k==='line')html=lineArt(p.shape)
  if(k==='compass'){
    const show=!w.trip.challenge||w.run.show
    html=`<b>${show?label:icon('target')}</b>`
  }
  if(t.decoration)html+=imageOf(t.decoration,'landmark')
  if(k==='operation'){
    const easy=!w.trip.challenge||w.run.show
    const merge=p.label==='×'
    html+=`<span class="token-face">${p.label}${easy?`<small>${merge?'合起来':'分一分'}</small>`:''}</span>`
  }else if(k==='shell'){
    const n=w.run.count(t.i)*s.carry
    html+=`<span class="delivery ${n===s.per?'full':''}">${n?'<b>'+n+'</b>颗':'<em>＋</em>'}</span>`
  }else if(k==='quota'){
    html+='<span class="quota-count">'+t.flock.length+'<small> 条</small></span>'
  }else if(k==='school'||k==='survey'||k==='sort'){
    if(w.run.show)html+=`<span class="shoal-size">${t.flock.length}</span>`
  }else if(label&&k!=='compass'){
    if(s.mail==='format'&&p.period)label+='<small class="half-day">'+p.period+'</small>'
    if(s.unit&&!s.recipes)label+=`<small>${s.unit}</small>`
    if(s.reference&&['囗','口'].includes(label))label+='<small>'+(label==='囗'?'大口框':'口字旁')+'</small>'
    if(s.echo)label=label.replace(s.mark,'<em class="sea-syllable">'+s.mark+'</em>')
    const tone=(k==='tone'&&!s.phonetic)?waveOf(p.label):''
    html+=`<span class="token-face">${tone}${label}</span>`
  }
  if(t.final&&!t.boss)html+=`<span class="lure-mark" aria-hidden="true"><svg viewBox="0 0 48 40"><path d="M7 9l17 16L41 9M13 25l11 10 11-10"/></svg></span>`
  return html
}
export function labelOf(t){
  if(t.kind==='parcel')return '带走第 '+t.pick.label+' 队的珍珠'
  if(t.kind==='haven')return t.pick.name
  if(t.boss)return '尾巴旁的星光'
  if(t.final)return t.kind==='findShell'?'珍珠':'发光的目标'
  if(t.kind==='shell')return '第 '+(t.i+1)+' 只贝壳'
  if(t.kind==='operation')return t.pick.label==='×'?'乘法':'除法'
  if(t.kind==='census'){
    const species={clown:'海葵鱼',butterfly:'金蝶鱼',anthias:'小红鱼',tang:'蓝鱼'}
    return species[t.pick.key]+'，头朝'+(t.pick.heading===1?'右':'左')
  }
  if(t.pick.period)return t.pick.label+t.pick.period
  if(t.pick.shape)return t.pick.shape+'线'
  if(ink[t.pick.label])return ({'？':'问号','。':'句号','，':'逗号','！':'感叹号'})[t.pick.label]
  if(t.pick.label)return t.pick.label
  return '第 '+(t.i+1)+' 群鱼'
}
export function siteWidth(w,t){
  const width=w.width,height=w.height
  if(t.kind==='proof')return 100*tray(w,t.pick).width/width
  if(t.kind==='cast')return Math.max(90/width*100,Math.min(30.5,height*.421/width*100,300/width*100))
  if(t.kind==='fleet')return width/height<.96?88:44
  if(t.kind==='haven')return Math.min(241/width,.317,height*.275/width)*100
  if(t.kind==='line')return Math.min(336/width,width/height<1.12?.521:.272)*100
  if(t.kind==='ruler')return .82/w.run.step.max*96.5
  if(t.kind==='metre')return Math.min(21,71/(t.n-1))
  if(t.kind==='quota'){
    const x=t.flock.map(f=>f.x)
    return clamp((Math.max(...x)-Math.min(...x)+t.flock[0].len*1.45+24)/width,.125,width/height<.91?.432:.259)*100
  }
  if(t.flock.length>1)return clamp(230/width,.12,.267)*100
  if(t.kind==='census')return clamp(152/width,.10,width/height<.91?.298:.232)*100
  if(t.kind==='sort'||t.final||t.kind==='shell')return clamp(134/width,.086,t.boss?.123:.208)*100
  return 0
}
function ruler(s,from,to,mini=false){
  const a=from/s.max,b=to/s.max
  return `<div class="model-ruler ${mini?'mini':''}">
    <div class="ruler-edge">${range(s.max+1).map(i=>`<span style="left:${100*i/s.max}%">${mini?'<b>'+i+'</b>':''}</span>`).join('')}</div>
    <div class="marked-length" style="left:${100*a}%;width:${100*Math.max(0,b-a)}%">
    ${mini?'':s.repair?`<span class="reef-flag">${icon('flag')}<button type="button" class="try-tape" data-do="ruler-preview" aria-label="点小旗，试着量一量"></button></span>`:flag}</div>
    <span class="scale-unit">厘米</span>
  </div>`
}
function compass(w,r){
  const points=[{x:0,y:0}]
  for(let i=1;i<=r.taken.length;i++)points.push(origin(r.taken.slice(0,i)))
  const sz=grid(w,1,0).x-grid(w,0,0).x
  const trip=r.step.reverse,anchor=trip?.anchor,away=trip&&r.step.picks[trip.outward]
  // The map must keep the origin visible even when an arrow covers its node.
  // Draw landmarks in an adjacent cell, tethered to the precise coordinate.
  const locations=[]
  if(trip){
    // Both illustrations have the same offset. The two drawings must
    // themselves express the same N/S or E/W relationship as the nodes.
    const u=away.dx?50:25,v=away.dx?75:50
    locations.push({art:anchor,x:50,y:50,u,v})
    if(r.taken.length)locations.push({art:trip.far,x:50+50*away.dx,y:50+50*away.dy,
      u:u+50*away.dx,v:v+50*away.dy})
  }
  if(r.step.atlas){
    const {far,middle,home}=r.step.atlas
    // Only visited stations can affect marker placement. A future node
    // should never reveal the next course through a shift in the labels.
    const du=points.some(p=>p.x<0)?17:-17
    const dv=points.some(p=>p.y>0)?-17:17
    points.forEach((p,i)=>{
      const [name,art]=[far,middle,home][i]
      const x=50+p.x*50,y=50+p.y*50
      locations.push({name,art,x,y,u:x+du,v:y+dv})
    })
  }
  const interact=r.done?'disabled tabindex="-1"':'data-do="map-reminder"'
  const stations=locations.map(p=>`<button type="button" class="charted-place" ${interact} aria-label="${p.name||(p.art===anchor?trip.home:trip.place)}，听操作提示" ${at(p.u/100,p.v/100)}>${imageOf(p.art)}</button>`).join('')
  // Preserve both directions at the same time, so a return path never
  // obscures the outward leg or leaves inactive answer rings on screen.
  const roundTrip=r.done&&trip
  const midX=.5+(away?.dx||0)*.25,midY=.5+(away?.dy||0)*.25
  const arrows=roundTrip?[1,-1].map(t=>{
    const x=midX*100+t*away.dy*3.4,y=midY*100-t*away.dx*3.4
    const dx=t*away.dx,dy=t*away.dy
    const color=t===1?'#ffd475':'#a0fff3'
    const turn=Math.atan2(dy,dx)*180/Math.PI
    return `<path d="M-23 0H19M12 -4L19 0L12 4" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" transform="translate(${x} ${y}) rotate(${turn})"/>`
  }).join(''):''
  const labels=roundTrip?[1,-1].map(t=>{
    const atPoint=at(midX+t*away.dy*.167,midY-t*away.dx*.167)
    const arrow=r.step.picks[r.taken[t===1?0:1]]
    return `<b class="map-label ${t===1?'':'inward'}" ${atPoint}>${arrow.name}</b>`
  }).join(''):''
  const nearFlag=r.step.atlas&&points.some(p=>p.x<0)&&points.some(p=>p.y>0)
  return `<div class="map-grid${r.step.atlas?' chart-atlas':''}${nearFlag?' shift-flag':''}" style="width:${sz*200/w.width}%;height:${sz*200/w.height}%">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <path d="M0 0H100V100H0Z M0 50H100M50 0V100" fill="none" stroke="#dbfcffb8" stroke-dasharray="2 2" stroke-width=".57"/>
      ${locations.map(p=>`<line x1="${p.x}" y1="${p.y}" x2="${p.u}" y2="${p.v}" stroke="#b5f6ffab" stroke-width=".85"/>`).join('')}
      ${roundTrip?arrows:`<polyline points="${points.map(p=>[50+p.x*50,50+p.y*50].join(',')).join(' ')}" fill="none" stroke="#ffdc87" stroke-width="1.32" stroke-linecap="round" stroke-linejoin="round"/>`}
    </svg>
    ${range(9).map(i=>`<i ${at((i%3)/2,Math.floor(i/3)/2)}></i>`).join('')}
    ${stations}${labels}
    <span class="map-origin" ${at(.5+points.at(-1).x/2,.5+points.at(-1).y/2)}>${flag}</span>
  </div><button type="button" class="map-north" aria-label="北，听操作提示" ${interact}>北<svg viewBox="0 0 40 50"><path fill="#ffdb89" d="M20 1 3 49 20 37Z"/><path fill="#FFF9DC" d="M20 1 37 49 20 37Z"/></svg></button>`
}
function shoalChart(s){
  return `<div class="shoal-chart ${s.compare?'side-by-side':''}">${s.bars.map(({key,count})=>
    `<div>${imageOf(key)}<span>${range(4).map(i=>`<i class="${i<count?'present':''}"></i>`).join('')}</span></div>`).join('')}</div>`
}
function arraysOf(s,r){
  const group=n=>s.arrayFish?`<div class="bead-row fish-numbers ${n>4?'by-three':n>=3?'by-pairs':''}">${range(n).map(()=>imageOf(s.arrayFish)).join('')}</div>`:row(n,n>6?'by-three':n>3?'by-pairs':'')
  if(s.kind==='ripple'){
    const awake=s.units.length-2+r.taken.length
    return `<div class="array-mat lighting" data-count="${s.units.length}" style="--groups:${s.units.length}">${s.units.map((n,i)=>row(n,(n>6?'by-three ':n>3?'by-pairs ':'')+(i<awake?'on':i===awake?'now':'later'))).join('')}</div>`
  }
  return `<div class="array-mat" data-count="${s.units.length}" style="--groups:${s.units.length}">${s.units.map(group).join('')}</div>`
}
function tally(info,progress=null,withhold=false){
  const {types,heading}=info
  const body=types.map((arr,k)=>{
    const list=progress?(k===0?progress:[]):arr
    const badge=heading?(arr[0].heading===1?'→':'←'):imageOf(arr[0].key)
    return `<div><b>${badge}</b><div>${list.map(f=>`<i data-target="${f.index}"></i>`).join('')||'<em>·</em>'}</div><strong>${progress&&k===1?(withhold?'？':''):list.length}</strong></div>`
  }).join('')
  return `<div class="survey-row"><small>${heading?'方向':'种类'}</small>${body}</div>`
}
function censusTable(r){
  const s=r.step
  if(s.rows)return `<div class="survey-log comparison ${s.compare?'by-way':''}">${s.rows.map(row=>tally(row)).join('')}</div>`
  const withhold=!!s.nested
  const list=r.left.length||withhold?r.taken.map(id=>s.picks[id]):null
  return `<div class="survey-log">${tally(censusRow(s),list,withhold)}</div>`
}
function reference(scale){
  const {what,k,n}=scale
  const shape=what==='一步'?'<path d="M15 6c4-3 11 0 10 8l-1 10H12L9 13c-1-4 2-7 6-7ZM12 27h12v6c0 6-10 8-11 0Z"/>':
    '<path d="M6 24c-6-6-1-9 2-7l6 5L9 7q-.5-6 4-2l6 13L18 4q2-6 5-1l1 15 4-13q3-4 4 1l-3 15 6-9q4-2 4 2l-6 14q-3 8-6 11H16L6 24Z"/>'
  return `<div class="reference-mat">${range(n).map(()=>`<div><svg viewBox="0 0 42 42">${shape}</svg><span>${k} 厘米</span></div>`).join('')}</div>`
}
export function learningAid(w){
  if(!w.isLesson)return ''
  const r=w.run,s=r.step
  if(s.pilot)return chart(w)
  if(r.card.term&&!['census','compass','ruler'].includes(s.kind))return showAid(w)
  if(s.kind==='ruler'){
    if(s.repair&&w.tapeMark!=null){
      const a=w.tapeMark,b=s.start
      const preview=ruler(s,Math.min(a,b),Math.max(a,b)).replace('model-ruler ','model-ruler tape-preview ')
      return a<b?preview.replace('class="reef-flag"','class="reef-flag reverse-mark"'):preview
    }
    if(s.draw&&!r.taken.length)return ruler(s,0,0).replace('class="marked-length"','hidden class="marked-length"')
    if(s.draw&&r.left.length)return ruler(s,r.taken[0],r.taken[0])
    if(s.west&&!r.left.length)return ruler(s,s.end,s.start).replace('class="reef-flag"','class="reef-flag reverse-mark"')
    return ruler(s,s.start,r.left.length?s.start:s.end)
  }
  if(s.kind==='compass')return compass(w,r)
  if(s.kind==='metre'){
    const cm=r.centimetres
    const pieces=r.taken.map(id=>`<i style="width:${s.picks[id].cm}%">${s.picks[id].cm}</i>`).join('')
    return `<div class="meter-road"><div>${pieces}</div><b>${cm} 厘米</b></div>`
  }
  if(s.kind==='shell'){
    const n=r.left.length*s.carry
    const queued=w.pending.length*s.carry
    const text=queued===n?'都点好了':queued?'还可分 '+(n-queued)+' 颗':'待送 '+n+' 颗'
    return `<div class="to-share" data-reserved="${queued}">${n?'<b>'+text+'</b>':'<b>都送到了</b>'}
      ${range(s.groups?r.left.length:n?1:0).map(()=>row(s.groups?s.carry:n)).join('')}</div>`
  }
  if(s.flow)return rings(w.tide,w)
  if(s.kind==='census'||s.rows)return censusTable(r)
  if(s.bars)return shoalChart(s)
  if(s.lineup)return `<div class="line-up">${range(s.lineup.count).map(()=>imageOf(s.lineup.key)).join('')}</div>`
  if(s.tape)return ruler(s.tape,s.tape.start,s.tape.end,true)
  if(s.estimate)return reference(s.estimate)
  if(s.units&&(!w.trip.challenge||r.show||r.done||!s.factors))return arraysOf(s,r)
  return ''
}
export function clue(w,showText=false){
  const s=w.currentStep,r=w.run
  if(!s){
    return w.leg==='free'?`<span class="catch-tally">${range(w.catchGoal).map(i=>icon('fish',i<w.huntCount?'found':'')).join('')}</span>`:w.instruction
  }
  if(s.board)return clueWords(s.cue)
  if(s.pilot)return w.instruction
  if(s.kind==='parcel')return s.cue
  if(s.recipes)return assemblies(w,showText)
  let q=s.cue
  if(s.kind==='ripple'){
    const arrow='<i>→</i>'
    return `<span class="tide-math"><small>${s.expr}</small>${s.from}${r.taken.map(i=>arrow+'<b>'+s.picks[i].label+'</b>').join('')}${arrow}<b>？</b>${!r.taken.length?arrow+'<em>？</em>':''}</span>`
  }
  if(s.mark)q=q.replaceAll(s.mark,'<mark>'+s.mark+'</mark>')
  if(s.sample){
    const right=s.groupBy==='heading'&&s.topic===1
    let image=imageOf(s.sample,'specimen-mini'+(right?' toward-right':''))
    if(s.observe&&r.wrong>=0&&s.picks[r.wrong].why===s.observe)
      image=`<span class="look-here ${right?'on-right':''}">${image}<i></i><i></i><i></i></span>`
    q=image+' '+q
  }
  if(s.groupBy==='heading')q=(s.topic===1?'→ ':'← ')+q
  if(s.atlas){
    if(r.taken.length||!w.trip.challenge)return r.segment?.line||s.cue
    if(r.show||r.wrong>=0)return s.cue.replace(r.segment.line,'<mark>'+r.segment.line+'</mark>')
    return s.cue
  }
  if(s.reverse)return w.instruction
  if(s.kind==='compass')q=s.cue.split(' → ').map((item,i)=>`<span class="${i===r.taken.length?'compass-here':i<r.taken.length?'compass-past':''}">${item}</span>`).join(' → ')
  if(s.kind==='word'){
    const sounds=s.cue.split(' ')
    return `<span class="word-assembly clue-slots" data-sounds="${sounds.length}">${sounds.map((sound,i)=>{
      const letter=s.picks[r.taken[i]]?.label
      const state=letter?'filled':i===r.taken.length?'now':''
      return `<span><span>${sound}</span><b class="${state}">${letter||''}</b></span>`
    }).join(' ')}</span>`
  }
  if(s.slots)q+=`<span class="clue-slots">${range(s.slots).map(i=>`<b class="${r.taken[i]!=null?'filled':''}">${s.picks[r.taken[i]]?.label||''}</b>`).join('')}</span>`
  if(s.echo)q+=`<span class="clue-count">已找到 ${r.taken.length} / ${s.required.length}</span>`
  if(s.countText||s.route)q+=`<span class="clue-count">${r.taken.length} / ${s.required.length} ${s.kind==='school'?'群':s.kind==='sort'?'条':s.route?'站':'个'}</span>`
  if(s.kind==='tone'&&!s.phonetic)q+=' '+waveOf(s.picks[s.required[0]].label)
  return q
}
