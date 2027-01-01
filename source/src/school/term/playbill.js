import {theatreSlot,showFrame,nextPlace} from './show.js'

export function stageHeading(w){
  const r=w.run,stage=r.step
  const slot=nextPlace(w)
  if(slot===-1&&w.pending.length)return stage.ordering?'伙伴正在上场…':'正在送道具…'
  if(stage.orderSlots&&slot!==-1)return '上场就演 · '+['谁先来？','谁第二？','谁最后？'][slot]
  if(stage.ordering)return slot===-1?'出场顺序排好了':slot===0&&!r.kept.length?'按出场顺序点伙伴':['谁第一个上场？','谁第二个上场？','谁最后上场？'][slot]
  return slot===-1?'道具送齐了':stage.questions[slot]
}
const colour={球:'coral',旗:'rose',灯:'sun',鼓:'red',铃:'honey'}
export function actorLabel(w,t){
  const r=w.run,s=r.step
  const slot=theatreSlot(w,t.i)
  const prop=s.ordering?r.card.theatre.who[t.pick.label]:s.pack[slot]
  const rank=s.ordering&&slot>=0?`<b class="act-order">${slot+1}</b>`:''
  const badge=prop?`<i class="prop-${colour[prop]}">${prop}</i>`:''
  return `<span class="actor-name${r.kept.includes(t.i)?' fixed-role':''}">${t.pick.label}${badge}</span>${rank}`
}
export function linesOfShow(w){
  const tell=w.performance?.manual
  if(tell!=null){
    const note=tell===2?'讲完啦，可以再讲一次':'讲完点“下一位”'
    return ['先是','接着是','最后是'][tell]+'……<small class="talk-self">'+note+' · 不录音</small>'
  }
  const parts=w.currentCard.theatre.scene
  return parts.map((actions,i)=>`<span class="play-line">${actions}${i===2?'。':'，'}</span>`).join('')
}
export function scriptLine(w){
  const r=w.run,s=r.step
  const text=s.cue.replace(/海葵鱼|金蝶鱼|蓝鱼|小红鱼|敲鼓|点灯|举旗|摇铃|拍球|咚咚声|叮铃声|铃铛|道具|旗子|舞台|自己|可以吗|愿意|负责|敲出|后来|照亮|接过|拿着|举起来|告诉|举起|东西/g,word=>'<span class="whole">'+word+'</span>')
  if(!r.show&&r.slips===0&&w.trip.challenge)return `<span class="stage-note">${text}</span>`
  const words=s.ordering?/以前|之前|前面|后面|比|最后|最先|先|等|再|才|以后|结束|第一个|第二|中间|早|晚|在最前面/g:
    ['分清说听','分清收送'].includes(s.response)?
      /我|你|它|对|把|自己|递给|交给|接过|留[下给]|拿走|送给|传到|传给/g:/不是|不能|只有|能发光|会响|一摇|叮铃|一拍|照亮|咚咚|鼓槌/g
  return `<span class="stage-note">${text.replace(words,'<mark>$&</mark>')}</span>`
}
export function spotlight(hud,w){
  const frame=showFrame(w)
  const on=frame?.active?frame.part.slot:-1
  for(const [i,node] of hud.nodes.entries()){
    node.classList.toggle('solo',on===i)
  }
  if(!hud.scriptParts)return
  for(const [i,line] of hud.scriptParts.entries())line.classList.toggle('solo',!!frame?.active&&frame.part.i===i)
}

