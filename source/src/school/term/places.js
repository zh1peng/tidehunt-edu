// Place an actor anywhere on a three-part timeline. The written script
// and its recorded answer stay chronological. Only the unfilled part of
// the visit sequence can change, never locked actors or completed work.
export const rankOf=(step,i)=>step.orderSlots?.[i]??i
const byTime=(s,a,b)=>rankOf(s,a)-rankOf(s,b)
export function openSeats(w){
  const r=w.run
  const free=[]
  for(let i=r.taken.length;i<3;i++)if(r.kept[i]==null)free.push(i)
  return free
}
export function seatFor(r,rank,reserved=0){
  const step=r.step
  if(!step.orderSlots||!Number.isInteger(rank)||rank<0||rank>2||r.done||!r.left.length)return false
  // A swimmer in flight already has a place. Its reservation and any
  // earlier taps stay put when a child chooses the next empty position.
  const free=openSeats({run:r})
  const holes=free.slice(reserved)
  const index=step.orderSlots.indexOf(rank)
  if(!holes.includes(index))return false
  const rest=holes.filter(j=>j!==index).sort((a,b)=>byTime(step,a,b))
  const order=step.orderSlots.slice()
  holes.forEach((i,j)=>order[i]=j?step.orderSlots[rest[j-1]]:rank)
  const script=r.card.steps[r.part]
  const required=order.map(pos=>script.required[pos])
  r.step={...script,orderSlots:order,required,recipes:[required],castLines:order.map(pos=>script.castLines[pos])}
  r.left=free.map(i=>required[i])
  return true
}
export function confirmOrder(r,answer){
  const s=r.step
  if(!s.orderSlots||answer.length!==s.slots)return answer
  const sorted=answer.slice()
  for(const [i,j] of s.orderSlots.entries())sorted[j]=answer[i]
  // The next retry starts with the first empty position. The single
  // whole-answer comparison below will restore every correct position.
  r.step=r.card.steps[r.part]
  r.kept=[]
  return sorted
}
export function tellPlace(w,ask=false){
  const r=w.run
  if(!r.step.orderSlots||w.wait||!r.left.length)return
  const step=r.step
  const pos=rankOf(step,r.taken.length)
  const question=step.questions[pos]
  w.lastCue=[step.voice[0],question]
  if(ask&&!w.pending.length)w.respond(r.show?r.guideVoice:[question])
}
export function assignSeat(w,rank){
  const r=w.run
  if(w.done||w.wait||!r?.step.orderSlots||!seatFor(r,rank,w.pending.length))return false
  w.notice=r.show?r.guidance:''
  w.last=r.show?'guide':''
  tellPlace(w,true)
  w.revision++
  return true
}
export function seatControls(w){
  const r=w.run,step=r.step
  if(!step.orderSlots||w.wait||r.done)return ''
  const holes=openSeats(w),pending=w.pending
  return [0,1,2].map(rank=>{
    const i=step.orderSlots.indexOf(rank)
    const taken=r.taken[i]??r.kept[i]
    const at=holes.indexOf(i)
    const which=taken??(at<0?null:pending[at])
    const active=at===pending.length
    const actor=step.picks[which]?.label
    const prop=actor?r.card.theatre.who[actor]:''
    const state=r.kept[i]!=null?'safe':taken!=null?'set':actor?'away':active?'picked':''
    const aria='第'+(rank+1)+'位，'+(actor?actor+'，'+prop:active?'正在排':'点这里先排')
    return `<button type="button" data-do="seat:${rank}" data-place="${state}"
      aria-pressed="${active}" aria-label="${aria}" ${actor?'disabled':''}>
      <b>${rank+1}</b><span>${prop||['先','再','后'][rank]}</span></button>`
  }).join('')
}

