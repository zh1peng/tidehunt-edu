// Record decisions only. Independent runs use the same deterministic water,
// and the browser replays them via pointer and keyboard events.
import {Hunt,STEP} from '../src/hunt.js'
import {actionTicks} from './route.mjs'
import {decide,pilots} from './pilot.mjs'
import {clamp,rnd} from '../src/catalog.js'

export function voyage(seed=80357,count=4,attempt=0,priority=['surge','school','prize','mend','frenzy','seek','stride','counter']){
  const h=new Hunt({seed,endless:true})
  const pilot={...pilots.find(c=>c.name==='practised'),avoid:.98,noise:5,route:true}
  const memory={},random=rnd((seed*3+491*attempt+1019)>>>0)
  const stops=[]
  let path=[]
  while(h.clock<470&&!h.done&&stops.length<count){
    const cmd=decide(h,pilot,random,memory)
    const x=clamp(Math.round(cmd.pointer.x),5,h.width-5)
    const y=clamp(Math.round(cmd.pointer.y),h.top+2,x>h.width-153?h.height-160:h.bottom)
    const pointer={x,y}
    path.push([x,y,+!!cmd.boost])
    for(let i=0;i<actionTicks;i++){
      h.step(STEP,{pointer,boost:!i&&cmd.boost})
      h.pop()
    }
    if(h.evo.pending){
      const {keys,replace}=h.evo.pending
      const best=priority.find(k=>keys.includes(k))
      const chosen=replace&&stops.length===3?3:keys.indexOf(best)
      const stop={path,keys,chosen,wave:h.wave,score:h.score,time:+h.clock.toFixed(2),
        active:h.evo.active.slice(),triggers:{...h.evo.hits},bonuses:{...h.evo.bonuses}}
      stops.push(stop)
      h.evo.choose(h,chosen)
      stop.next=h.evo.active.slice()
      h.pop()
      path=[]
    }
  }
  return {stops,score:h.score,time:+h.clock.toFixed(2),cause:h.lastCause,wave:h.wave,seed,attempt}
}
