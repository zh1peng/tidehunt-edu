import {icon} from '../../icons.js'

// All names, message fragments and dates come from the local curriculum.
// The player chooses an order with the same controls used to hunt fish.
// No partial answer leaks a mark before the full sequence is submitted.
const lines=['标题','称呼','正文','署名','时间']
const getSlots=w=>{
 const r=w.run,s=r.step
 let next=0,active=false
 return Array.from({length:s.slots},(_,i)=>{
    const settled=r.taken[i]??r.kept[i],id=settled??w.pending[next++]
    const label=s.picks[id]?.label
    const css=r.kept[i]!=null?'saved':settled!=null?'fetched':label?'near':active?'':'waiting'
    if(!label)active=true
    return {label,css}
 })
}
export function paper(o,draft=null,outline=false){
 const row=(i,key)=>{
   const cell=draft?.[i],name=cell?.label
   let txt=o.rows[i]
   if(draft){
     if(!name)txt=outline?lines[i]:String(i+1)
     else if(name===o.date)txt=o.sentAt
     else if(i===2&&name==='正文')txt=o.body
     else txt=name+(i===1?'：':'')
   }
   const state=draft?' '+cell.css+(!name?' undecided':''):''
   return `<span class="paper-line ${key}${state}" data-line="${i}">${txt}</span>`
 }
 return `<span class="mail-paper${draft?' writing':''}" aria-label="${draft?'按从上到下的顺序填好留言条':'完成的留言条'}">
  ${row(0,'mail-head')}${row(1,'mail-to')}${row(2,'mail-body')}
  <i class="post-mark" aria-hidden="true">${icon('fish')}</i>
  <span class="mail-sign">${row(3,'mail-from')}${row(4,'mail-date')}</span>
  </span>`
}
const phrase=s=>s.replace(/金蝶鱼|海葵鱼|蓝鱼|小红鱼|明早|明晚|今天下午|今晚|小灯|皮球|小鼓|小旗|石桥下|海草旁|石洞口|珊瑚旁|[1-9][0-9]?月[1-9][0-9]?日(?:上午|下午|中午|早上|晚上)/g,t=>'<span class="whole">'+t+'</span>')
export function mailCue(w){
 const s=w.currentStep,boxes=getSlots(w)
 if(s.mail==='format')return paper(w.currentCard.mail,boxes,!w.trip.challenge||w.run.show)
 const fragment=(cell,j)=>{
   const label=s.slotsText?.[j]
   return `<span class="mail-fragment"><small>${label||''}</small><b class="${cell.css}">${cell.label||'　'}</b></span>`
 }
 return `<span class="mail-reading">${phrase(s.cue)}</span><span class="mail-tokens">${boxes.map(fragment).join('')}</span>`
}
export function mailGuide(w){
 const r=w.run,s=r.step
 if(w.last==='through'){
   return {roles:'找对啦！再看看约好的事。',body:'三条线索找齐了！',time:'日期和时段都找对啦！'}[s.mail]
 }
 if(r.show)return r.guidance
 if(w.pending.length===r.left.length)return '跟上小鱼，一起游！'
 if(s.mail==='format'){
   const i=getSlots(w).findIndex(c=>!c.label)
   if(i<0)return '纸船要出发啦！'
   if(!w.trip.challenge)return ['标题写在中间。','接着选看留言的人。','说好要做的事，就是正文。','右下写上自己的名字。','最后写上时间。'][i]
   return i===0?'从上往下排，先取第一处。':i===4?'最后一处写什么？':'接着取第 '+(i+1)+' 处。'
 }
 if(s.mail==='body'){
   if(r.kept.length)return '对的都留下了。把缺的补上。'
   return '时间、地点、东西，顺序不限。'
 }
 const missed=getSlots(w).findIndex(c=>!c.label)
 if(s.mail==='time')return missed===1?'接着找写条的时段。':s.guide
 return missed===1?'谁在这张留言条上署名？':s.guide
}
// Keep the note-writing desk opposite the shoal in short landscape views.
// Letter layout coordinates are in the simulation's virtual viewport.
export function mailPort(w,i){
 const landscape=w.width/w.height>=1.2
 if(landscape){
   const pair=[[.593,.31],[.835,.31],[.71,.501],[.593,.698],[.835,.698]][i]
   return {x:w.width*pair[0],y:w.height*pair[1]}
 }
 const upper=Math.max(.463,w.faceFloor||0)
 // Preserve a full fish-and-tag tap area between the two rows even
 // when the note has wrapped. The HUD measures this in CSS pixels.
 const lower=Math.min(.739,Math.max(.681,upper+Math.max(.142,w.mailPitch||0)))
 return {x:w.width*(i<3?(i+.5)/3:(i-2.5)/2),y:w.height*(i<3?upper:lower)}
}
export function watchBoat(w){
 return w.width/w.height>=1.2?{x:w.width*.669,y:w.height*.742}:{x:w.width*.249,y:w.height*.7}
}
export function boatEnd(w){
 return w.width/w.height>=1.2?{x:w.width*.805,y:w.height*.49}:{x:w.width*.782,y:w.height*.695}
}

