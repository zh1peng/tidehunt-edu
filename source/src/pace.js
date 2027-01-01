// One millisecond stamp per earned point. A six-point delivery writes
// six identical stamps. No cursor trace, avatar pose or device ID is stored.
export const raceSeconds=[45,54,66,54,66,75]
export function validSplits(times,best,level){
  return best>0&&best<=512&&Array.isArray(times)&&times.length===best&&
    times.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=raceSeconds[level]*1000&&(!i||n>=times[i-1]))
}
// Ties prefer the recording that actually reached the equal score earlier.
// Older saves keep their best even though they have no split times.
export function betterRecord(a,b){
  if(a.best!==b.best)return a.best>b.best?a:b
  if(!b.pace)return a
  if(!a.pace)return b
  return b.pace.at(-1)<a.pace.at(-1)?b:a
}
export function opponentAt(then,clock){
  const ms=Math.round(clock*1000)
  let lo=0,hi=then.length
  while(lo<hi){
    const mid=(lo+hi)>>>1
    if(then[mid]<=ms)lo=mid+1
    else hi=mid
  }
  return lo
}
export function splitLabel(best,previous,points){
  if(points>best)return ['record','破纪录','+'+(points-best)]
  if(previous===null||previous===0&&points===0)return ['ready','最佳',best]
  const difference=points-previous
  if(!difference)return ['level','持平',points]
  return difference>0?['ahead','领先',difference]:['behind','落后',-difference]
}
