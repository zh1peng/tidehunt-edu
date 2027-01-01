import {clamp} from '../../catalog.js'
import {icon} from '../../icons.js'

// Swimming formations share their physical centres, label geometry and
// pearl spacing. Once selected, the same individuals ferry the cargo.
const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>t*t*(3-2*t)
export const stacked=w=>w.width/w.height<.96
export const loadAge=w=>w.harvestedAt==null?0:Math.max(0,w.clock-w.harvestedAt)
const arrival=w=>ease(clamp((loadAge(w)-.08)/.83))
export function station(w,i){
  const f=arrival(w),t=stacked(w)
  const x=t?.5:.254+.492*i
  const y=t?.395+.275*i:.556
  return {x:w.width*mix(x,.5,f),y:w.height*mix(y,t?.494:.478,f)}
}
export function formation(w,group,n,index){
  const t=stacked(w)
  const f=arrival(w)
  const cols=num=>t?(num<=4?num:Math.ceil(num/2)):Math.min(3,num)
  const column=cols(n)
  const rows=Math.ceil(n/column)
  const r=Math.floor(index/column)
  const m=Math.min(n-r*column,column)
  const width=w.width*mix(t?.822:.412,t?.89:.677,f)
  const height=w.height*mix(t?.171:.327,.362,f)
  const otherN=group.pick.batch
  const otherCols=cols(otherN),otherRows=Math.ceil(otherN/otherCols)
  const fit=Math.min(width/column,height/rows*1.45,216)
  const gap=mix(Math.min(fit,width/otherCols,height/otherRows*1.45),fit,f)
  const len=gap*.856
  const wave=w.modeTime*.94+index*2.78+group.offset
  const jitter=Math.min(gap*.024,5)
  const spread=Math.min(gap*.793,height/rows)
  return {
    len,x:(index%column-(m-1)*.5)*gap+Math.cos(wave)*jitter,
    y:(r-(rows-1)*.5)*spread-len*.118+Math.sin(wave)*jitter
  }
}

// Lead a school from its edge. Inside the frame each body and every
// pearl are part of the diagram, so a resting hunter stays in open water.
export function approach(w,i=null){
  const t=stacked(w)
  const x=i===null?.5:t?(i?.782:.218):(i?.718:.282)
  const y=t?(i===null?.52:.533):.258
  return {x:w.width*x,y:w.height*y}
}

export function launchFleet(w,chosen){
  for(const site of w.sites)if(site!==chosen){
    site.gone=true
    for(const fish of site.flock)fish.gone=true
  }
  w.harvestedAt=w.clock
  for(const fish of chosen.flock)fish.light=true
  w.player.glow=.45
  w.emit('landmark',{x:chosen.x,y:chosen.y})
}
export function fleetLabel(t,w){
  const {count,batch}=t.pick
  // Both options show precisely one enlarged strand. Keep every pearl
  // countable even on a small phone. A retry or help reveals the numbers.
  if(w.trip.challenge&&w.run.wrong<0&&!w.run.show){
    return `<span class="fleet-glass fleet-sample" aria-hidden="true">${icon('fish')}<i></i>${Array.from({length:batch},()=>'<em></em>').join('')}</span>`
  }
  return `<span class="fleet-glass"><b>${count} 条鱼</b><i></i>每条 ${batch} 颗</span>`
}


// The answer 7 can mean a number of fish or a number of pearls per fish.
// Demonstrate the quantity found, only when the formation is committed.
export function countState(w,motion=true){
  const {groups,each}=w.currentCard.convoy
  const form=w.currentCard.concept
  const limit=form===1?each:groups
  const age=w.recountAt==null?loadAge(w)-.92:w.clock-w.recountAt
  const n=motion?clamp(1+Math.floor(age/.32),0,limit):limit
  return {form,n,limit,groups,each}
}
export class FleetProof{
  constructor(w,host){
    const {form,limit}=countState(w)
    const units=Array.from({length:limit},(_,i)=>`<i>${form===2?i+1:''}</i>`).join('')
    host.insertAdjacentHTML('beforeend',`<div class="fleet-demo role-${form}" aria-hidden="true">
      ${form===2?units:''}
      <div class="fleet-count">${form===1?icon('fish')+'<span>'+units+'</span>':''}<strong></strong></div></div>`)
    this.el=host.lastElementChild
    this.units=this.el.querySelectorAll('i')
    this.note=this.el.querySelector('strong')
    this.school=w.sites.find(t=>!t.gone)
  }
  render(w,motion){
    const {form,n,limit,each,groups}=countState(w,motion)
    const {flock}=this.school
    if(n!==this.previous){
      this.el.hidden=!n
      this.note.textContent=form===0?`${n} 条鱼运 ${n*each} 颗`:
        form===1?`每条 ${each} 颗`:`一共 ${groups} 条鱼`
      if(form===0&&n===limit)this.note.textContent=`${n} 条鱼共运 ${n*each} 颗`
      this.previous=n
      this.units.forEach((p,i)=>p.classList.toggle('on',i<n))
    }
    if(form===2)this.units.forEach((p,i)=>{
      const f=flock[i]
      p.style.left=((f.x-f.len*.368)/w.width*100).toFixed(2)+'%'
      p.style.top=((f.y-f.len*.171)/w.height*100).toFixed(2)+'%'
    })
  }
}

