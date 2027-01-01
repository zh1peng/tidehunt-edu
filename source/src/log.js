// A backup is a mergeable collection, independent of the device's controls.
// Local commits additionally carry deltas for catches/runs since this tab's
// previous checkpoint. Importing that same file twice never doubles a count.
import {betterRecord} from './pace.js'
import {readProfile,loadProfile,saveProfile,fishKeys,reefs,getStars} from './catalog.js'
const device=['sound','ambient','music','marks','motion','muted','mouse','quality','difficulty','skin','last']
const newer=(here,there,was)=>here===was?there:here
const limit=999999999
export function combine(here,there,base=null){
  const p=readProfile(here)
  if(!there)return p
  const other=readProfile(there)
  const count=(a=0,b=0,prev=0)=>base?Math.min(limit,Math.max(a,b,b+a-prev)):Math.max(a,b)
  if(base){
    for(const k of device)p[k]=newer(p[k],other[k],base[k])
    p.career.pin=newer(p.career.pin,other.career.pin,base.career.pin)
  }
  p.found=[...new Set([...p.found,...other.found])]
  for(const key of fishKeys){
    const n=count(p.eaten[key],other.eaten[key],base?.eaten[key])
    if(n)p.eaten[key]=n
  }
  for(const i of reefs.keys()){
    p.medals[i]=p.medals[i].map((v,j)=>v||other.medals[i][j])
    p.high[i]=Math.max(p.high[i],other.high[i])
    const t=other.fast[i]
    if(t&&(!p.fast[i]||t<p.fast[i]))p.fast[i]=t
    const row=betterRecord(p.trials[i],other.trials[i])
    p.trials[i].best=row.best
    if(row.pace)p.trials[i].pace=row.pace.slice()
    else delete p.trials[i].pace
    p.trials[i].runs=count(p.trials[i].runs,other.trials[i].runs,base?.trials[i].runs)
  }
  for(const name of Object.keys(p.voyages)){
    for(const k of ['wave','high'])p.voyages[name][k]=Math.max(p.voyages[name][k],other.voyages[name][k])
  }
  for(const k of ['endless','bestChain'])p[k]=Math.max(p[k],other[k])
  for(const k of ['dodge','plumes'])p.career[k]=Math.max(p.career[k],other.career[k])
  p.career.first||=other.career.first
  p.career.photo|=other.career.photo
  p.career.seen|=other.career.seen
  p.tutorial||=other.tutorial
  return p
}
export class Journal{
  constructor(profile,load=loadProfile,save=saveProfile){
    this.view=profile
    this.original=readProfile(profile)
    this.load=load
    this.write=save
    this.available=true
  }
  sync(write=true,adopt=true,backup=null){
    const p=this.view
    const dirty=JSON.stringify(this.original)!==JSON.stringify(p)
    // No stale full snapshots on pagehide. An inactive home screen does
    // not need to write at all. And a live swim keeps its controls and skin.
    if(write&&!dirty&&!backup)return this.available
    const disk=this.load()
    let next=combine(p,disk,this.original)
    if(backup)next=combine(next,backup)
    if(write){
      this.available=this.write(next)
      // Retain the unsent deltas across a transient storage failure.
      if(!this.available){
        if(backup)Object.assign(p,combine(p,backup))
        return false
      }
    }
    if(!adopt){
      for(const k of device)next[k]=p[k]
      next.career.pin=p.career.pin
    }
    Object.assign(p,next)
    this.original=readProfile(p)
    return this.available
  }
}
export const maxFileSize=65536
const tag='tidehunt.school.log'
export function backupText(p,now=new Date()){
  const progress=readProfile(p)
  for(const key of device)delete progress[key]
  delete progress.career.pin
  return JSON.stringify({format:tag,version:1,created:now.toISOString(),progress},null,2)
}
export function restoreText(text){
  if(typeof text!=='string'||text.length>maxFileSize)throw Error('size')
  const raw=JSON.parse(text.replace(/^\uFEFF/,''))
  if(!raw||raw.format!==tag||raw.version!==1)throw Error('format')
  const p=raw.progress
  if(!Array.isArray(p?.medals)||p.medals.length!==reefs.length||
     !p.medals.every(row=>Array.isArray(row)&&row.length===3&&row.every(v=>typeof v==='boolean'))||
     !Array.isArray(p.found)||!p.found.includes('sunfin')||
     !Array.isArray(p.trials)||p.trials.length!==reefs.length)throw Error('progress')
  return readProfile(p)
}
export function marks(p){
  return {stars:getStars(p),species:p.found.length,record:Math.max(...p.high,p.endless)}
}
