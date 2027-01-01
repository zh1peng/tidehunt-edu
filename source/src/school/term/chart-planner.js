import {details,needs,later,firstGap,transfer,family} from './profile.js'
import {shopPlan,pairings} from './bench.js'
import {shopID} from './workshop.js'

export function fits(slot,entry){
  if(!slot||slot.skill!==entry.skill)return false
  return !slot.allow||slot.allow.includes(entry.concept??details(entry.row?.anchor||entry.row?.again)?.concept)
}
const plays=(list,rng)=>list[Math.floor(rng()*list.length)]
const ready=(d,task,index)=>task.row.anchor?d.total+index-task.row.since>=firstGap:true
const someone=entry=>entry.row.anchor||entry.row.again
function candidates(d,chart,hard){
  const due=needs(d,chart.track),checks=later(d,chart.track)
  return [...due,...checks].filter(t=>hard||!t.row.strict)
}
export function chartNeeds(d,chart,hard=d.termHard){
  return needs(d,chart.track).filter(t=>(hard||!t.row.strict)&&chart.stops.some(s=>fits(s,t)))
}
// At most two slots can be retests. An earlier encounter with the goal
// would restart its spacing clock, so reserve it right from departure.
// The last mate is always practice. It cannot certify delayed transfer.
export function voyagePlan(d,opts,chart,rng){
  const hard=opts.challenge!==false
  const path=chart.stops.map(s=>({...s}))
  const reserved=new Set()
  let refreshed=0
  for(const t of candidates(d,chart,hard)){
    if(reserved.size===2)break
    if(t.row.again&&refreshed)continue
    const pos=path.findIndex((slot,index)=>!slot.goal&&slot.mate!==1&&fits(slot,t)&&ready(d,t,index))
    if(pos<0)continue
    // If all slots exercise the same single concept, an early warm-up
    // and its linked contrast remain practice, not a scheduled check.
    const before=path.slice(0,pos).filter(s=>!s.goal&&fits(s,t))
    if(before.some(slot=>!family(t.skill).some(x=>fits(slot,x)&&x.goal!==t.goal)))continue
    if(!family(t.skill).some(x=>fits(path[pos],x)&&transfer(someone(t),x,t.row)))continue
    for(const s of before)s.skip=[...(s.skip||[]),t.goal]
    Object.assign(path[pos],{goal:t.goal,scheduled:true,delayed:!!t.row.again})
    if(t.row.again)refreshed++
    reserved.add(t.goal)
  }
  const a=path.find(s=>s.mate===0),b=path.find(s=>s.mate===1)
  if(a&&b){
    if(a.goal){
      // First give a truly changed example. Reuse its TWO givens later
      // with a new question. A prior error can move the first question
      // but cannot replace this chart's teaching contrast.
      const k=details(d.goals[a.goal].anchor||d.goals[a.goal].again).concept
      const partners=pairings.filter(pair=>pair.includes(k)).flat().filter(n=>n!==k)
      const open=partners.filter(n=>!d.goals['workshop-'+n]?.anchor)
      Object.assign(b,{linkTo:path.indexOf(a),form:plays(open.length?open:partners,rng),contrast:true})
    }else{
      const draw=shopPlan(d,hard,rng)
      const follower=draw.find(t=>t.contrast)
      const row=details(follower.id)
      const starter=draw.find(t=>!t.contrast&&details(t.id).instance===row.instance)
      Object.assign(a,starter)
      Object.assign(b,follower)
    }
  }
  // A single chart must not turn into a rote drill with one formula.
  for(const slot of path)if(!slot.goal&&!slot.id&&slot.skill==='missing'&&hard)slot.upperTable=true
  return path
}
export function bindMate(request,used){
  if(request.linkTo!=null){
    const other=used[request.linkTo]
    request.id=shopID(other.instance,request.form,other.context)
  }
}

