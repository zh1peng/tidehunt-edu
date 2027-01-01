import test from 'node:test'
import assert from 'node:assert/strict'
import {mark,readLedger} from '../src/school/ledger.js'
import {makeCard,prepare} from '../src/school/program.js'
import {Run} from '../src/school/cards.js'
import {details,family,transfer} from '../src/school/term/profile.js'
import {termNext,reflection,reflectionVoice} from '../src/school/term/views.js'
const complete=r=>{while(r.left.length)assert.ok(r.reach(r.possible()[0])?.ok)}
const answer=(r,picks)=>picks.map(v=>r.reach(v)).at(-1)
const math={track:'math',term:true,challenge:true}
const note=(d,id)=>mark(d,id,'retry',null,true,103)
test('a correct pair stays on screen when only the operator needs to change, in either order where appropriate',()=>{
  let cases=0
  for(const example of family('turnabout'))for(const hard of [false,true]){
    const c=makeCard(example.id,hard,471)
    const [, ,s]=c.steps
    for(const path of s.recipes)for(const sign of s.picks){
      if(sign.role!=='op'||sign.id===path[1])continue
      const r=new Run(c)
      complete(r);r.next();complete(r);r.next()
      const attempt=[path[0],sign.id,path[2]]
      const error=answer(r,attempt)
      assert.equal(error.ok,false)
      assert.ok(r.supported.has('选运算'))
      assert.equal(error.detail,s.exchange.reason)
      assert.equal(r.retryVoice()[0],error.detail)
      assert.equal(r.kept[0],path[0]);assert.equal(r.kept[2],path[2])
      assert.deepEqual(r.taken,[path[0]])
      assert.deepEqual(r.possible(),[path[1]])
      assert.ok(!r.undo())
      assert.ok(r.reach(path[1]).complete)
      assert.deepEqual(r.expressions[2],path.map(i=>s.picks[i].label))
      r.next();complete(r)
      assert.equal(r.outcome,'retry')
      cases++
    }
  }
  assert.ok(cases>750)
})
test('a different unit or word order cannot turn two independent measurements into the decimal number 63',()=>{
  for(const item of family('spans')){
    const card=makeCard(item.id,true,91),r=new Run(card)
    if(!card.answer)continue
    const a=r.step.required
    const error=answer(r,[a[1],a[0]])
    assert.equal(error.ok,false)
    assert.ok(r.supported.has('上下绳顺序'))
    assert.equal(error.detail,r.step.flip)
    assert.deepEqual(r.retryVoice(),[r.step.flip])
    assert.equal(r.kept.length,0)
    assert.equal(answer(r,a).ok,true)
  }
})
test('one divided-shares set has all four condition orders and the exact arrangement can be replayed',()=>{
  for(let i=1;i<=128;i++){
    const voyage=prepare(readLedger(),{...math,focus:'split'},i)
    const patterns=new Set()
    for(const c of voyage){
      const written=c.steps[0].cue
      const actual=written.match(/\d+/g).map(Number)
      const [total,teams,k]=c.values
      assert.deepEqual(actual,[[total,teams,k],[teams,total,k],[k,total,teams],[k,teams,total]][c.steps[0].style])
      patterns.add(c.steps[0].style)
      assert.equal(written,makeCard(c.id,true,c.seed).steps[0].cue)
      assert.equal(c.steps[1].answer,total/teams)
      assert.equal(c.steps[4].answer,total/teams/k)
    }
    assert.equal(patterns.size,4)
  }
})
test('after a four-question tied-rope drill the targeted check draws a previously unseen, genuinely different task',()=>{
  const d=readLedger(),focus='spans',goal='spans-3'
  for(const v of [33,15,13,35]){
    const c=makeCard('spans-'+v,true,37)
    mark(d,c.id,v===13?'retry':'own',null,true,c.seed,[],true)
  }
  for(let i=0;i<64;i++){
    const cards=prepare(d,{...math,focus,goal,spaced:true},i)
    const last=cards.at(-1)
    assert.ok(last.scheduled)
    assert.equal(last.returning,false)
    assert.ok(transfer('spans-13',details(last.id)))
  }
})
test('the card named at the end and the offered check stay in agreement with multiple unrelated earlier mistakes',()=>{
  const d=readLedger(),id='spans-43',who=details(id)
  note(d,'split-30');note(d,'turnabout-9');note(d,id)
  const w={completed:1,turns:[{id,goal:who.goal,outcome:'retry',status:'pending'}],trip:math}
  assert.ok(reflection(w,d).includes(who.label))
  assert.ok(termNext(w,d).includes('term-spaced:'+who.goal))
  assert.ok(termNext(w,d).includes('先热身 3 题'))
  const cards=prepare(d,{...math,focus:'spans',goal:who.goal,spaced:true},15)
  const turns=cards.map((card,i)=>{
    const outcome=i?'own':'retry'
    mark(d,card.id,outcome,null,true,card.seed)
    return {id:card.id,goal:card.goal,outcome,status:i===0?'pending':i===3?'checked':''}
  })
  const after={completed:4,turns,trip:{...math,focus:'spans',goal:who.goal,spaced:true}}
  assert.ok(reflection(after,d).includes(who.label))
  assert.match(reflection(after,d),/换题也答对了/)
  assert.match(reflectionVoice(after,d).join(' '),/换了/)
  assert.match(termNext(after,d),/另练/)
})
