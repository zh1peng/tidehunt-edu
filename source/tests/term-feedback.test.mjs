import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCard,prepare} from '../src/school/program.js'
import {mark,readLedger} from '../src/school/ledger.js'
import {Run} from '../src/school/cards.js'
import {details,family,needs,later,transfer,summary,firstGap,longGap,stopStatus} from '../src/school/term/profile.js'
import {endSizes} from '../src/school/term/catalogue.js'

const math={term:true,track:'math',level:0,challenge:true}
const record=(d,id,outcome='own',fields=[])=>{
  const {goal}=details(id)
  const before={...d.goals[goal]}
  mark(d,id,outcome,undefined,true,10,fields)
  return stopStatus(before,d.goals[goal])
}
const wait=(d,n)=>{for(let i=0;i<n;i++)mark(d,'glyph-'+i,'own')}

test('term | every possible flagged activity has a transfer; numeric results really change',()=>{
  for(const key of Object.keys(endSizes))for(const item of family(key)){
    assert.equal(transfer(item.id,item),false)
    const others=family(key).filter(other=>transfer(item.id,other))
    assert.ok(others.length,item.id)
    for(const other of others){
      assert.equal(item.goal,other.goal)
      assert.notEqual(item.sample,other.sample)
      if(typeof item.result==='number')assert.notEqual(item.result,other.result)
    }
    const d=readLedger()
    record(d,item.id,'retry',['数位','臆断'])
    wait(d,firstGap)
    const [card]=prepare(d,{...math,track:makeCard(item.id,true,123).track,weak:true},471)
    assert.ok(transfer(item.id,details(card.id)),item.id+' → '+card.id)
    assert.deepEqual(d.goals[item.goal].fields,['数位',...(item.timeTerms||[])])
  }
})
test('term | no credit for quick retry or different numbers yielding the same answer, then a longer check',()=>{
  const d=readLedger()
  const a=details('within-25')
  assert.equal(a.result,2)
  const same=family('within').find(b=>b.result===2&&b.sample!==a.sample)
  const b=family('within').find(b=>b.result===3)
  assert.equal(record(d,a.id,'guide'),'pending')
  assert.equal(record(d,b.id),'pending')
  wait(d,firstGap-1)
  assert.equal(record(d,same.id),'pending')
  assert.equal(record(d,a.id),'pending')
  assert.equal(needs(d,'cn').length,0)
  assert.equal(needs(d,'math',true).length,0)
  wait(d,firstGap)
  assert.equal(needs(d,'math',true).length,1)
  assert.equal(record(d,b.id),'checked')
  assert.equal(needs(d).length,0)
  assert.equal(later(d,'math').length,0)
  assert.equal(later(d,'math',false).length,1)
  wait(d,longGap-1)
  assert.equal(later(d,'math').length,0)
  wait(d,1)
  const fresh=readLedger(JSON.parse(JSON.stringify(d)))
  assert.deepEqual(fresh,d)
  assert.equal(later(fresh,'math').length,1)
  assert.equal(record(fresh,b.id),'')
  assert.equal(later(fresh).length,0)
  wait(fresh,longGap)
  const cards=prepare(fresh,math,1)
  const due=cards.filter(c=>c.delayed)
  assert.equal(due.length,1)
  const c=due[0]
  assert.equal(c.goal,b.goal)
  assert.ok(transfer(b.id,details(c.id)))
  assert.equal(record(fresh,c.id),'delayed')
  assert.equal(later(fresh,'math',false).length,0)
  assert.equal(summary(fresh).within.delayed,1)
  assert.deepEqual(readLedger(fresh),fresh)
})
test('term | setbacks reset spacing, one longer recall and at most two reminders per voyage',()=>{
  const d=readLedger()
  for(const id of ['construct-1','broken-6','within-25','pieces-1']){
    const a=details(id)
    record(d,id,'retry')
    wait(d,firstGap)
    const b=family(a.skill).find(x=>transfer(id,x))
    record(d,b.id)
  }
  wait(d,longGap)
  assert.equal(later(d).length,4)
  assert.equal(prepare(d,math,41).filter(c=>c.delayed).length,1)
  record(d,'construct-1','guide')
  assert.equal(later(d).length,3)
  wait(d,firstGap)
  const cards=prepare(d,math,99)
  assert.equal(cards.filter(c=>c.delayed).length,1)
  assert.equal(cards.filter(c=>c.scheduled).length,2)
  assert.ok(cards.some(c=>transfer('construct-1',details(c.id))))
  assert.equal(prepare(d,{...math,track:'cn'},99).filter(c=>c.scheduled).length,0)
})
test('term | four consecutive splits use four second operations; nested sorting changes the count and group size',()=>{
  for(let seed=0;seed<96;seed++){
    const set=focus=>prepare(readLedger(),{...math,focus},seed).map(c=>details(c.id))
    const parts=set('split')
    assert.equal(new Set(parts.map(x=>x.trail)).size,4)
    const census=set('within')
    assert.equal(census.length,4)
    for(let i=1;i<4;i++){
      assert.notEqual(census[i].totals,census[i-1].totals)
      assert.notEqual(census[i].result,census[i-1].result)
    }
  }
})
test('term | wrong homophone gets a meaning clue, not the required word; ambiguous bag/belt constrained',()=>{
  for(const a of family('soundcase')){
    const run=new Run(makeCard(a.id,true,91)),s=run.step
    const [x,y]=s.required
    for(const [i,idx] of [x,y].entries()){
      assert.ok(s.meanings[i].length>=4)
      assert.ok(!s.meanings[i].includes(s.picks[idx].label),a.id+' '+s.meanings[i])
    }
    const foil=s.picks.find(p=>p.id!==x&&s.sameSound.includes(p.label)).id
    run.reach(foil)
    const retry=run.reach(y)
    assert.equal(retry.ok,false)
    assert.ok(retry.detail.endsWith(s.meanings[0]))
    assert.equal(run.retryVoice(y)[1],s.meanings[0])
    assert.equal(run.kept[1],y)
    assert.equal(run.reach(x).done,true)
    assert.equal(run.outcome,'retry')
  }
  for(const id of ['recover-73','recover-265'])for(let i=0;i<90;i++){
    const card=makeCard(id,true,i)
    assert.ok(!card.steps[0].picks.find(x=>x.label==='带'))
  }
})
test('term | preserve only correct slots after commit, accept both outer slots when redoing a middle pronunciation',()=>{
  for(const a of family('polycase')){
    const r=new Run(makeCard(a.id,true,170))
    const [x,y,z]=r.step.required
    const wrong=r.step.picks.findIndex((p,i)=>i!==y)
    r.reach(x)
    assert.ok(r.reach(wrong).ok)
    assert.equal(r.misses,0)
    assert.ok(!r.reach(z).ok)
    assert.deepEqual(r.taken,[x])
    assert.deepEqual(r.left,[y])
    assert.equal(r.kept[2],z)
    assert.equal(r.undo(),false)
    const end=r.reach(y)
    assert.ok(end.complete&&!end.done)
    assert.deepEqual(r.expressions[0],[x,y,z].map(i=>r.step.picks[i].label))
    assert.ok(r.next()&&r.step.echo)
  }
})

test('term | a supported trip cannot erase a challenge-level retry',()=>{
  const d=readLedger()
  const first=details('broken-3'),second=family('broken').find(a=>transfer(first.id,a))
  record(d,first.id,'retry',['凑足一米'])
  wait(d,firstGap)
  mark(d,second.id,'own',undefined,false)
  assert.ok(d.goals[first.goal].strict)
  const state=readLedger(d)
  assert.deepEqual(state,d)
  assert.equal(needs(d).length,1)
  assert.equal(summary(state).broken.own,1)
  assert.equal(summary(state).broken.hardOwn,0)
  assert.equal(prepare(state,{...math,challenge:false},323).filter(c=>c.scheduled).length,0)
  assert.equal(needs(state,'math',true).length,0)
  wait(state,firstGap)
  assert.equal(record(state,second.id),'checked')
  assert.equal(summary(state).broken.hardOwn,1)
  wait(state,longGap)
  mark(state,first.id,'own',undefined,false)
  assert.deepEqual(readLedger(state),state)
  assert.equal(later(state).length,0)
  assert.equal(later(state,'math',false).length,1)
  wait(state,longGap)
  assert.equal(record(state,first.id),'delayed')
  assert.deepEqual(readLedger(state),state)
})

test('term | a different grouping giving the right total is acknowledged explicitly',()=>{
  const run=new Run(makeCard('pieces-0',true,717))
  let result
  for(const word of ['4','×','4','＋','2']){
    result=run.reach(run.step.picks.findIndex(p=>p.label===word))
  }
  assert.equal(result.ok,false)
  assert.match(result.detail,/总数对了/)
  assert.equal(run.retryVoice()[0],result.detail)
  assert.ok(run.supported.has('取数'))
})

test('term | reading evidence includes at least two present candidates and every context is genuinely different',()=>{
  for(let i=0;i<192;i++){
    const a=makeCard('recover-'+i,true,i),b=makeCard('recover-'+(192+i),true,i)
    assert.equal(a.word,b.word)
    const content=s=>s.replace(/[^\p{Script=Han}]/gu,'')
    assert.notEqual(content(a.example),content(b.example))
  }
  for(let i=24;i<32;i++)for(const hard of [true,false]){
    const c=makeCard('passage-'+i,hard,42)
    const [a,b]=c.steps
    assert.equal(a.cue,b.cue)
    assert.ok(b.picks.filter(p=>a.cue.includes(p.label)).length>=2)
  }
})

test('term | parents can see the original fixed clue with a specific activity for every flagged task',async()=>{
  const {parentClue,adviceFor}=await import('../src/school/term/coach.js')
  for(const key of Object.keys(endSizes))for(const a of family(key)){
    const d=readLedger()
    mark(d,a.id,'retry',undefined,true,37)
    const [t]=needs(d)
    const html=parentClue(t,d)
    assert.ok(adviceFor(t).length>8)
    assert.ok(html.includes('data-do="recall:'+a.id+'"'),a.id)
    assert.doesNotMatch(html,/undefined|(\bNaN\b)|null/)
  }
})
test('term | first completed matrix hole does not reveal the next hole or the hidden header',async()=>{
  const {showAid}=await import('../src/school/term/display.js')
  for(const a of family('neighbours')){
    const r=new Run(makeCard(a.id,true,5))
    while(r.left.length)r.reach(r.left[0])
    const m=showAid({run:r,trip:math})
    assert.match(m,/>□</)
    assert.match(m,/>·</)
    assert.doesNotMatch(m,/>？</)
    r.next()
    assert.match(showAid({run:r,trip:math}),/>？</)
    while(r.left.length)r.reach(r.left[0])
    assert.doesNotMatch(showAid({run:r,trip:math}),/>[？□·]</)
  }
})
test('term | interpretation tags have equal carriers, real fleets have equal cargo but different roles',()=>{
  for(const a of family('construct')){
    const c=makeCard(a.id,true,3)
    const st=c.steps.at(-1)
    if(c.convoy){
      assert.equal(st.kind,'fleet')
      assert.equal(st.picks.length,2)
      assert.equal(new Set(st.picks.map(p=>p.count*p.batch)).size,1)
      assert.notEqual(st.picks[0].count,st.picks[1].count)
      continue
    }
    assert.equal(st.kind,'recipient')
    assert.equal(st.picks.length,3)
    assert.equal(new Set(st.picks.map(p=>p.count||p.art)).size,1)
  }
})

test('term | a different example opened from the answer history is practice, never independent transfer',async()=>{
  const {recallRecord}=await import('../src/school/term/profile.js')
  const d=readLedger()
  const a=details('construct-2')
  const b=family('construct').find(x=>transfer(a.id,x))
  mark(d,b.id,'own',undefined,true,200)
  mark(d,a.id,'retry',undefined,true,123,['被除数'])
  mark(d,a.id,'own',undefined,false,34)
  assert.equal(d.items[a.id].challenge,false)
  assert.equal(recallRecord(d,a.id).challenge,true)
  assert.equal(recallRecord(d,a.id).seed,123)
  mark(d,b.id,'guide',undefined,false,333,['取数'])
  const restored=readLedger(JSON.parse(JSON.stringify(d)))
  assert.deepEqual(restored,d)
  assert.equal(d.goals[a.goal].anchor,a.id)
  assert.equal(recallRecord(restored,a.id).seed,123)
  assert.deepEqual(d.goals[a.goal].fields,['被除数'])
  wait(d,firstGap)
  const [replay]=prepare(d,{...math,pick:b.id,replaySeed:333},901)
  assert.ok(replay.exact)
  mark(d,b.id,'own',undefined,true,replay.seed,[],replay.exact)
  assert.equal(needs(d).length,1)
  wait(d,firstGap)
  assert.equal(record(d,b.id),'checked')
  assert.equal('originalSeed' in d.goals[a.goal],false)
  assert.equal('originalHard' in d.goals[a.goal],false)
  wait(d,longGap)
  mark(d,a.id,'own',undefined,true,123,[],true)
  assert.equal(later(d).length,0)
  assert.equal(later(d,'mix',false).length,1)
  assert.deepEqual(readLedger(d),d)
})


test('echoes | find the two matching readings from four new phrases; accept either order and keep the first on a slip',()=>{
  const counts=new Map()
  const basics=['piāo piào','xíng háng','zhǎng cháng','shǔ shù','zhé shé','bēi bèi','huán hái','lè yuè','kòng kōng','chōng chòng']
  for(const a of family('polycase')){
    const card=makeCard(a.id,true,168)
    const justWords=makeCard(a.id,false,168)
    assert.equal(justWords.steps.length,1)
    assert.equal(card.steps.length,2)
    const [first,second]=card.steps, {letter}=card.annotated[0]
    const py=basics[a.concept].split(' ')[card.reviewValue]
    assert.deepEqual(second.voice.filter(t=>t.startsWith('@')),['@'+py])
    assert.ok(!first.voice.some(t=>first.picks.some(p=>t.includes(p.label))))
    assert.equal(card.extraSounds.length,4)
    assert.ok(card.extraSounds.every(p=>p.text.includes(letter)&&p.letter===letter&&p.text.length<=6))
    const matching=card.extraSounds.filter(p=>p.py===py).map(p=>p.text)
    assert.equal(matching.length,2)
    assert.equal(new Set(second.picks.map(p=>p.art)).size,4)
    assert.equal(new Set(second.picks.map(p=>p.label)).size,4)
    assert.deepEqual(second.required.map(i=>second.picks[i].label).sort(),matching.slice().sort())
    for(const text of matching)counts.set(text,(counts.get(text)||0)+1)
    for(const reverse of [true,false]){
      const r=new Run(card)
      for(const n of first.required)r.reach(n)
      assert.ok(r.next())
      const [one,two]=reverse?second.required.slice().reverse():second.required
      const other=second.picks.find(t=>!matching.includes(t.label)).id
      assert.ok(r.reach(one).ok)
      assert.ok(!r.reach(other).ok)
      assert.deepEqual(r.left,[two])
      assert.ok(r.reach(two).done)
      assert.ok(r.supported.has('句中定音'))
      assert.equal(r.outcome,'retry')
    }
    const transfers=family('polycase').filter(t=>transfer(a.id,t))
    assert.ok(transfers.length>=2&&transfers.every(t=>t.result!==card.reviewValue))
  }
  assert.equal(counts.size,80)
  assert.ok([...counts.values()].every(n=>n===2))
})


test('term | a fresh topic set and the weak-point button respect real intervening activities before saying 换题',()=>{
  for(const focus of Object.keys(endSizes))for(const [index,item] of family(focus).filter((t,i,a)=>i===a.findIndex(q=>q.goal===t.goal)).entries()){
    for(let gap=0;gap<=3;gap++){
      const d=readLedger()
      record(d,item.id,'retry')
      wait(d,3-gap)
      const track=makeCard(item.id,true,32).track
      for(const mode of [{focus},{weak:true},...(item.unit?[{focus,unit:item.unit}]:[])]){
        const log=readLedger(d)
        const cards=prepare(log,{...math,track,...mode},237+index)
        const key=[item.id,mode.weak?'weak':focus,gap].join('/')
        assert.ok(cards.length>=gap+1&&cards.length<=4,key)
        for(const [n,c] of cards.entries()){
          if(n<gap)assert.notEqual(c.goal,item.goal,key)
          if(n===gap){
            assert.equal(c.goal,item.goal,key)
            assert.ok(c.scheduled&&transfer(item.id,details(c.id),log.goals[c.goal]),key)
            assert.ok(!c.contrast&&!c.targeted&&!c.exact,key)
          }
          const result=record(log,c.id)
          if(n===gap)assert.equal(result,'checked',key)
        }
      }
    }
  }
})

