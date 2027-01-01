import {shuffle} from '../cards.js'
import {shopPlan} from './bench.js'
import {chartBy} from './routes.js'
import {voyagePlan,bindMate} from './chart-planner.js'
import {rnd} from '../../catalog.js'
import {endSubject,isEnd,termPort} from './description.js'
import {family,details,summary,needs,later,transfer,firstGap,longGap} from './profile.js'

export const order={
  math:['workshop','pieces','broken','construct','missing','choice','split','lanterns','turnabout','neighbours','within','atlas','balance','pilot','shoaldata','units','spans'],
  cn:['soundcase','polycase','theatre','passage','register','note','post','wordfit','timing','signal','recover']
}
// Keep the first thematic sea, then explore. A change of subject, a short
// review and four drills in the same topic should not strand the child on
// one reef. This does not move the separate daily-voyage progress marker.
export function coast(d,track,focus=''){
  const first=focus?termPort(focus):d.termVisits[track]%6
  const seq=Array.from({length:6},(_,i)=>(first+i)%6)
  const unclaimed=seq.filter(i=>!d.collection.includes(i))
  const candidates=unclaimed.length?unclaimed:seq.filter(i=>i!==d.lastSea)
  return candidates.sort((a,b)=>(d.termSeas?.[a]||0)-(d.termSeas?.[b]||0))[0]
}
const keyOf=subject=>item=>item.skill===subject
const drawSeed=rng=>Math.floor(rng()*4294967296)
const hasBeen=(d,x)=>d.items[x.id]?.when||0

function broadRoute(d,opts){
  const {track}=opts
  const ready=t=>opts.challenge!==false||!t.row.strict
  const taken=new Set(),rows=summary(d),eligible=needs(d,track,true).filter(ready),again=later(d,track).filter(ready)
  const route=[]
  let recalled=0
  for(let i=0;i<6;i++){
    const subject=track==='mix'?i%2?'math':'cn':track
    const sequence=order[subject]
    const weak=eligible.find(x=>!taken.has(x.skill)&&endSubject(x.skill)===subject)
    // Keep the beginning varied. At most two automatic revisit slots.
    if(weak&&recalled<2){
      route.push({skill:weak.skill,goal:weak.goal,scheduled:true})
      recalled++;taken.add(weak.skill);continue
    }
    // Leave at least four fresh slots. Never force more than one
    // longer-interval recall into a six-activity voyage.
    const reminder=again.find(x=>!taken.has(x.skill)&&endSubject(x.skill)===subject)
    if(reminder&&recalled<2&&!route.some(x=>x.delayed)){
      route.push({skill:reminder.skill,goal:reminder.goal,scheduled:true,delayed:true})
      recalled++;taken.add(reminder.skill);continue
    }
    const open=sequence.filter(key=>!taken.has(key))
    // Rarely studied concepts rotate forward. Neither easy repetition nor
    // an old mistake permanently crowds out untouched material.
    const recent=key=>!!rows[key].weak.length&&!rows[key].weak.some(t=>d.total-t.since>=firstGap)
    open.sort((a,b)=>Number(recent(a))-Number(recent(b))||rows[a].count-rows[b].count||rows[a].when-rows[b].when)
    const skill=open[0]
    route.push({skill});taken.add(skill)
  }
  return route
}
// A parent can request a particular delayed check without guessing how
// many unrelated activities to fit in first. The selected concept is
// always last. Intervening tasks come from other topics in the same subject.
const related={
  note:['post','signal','timing'],
  workshop:['choice','construct','turnabout'],
  atlas:['pilot','broken','units'],pilot:['atlas','within','spans'],
  missing:['balance','broken','shoaldata'],construct:['choice','missing','split'],
  turnabout:['choice','construct','balance'],split:['construct','missing','within'],lanterns:['balance','choice','construct'],
  broken:['units','shoaldata','spans'],spans:['broken','units','balance'],
  polycase:['soundcase','wordfit','passage'],recover:['soundcase','polycase','wordfit'],
  theatre:['post','wordfit','passage'],timing:['post','wordfit','signal'],
  signal:['post','wordfit','passage'],post:['passage','wordfit','soundcase'],passage:['wordfit','recover','polycase'],register:['recover','wordfit','soundcase']
}
export function directlyToGoal(d,goal,challenge){
  const item=needs(d).find(t=>t.goal===goal)
  if(!item||item.row.strict&&!challenge)return []
  const size=Math.max(0,firstGap+item.row.since-d.total)
  const bank=related[item.skill]||order[endSubject(item.skill)].filter(k=>k!==item.skill)
  return [...bank.slice(0,size).map(skill=>({skill,bridge:true})),
    {skill:item.skill,goal,scheduled:true}]
}
// A new voyage is not the same thing as three completed activities.
// Place due checks where they can actually count. Prefer a different
// question in this topic as a warm-up. For a single-goal topic choose
// an adjacent skill. Never expose a pending goal before its reserved turn.
function spacedPractice(d,opts,list,focus='',unit=0){
  const rows=list.filter(t=>opts.challenge!==false||!t.row.strict).slice(0,4)
  if(!rows.length)return null
  const route=[],reserved=new Set(rows.map(t=>t.goal))
  const group=focus?family(focus).filter(t=>(!unit||t.unit===unit)&&
    (focus!=='construct'||!opts.challenge||t.variantType==='convoy')):[]
  for(const t of rows){
    const due=Math.max(0,firstGap+t.row.since-d.total)
    while(route.length<due){
      const skip=[...reserved]
      if(group.some(s=>!reserved.has(s.goal))){
        route.push({skill:focus,skip,unit,bridge:true})
      }else{
        const base=order[endSubject(t.skill)]
        const match=(related[t.skill]||[]).concat(base).filter((x,i,l)=>x!==t.skill&&l.indexOf(x)===i)
        const pool=match.filter(x=>!rows.some(a=>a.skill===x)&&!route.some(a=>a.skill===x))
        route.push({skill:pool[0]||match[route.length],bridge:true})
      }
    }
    if(route.length>=4)break
    route.push({skill:t.skill,goal:t.goal,scheduled:true})
    reserved.delete(t.goal)
  }
  if(focus){
    while(route.length<4)route.push({skill:focus,unit})
    // In a hard exercise, changing the team or the row must not remove
    // the content that made a prescribed retest valid.
    if(focus==='construct'&&opts.challenge!==false){
      const free=route.filter(t=>t.skill===focus&&!t.goal)
      for(const t of free)t.twoOrders=true
      if(free.length)free.at(-1).varyTeam=true
      for(const t of route)if(t.scheduled)t.varyTeam=true
    }
  }
  return route
}
export function retryPlan(d,list){
  return spacedPractice(d,{challenge:d.termHard||list.slice(0,4).some(t=>t.row.strict)},list)||[]
}
function focusedRoute(d,opts,rng){
  const {track,focus,weak,goal,pick,table,unit}=opts
  const chart=chartBy(opts.chart)
  if(chart?.track===track&&chart&&!focus&&!weak&&!goal&&!pick&&!table&&!unit)return voyagePlan(d,opts,chart,rng)
  if(opts.spaced&&goal&&isEnd(focus)&&endSubject(focus)===track){
    const slots=directlyToGoal(d,goal,opts.challenge!==false)
    if(slots.length&&slots.at(-1).skill===focus)return slots
  }
  const fixed=details(pick)
  if(fixed)return [{skill:fixed.skill,id:fixed.id,exact:true}]
  if(table&&[6,7,8,9].includes(table)){
    return [{skill:'construct',table},{skill:'missing',table,form:1},
      {skill:'choice',table},{skill:'missing',table,form:2}]
  }
  if(focus==='recover'&&unit>=1&&unit<=8){
    const pending=needs(d,'cn').filter(t=>t.skill==='recover'&&details(t.row.anchor).unit===unit)
    return spacedPractice(d,opts,pending,focus,unit)||Array.from({length:4},()=>({skill:focus,unit}))
  }
  if(weak){
    const list=needs(d,track)
    const planned=spacedPractice(d,opts,list)
    if(planned)return planned
  }
  if(isEnd(focus)){
    if(goal&&family(focus).some(x=>x.goal===goal)){
      const n=new Set(family(focus).filter(x=>x.goal===goal).map(x=>x.sample)).size
      return Array.from({length:Math.min(4,n)},()=>({skill:focus,goal,targeted:true}))
    }
    const pending=needs(d,endSubject(focus)).filter(keyOf(focus))
    if(focus==='workshop'&&!pending.length)return shopPlan(d,opts.challenge!==false,rng)
    if(focus==='note'&&!pending.length){
      const forms=shuffle([0,1,2,3],rng)
      const calendars=shuffle(['start','start',...shuffle(['same','cross','next'],rng).slice(0,2)],rng)
      return calendars.map((calendar,i)=>({skill:focus,form:forms[i],calendar}))
    }
    return spacedPractice(d,opts,pending,focus)||Array.from({length:4},()=>({skill:focus}))
  }
  return broadRoute(d,opts)
}
function chooseExample(d,requested,used,rng,challenge){
  const {skill,goal,id,avoid,table,unit,form}=requested
  if(id)return details(id)
  const recent=used.filter(keyOf(skill))
  // Different casts can use the same chronology clue. Compare the
  // actual lines (or explicit sequence with support) across all casts.
  const stage=skill==='theatre'||skill==='timing',plot=challenge===false?1:0
  const history=stage?family(skill).filter(t=>hasBeen(d,t)&&d.total-hasBeen(d,t)<9):[]
  // Two different goals can share one letter. Do not let a check on
  // another voyage immediately reuse the text and answer just seen.
  const postHistory=new Map()
  if(skill==='note')for(const t of family('note')){
    const at=hasBeen(d,t)
    if(at)postHistory.set(t.story,Math.max(postHistory.get(t.story)||0,at))
  }
  const earlier=recent[0]
  // Reserve at least one split whose divisor is smaller than the
  // per-team quantity, and one whose divisor is larger. Vary positions
  // and do not replace a due revisit with this preference.
  const smaller=recent.filter(r=>r.smallTeam).length
  const preference=skill==='split'?recent.length===3&&[0,3].includes(smaller)?!smaller:rng()<.5:null
  const schools=recent.filter(r=>r.variantType==='convoy')
  const finalTeam=requested.varyTeam&&schools.length
  const candidates=family(skill).filter(row=>(!goal||row.goal===goal)&&!requested.skip?.includes(row.goal)&&
    (!requested.allow||requested.allow.includes(row.concept))&&
    (!requested.calendar||requested.calendar===row.calendar)&&
    (!requested.upperTable||row.factors?.some(n=>n>=7)&&row.factors.every(n=>n>=6))&&
    (!requested.twoOrders||row.variantType==='convoy')&&
    (!requested.compareOperands||row.compareOperands)&&
    (!table||row.factors?.includes(table))&&(form==null||row.concept===form)&&
    row.id!==requested.reserve&&(!unit||row.unit===unit)&&!used.some(prev=>prev.id===row.id))
  // Reuse the missed character in a genuinely new sentence first.
  // Favour a changed response pattern often, but keep both the old
  // order and repeated letters plausible so "always reverse" fails.
  const shuffleWords=skill==='soundcase'&&requested.scheduled&&rng()<.63
  const rank=candidates.map(row=>{
    const record=d.goals?.[row.goal],prev=details(record?.anchor||record?.again),visited=hasBeen(d,row)
    const blocked=!!(record?.anchor&&d.total-record.since<firstGap&&!requested.scheduled)
    const same=!!(prev&&!transfer(prev.id,row,record)||avoid&&!transfer(avoid.id,row,record))
    const postAt=postHistory.get(row.story)
    const echoLetter=skill==='note'&&(recent.some(t=>t.story===row.story)||!!postAt&&d.total-postAt<firstGap)
    const group=recent.filter(x=>x.goal===row.goal).length
    const sameRole=(skill==='atlas'||skill==='pilot')&&recent.some(x=>x.context===row.context)||
      skill==='note'&&!requested.calendar&&!goal&&recent.length===1&&
      (earlier.calendar==='start')===(row.calendar==='start')
    const repeated=recent.some(x=>x.sample===row.sample)
    const sameTroupe=stage&&recent.length>=2&&recent.every(t=>t.context===row.context)
    const oldLine=stage&&history.some(t=>t.compareAgain[plot]===row.compareAgain[plot])
    const sameLineNow=stage&&recent.some(t=>t.compareAgain[plot]===row.compareAgain[plot])
    const sameProgram=stage&&recent.some(t=>t.compareAgain[1]===row.compareAgain[1])
    const sameOrder=skill==='construct'&&row.variantType==='convoy'&&recent.some(x=>x.variantType==='convoy'&&x.instance===row.instance)
    // In a focused set, keep numbers or a character constant once, but
    // change the question. Deliberate contrasts never count as a retest.
    const contrast=!goal&&!table&&earlier&&(
      skill==='choice'&&requested.counterpart||
      !challenge&&(skill==='construct'||skill==='missing')&&recent.length<3)
    const match=contrast&&row.sample===earlier.sample&&
      (skill==='missing'?Math.floor(row.v/3)===Math.floor(earlier.v/3):
       skill==='construct'?Math.floor(row.v/6)===Math.floor(earlier.v/6):Math.floor(row.v/4)===Math.floor(earlier.v/4))&&
      row.context===earlier.context
    // A different numeric result is meaningful. For language pairs
    // penalising the previous spelling makes every revisit a reversal.
    // Change the story without making order or punctuation predictable.
    const variableOrder=skill==='soundcase'||skill==='signal'||skill==='wordfit'
    const echoWords=!!(shuffleWords&&prev?.result===row.result)
    const differentContext=!variableOrder&&prev&&prev.context!=null&&prev.context!==row.context
    // Look at both actual factors, including the added two-team tasks.
    // An ID cutoff here would treat every new arrangement as easy.
    const numberTask=['construct','choice','missing'].includes(skill)
    const core=row.coreSet??!!row.factors?.every(n=>n>=6)
    const mismatch=numberTask&&core!==challenge
    // A missed product is revisited with a related, but different fact.
    // Stay within the same table without simply reversing its factors.
    const needsFact=numberTask&&requested.scheduled&&record?.fields?.some(key=>
      ['找除数','找被除数','找乘数','乘除计算','表内乘法','计算'].includes(key))
    const relatedFact=needsFact&&row.factors.some(n=>prev?.factors?.includes(n))
    // Keep the original 168 stories addressable for existing help and
    // parent replays. Hard voyages prefer two genuine assignments. In a
    // guided set do the first three as before, finish with the new action.
    const harder=skill==='construct'&&(challenge||recent.length===3)
    const secondary=skill==='construct'&&(row.variantType==='convoy')!==harder
    const previous=details(record?.latest)
    const others=[prev,previous,avoid,...recent].filter(Boolean)
    const sameAnswer=!variableOrder&&others.some(a=>a.result===row.result)
    const lastAnswer=!variableOrder&&(recent.at(-1)||previous)?.result===row.result
    const sameSize=row.totals&&row.totals===(recent.at(-1)||previous)?.totals
    const sameEnd=!!row.trail&&others.some(a=>a.trail===row.trail)
    const teamOrder=preference!=null&&row.smallTeam!==preference
    // A general replay should cover both team names and both order
    // positions. This rule never alters an individual scheduled check.
    const sameColour=finalTeam&&schools.every(prev=>prev.context===row.context)
    const sameLine=finalTeam&&schools.every(prev=>prev.orderRow===row.orderRow)
    return {row,rank:[+!!(requested.scheduled&&same),+!!sameColour,+!!sameLine,+same,+!!echoLetter,postAt?Math.max(0,firstGap-d.total+postAt):0,+blocked,+sameLineNow,+sameTroupe,+sameRole,+secondary,+!!(needsFact&&!relatedFact),+!!(requested.scheduled&&visited),group,contrast?+!match:table?+used.some(prev=>prev.sample===row.sample):+repeated,
      +echoWords,+sameOrder,+sameEnd,+oldLine,+sameProgram,+!!sameSize,+teamOrder,+lastAnswer,+sameAnswer,+!!visited,
      (record?.when||0),+!differentContext,+mismatch,visited,rng()]}
  })
  rank.sort((a,b)=>{
    for(let n=0;n<a.rank.length;n++)if(a.rank[n]!==b.rank[n])return a.rank[n]-b.rank[n]
    return 0
  })
  return rank[0]?.row||null
}
// Three unknowns, four stops. In guided practice they share a model.
// In challenge mode bring back only one model, with one or two other
// tasks in between. Changing what a quotient counts can be the point.
// The echoed model is practice only, and is never a transfer check.
function contrasts(opts,route,rng){
  if(!['construct','missing'].includes(opts.focus)||opts.challenge===false||
     opts.table||opts.goal||opts.pick||opts.spaced||route.length!==4||
     route.some(t=>t.goal||t.skill!==opts.focus))return
  const forms=[0,1,2,Math.floor(3*rng())]
  for(let i=3;i>0;i--){
    const j=Math.floor((i+1)*rng())
    ;[forms[i],forms[j]]=[forms[j],forms[i]]
  }
  const links=[[0,2],[0,3],[1,3]].filter(([a,b])=>forms[a]!==forms[b])
  const [first,again]=links[Math.floor(links.length*rng())]
  for(const [i,t] of route.entries())t.form=forms[i]
  route[again].echo=first
  route[again].contrast=true
  route[again].swapTeam=rng()<.5
  if(opts.focus==='construct'){
    const free=route.filter(t=>!t.goal&&t.echo==null)
    for(const t of free)t.twoOrders=true
    free.at(-1).varyTeam=true
    // On some fresh runs also test whether the child reads units:
    // e.g. 8 pearls for 2 fish vs 2 fish carrying 8 each.
    const extra=route.filter((t,i)=>i&&i!==first&&i!==again&&!t.goal)
    if(extra.length&&rng()<.42)extra[Math.floor(extra.length*rng())].compareOperands=true
  }
}
export function termTrip(data,opts,seed,create){
  const rng=rnd(seed),used=[],styles=new Set(),route=focusedRoute(data,opts,rng)
  const out=[]
  // A contrast in word problems is most useful when the player cannot
  // infer the operation from an alternating sequence. Link one later stop
  // to the first; sample the other two independently. No fixed second pair.
  contrasts(opts,route,rng)
  const pair=opts.focus==='choice'&&!opts.goal&&!opts.pick&&!route.some(t=>t.goal)&&route.length===4?1+Math.floor(3*rng()):0
  for(const [position,request] of route.entries()){
    const spec={...request}
    bindMate(spec,used)
    if(spec.echo!=null){
      const earlier=used[spec.echo]
      // The two colour switches are paired. Changing them together
      // keeps the quantities, redirects the question and swaps both rows.
      let index=Math.floor(earlier.v/3)
      if(spec.swapTeam&&earlier.variantType==='convoy')index^=3
      spec.id=earlier.skill+'-'+(3*index+spec.form)
    }
    if(pair&&!spec.goal){
      if(position===pair){
        spec.counterpart=true
        spec.form=1-used[0].concept
        spec.id='choice-'+(used[0].v^1)
        spec.contrast=true
      }else{
        if(position&&position<pair)spec.reserve='choice-'+(used[0].v^1)
        spec.form=+(rng()>=.5)
      }
    }
    const row=chooseExample(data,spec,used,rng,opts.challenge!==false)
    if(!row)continue
    used.push(row)
    const replay=spec.exact&&Number.isInteger(opts.replaySeed)
    let card=create(row.id,opts.challenge!==false,replay?opts.replaySeed:drawSeed(rng))
    // Rotate the three data roles on a split voyage. Record that actual
    // seed so the parent can reproduce the ordering the child encountered.
    if(row.skill==='split'&&!spec.exact&&card.hard){
      for(let i=0;i<3&&styles.has(card.steps[0].style);i++)
        card=create(row.id,true,(card.seed+1)>>>0)
      styles.add(card.steps[0].style)
    }
    const origin=data.goals?.[row.goal]
    const eligible=origin?.anchor?origin.since+firstGap:origin?.again?origin.after+longGap:Infinity
    const scheduled=!!spec.scheduled&&data.total+position>=eligible&&
      !out.some(c=>c.goal===row.goal)&&(!origin?.strict||opts.challenge!==false)&&
      transfer(origin?.anchor||origin?.again,row,origin)
    out.push({...card,targeted:!!spec.targeted,contrast:!!spec.contrast,bridge:!!spec.bridge,scheduled,delayed:!!spec.delayed,returning:!!data.items[row.id],exact:!!spec.exact})
  }
  if(!out.length)throw Error('No valid end-of-term activities')
  return out
}

// Reconsider the next slot after three intervening, completed activities.
// Swap only within the declared subject. An earlier scheduled exercise
// retains its place. We never append an unbounded tail of retries.
export function updateTrip(w,d,create){
  const {trip,cards,completed}=w
  if(!trip.term||trip.pick||trip.focus||trip.weak||trip.table||chartBy(trip.chart)||completed>=cards.length)return
  if(cards[completed].scheduled||cards.filter(c=>c.scheduled).length>=2)return
  const subject=cards[completed].track
  const due=needs(d,subject,true).find(row=>(trip.challenge!==false||!row.row.strict)&&!cards.some(c=>c.scheduled&&c.goal===row.goal))
  if(!due)return
  const planned=cards.map(c=>details(c.id))
  const rng=rnd((w.seed+completed*2654435761)>>>0)
  const spec={skill:due.skill,goal:due.goal,scheduled:true,avoid:details(due.row.anchor)}
  const row=chooseExample(d,spec,planned,rng,trip.challenge!==false)
  if(!transfer(spec.avoid.id,row,due.row))return
  cards[completed]={...create(row.id,trip.challenge!==false,drawSeed(rng)),scheduled:true,returning:!!d.items[row.id]}
}

