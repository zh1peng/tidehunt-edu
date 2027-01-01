import {validID,reviewItems} from './program.js'
import {topics,tracks} from './topics.js'
import {endKeys} from './term/description.js'
import {readStamps,stampChart} from './term/stamps.js'
import {noteTerm,rebuildGoals} from './term/profile.js'

// No account, identity, timestamps, raw interactions, audio or text input.
// The counter is a practice index, never a wall clock. New pages reload the
// last committed counters before applying a delta to minimize stale writes.
export const STUDY='tidehunt.school.practice.v1'
export const statuses=['own','retry','guide']
const zero=()=>[0,0,0,0,0,0]
const count=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,999999):0
export const emptyRecord=()=>({own:0,retry:0,guide:0})
const initial=()=>({
  v:1,track:'mix',collection:[],charm:-1,challenge:false,speak:true,voice:86,level:0,total:0,
  termHard:true,stamps:{},termVisits:{mix:0,cn:0,math:0},termSeas:zero(),lastSea:-1,goals:{},
  visits:{mix:zero(),cn:zero(),math:zero()},items:{},latest:[],seen:[],maps:0,shells:0
})
export function readLedger(data){
  const clean=initial()
  if(!data||data.v!==1)return clean
  if(Object.hasOwn(tracks,data.track))clean.track=data.track
  for(const k of ['challenge','speak','termHard'])if(typeof data[k]==='boolean')clean[k]=data[k]
  if(Number.isFinite(data.voice))clean.voice=Math.min(100,Math.max(0,Math.round(data.voice)))
  clean.level=Math.min(5,count(data.level))
  for(const k of ['total','maps','shells'])clean[k]=count(data[k])
  for(const track of Object.keys(tracks))clean.visits[track]=zero().map((_,i)=>count(data.visits?.[track]?.[i]))
  for(const subject of Object.keys(tracks))clean.termVisits[subject]=count(data.termVisits?.[subject])
  clean.termSeas=zero().map((_,i)=>count(data.termSeas?.[i]))
  if(Number.isInteger(data.lastSea)&&data.lastSea>=0&&data.lastSea<6)clean.lastSea=data.lastSea
  const collected=Array.isArray(data.collection)?data.collection:[]
  clean.collection=zero().flatMap((_,i)=>collected.includes(i)||Object.values(clean.visits).some(v=>v[i])?[i]:[])
  if(clean.collection.includes(data.charm))clean.charm=data.charm
  for(const [key,v] of Object.entries(data.items||{})){
    if(!validID(key)||!v||!statuses.includes(v.last))continue
    const item=emptyRecord()
    for(const s of statuses)item[s]=count(v[s])
    if(!item[v.last])continue
    item.when=Math.min(clean.total,count(v.when))
    item.due=Math.min(clean.total+28,count(v.due))
    item.challenge=v.challenge===true
    if(Number.isInteger(v.seed)&&v.seed>=0&&v.seed<=0xffffffff)item.seed=v.seed
    item.last=v.last;item.streak=Math.min(count(v.streak),4)
    clean.items[key]=item
  }
  clean.stamps=readStamps(data.stamps,clean.items)
  rebuildGoals(clean,data.goals)
  if(Array.isArray(data.latest))clean.latest=data.latest.filter(k=>validID(k)&&k in clean.items).slice(0,8)
  if(Array.isArray(data.seen))clean.seen=[...new Set(data.seen.filter(i=>Number.isInteger(i)&&i>=0&&i<192))]
  return clean
}
export function mark(data,key,result,entry,challenge=false,seed,fields=[],exact=false){ 
  if(!validID(key)||!statuses.includes(result))throw Error('Unknown practice record')
  const item=data.items[key]??={...emptyRecord(),streak:0}
  data.total++
  item[result]++
  item.last=result
  item.challenge=!!challenge
  if(Number.isInteger(seed))item.seed=seed>>>0
  item.when=data.total
  item.streak=result==='own'?Math.min(item.streak+1,4):0
  // Three intervening activities after retry/support, then 7/12/20/28 after
  // independent visits. These spacings are design choices, not proficiency.
  item.due=data.total+[3,7,12,20,28][item.streak]
  if(entry!=null&&!data.seen.includes(entry))data.seen.push(entry)
  noteTerm(data,key,result,fields,exact)
  data.latest=[key,...data.latest.filter(k=>k!==key)].slice(0,8)
}
export function totals(data){
  const stats=Object.fromEntries([...topics,...endKeys].map(k=>[k,emptyRecord()]))
  const sum=emptyRecord()
  for(const [id,v] of Object.entries(data.items)){
    const t=stats[id.split('-')[0]]
    if(t)for(const s of statuses){t[s]+=v[s];sum[s]+=v[s]}
  }
  return {stats,sum,review:reviewItems(data,{dueOnly:true})}
}
export class Ledger{
  constructor(storage){
    try{this.storage=storage||globalThis.localStorage}catch{}
    this.value=initial()
    this.local=!!this.storage
    this.reload()
  }
  reload(){
    if(this.local)try{
      const raw=this.storage.getItem(STUDY)
      // Future catalogues can exceed the old 700k threshold. A file
      // too large or newer than we can read must never be replaced by
      // a blank journal on the next button press.
      if(raw?.length>2500000){this.local=false;return this.value}
      const parsed=raw?JSON.parse(raw):null
      if(raw&&parsed?.v!==1){this.local=false;return this.value}
      this.value=readLedger(parsed)
    }catch(e){
      if(e instanceof SyntaxError)this.value=initial()
      else this.local=false
    }
    return this.value
  }
  write(edit){
    const d=this.reload()
    edit(d)
    if(this.local)try{
      this.storage.setItem(STUDY,JSON.stringify(d))
    }catch{this.local=false}
    return d
  }
  clear(){
    this.value=initial()
    if(this.storage)try{this.storage.removeItem(STUDY);this.local=true;return true}catch{}
    this.local=false
    return !this.storage
  }
  visit(card,result,fields=[]){return this.write(d=>{
    mark(d,card.id,result,card.entry,card.hard,card.seed,fields,card.exact||card.contrast||card.targeted)
    if(card.also!=null&&!d.seen.includes(card.also))d.seen.push(card.also)
  })}
  finish({level,track,review,focus,term,weak,table,chart,challenge},turns=[]){
    return this.write(d=>{
      d.shells++
      if(!d.collection.includes(level)){
        if(!d.collection.length)d.charm=level
        d.collection.push(level)
      }
      if(term){
        if(chart)stampChart(d,chart,turns,challenge)
        else if(!focus&&!review&&!weak&&!table)d.termVisits[track]++
        d.termSeas[level]++
        d.lastSea=level
        return
      }
      if(focus||review)return
      d.visits[track][level]++
      d.maps++
      d.level=level<5?level+1:Math.max(0,d.visits[track].findIndex(n=>!n))
    })
  }
}
