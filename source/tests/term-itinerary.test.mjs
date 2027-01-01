import test from 'node:test'
import assert from 'node:assert/strict'
import {readLedger,mark,Ledger,STUDY} from '../src/school/ledger.js'
import {allSizes,prepare,makeCard} from '../src/school/program.js'
import {chartBy,charts,chartGroups} from '../src/school/term/routes.js'
import {fits,chartNeeds} from '../src/school/term/chart-planner.js'
import {details,family,transfer,needs,firstGap,longGap} from '../src/school/term/profile.js'
import {pairings} from '../src/school/term/bench.js'
import {updateTrip} from '../src/school/term/planner.js'
import {endSubject} from '../src/school/term/description.js'
const trip=(key,hard=true)=>({chart:key,level:charts[key].sea,term:true,track:charts[key].track,challenge:hard})
const get=(key,d=readLedger(),seed=432,hard=true)=>prepare(d,trip(key,hard),seed)
function validate(key,round){
 const c=charts[key],idList=round.map(item=>item.id)
 assert.equal(round.length,c.stops.length,'route '+key+' '+idList)
 assert.equal(new Set(idList).size,idList.length)
 let delayed=0,scheduled=0
 for(const [i,item] of round.entries()){
   const t=c.stops[i]
   assert.ok(fits(t,item),key+' '+item.id)
   assert.equal(item.track,c.track==='mix'?(i%2===0?'cn':'math'):c.track)
   if(item.delayed)delayed++
   if(item.scheduled)scheduled++
   if(t.mate===1){
    assert.ok(item.contrast&&!item.scheduled)
    const a=round.find((q,j)=>j<i&&c.stops[j].mate===0)
    assert.deepEqual(a.values,item.values)
    assert.ok(pairings.some(pair=>pair.every(n=>n===item.concept||n===a.concept)))
    assert.equal(item.context,a.context)
   }
 }
 assert.ok(delayed<=1&&scheduled<=2)
}
function markAll(d,cards,value){
 for(const [i,item] of cards.entries())mark(d,item.id,typeof value==='string'?value:value[i],item.entry,item.hard,item.seed,[],item.contrast)
}
function wait(d,n){
 for(let j=0;j<n;j++)mark(d,'glyph-'+j,'own')
}
test('courses | an untrusted chart cannot switch subjects or reach an unrelated bank',()=>{
 for(const k of ['constructor','toString','__proto__',null,'',{},42,[],['switch']])assert.equal(chartBy(k),null)
 for(const group of ['cn','math','mix'])for(const key of chartGroups[group]){
  const c=charts[key]
  assert.equal(c.track,group)
  assert.equal(c.name.length<=8,true)
  assert.ok(c.stops.length===(group==='mix'?6:4))
  const other=group==='cn'?'math':'cn'
  const items=prepare(readLedger(),{...trip(key),track:other},111)
  assert.equal(items.length,6)
  assert.ok(items.every(item=>item.track===other))
  for(const s of c.stops){
    assert.ok(family(s.skill).some(row=>fits(s,row)))
    assert.ok(!s.allow||s.allow.every(k=>family(s.skill).some(row=>row.concept===k)))
    assert.ok(group==='mix'||endSubject(s.skill)===group)
  }
 }
})
test('courses | exact subject objectives on new journeys, difficult facts and matched contrasts',()=>{
 const visited=new Set()
 for(const c of Object.values(charts))for(const hard of [true,false])for(let i=0;i<65;i++){
  const cards=get(c.id,readLedger(),i,hard)
  validate(c.id,cards)
  if(hard)for(const item of cards)if(item.skill==='missing'){
   const f=details(item.id).factors
   assert.ok(f.some(n=>n>=7)&&f.every(n=>n>=6))
  }
  if(c.id==='switch')visited.add([cards[0].concept,cards.at(-1).concept].sort((a,b)=>a-b).join('.'))
 }
 assert.equal(visited.size,pairings.length)
})
test('courses | a scheduled stop changes the task, respects intervals, and cannot sacrifice the end contrast',()=>{
 for(const key of Object.keys(charts)){
  const c=charts[key]
  for(const s of c.stops)for(const chosen of family(s.skill).filter(r=>fits(s,r)).slice(-4)){
   const d=readLedger()
   mark(d,chosen.id,'guide',undefined,true,95)
   assert.ok(chartNeeds(d,c).some(t=>t.goal===chosen.goal))
   assert.ok(!chartNeeds(d,c,false).length)
   const early=get(key,d,208)
   validate(key,early)
   assert.ok(early.every((q,j)=>!q.scheduled||j>=firstGap))
   wait(d,firstGap)
   const now=get(key,d,73)
   validate(key,now)
   const fresh=now.find(q=>q.goal===chosen.goal&&q.scheduled)
   assert.ok(fresh,'no check '+key+' '+chosen.id)
   assert.ok(transfer(chosen.id,details(fresh.id),d.goals[chosen.goal]))
   mark(d,fresh.id,'own',undefined,true,275)
   wait(d,longGap)
   const later=get(key,d,186)
   validate(key,later)
   assert.ok(later.some(q=>q.scheduled&&q.delayed&&q.goal===chosen.goal))
  }
 }
})
test('courses | all goals pending does not shorten, duplicate, or mutate a requested route',()=>{
 for(const key of Object.keys(charts))for(const hard of [true,false]){
  const d=readLedger()
  const visited=new Set()
  for(const s of charts[key].stops)for(const row of family(s.skill).filter(r=>fits(s,r))){
    if(visited.has(row.goal))continue
    visited.add(row.goal)
    mark(d,row.id,'guide',undefined,hard,11)
  }
  wait(d,4)
  const r=get(key,d,97,hard)
  validate(key,r)
  const ids=r.map(q=>q.id)
  for(let j=0;j<r.length;j++){
    updateTrip({cards:r,trip:trip(key,hard),completed:j,seed:77},d,makeCard)
  }
  assert.deepEqual(r.map(q=>q.id),ids)
 }
})
test('courses | one last complete anonymous trip per chart, no overwritten daily progress or invented marks',()=>{
 const storage=new Map(),device={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)}
 let sum=0
 for(const key of Object.keys(charts))for(const hard of [false,true]){
  const l=new Ledger(device)
  const route=get(key,l.value,145,hard)
  const turns=route.map((c,i)=>({id:c.id,outcome:['own','retry','guide'][i%3],notes:'do not store'}))
  for(const [i,c] of route.entries())l.visit(c,turns[i].outcome)
  sum+=route.length
  const n=l.value.stamps[key]?.trips||0
  assert.equal(n,hard?1:0)
  l.finish(trip(key,hard),turns)
  assert.ok(!storage.get(STUDY).includes('do not store'))
  const d=new Ledger(device).value
  assert.equal(d.total,sum)
  assert.equal(d.stamps[key].trips,hard?2:1)
  assert.equal(d.stamps[key].hard,hard)
  assert.deepEqual(d.stamps[key].stops,turns.map(({id,outcome})=>({id,outcome})))
  assert.equal(d.maps,0)
  assert.deepEqual(d.termVisits,{cn:0,math:0,mix:0})
 }
 const a=new Ledger(device).value
 const pristine=JSON.stringify(a)
 for(const kind of ['activity','extra','outcome']){
   const q=JSON.parse(pristine),s=q.stamps.switch.stops
   if(kind==='activity')s[0].id='glyph-42'
   if(kind==='extra')s.push(s[0])
   if(kind==='outcome')s[1].outcome='A+'
   assert.ok(!readLedger(q).stamps.switch)
 }
})
test('courses | growing catalogues and unsupported save versions never overwrite a valid local journal',()=>{
 const data=readLedger()
 for(const [k,n] of Object.entries(allSizes))for(let i=0;i<n;i++)
    mark(data,k+'-'+i,'guide',undefined,true,4123946279,['数量关系','解释结果','单位'])
 const serialized=JSON.stringify(data)
 const padded=serialized.padEnd(Math.max(serialized.length,750000),' ')
 let written=padded
 const storage={getItem:()=>written,setItem:(k,v)=>{written=v}}
 const l=new Ledger(storage)
 assert.equal(l.value.total,data.total)
 assert.deepEqual(l.value.items,data.items)
 for(const older of ['{"v":2}',padded.padEnd(2500001,' ')]){
   written=older
   const q=new Ledger(storage)
   q.visit(makeCard('workshop-1',true,65),'guide')
   assert.equal(written,older)
   assert.ok(!q.local)
 }
})

test('courses | recommendations after a route stay on its actual targets',async()=>{
 const {termNext}=await import('../src/school/term/views.js')
 const d=readLedger()
 const after=key=>termNext({itinerary:charts[key],trip:trip(key),turns:[]},d)
 mark(d,'soundcase-22','guide',null,true,4198,[])
 mark(d,'pilot-13','retry',null,true,4248,[])
 assert.match(after('map'),/term-spaced:pilot-/)
 assert.match(after('sounds'),/term-spaced:soundcase-/)
 assert.doesNotMatch(after('steps'),/term-spaced:/)
 assert.doesNotMatch(after('tables'),/term-spaced:/)
 mark(d,'split-2','guide',null,true,3456,[])
 assert.match(after('steps'),/term-spaced:split-/)
 assert.doesNotMatch(after('tables'),/term-spaced:/)
})
