import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCard,prepare} from '../src/school/program.js'
import {Run} from '../src/school/cards.js'
import {readLedger,mark} from '../src/school/ledger.js'
import {family,details,transfer} from '../src/school/term/profile.js'
import {nextPlace,theatreSlot,newShow} from '../src/school/term/show.js'
import {assignSeat,seatFor,seatControls,rankOf} from '../src/school/term/places.js'
const permutations=['012','021','102','120','201','210'].map(s=>[...s].map(Number))
const types=['辨别早晚','谁在等谁','推断顺序']
const cues=['谁第一个上场？','谁第二个上场？','谁最后上场？']
function setup(c){
  const run=new Run(c),voices=[]
  const w={run,voices,pending:[],currentCard:c,clock:3,revision:0,wait:0,respond(x){voices.push(x)},announce(x){this.lastCue=x}}
  return {run,w}
}
test('timing / visit any permutation of the empty seats. All 2,592 complete submissions use the final story order',()=>{
  assert.equal(family('timing').length,36)
  for(const {id,concept} of family('timing'))for(const hard of [true,false]){
    const c=makeCard(id,hard,1267)
    const script=c.steps[0],correct=script.required.slice()
    assert.equal(c.steps.length,1)
    assert.equal(script.response,types[concept])
    assert.deepEqual(script.required.map(x=>c.theatre.who[script.picks[x].label]),c.theatre.order)
    const before=JSON.stringify(c)
    for(const order of permutations)for(const picks of permutations){
      const {w,run:r}=setup(c)
      let result
      for(const [i,j] of order.entries()){
        assert.ok(assignSeat(w,j))
        assert.equal(nextPlace(w),j)
        assert.equal(r.guideVoice.at(-1),c.successVoice[j])
        assert.equal(w.lastCue.at(-1),cues[j])
        assert.deepEqual(w.voices.at(-1),[cues[j]])
        assert.equal((seatControls(w).match(/aria-pressed="true"/g)||[]).length,1)
        result=r.reach(picks[j])
        if(i<2){
          assert.equal(result.complete,false)
          assert.equal(r.misses,0)
          assert.equal(theatreSlot(w,picks[j]),j)
          assert.ok(!assignSeat(w,j))
          assert.equal(r.reach(picks[j]),null)
        }
      }
      const pass=correct.join()===picks.join()
      assert.equal(result.ok,pass)
      if(!pass){
        assert.equal(r.misses,1)
        assert.ok(!r.done)
        const free=[]
        for(const [i,v] of correct.entries()){
          if(picks[i]===v){
            assert.equal(r.kept[i],v)
            assert.equal(result.detail,script.keptTips[i])
            assert.ok(!assignSeat(w,i))
            assert.equal(theatreSlot(w,v),i)
          }else free.push(i)
        }
        assert.equal(nextPlace(w),free[0])
        for(const i of free.reverse()){
          assert.ok(assignSeat(w,i))
          assert.ok(r.reach(correct[i]).ok)
        }
      }
      assert.equal(r.outcome,pass?'own':'retry')
      assert.deepEqual(r.actions,correct)
      assert.deepEqual(r.expressions[0],correct.map(i=>script.picks[i].label))
      newShow(w)
      assert.deepEqual(w.performance.parts.map(p=>p.slot),correct)
      assert.deepEqual(w.lastCue,c.successVoice)
      assert.equal(nextPlace(w),-1)
      assert.equal(assignSeat(w,1),false)
      assert.equal(JSON.stringify(c),before)
    }
  }
})
test('timing / rapid reservations, undo and hint fix the intended position, not the first position by default',()=>{
  for(const item of family('timing')){
    const c=makeCard(item.id,true,333)
    const {w,run:r}=setup(c)
    const [a,b,d]=r.step.required
    for(const pos of [-1,'2',3,null,1.5])assert.equal(seatFor(r,pos),false)
    assert.ok(assignSeat(w,2))
    w.pending=[d]
    assert.equal(assignSeat(w,2),false)
    assert.ok(assignSeat(w,1))
    assert.equal(nextPlace(w),1)
    assert.deepEqual(r.left,[d,b,a])
    assert.equal((seatControls(w).match(/disabled/g)||[]).length,1)
    assert.match(seatControls(w),/data-place="away"/)
    w.pending=[]
    r.reach(d)
    assert.ok(assignSeat(w,1))
    r.reach(a)
    assert.equal(theatreSlot(w,a),1)
    assert.ok(r.undo())
    assert.equal(nextPlace(w),1)
    assert.equal(rankOf(r.step,0),2)
    assert.ok(assignSeat(w,0))
    r.reach(b)
    assert.deepEqual(r.hint(),[a])
    assert.equal(nextPlace(w),0)
    assert.equal(theatreSlot(w,d),2)
    assert.equal(theatreSlot(w,b),-1)
    assert.equal(r.reach(b).ok,false)
    assert.equal(r.misses,0)
    assert.ok(r.usable(b))
    assert.deepEqual(r.beacons(),[a])
    assert.equal(nextPlace(w),0)
    assert.equal(theatreSlot(w,d),2)
    assert.ok(r.reach(a).ok)
    assert.ok(r.reach(b).done)
    assert.equal(r.outcome,'guide')
  }
})
test('timing / targeted single-step practice cannot clear a full theatre task',()=>{
  const d=readLedger()
  mark(d,'theatre-10','retry',null,true,205,['出场先后'])
  const first=details('theatre-10')
  for(const c of prepare(d,{track:'cn',focus:'timing',challenge:true,level:4,term:true},13)){
    assert.equal(c.skill,'timing')
    mark(d,c.id,'own',null,true,c.seed)
  }
  assert.equal(d.goals[first.goal].anchor,first.id)
  for(const item of family('timing')){
    const variants=family('timing').filter(t=>transfer(item.id,t))
    assert.ok(variants.length>=5)
    for(const t of variants){
      assert.equal(item.concept,t.concept)
      assert.ok(t.compareAgain.every((v,i)=>v!==item.compareAgain[i]))
      assert.notEqual(t.result,item.result)
    }
  }
})


test('timing / both difficulty levels and both review intervals preserve the temporal relation',()=>{
  const cards=family('timing')
  for(const a of cards)for(const challenge of [false,true]){
    const d=readLedger()
    const c=makeCard(a.id,challenge,200)
    const step=c.steps[0]
    assert.match(step.voice.join(''),/每条鱼上场就表演一次/)
    if(!a.concept)assert.deepEqual(c.timeTerms,a.timeTerms)
    if(a.concept===1)assert.match(step.cue,/等.*才/)
    if(a.concept===2)assert.match(step.cue,/中间|第二/)
    mark(d,a.id,'retry',null,challenge,200,[step.response])
    const opts={track:'cn',term:true,focus:'timing',challenge,level:4}
    const current=()=>readLedger(d).goals[a.goal]
    for(const [round,n] of [3,12].entries()){
      for(let i=0;i<n;i++)mark(d,'post-'+(i%8),'own',null,challenge,58)
      const old=current()
      const prior=round?old.again:old.anchor
      const next=cards.filter(b=>transfer(prior,b,old))
      assert.ok(next.length>0)
      const trip=round?prepare(d,{track:'cn',term:true,challenge,level:2},801+a.v):prepare(d,{...opts,spaced:true,goal:a.goal},800+a.v)
      const other=trip.find(r=>r.goal===a.goal&&r.scheduled)
      assert.ok(other,a.id+' / '+round)
      assert.ok(next.some(t=>t.id===other.id))
      assert.notEqual(other.steps[0].cue,step.cue)
      if(a.timeTerms)for(const term of a.timeTerms)assert.ok(other.steps[0].cue.includes(term),term)
      if(a.concept===1)assert.match(other.steps[0].cue,/等.*才/)
      if(a.concept===2)assert.match(other.steps[0].cue,/中间|第二/)
      mark(d,other.id,'own',null,challenge,other.seed)
      assert.equal(current().anchor,undefined)
      assert.equal(current().delayed,round)
    }
  }
})
test('timing / working on another clue must not overwrite the unresolved time relation',()=>{
  for(const a of family('timing').filter(x=>!x.concept)){
    for(const b of family('timing').filter(y=>!y.concept)){
      const d=readLedger()
      mark(d,a.id,'retry',null,true,81,['辨别早晚'])
      mark(d,b.id,'guide',null,true,82,['辨别早晚'])
      const row=readLedger(d).goals[a.goal]
      const available=family('timing').filter(t=>transfer(row.anchor,t,row))
      assert.ok(available.length>=4)
      for(const x of [...a.timeTerms,...b.timeTerms])assert.ok(available.every(t=>t.timeTerms.includes(x)))
    }
  }
})

