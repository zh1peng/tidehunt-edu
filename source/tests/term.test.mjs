import test from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../src/school/cards.js'
import {alphabet} from '../src/school/lexicon.js'
import {Ledger,mark,readLedger,STUDY} from '../src/school/ledger.js'
import {makeCard,prepare,reviewItems,validID} from '../src/school/program.js'
import {endFields,endSubject} from '../src/school/term/description.js'
import {endSizes} from '../src/school/term/catalogue.js'
import {details,family,needs} from '../src/school/term/profile.js'
import {updateTrip} from '../src/school/term/planner.js'
import {library} from '../src/school/term/dictionary.js'
const start=()=>readLedger()
const mixed={term:true,track:'mix',level:0,challenge:true}
function* every(hard=true,seed=37){
  for(const [key,n] of Object.entries(endSizes))for(let i=0;i<n;i++)yield makeCard(key+'-'+i,hard,seed)
}
const symbols=(s,route=s.required)=>route.map(i=>s.picks[i].label)
function value(bits){
  const [a,op,b,sign,k]=bits
  const n={'×':()=>+a*+b,'÷':()=>+a/+b,'＋':()=>+a + +b,'－':()=>a-b}[op]()
  if(sign==='＋')return n+ +k
  if(sign==='－')return n-k
  assert.equal(bits.length,3)
  return n
}
test('term | reachability, no duplicate answers, no leaking the next required token',()=>{
  assert.deepEqual(Object.keys(endSizes).sort(),Object.keys(endFields).sort())
  for(const hard of [false,true])for(const seed of [1,88,110327])for(const c of every(hard,seed)){
    assert.equal(c.term,true,c.id)
    assert.equal(c.track,endSubject(c.skill))
    assert.ok(validID(c.id))
    assert.equal(details(c.id).goal,c.goal)
    assert.ok(c.solution.length>0&&c.successVoice?.length,c.id)
    const r=new Run(c)
    for(const [ix,s] of c.steps.entries()){
      assert.ok(s.ask&&s.help&&s.voice?.length&&s.helpVoice?.length,c.id)
      assert.strictEqual(r.part,ix)
      assert.ok(s.picks.length>=2&&s.picks.length<=10)
      if(s.kind!=='census')assert.equal(new Set(s.picks.map(x=>x.label)).size,s.picks.length,c.id)
      for(const [pos,n] of (s.recipes?.at(-1)||s.required).entries()){
        assert.ok(r.possible().includes(n),c.id+' '+n)
        const event=r.reach(n)
        assert.ok(event?.ok,c.id)
        assert.equal(event.complete,pos===s.required.length-1)
      }
      assert.equal(r.left.length,0,c.id)
      if(ix<c.steps.length-1)assert.ok(r.next())
    }
    assert.ok(r.done,c.id)
    assert.equal(r.outcome,'own')
  }
})
test('term | verified arithmetic for every legal expression, numeral and sign',()=>{
  for(const c of every()){
    for(const [j,s] of c.steps.entries()){
      if(s.kind==='formula'){
        const out=c.steps[j+1]
        assert.equal(out.kind,'numeral')
        for(const route of s.recipes){
          const expression=symbols(s,route)
          assert.equal(value(expression),out.answer,c.id+' '+expression)
          expression.forEach((v,i)=>assert.equal(s.picks[route[i]].role,i%2?'op':'value'))
        }
      }
      if(s.kind==='numeral'&&s.paired){
        assert.deepEqual(s.bars.map(([a,b])=>b-a),symbols(s).map(Number))
      }else if(s.kind==='numeral'){
        assert.equal(String(s.answer),symbols(s).join(''),c.id)
        assert.ok(s.answer>=0&&s.answer<=100)
        assert.equal(s.picks.length,10)
      }
    }
    const [s,t]=c.steps
    if(c.skill==='pieces'){
      const n=c.diagram.reduce((a,b)=>a+b)
      assert.equal(n,t.answer)
      assert.equal(new Set(s.recipes.map(route=>s.picks[route[3]].label)).size,2)
    }
    if(c.skill==='missing'){
      const ar=s.cue.replace('□',String(s.answer)).split(' ')
      assert.equal(value(ar.slice(0,3)),+ar[4],c.id)
    }
    if(c.skill==='balance'){
      const [a,b]=c.terms.map(([x,op,y,k=0])=>(op==='×'?x*y:x/y)+k)
      assert.equal(symbols(s)[0],a===b?'＝':a>b?'＞':'＜')
    }
    if(c.skill==='broken'){
      const {left,right,len,k}=c.bounds
      assert.ok(left>0&&left<right&&right<=12&&right-left===len)
      assert.equal([right-left,left+len,right-len,100-k][c.concept],s.answer)
    }
    if(c.skill==='shoaldata'){
      const rows=s.pair.map(k=>s.dataRows.find(row=>row.key===k).n)
      assert.equal(s.answer,c.concept===1?rows[0]+rows[1]:Math.abs(rows[0]-rows[1]))
    }
    if(c.skill==='neighbours'){
      const [a,b,x,y]=c.values
      assert.equal(a*b,s.answer);assert.equal(x*y,t.answer)
      assert.equal(Math.abs(x-a)+Math.abs(y-b),1)
    }
    if(c.skill==='split'){
      const [a,b,k]=c.values
      assert.equal(t.answer,a/b)
      assert.equal(c.answer,a/b/k)
      assert.ok(c.steps[2].required.every(i=>i>=0))
    }
    if(c.skill==='within'){
      const selected=t.picks.filter(p=>p.key===s.topic&&p.heading===t.topic)
      assert.equal(t.required.length,selected.length)
      assert.ok(t.required.every(n=>s.required.includes(n)))
      assert.equal(c.steps[2].answer,s.required.length-selected.length)
    }
    if(c.skill==='units'&&c.concept===2){
      const [a,b,l]=s.cue.match(/\d+/g).map(Number)
      const unit=s.cue.includes('厘米')?1:100
      assert.ok(a>b&&l>0)
      const matches=[1,100].flatMap(x=>[1,100].filter(y=>x*a-y*b===unit*l).map(y=>[x,y]))
      assert.deepEqual(matches,[symbols(s).map(v=>v==='米'?100:1)])
    }
    if(c.skill==='atlas'){
      assert.deepEqual(s.required,[(s.atlas.y+2)%4,(s.atlas.x+2)%4])
    }
  }
})
test('term | wrong partial can be withdrawn, emits no verdict and cannot trap the guide',()=>{
  for(const c of every()){
    const r=new Run(c)
    for(const step of c.steps){
      if(step.recipes&&step.slots>1){
        const outside=step.picks.find(p=>!r.possible().includes(p.id)&&p.role!=='op')
        if(outside){
          const before=r.helped
          assert.deepEqual(r.reach(outside.id),{ok:true,complete:false,done:false})
          assert.equal(r.misses,0)
          assert.equal(r.undo(),true)
          assert.equal(r.helped,before)
          assert.equal(r.taken.length,0)
          r.reach(outside.id);r.hint()
          assert.equal(r.taken.length,0)
          assert.ok(r.possible().length>0)
        }
      }
      while(r.left.length)assert.ok(r.reach(r.possible()[0]).ok)
      r.next()
    }
    assert.ok(r.done)
  }
})
test('term | 192 stable focal words with a second sentence, no substitution of a different word',()=>{
  const d=start()
  for(const [i,record] of alphabet.entries()){
    const a=makeCard('recover-'+i,true,42),b=makeCard('recover-'+(192+i),true,32)
    assert.equal(a.word,b.word)
    assert.equal(a.word,record.word)
    assert.notEqual(a.example,b.example)
    assert.equal(a.goal,b.goal)
    assert.equal(symbols(a.steps[0]).join(''),record.word)
    assert.equal(symbols(b.steps[0]).join(''),record.word)
    assert.equal(a.steps[0].cue.split('□').length-1,a.word.length)
    for(const x of [a,b]){
      const bad={戴上:'带',兰花:'蓝',水汽:'气'}[record.word]
      if(bad)assert.ok(!x.steps[0].picks.some(o=>o.label===bad))
    }
  }
  mark(d,'recover-39','retry')
  for(const id of ['times-0','words-40','read-5','recover-24','recover-39'])mark(d,id,'own')
  assert.deepEqual(needs(d).map(x=>x.goal),['recover-39'])
  assert.equal(needs(d,'cn',true).length,0)
  for(const id of ['times-1','words-41','read-6'])mark(d,id,'own')
  const route=prepare(d,mixed,94)
  assert.equal(route[0].id,'recover-231')
  mark(d,route[0].id,'own')
  assert.equal(needs(d).length,0)
  assert.equal(d.goals['recover-39'].checks,1)
})
test('term | every subgoal has transfer candidates using genuinely distinct samples',()=>{
  for(const key of Object.keys(endFields)){
    const rows=family(key)
    const grouped=new Map()
    for(const row of rows){
      if(!grouped.has(row.goal))grouped.set(row.goal,new Set())
      grouped.get(row.goal).add(row.sample)
    }
    for(const [goal,group] of grouped)assert.ok(group.size>1,goal+' has no transfer')
  }
  assert.equal(new Set(library.map(q=>q.page)).size,library.length)
  for(const a of library){
    assert.ok(library.filter(b=>b.rad===a.rad&&b.strokes===a.strokes).length>=3)
  }
  for(let i=0;i<24;i++){
    const a=makeCard('wordfit-'+i,true,10),b=makeCard('wordfit-'+(i+24),true,10)
    assert.equal(a.goal,b.goal)
    assert.notEqual(a.solution,b.solution)
    assert.equal(symbols(b.steps[0]).sort().join(''),symbols(a.steps[0]).sort().join(''))
  }
})
test('term | first mixed set, strict subject, no task duplicated, both numbers and literacy rotate',()=>{
  for(const track of ['mix','cn','math'])for(let seed=1;seed<18;seed++){
    const opts={...mixed,track}
    const d=start(),all=new Set()
    // A six-stop mixed trip has precisely three slots in each subject.
    const sets=track==='mix'?['cn','math']:[track]
    const rounds=Math.max(...sets.map(key=>Math.ceil(Object.keys(endFields).filter(k=>endSubject(k)===key).length/(track==='mix'?3:6))))
    for(let j=0;j<rounds;j++){
      const cards=prepare(d,opts,seed+j)
      if(track==='mix'&&!j)assert.deepEqual(cards.map(c=>c.skill),['soundcase','workshop','polycase','pieces','theatre','broken'])
      assert.equal(new Set(cards.map(c=>c.skill)).size,6)
      cards.forEach((c,i)=>{
        assert.equal(c.track,track==='mix'?i%2?'math':'cn':track)
        all.add(c.skill)
        mark(d,c.id,'own')
      })
    }
    assert.equal(all.size,Object.keys(endFields).filter(k=>track==='mix'||track===endSubject(k)).length)
  }
})
test('term | a spaced contrast amid three sets of facts targets three roles and distinguishes addition from multiplication',()=>{
  for(const focus of ['construct','choice','missing'])for(let i=0;i<140;i++){
    const cards=prepare(start(),{...mixed,track:'math',focus},i)
    const [a,b,c]=cards
    if(focus==='choice'){
      assert.ok(cards.slice(1).some(other=>a.concept!==other.concept&&a.context===other.context&&a.values.join('.')===other.values.join('.')))
    }else{
      const stable=cards.map(c=>[...c.fact].sort().join('.'))
      assert.equal(new Set(stable).size,3)
      assert.equal(new Set(cards.map(x=>x.concept)).size,3)
      const pos=cards.findIndex(q=>q.contrast)
      assert.ok(pos>=2)
      const earlier=stable.indexOf(stable[pos])
      assert.ok(pos-earlier>=2)
      assert.notEqual(cards[pos].concept,cards[earlier].concept)
      assert.deepEqual(cards[pos].fact,cards[earlier].fact)
      assert.ok(!cards[pos].scheduled)
      const guided=prepare(start(),{...mixed,challenge:false,track:'math',focus},i).slice(0,3)
      assert.equal(new Set(guided.map(x=>x.concept)).size,3)
      assert.equal(new Set(guided.map(x=>x.fact.join('.'))).size,1)
    }
  }
})
test('term | transfer after three intervening completed stops, local persistence, no attribution to daily review',()=>{
  const entries=new Map()
  const storage={setItem:(k,v)=>entries.set(k,v),getItem:k=>entries.get(k),removeItem:k=>entries.delete(k)}
  const l=new Ledger(storage),seed=312
  const cards=prepare(l.value,mixed,seed)
  const w={trip:mixed,cards,seed}
  for(let i=0;i<cards.length;i++){
    const c=cards[i],state=l.visit(c,i===0?'retry':i===1?'guide':'own',i===1?['选运算','计算']:i?[]:['同音辨义'])
    w.completed=i+1
    updateTrip(w,state,makeCard)
    if(i<3)assert.ok(!cards.some(q=>q.scheduled))
    if(i===3)assert.equal(cards[4].goal,cards[0].goal)
    if(i===4)assert.equal(cards[5].goal,cards[1].goal)
  }
  for(let i=0;i<2;i++){
    assert.ok(cards[i+4].scheduled)
    assert.notEqual(details(cards[i+4].id).sample,details(cards[i].id).sample)
    assert.equal(l.value.goals[cards[i].goal].checks,1)
  }
  l.finish(mixed)
  assert.deepEqual(l.value.visits.mix,[0,0,0,0,0,0])
  assert.equal(l.value.termVisits.mix,1)
  const persisted=new Ledger(storage).value
  assert.deepEqual(persisted,l.value)
  assert.equal(needs(persisted).length,0)
  assert.equal(reviewItems(persisted).length,0)
  assert.equal(entries.size,1)
  assert.ok(entries.get(STUDY).length<4500)
  assert.ok(l.clear())
  assert.equal(entries.size,0)
})

