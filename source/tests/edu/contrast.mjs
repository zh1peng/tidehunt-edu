// Same 64 seeds and starting errors as the independent 1.2 review.
// Compare with a frozen source tree by passing a folder under output/revisions.
// Every trial uses a fresh in-memory record. Never touches a family profile.
import assert from 'node:assert/strict'
import {writeFile,mkdir} from 'node:fs/promises'
const version=process.argv[2]||'current'
const source=new URL(version==='current'?'../../src/school/':'../../output/revisions/'+version+'/src/school/',import.meta.url)
const {family,transfer,details}=await import(new URL('term/profile.js',source))
const {mark,readLedger}=await import(new URL('ledger.js',source))
const {prepare,makeCard}=await import(new URL('program.js',source))
const {Run}=await import(new URL('cards.js',source))
const seeds=[1,...Array.from({length:63},(_,i)=>Math.imul(i+2,2654435761)>>>0)]
const read=s=>s.required.map(j=>s.picks[j].label)
const data={}
for(const [title,key,count] of [['legacy','soundcase',80],['sound','soundcase'],['intent','signal',32],['within','wordfit']]){
  const rows=[]
  for(const x of family(key).slice(0,count)){
    const card=makeCard(x.id,true,31),d=readLedger(),s=card.steps[0],correct=read(s),reverse=correct.slice().reverse()
    mark(d,x.id,'retry',undefined,true,31,[s.response])
    const choices=new Set(),seq=new Set()
    let backwards=0,same=0,repeated=0
    for(const seed of seeds){
      const trip=prepare(d,{track:'cn',focus:key,term:true,spaced:true,goal:x.goal,challenge:true},seed)
      assert.equal(trip.length,4)
      const last=trip.at(-1),q=last.steps[0],answer=read(q)
      assert.ok(transfer(x.id,details(last.id)))
      assert.equal(last.goal,x.goal)
      assert.ok(last.scheduled)
      if(key==='soundcase'){
        const r=new Run(last)
        const indices=reverse.map(t=>q.picks.findIndex(a=>a.label===t))
        if(indices.every(i=>i!==-1)){
          for(const i of indices)r.reach(i)
          assert.equal(r.done&&r.outcome==='own',answer.join()==reverse.join())
        }
        assert.ok(!q.voice.slice(1).some(t=>s.voice.slice(1).includes(t)))
      }
      choices.add(last.id)
      seq.add(answer.join('·'))
      if(reverse.join()===answer.join())backwards++
      if(correct.join()===answer.join())same++
      if(new Set(answer).size<answer.length)repeated++
    }
    rows.push({id:x.id,backwards,same,repeated,choices:[...choices],patterns:[...seq]})
  }
  const sum=name=>rows.reduce((n,r)=>n+r[name],0)
  const stats={trials:rows.length*seeds.length,reversed:sum('backwards'),same:sum('same'),repeat:sum('repeated'),
    fixedReverse:rows.filter(r=>r.backwards===seeds.length).length,predictable:rows.filter(r=>r.patterns.length===1).length}
  console.log(title,stats)
  data[title]={stats,rows}
  if(version==='current'&&title!=='within'){
    assert.equal(stats.fixedReverse,0)
    assert.equal(stats.predictable,0)
  }
}
await mkdir('output/contrast',{recursive:true})
await writeFile('output/contrast/'+version+'.json',JSON.stringify({seeds,data},null,1))

