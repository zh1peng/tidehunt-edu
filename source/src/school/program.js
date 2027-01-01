import {env} from './cards.js'
import {cnSizes,makeLanguage,toneOfVariant} from './language.js'
import {mathSizes,makeNumbers} from './numbers.js'
import {isMath,topics,inTrack,pathFor,unitFor,homePort} from './topics.js'
import {endSizes,endCard} from './term/catalogue.js'
import {isEnd,isEndID} from './term/description.js'
import {termTrip} from './term/planner.js'
import {rnd} from '../catalog.js'

export const sizes={...cnSizes,...mathSizes}
export const allSizes={...sizes,...endSizes}
export const validID=key=>{
  if(typeof key!=='string'||!(/^[a-z]+-(0|[1-9]\d{0,2})$/).test(key))return false
  const [skill,v]=key.split('-')
  return (topics.includes(skill)||isEnd(skill))&&+v<allSizes[skill]
}
export function makeCard(key,hard=false,seed=0){
  if(!validID(key))throw Error('Invalid activity '+key)
  const [skill,n]=key.split('-'),g=env(skill,+n,hard,seed)
  const card=isEnd(skill)?endCard(g):isMath(skill)?makeNumbers(g):makeLanguage(g)
  return {...card,hard,seed}
}
export function reviewItems(data,{track='mix',focus='',dueOnly=false}={}){
  return Object.entries(data.items)
    .filter(([key,v])=>{
      const k=key.split('-')[0]
      return !isEnd(k)&&(!focus||k===focus)&&inTrack(k,track)&&(!dueOnly||due(v,data.total))
    })
    .sort(([,a],[,b])=>Number(due(b,data.total))-Number(due(a,data.total))||
      Number(b.last!=='own')-Number(a.last!=='own')||a.due-b.due||a.when-b.when)
    .map(([key])=>key)
}
export const due=(v,total)=>total>=v.due

function samples(key,opts,turn){
  const {level,unit=0,focus,challenge}=opts
  const scope=Array.from({length:sizes[key]},(_,i)=>i)
  if(key==='glyph'||key==='words'){
    const u=unit||(!focus&&unitFor(level,turn))
    return u?scope.filter(i=>Math.floor(i/24)===u-1):scope
  }
  if(focus)return scope
  // Level 3 is the first division voyage. Even in challenge mode keep it
  // in the 1–6 table. The later table remains available through practice.
  if(key==='related'&&level<4)return scope.filter(i=>i<6)
  if(challenge)return scope
  if(key==='times'||key==='divide')return scope.filter(i=>i%6<4&&i<24)
  if((key==='share'||key==='packs')&&turn<2)return scope.filter(i=>i<5)
  if(key==='facts')return scope.filter(i=>(Math.floor(i/2)<12||i%6<=2))
  if(key==='read'&&level<2&&turn<2)return scope.filter(i=>i<4)
  if(key==='measure'&&level===3&&turn<2)return scope.filter(i=>i<4)
  return scope
}

// In a focused set, simple random sampling can produce four identical
// operations. Preserve the first (possibly recalled) example, then choose
// both directions of the relationship. Pair a fact with its inverse when
// the inverse is due or new. Avoid repeating the same ID to make the pair.
const variant=id=>+id.split('-')[1]
function compareExamples(key,used,ranked,rng,pending){
  const earlier=[...used].filter(id=>id.startsWith(key+'-')).map(variant)
  if(!earlier.length)return ranked[0].id
  const a=earlier[0]
  const next=ranked.filter(item=>!used.has(item.id))
  const eligible=next.filter(item=>!pending(item))
  const pool=eligible.length?eligible:next
  if(key==='poly'&&earlier.length===1){
    return pool.find(t=>variant(t.id)===(a^1))?.id||next[0].id
  }
  const forms=key==='operation'?[0,0,1,2]:key==='facts'?[0,0,1,1]:key==='tones'?[0,1,2,3]:null
  if(!forms)return ranked[0].id
  const family=v=>key==='operation'?v%3:key==='facts'?v%2:toneOfVariant(v)
  earlier.forEach(v=>{
    const i=forms.indexOf(family(v))
    if(i>=0)forms.splice(i,1)
  })
  const pairStep=earlier.length===1&&key!=='tones'
  let allowed=forms
  if(pairStep)allowed=forms.filter(v=>!!v!==!!family(a))
  const target=allowed[Math.floor(rng()*allowed.length)]
  const matches=next.filter(t=>family(variant(t.id))===target)
  const stride=key==='facts'?2:3
  const pair=pairStep&&matches.find(t=>!pending(t)&&Math.floor(variant(t.id)/stride)===Math.floor(a/stride))
  return (pair||matches[0]||next[0]).id
}

// At most one scheduled revisit per normal trip. It must fit a stop
// already planned for this voyage. Never trade a language stop for maths,
// insert a yet-untaught subject or override a selected unit. Manual review
// and an explicitly chosen exercise stay available at any time.
export function prepare(data,opts,seed){
  if(opts.term||isEnd(opts.focus)||isEndID(opts.pick))return termTrip(data,opts,seed,makeCard)
  const {track,level,focus='',review=false,pick='',unit=0}=opts
  const rng=rnd(seed),pass=data.visits[track][level]
  const dueList=reviewItems(data,{track,focus,dueOnly:!review})
  const pathway=pathFor({...opts,pass})
  const turn=track==='mix'?Math.floor(pass/2):pass
  const active=dueList.filter(id=>inTrack(id.split('-')[0],track))
    .filter(id=>!unit||Math.floor(+id.split('-')[1]/24)===unit-1)
  const forced=[]
  if(pick&&validID(pick)&&inTrack(pick.split('-')[0],track))forced[0]=pick
  if(review){
    for(const id of active)if(forced.length<4&&!forced.includes(id))forced.push(id)
    if(!forced.length)throw Error('No prior encounters')
    pathway.length=forced.length
  }else if(active.length&&!pick){
    for(const id of active){
      const [skill,v]=id.split('-'),i=pathway.indexOf(skill)
      if(i>=0&&samples(skill,opts,turn).includes(+v)){
        forced[i]=id
        break
      }
    }
  }
  const used=new Set(forced.filter(Boolean))
  const planned=pathway.map((key,i)=>{
    if(forced[i])return forced[i]
    // An alternating mixed visit reaches half the subjects. Switch shelves
    // after both halves so repeated five-stop sailings still visit each unit.
    const ids=samples(key,opts,turn).map(v=>key+'-'+v)
    const prior=ids.map(id=>({id,row:data.items[id],tie:rng()}))
    // New, then due, then the least recent item. Early replays are only a
    // last resort for small, deliberately repeated sets of practice items.
    const pending=a=>!!a.row&&!due(a.row,data.total+i)
    prior.sort((a,b)=>Number(used.has(a.id))-Number(used.has(b.id))||
      Number(!!a.row)-Number(!!b.row)||Number(pending(a))-Number(pending(b))||
      (a.row?.when||0)-(b.row?.when||0)||a.tie-b.tie)
    let id=focus&&!review?compareExamples(key,used,prior,rng,pending):prior[0].id
    // These first encounters anchor the child tutorial. Their answers still
    // occupy a random location. Never replace a requested review.
    if(!focus&&!unit&&!pass&&!level&&!opts.challenge&&!used.has(id)){
      const first={glyph:'glyph-6',sound:'sound-1',words:'words-4',read:'read-0',
         classify:'classify-0',groups:'groups-0',chart:'chart-0',times:'times-8'}
      if(first[key]&&!data.items[first[key]]&&!used.has(first[key]))id=first[key]
    }
    used.add(id)
    return id
  })
  return planned.map(id=>({...makeCard(id,!!opts.challenge,id===pick&&Number.isInteger(opts.replaySeed)?opts.replaySeed:Math.floor(rng()*4294967296)),returning:!!data.items[id],scheduled:!!forced.includes(id)&&!review&&!pick}))
}
export function practiceLevel(ids){
  if(!ids.length)return 0
  return homePort(ids[0].split('-')[0])
}
