import {makeCard} from '../program.js'
import {details} from './profile.js'
import {icon} from '../../icons.js'
import {picture} from '../../assets.js'

// The actual two stops of the trip, no freshly sampled examples. All the
// givens and drawings of a workshop story are independent of tile order.
export function twinStops(stops=[]){
  const items=stops.map(s=>details(s?.id)).filter(t=>t?.skill==='workshop')
  for(const [i,t] of items.entries()){
    const u=items.slice(i+1).find(q=>q.instance===t.instance&&q.context===t.context&&q.concept!==t.concept)
    if(u)return [t.id,u.id]
  }
  return []
}
export const mirrorPrompt='这回用的，还是这两个数。看看问的是什么。'
export function twinCard(id){
  const row=details(id)
  if(row?.skill!=='workshop')return null
  const q=makeCard(id,true,0)
  const [prompt,,proof]=q.steps
  const rows=Array.from({length:proof.board.rows},(_,n)=>{
    const picks=proof.picks.filter(p=>p.row===n)
    return {n,name:picks[0]?.name,parts:picks.map(p=>({...p,on:proof.board.regions[0].includes(p.id)}))}
  })
  const pearls=rows.flatMap(r=>r.parts).filter(p=>p.kind==='pearl')
  const total=Math.max(...rows.map(r=>r.parts.filter(p=>p.kind==='pearl').reduce((a,p)=>a+p.count,0)))
  return {id,rows,total,chooseOne:proof.board.regions.length>1,ask:prompt.ask,story:prompt.cue,read:proof.voice.slice(0,-1),
    eq:q.solution,line:q.successVoice[0],reply:q.successVoice,help:proof.help,explain:q.why,
    reviewValue:q.reviewValue,unit:proof.unitAfter,pearls:pearls.length}
}
export const bookOf=(rows=[])=>({sheets:twinStops(rows).map(twinCard),show:[false,false]})
const pearlRow=(row,total)=>`<div class="twin-row">
  ${row.name?`<b>${row.name}</b>`:''}
  ${row.parts.map(p=>{
   const css=p.on?' glow':''
   if(p.kind==='clam')return `<span class="little-clam${css}"><i class="mother-shell" role="img" aria-label="贝壳"></i></span>`
   const beads=Array.from({length:p.count},()=>'<i></i>').join('')
   return `<span class="bead-fragment${css}" style="--length:${p.count};--max:${total}" aria-label="${p.count}颗">${beads}</span>`
  }).join('')}
 </div>`
const pictureOf=c=>`<div class="twin-pearls" role="img" aria-label="${c.help}">${c.rows.map(row=>pearlRow(row,c.total)).join('')}</div>`
// A small phone cannot show two unfolded stories at once. Put just the
// two questions, highlighted models and units together, above the full cards.
const together=book=>book.show.every(Boolean)?`<section class="twin-summary" aria-label="两问对照">
   ${book.sheets.map(c=>`<article><b>${c.ask}</b>${pictureOf(c)}<strong>${c.eq}</strong></article>`).join('')}
   <button type="button" class="term-little" data-do="mirror-details">回看题目 ${icon('book')}</button>
  </section>`:''
const half=(c,j,on)=>{
 const gloss=`<div class="revealed-proof">
    ${pictureOf(c)}
    <strong>${c.eq}</strong><span>${c.line}${c.chooseOne?'<b class="any-strand">每串一样多，选哪一串都对。</b>':''}</span></div>`
 return `<article class="twin-plate${on?' open':''}" data-twin="${j}">
   <header><b>第${j?'二':'一'}问</b>
     <button type="button" data-do="mirror-hear:${j}" class="listen-mini">${icon('audio')}听题</button>
   </header>
   <p>${c.story}<strong>${c.ask}</strong></p>
   <div class="proof-sheet">${on?gloss:
     `<button type="button" class="twin-cover" data-do="mirror-turn:${j}"><img src="${picture('shell')}" alt=""><span>揭开看看 ${icon('arrow')}</span></button>`}</div>
   ${on?`<div class="twin-controls">
     <button type="button" data-do="mirror-turn:${j}" class="term-little">收起来</button>
     <button type="button" data-do="mirror-answer:${j}" class="term-little">${icon('audio')}听答案</button></div>`:''}
  </article>`
}
export function mirror(book,{section,titleLine,voiceSwitch},d){
  return section('term-page mirror-page',`<div class="ed-top">${titleLine('TIDEHUNT  /  02','比一比')}${voiceSwitch(d)}</div>
    <div class="learning-roll term-scroll mirror-scroll" tabindex="0">
     <div class="echo-title">同样的两个数，问法有什么不同？<span>先说一说，再揭开。看图里亮起来的部分。</span></div>
     ${together(book)}
     <div class="twin-compass">${book.sheets.map((c,i)=>half(c,i,book.show[i])).join('')}</div>
     <button type="button" class="term-little twin-back" data-do="mirror-back">${icon('back')}看好了，返回</button>
    </div>`)
}
