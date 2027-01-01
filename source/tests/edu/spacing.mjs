/** Repeated sails, with and without supports. This is a deterministic
 * scheduling audit. It does not measure a child's proficiency. */
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const archive=process.argv.find(x=>/^--old=\d+$/.test(x))?.slice(6)
const base=archive?'../../output/revisions/source'+archive+'/src/school/':'../../src/school/'
const {prepare,makeCard,sizes}=await import(base+'program.js')
const {Ledger,mark}=await import(base+'ledger.js')
const {subjectOf,pathFor}=await import(base+'topics.js')
const runs=[]
// Equivalence on hands-on tasks must include the objects or ruler pieces.
function key(c){
  const s=c.steps[0]
  if(c.skill==='length'&&s.cap)return 'ruler '+s.picks.map(x=>x.cm).sort().join()
  if(c.skill==='classify')return 'collect '+c.sample+' '+s.required.length
  if(c.skill==='compass')return 'trip '+s.required.join()
  return c.id
}
const variants={}
for(const skill of ['length','classify','compass'])for(const hard of [false,true]){
  const set=new Map()
  for(let i=0;i<sizes[skill];i++){
    const k=key(makeCard(skill+'-'+i,hard,14))
    if(set.has(k))(variants[skill+' '+hard]??=[]).push([set.get(k),i])
    set.set(k,i)
  }
}
function play(track,fixed,challenge,helps){
  const data=new Ledger().value
  const stat={track,fixed,challenge,helps,voyages:48,total:0,scheduled:0,early:0,wrongTrackPosition:0,repeatSkill:0,sameContent:0,seen:0,examples:[]}
  for(let cycle=0;cycle<stat.voyages;cycle++){
    const level=fixed===6?cycle%6:fixed,pass=data.visits[track][level]
    const cards=prepare(data,{track,level,challenge},((cycle+3)*238197271+level*7703)>>>0)
    const requested=pathFor({level,track,pass})
    assert.equal(cards.length,5)
    assert.ok(cards.filter(c=>c.scheduled).length<=1)
    const used=new Set(),skills=new Set()
    for(const [i,c] of cards.entries()){
      stat.total++;stat.scheduled+=+c.scheduled
      if(subjectOf(requested[i])!==c.track)stat.wrongTrackPosition++
      if(used.has(key(c)))stat.sameContent++
      if(skills.has(c.skill))stat.repeatSkill++
      used.add(key(c));skills.add(c.skill)
      const v=data.items[c.id]
      if(v&&data.total<v.due){
        assert.ok(!c.scheduled)
        stat.early++
        if(stat.examples.length<2)stat.examples.push({id:c.id,cycle:cycle+1,gap:data.total-v.when,planned:v.due-v.when})
      }
      const result=helps&&data.total%9===2?'guide':helps&&data.total%12===1?'retry':'own'
      mark(data,c.id,result,c.entry,c.hard,c.seed)
    }
    data.visits[track][level]++
  }
  stat.seen=Object.keys(data.items).length
  runs.push(stat)
}
for(const track of ['cn','math','mix'])for(let i=0;i<=6;i++)for(const challenge of [false,true])for(const helps of [false,true])play(track,i,challenge,helps)
const names=['voyages','total','scheduled','early','wrongTrackPosition','repeatSkill','sameContent','seen']
const sum=Object.fromEntries(names.map(n=>[n,runs.reduce((s,t)=>s+t[n],0)]))
console.log(JSON.stringify({sum,variants,first:runs.find(a=>a.early)?.examples}))
await mkdir('output/edu-spacing',{recursive:true})
await writeFile('output/edu-spacing/'+(archive||'current')+'.json',JSON.stringify({sum,variants,runs},null,2))
if(!archive){
  assert.deepEqual(variants,{})
  for(const n of ['wrongTrackPosition','repeatSkill','sameContent','early'])assert.equal(sum[n],0,n)
}
