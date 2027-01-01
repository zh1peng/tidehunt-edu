// Repeat the same 64 first-review seeds for each possible error position.
// In-memory ledgers. Check content independently from the planner's flag.
import {Run} from '../../src/school/cards.js'
import {readLedger,mark} from '../../src/school/ledger.js'
import {makeCard,prepare} from '../../src/school/program.js'
import {family,practiceWords} from '../../src/school/term/profile.js'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const seeds=[1,...Array.from({length:63},(_,i)=>Math.imul(i+2,2654435761)>>>0)]
const read=s=>s.required.map(i=>s.picks[i].label)
const batches=[]
for(const mask of [1,2,3]){
  let seen=0,omitted=0,sameSentence=0,minPatterns=Infinity
  const rows=[]
  for(const x of family('soundcase')){
    const old=makeCard(x.id,true,31),r=new Run(old),q=r.step
    const flagged=read(q).filter((l,i)=>mask&(1<<i))
    const wrong=q.required.map((n,i)=>mask&(1<<i)?q.picks.find(p=>p.id!==n&&q.sameSound.includes(p.label)).id:n)
    wrong.forEach(n=>r.reach(n))
    while(!r.done)r.reach(r.possible()[0])
    assert.equal(r.outcome,'retry')
    const raw=readLedger()
    mark(raw,x.id,r.outcome,undefined,true,31,[...r.supported])
    const d=readLedger(JSON.parse(JSON.stringify(raw)))
    assert.deepEqual(practiceWords(d.goals[x.goal]),[...new Set(flagged)])
    const ids=new Set(),patterns=new Set()
    for(const seed of seeds){
      const itinerary=prepare(d,{term:true,track:'cn',challenge:true,spaced:true,focus:x.skill,goal:x.goal},seed)
      const last=itinerary.at(-1),s=last.steps[0]
      assert.equal(last.goal,x.goal)
      assert.equal(last.scheduled,true)
      assert.equal(itinerary.length,4)
      if(flagged.some(l=>!read(s).includes(l)))omitted++
      if(s.voice.slice(1).some(v=>q.voice.slice(1).includes(v)))sameSentence++
      seen++
      ids.add(last.id)
      patterns.add(read(s).join(''))
    }
    rows.push({id:x.id,flagged,ids:[...ids],outcomes:[...patterns]})
    minPatterns=Math.min(minPatterns,patterns.size)
  }
  const summary={mask,seen,omitted,sameSentence,minPatterns}
  console.log(JSON.stringify(summary))
  batches.push({summary,rows})
  assert.equal(omitted,0)
  assert.equal(sameSentence,0)
  assert.ok(minPatterns>=2)
}
await mkdir('output/contrast',{recursive:true})
await writeFile('output/contrast/specific.json',JSON.stringify({seeds,batches},null,1))
