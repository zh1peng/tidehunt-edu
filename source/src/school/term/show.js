import {clamp} from '../../catalog.js'
import {rankOf,tellPlace} from './places.js'
import {cues} from '../voice-index.js'

// One timeline is shared by the close-up, the speaking actor, its prop
// and the acoustic cue. No wall-clock timers survive a pause or exit.
const pulses={灯:[.55],旗:[.4],鼓:[.31],铃:[.55],球:[.26,.86]}
const accents={灯:'lantern',旗:'pennant',鼓:'drum',铃:'bell',球:'bounce'}
export function theatreSlot(w,id){
  const r=w.run
  const i=r.taken.indexOf(id)
  return rankOf(r.step,i<0?r.kept.indexOf(id):i)
}
export function nextProp(w){
  return w.run?.step.pack?nextPlace(w):-1
}
export function nextPlace(w){
  const r=w.run
  if(!r?.step.cast)return -1
  let pending=w.pending.length
  for(let j=r.taken.length;j<3;j++){
    if(r.kept[j]!=null)continue
    if(!pending)return rankOf(r.step,j)
    pending--
  }
  return -1
}
export function sendLines(w,announce=false){
  const r=w.run
  if(r?.step.orderSlots)return tellPlace(w,announce)
  if(!r?.step.pack||w.wait||!r.left.length)return
  const q=r.step.questions[r.taken.length]
  w.lastCue=[r.step.voice[1],q]
  if(announce&&!w.pending.length)w.respond(r.show?r.guideVoice:[q])
}
export function newShow(w,rest=0,manual=null){
  const c=w.currentCard
  let start=.082
  const parts=c.theatre.order.map((prop,i)=>{
    const dur=(cues[c.successVoice[i]]?.[2]||1.6)+.118
    const key=accents[prop]
    const slot=w.run.step.required[i]
    const beat=pulses[prop].map(f=>Math.min(dur-.18,f))
    const move={i,prop,slot,key,beat,start:manual==null?start:0,dur,next:0}
    start+=dur
    return move
  })
  w.performance={start:w.clock,parts,span:start+1.26,manual}
  w.wait=Math.max(w.wait,w.performance.span+rest,6.48+rest)
  if(manual==null)w.announce(c.successVoice)
  else{
    w.lastCue=[c.successVoice[manual]]
    if(manual===0)w.respond([w.currentStep.retelling])
  }
}
export function syncPlay(w,delay){
  const p=w.performance
  if(!p||p.manual!=null)return
  p.start=w.clock+delay
  for(const part of p.parts)part.next=0
  w.wait=Math.max(w.wait,p.span+delay)
}
export function showFrame(w,actor){
  const p=w.performance
  if(!p)return null
  const time=w.clock-p.start
  const part=actor==null&&p.manual!=null?p.parts[p.manual]:actor==null?(time>=p.parts[2].start?p.parts[2]:time>=p.parts[1].start?p.parts[1]:p.parts[0]):p.parts.find(q=>q.slot===actor)
  if(!part)return null
  if(p.manual!=null){
    if(part.i!==p.manual)return {part,elapsed:0,power:0,active:false}
    return {part,elapsed:Math.min(time,part.dur),power:clamp(time/.235),active:true}
  }
  const elapsed=time-part.start
  const active=elapsed>=0&&elapsed<part.dur
  const power=active?Math.min(clamp(elapsed/.22),clamp((part.dur-elapsed)/.28)):0
  return {part,active,power,elapsed}
}
export function playBeats(w){
  const p=w.performance
  if(!p)return
  for(const part of p.parts){
    if(p.manual!=null&&p.manual!==part.i)continue
    const elapsed=w.clock-p.start-part.start
    if(part.next===part.beat.length||elapsed<part.beat[part.next])continue
    const i=part.next++
    const q=w.sites[part.slot]
    q.prey.glow=.28
    w.emit('performance',{sound:part.key,hit:i,x:q.x,y:q.y})
  }
}
export function stagePoint(w,i){
  const f=showFrame(w,i)
  const small=w.width/w.height<.94
  const top=w.height*(small?.565:.549)
  const d=Math.min(.302*w.width,.507*w.height)
  const x=w.width/2+(i-1)*(d-(f?.power||0)*d*.147)
  return {x,y:top+(f?.power||0)*w.height*.016}
}
export function actorSize(w,i){
  const f=showFrame(w,i)
  return Math.min(w.width*.234,w.height*.192,226)*(1+(f?.power||0)*.18)
}
export function frontRow(w){
  const tall=w.width/w.height<.94
  if(w.performance)return {x:.5*w.width,y:w.height*.798}
  if(tall){
    const low=Math.min(.44,Math.max(.376,(w.actorHeader||0)+Math.min(.069,.099*w.width/w.height)))
    // Keep the held prop in the gap between actors below a long clue.
    return {x:w.width*(low>.397?.286:.455),y:w.height*low}
  }
  const left=w.player.x<w.width*.5
  return {x:.5*w.width+(left?-1:1)*Math.min(.16*w.width,.27*w.height),y:.35*w.height}
}

