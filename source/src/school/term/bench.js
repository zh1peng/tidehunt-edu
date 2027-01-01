import {pairs,shopGoals,shopID,signFor} from './workshop.js'

// The pair is chosen for what it teaches. The other two voyages do not
// follow a fixed sequence of symbols. A child cannot deduce the last
// operation by crossing out the ones already used.
export const pairings=[
 [0,1],   // same two fish, total vs difference
 [0,6],   // exactly the same final question, equal vs unequal shares
 [2,3],   // undo a change, in both directions
 [4,5],   // which fish has more?
 [9,10],  // adding and taking away, giving the final amount
 [2,10],[3,9], // same action, ask about different moments
 [7,8],   // same quotient, different referent
 [6,7],[6,8], // same operands, multiply or divide?
 [7,11],[7,12], // how much is in one? read what changed
 [11,12]
]
const icon=k=>signFor(k)
const group=k=>k>=6&&k<=8
const pick=(list,rng)=>list[Math.floor(rng()*list.length)]
const goals=shopGoals.map((_,k)=>k)
const indexes=pairs.map((_,i)=>i)
const least=(list,estimate,rng)=>{
  const scored=list.map(x=>({x,value:estimate(x),tie:rng()}))
  return scored.sort((a,b)=>a.value-b.value||a.tie-b.tie)[0].x
}
export function shopPlan(d,hard,rng){
  const cost=k=>{
    const row=d.goals['workshop-'+k]
    // Per-concept coverage is independent of scores. Exact replays
    // cannot monopolise a round, and untried relations come first.
    return row?Math.min(6,row.retry+row.own+row.guide)+Math.max(0,10-d.total+row.when)*.38:0
  }
  const age=(h,k,alt)=>{
    const prev=d.items[shopID(h,k,alt)]
    return prev?1+Math.max(0,54-d.total+prev.when):0
  }
  let [a,b]=least(pairings,([a,b])=>cost(a)+cost(b),rng)
  if(rng()<.5)[a,b]=[b,a]
  const open=goals.filter(k=>k!==a&&k!==b)
  const scores=[a,b]
  while(scores.length<4){
    const next=open.filter(k=>!scores.includes(k))
    const seen=new Set(scores.map(icon))
    const needMore=scores.length===3&&seen.size<3
    const other=scores.every(k=>group(k)===group(a))
    const choices=next.filter(k=>(!other||group(k)!==group(a))&&(!needMore||!seen.has(icon(k))))
    // If the first contrast concerns *units*, both use division.
    // We can afford to echo a further sign and still need both models.
    const varied=(choices.length?choices:next).filter(k=>!seen.has(icon(k)))
    const bag=varied.length&&(seen.size<2||rng()<.38)?varied:choices.length?choices:next
    scores.push(least(bag,k=>cost(k)+rng()*.85,rng))
  }
  const [i,j]=hard?pick([[0,2],[0,3],[1,3]],rng):pick([[0,1],[1,2]],rng)
  const same=[]
  for(const h of indexes)for(const alt of [0,1])same.push({h,alt})
  const tricky=a===7&&b===8||b===7&&a===8
  const paired=least(same,({h,alt})=>age(h,a,alt)+age(h,b,alt)+
    (hard&&tricky&&[4,5].includes(h)?-1:0),rng)
  const spec=(h,k,alt)=>({skill:'workshop',id:shopID(h,k,alt)})
  const out=Array(4),used=[paired.h]
  out[i]=spec(paired.h,a,paired.alt)
  out[j]={...spec(paired.h,b,paired.alt),contrast:true}
  const fill=scores.slice(2)
  for(let n=0;n<4;n++)if(!out[n]){
    const k=fill.shift()
    const match=least(same.filter(t=>!used.includes(t.h)),({h,alt})=>age(h,k,alt),rng)
    out[n]=spec(match.h,k,match.alt)
    used.push(match.h)
  }
  return out
}

