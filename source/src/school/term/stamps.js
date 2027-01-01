import {chartBy,charts} from './routes.js'

// Per chart we keep one short, inspectable receipt. No times, identities,
// free text or per-gesture history. Every saved stop must also belong
// to a recorded activity of this chart. Ignore an incomplete receipt.
export function learnStamp(key,row,items){
  const c=chartBy(key)
  if(!c||!row||!Number.isSafeInteger(row.trips)||row.trips<1||
    !Array.isArray(row.stops)||row.stops.length!==c.stops.length)return
  const stops=[]
  for(const [i,visit] of row.stops.entries()){
    const activity=c.stops[i].skill
    if(!visit||typeof visit.id!=='string'||!Object.hasOwn(items,visit.id)||
       !visit.id.startsWith(activity+'-')||!['own','retry','guide'].includes(visit.outcome))return
    stops.push({id:visit.id,outcome:visit.outcome})
  }
  return {trips:Math.min(999999,row.trips),hard:row.hard===true,stops}
}
export function readStamps(rows,items){
  const result={}
  for(const key of Object.keys(charts)){
    const stamp=learnStamp(key,rows?.[key],items)
    if(stamp)result[key]=stamp
  }
  return result
}
export function stampChart(d,chart,turns,hard){
  const stamp=learnStamp(chart,{trips:(d.stamps[chart]?.trips||0)+1,stops:turns,hard},d.items)
  if(stamp)d.stamps[chart]=stamp
}

