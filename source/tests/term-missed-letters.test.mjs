import test from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../src/school/cards.js'
import {makeCard,prepare} from '../src/school/program.js'
import {readLedger,mark} from '../src/school/ledger.js'
import {needs,practiceWords,family,details,firstGap,longGap,transfer} from '../src/school/term/profile.js'
import {parentClue} from '../src/school/term/coach.js'

const copy=d=>readLedger(JSON.parse(JSON.stringify(d)))
const wait=(d,n=firstGap)=>{for(let j=0;j<n;j++)mark(d,'glyph-'+j,'own')}
function struggle(d,id,mask=1,seed=713,hard=true){
  const r=new Run(makeCard(id,hard,seed)),s=r.step
  if(!mask)r.hint()
  for(const [j,choice] of s.required.entries()){
    const foil=s.picks.find(p=>p.id!==choice&&s.sameSound.includes(p.label))
    r.reach(mask&(1<<j)?foil.id:choice)
  }
  const need=s.required.flatMap((x,i)=>!mask||mask&(1<<i)?[s.picks[x].label]:[])
  if(mask){
    assert.equal(r.misses,1)
    assert.equal(r.supported.has('第一空'),!!(mask&1))
    assert.equal(r.supported.has('第二空'),!!(mask&2))
  }
  while(!r.done)r.reach(r.possible()[0])
  assert.equal(r.outcome,mask?'retry':'guide')
  mark(d,id,r.outcome,null,hard,seed,[...r.supported])
  return [...new Set(need)]
}
const fresh=(d,goal,seed=1)=>prepare(d,{term:true,track:'cn',focus:'soundcase',challenge:true,goal,spaced:true},seed).at(-1)
const read=c=>[...details(c.id).glyphs]
function commit(d,next){
  const r=new Run(next)
  for(const i of r.step.required)r.reach(i)
  assert.equal(r.outcome,'own')
  mark(d,next.id,r.outcome,null,next.hard,next.seed,[],next.exact||next.targeted)
}

test('missed character | the original error recurs in a new context after restart, also on the later check',()=>{
  for(const a of family('soundcase'))for(const mask of [1,2,3,0]){
    const d=readLedger(),required=struggle(d,a.id,mask),goal=a.goal
    const state=copy(d)
    assert.deepEqual(practiceWords(state.goals[goal]),required)
    const [task]=needs(state)
    const journal=parentClue(task,state)
    assert.ok(journal.includes('换句再辨　'+required.join('、')))
    const next=fresh(state,goal,a.v+193)
    assert.ok(next.scheduled)
    assert.equal(next.goal,a.goal)
    assert.ok(transfer(a.id,details(next.id),state.goals[goal]))
    assert.notEqual(details(next.id).sample,a.sample)
    assert.ok(required.every(x=>read(next).includes(x)))
    wait(state)
    commit(state,next)
    const later=copy(state)
    assert.equal(later.goals[goal].checks,1,a.id)
    assert.equal(later.goals[goal].again,next.id)
    assert.deepEqual(practiceWords(later.goals[goal]).sort(),required.sort())
    wait(later,longGap)
    const after=prepare(later,{term:true,track:'cn',challenge:true},a.v+497)[0]
    assert.ok(after.scheduled&&after.delayed,after.id)
    assert.ok(required.every(x=>read(after).includes(x)))
    commit(later,after)
    assert.equal(later.goals[goal].delayed,1)
    assert.equal(copy(later).goals[goal].words,undefined)
  }
})
test('missed character | even a valid fresh exercise from the same sound group cannot bypass an untested letter',()=>{
  for(const [base,wrong,mask,required] of [[0,83,1,'龟'],[0,80,2,'归'],[112,35,1,'镜'],[120,32,2,'径'],[114,35,3,'镜径']]){
    const d=readLedger(),id='soundcase-'+base,goal=details(id).goal
    struggle(d,id,mask)
    wait(d)
    const skip=makeCard('soundcase-'+wrong,true,31)
    assert.equal(skip.goal,goal)
    commit(d,skip)
    assert.equal(d.goals[goal].anchor,id)
    assert.equal(d.goals[goal].checks,0)
    assert.equal(practiceWords(d.goals[goal]).join(''),required)
    wait(d)
    const next=fresh(copy(d),goal)
    assert.ok([...required].every(x=>read(next).includes(x)))
    commit(d,next)
    assert.equal(d.goals[goal].checks,1)
  }
})
test('missed character | a second error retains earlier unresolved characters across all three members of a sound group',()=>{
  let d=readLedger()
  struggle(d,'soundcase-112',1)
  struggle(d,'soundcase-119',3)
  d=copy(d)
  const goal=details('soundcase-112').goal
  assert.deepEqual(practiceWords(d.goals[goal]),['径','敬','镜'])
  wait(d)
  const first=fresh(d,goal,88)
  assert.deepEqual(read(first).sort(),['径','敬'].sort())
  commit(d,first)
  d=copy(d)
  assert.equal(d.goals[goal].checks,0)
  assert.deepEqual(practiceWords(d.goals[goal]),['镜'])
  assert.equal(d.goals[goal].anchor,'soundcase-112')
  assert.equal(d.goals[goal].since,d.total)
  wait(d)
  const last=fresh(d,goal,39)
  assert.ok(read(last).includes('镜'))
  commit(d,last)
  assert.equal(needs(d).length,0)
  assert.equal(d.goals[goal].checks,1)
})
test('missed character | old ledgers and damaged goal references have only valid, conservative fallback targets',()=>{
  const d=readLedger(),a=details('soundcase-114')
  struggle(d,a.id,3)
  const row=d.goals[a.goal]
  row.fields=['同音辨义']
  for(const input of [undefined,{},['<i>'],[['__proto__',0],[a.id,-1]], [['soundcase-4',0],['passage-0',0],['soundcase-100',0]]]){
    row.words=input
    const safe=copy(d)
    assert.deepEqual(practiceWords(safe.goals[a.goal]),['镜','径'])
    assert.deepEqual(read(fresh(safe,a.goal)).sort(),['镜','径'].sort())
  }
})

test('all three letters survive between the short and delayed visits, including a restart between each response',()=>{
  for(const seed of [31,39,88,119,204,241,300,9027]){
    let d=readLedger()
    for(const n of [112,116,120])struggle(d,'soundcase-'+n,1)
    const key=details('soundcase-120').goal
    for(const delayed of [false,true]){
      const required=new Set(['镜','径','敬'])
      for(let j=0;j<3&&required.size;j++){
        d=copy(d)
        const r=d.goals[key]
        assert.deepEqual(new Set(practiceWords(r)),required)
        assert.equal(r.delayed,0)
        assert.equal(r.checks,+delayed)
        wait(d,delayed?longGap:firstGap)
        const card=delayed?prepare(d,{term:true,track:'cn',challenge:true},seed+j)[0]:fresh(d,key,seed+j)
        const origin=r.anchor||r.again
        assert.ok(card.scheduled)
        assert.ok(transfer(origin,details(card.id),r))
        assert.ok(!!card.delayed===delayed)
        const clues=r.words.map(ref=>[...ref])
        commit(d,card)
        for(const [id,i] of clues){
          const source=details(id),letter=source.glyphs[i]
          if(source.sample!==details(card.id).sample&&read(card).includes(letter))required.delete(letter)
        }
      }
      assert.equal(required.size,0)
    }
    d=copy(d)
    assert.equal(d.goals[key].delayed,1)
    for(const field of ['words','firstChecks','anchor','again'])assert.equal(d.goals[key][field],undefined)
  }
})
test('a new error during a delayed revisit keeps the other letters and restarts the short check for the new error',()=>{
  let d=readLedger()
  const goal=details('soundcase-112').goal
  struggle(d,'soundcase-112',1)
  wait(d)
  commit(d,fresh(d,goal))
  wait(d,longGap)
  struggle(d,'soundcase-119',3)
  d=copy(d)
  assert.deepEqual(practiceWords(d.goals[goal]),['径','敬'])
  wait(d)
  commit(d,fresh(d,goal,404))
  assert.deepEqual(new Set(practiceWords(copy(d).goals[goal])),new Set(['镜','径','敬']))
})


test('a single broken slot cannot turn half a pair into a completed short or delayed review',()=>{
  for(const bad of [null,undefined,{},['soundcase-0',99],['soundcase-112',0]]){
    const a=readLedger(),id='soundcase-0',goal=details(id).goal
    struggle(a,id,3)
    a.goals[goal].words[1]=bad
    const d=copy(a)
    assert.deepEqual(practiceWords(d.goals[goal]),['龟','归'])
    assert.deepEqual(new Set(read(fresh(d,goal))),new Set(['龟','归']))
  }
  const d=readLedger(),goal=details('soundcase-112').goal
  for(const n of [112,116,120])struggle(d,'soundcase-'+n,1)
  for(const n of [204,33]){
    wait(d)
    commit(d,makeCard('soundcase-'+n,true,10))
  }
  const row=d.goals[goal]
  assert.equal(row.checks,1)
  const index=row.words.findIndex(([id,i])=>details(id).glyphs[i]==='镜')
  assert.ok(index>=0)
  row.words[index][1]=99
  const after=copy(d)
  assert.deepEqual(new Set(practiceWords(after.goals[goal])),new Set(['镜','径','敬']))
  wait(after,longGap)
  commit(after,makeCard('soundcase-119',true,34))
  assert.equal(after.goals[goal].delayed,0)
  assert.ok(practiceWords(after.goals[goal]).includes('镜'))
})


test('an old first-slot error must not be projected onto a later sentence with both letters reversed',()=>{
  for(const words of [undefined,[['soundcase-172',99]]]){
    const d=readLedger(),goal=details('soundcase-0').goal
    struggle(d,'soundcase-0',1)
    wait(d)
    commit(d,makeCard('soundcase-172',true,10))
    assert.deepEqual(practiceWords(d.goals[goal]),['龟'])
    d.goals[goal].words=words
    const safe=copy(d)
    assert.ok(practiceWords(safe.goals[goal]).includes('龟'))
    wait(safe,longGap)
    commit(safe,makeCard('soundcase-83',true,23))
    assert.equal(safe.goals[goal].delayed,0)
  }
})
test('an independent success on part of a group is acknowledged by name in both the result and parent page',async()=>{
  const {checkedLetters,stopStatus}=await import('../src/school/term/profile.js')
  const {reflection,reflectionVoice,termNext,recordForTerm}=await import('../src/school/term/views.js')
  const d=readLedger(),goal=details('soundcase-112').goal
  for(const n of [112,116,120])struggle(d,'soundcase-'+n,1)
  wait(d)
  const before=copy(d).goals[goal],id='soundcase-207'
  commit(d,makeCard(id,true,721))
  const row=d.goals[goal],reviewed=checkedLetters(before,row)
  assert.equal(stopStatus(before,row),'partial')
  assert.deepEqual(new Set(reviewed),new Set(['径','敬']))
  const w={trip:{track:'cn',goal,spaced:true},turns:[{id,goal,reviewed,status:'partial',outcome:'own'}],completed:1}
  const message=reflection(w,d)
  for(const x of [...reviewed,'镜','换句也对了'])assert.ok(message.includes(x))
  assert.doesNotMatch(reflectionVoice(w,d).join(''),/改对了/)
  assert.match(termNext(w,d),/再练 · 镜/)
  assert.match(recordForTerm(d,'cn'),/换句再辨　镜/)
})


test('changed contexts prefer a new order but repeating, reversing and using one glyph twice all remain possible',()=>{
  for(const id of ['soundcase-0','soundcase-60']){
    const d=readLedger(),a=details(id),b=read(makeCard(id,true,42))
    struggle(d,id,1)
    wait(d)
    const result={same:0,reverse:0,repeat:0}
    for(let seed=1;seed<=180;seed++){
      const c=fresh(d,a.goal,seed*14331)
      const [l,r]=read(c)
      assert.ok(transfer(id,details(c.id),d.goals[a.goal]))
      assert.ok(l===b[0]||r===b[0])
      result[l===r?'repeat':l===b[0]?'same':'reverse']++
    }
    assert.ok(result.same>=5&&result.same<48&&result.repeat>=16&&result.reverse>=20,JSON.stringify(result))
  }
})
