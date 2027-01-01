import test from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../src/school/cards.js'
import {makeCard,prepare} from '../src/school/program.js'
import {family} from '../src/school/term/profile.js'
import {readLedger,mark} from '../src/school/ledger.js'
import {needs,firstGap,transfer,details,longGap} from '../src/school/term/profile.js'
import {shopID} from '../src/school/term/workshop.js'
import {pairings} from '../src/school/term/bench.js'
import {litTotals} from '../src/school/term/proof.js'
import {Dive} from '../src/school/dive.js'
import {fieldHeight} from '../src/catalog.js'

const focus={focus:'workshop',term:true,track:'math',challenge:true,level:2}
const table=[[8,2],[6,2],[6,3],[8,4],[9,3],[4,2]]
const symbols=[...'＋－＋－＋－×÷÷＋－＋－']
const cards=family('workshop')
const put=(r,words)=>{
  let e
  for(const word of words){
    const i=r.step.picks.findIndex(p=>p.label===String(word))
    assert.notEqual(i,-1)
    e=r.reach(i)
  }
  return e
}
function build(id,hard=true){
 const c=makeCard(id,hard,113)
 const r=new Run(c)
 for(let i=0;i<2;i++){
    for(const j of r.step.required)assert.ok(r.reach(j).ok)
    assert.ok(r.next())
 }
 return r
}
const done=r=>{
   let n=0
   while(!r.done){
      if(!r.left.length)assert.ok(r.next())
      const pos=r.possible()
      assert.ok(pos.length&&n++<25,r.card.id)
      assert.ok(r.reach(pos[0]).ok)
   }
}

test('workshop | all six legal unequal single-digit pairs support all four operations, both readings of the quotient and two story orders',()=>{
 assert.equal(cards.length,156)
 for(const hard of [false,true])for(const [h,[a,b]] of table.entries()){
   const results=[a+b,a-b,a+b,a-b,a+b,a-b,a*b,a/b,a/b,a+b,a-b,a+b,a-b]
   for(const [k,op] of symbols.entries())for(const j of [0,1]){
     const c=makeCard(shopID(h,k,j),hard,3808)
     const [f,n,s]=c.steps
     assert.equal(c.reviewValue,results[k])
     assert.equal(n.answer,results[k])
     assert.equal(s.answer,n.answer)
     assert.ok(c.successVoice.length===1&&!c.successVoice[0].includes('？'))
     assert.ok(c.successVoice[0].endsWith(k===8?'只贝壳。':'颗珍珠。'))
     assert.equal(s.unitAfter,k===8?'只':'颗')
     assert.deepEqual(f.cue.match(/\d+/g).map(Number).sort((l,r)=>r-l),[a,b])
     assert.deepEqual(f.picks.filter(p=>p.role==='value').map(p=>+p.label).sort((l,r)=>r-l),[a,b])
     assert.equal(f.voice.some(t=>t.includes('各用一次')),true)
     assert.equal(new Set(f.picks.filter(p=>p.role==='op').map(p=>p.label)).size,4)
     for(const x of [a,b])for(const y of [a,b])for(const z of ['＋','－','×','÷']){
        const r=new Run(c)
        const ev=put(r,[x,z,y])
        const legal=x!==y&&op===z&&(x===a||op==='＋'||op==='×')
        assert.equal(!!ev.complete,legal,c.id+[x,z,y].join(''))
        if(k===6&&b===2&&x===a&&y===a&&z==='＋'){
          assert.equal(r.misses,0)
          assert.ok(ev.rewrite&&ev.detail.includes('也能算对'))
          assert.equal(r.taken.length,0)
          done(r);assert.equal(r.outcome,'own')
        }
     }
   }
 }
})

test('workshop | drawing and changing a model reveals nothing before delivery, correct regions in any order count once',()=>{
 for(const item of cards){
   const c=makeCard(item.id,true,113)
   const s=c.steps[2],end=s.board.send
   for(const right of s.board.regions){
     for(const id of [right,right.slice().reverse()]){
       const r=build(item.id)
       assert.ok(r.reach(end).empty)
       assert.equal(r.misses,0)
       for(const i of id){
         assert.equal(r.reach(i).complete,false)
         assert.ok(r.undo())
         r.reach(i);r.reach(i)
         assert.ok(!r.taken.includes(i))
         r.reach(i)
       }
       assert.equal(r.misses,0)
       assert.equal(r.done,false)
       assert.equal(r.outcome,null)
       assert.equal(r.reach(end).done,true)
       assert.equal(r.outcome,'own')
       assert.equal(r.undo(),false)
       assert.equal(r.reach(end),null)
     }
   }
   for(let mask=1;mask<1<<end;mask++){
      const r=build(c.id)
      const lit=Array.from({length:end},(_,i)=>i).filter(i=>mask&1<<i)
      const proper=s.board.regions.some(m=>m.length===lit.length&&m.every(x=>lit.includes(x)))
      for(const i of lit)assert.ok(r.reach(i).ok)
      assert.deepEqual(r.taken,lit)
      assert.equal(r.misses,0)
      const ev=r.reach(end)
      assert.equal(ev.ok,proper)
      if(proper){
        const {shells,pearls}=litTotals(s,lit)
        assert.equal(s.unitAfter==='只'?shells:pearls,s.answer)
        assert.equal(s.unitAfter==='只'?pearls:shells,0)
      }else{
        assert.equal(r.misses,1)
        assert.deepEqual(r.taken,lit)
        for(let k=0;k<2;k++)assert.equal(r.reach(end).ok,false)
        assert.equal(r.show,true)
        done(r)
        assert.equal(r.outcome,'guide')
      }
   }
 }
})


test('workshop | interleave a contrast, no fixed last sign or guessed two-digit shortcut, cover every relation',()=>{
 const goals=new Set(),seen=new Set(),ends=new Map()
 for(const challenge of [true,false])for(let i=0;i<1024;i++){
   const round=prepare(readLedger(),{...focus,challenge},i)
   assert.equal(round.length,4)
   const b=round.findIndex(x=>x.contrast),a=round.findIndex((c,j)=>j<b&&c.instance===round[b].instance)
   assert.ok(a>=0)
   assert.ok(b-a>=(challenge?2:1))
   assert.equal(round[a].context,round[b].context)
   assert.equal(new Set(round.map(x=>x.instance)).size,3)
   assert.equal(new Set(round.map(x=>x.concept)).size,4)
   const rel=pairings.findIndex(pair=>pair.includes(round[a].concept)&&pair.includes(round[b].concept))
   assert.ok(rel>=0);seen.add(rel)
   for (const c of round)goals.add(c.goal)
   const signs=round.map(c=>symbols[c.concept])
   assert.ok(new Set(signs).size>=3)
   if(challenge){
     const key=signs.slice(0,3).join('')
     if(!ends.has(key))ends.set(key,new Set())
     ends.get(key).add(signs[3])
   }
 }
 assert.equal(goals.size,symbols.length)
 assert.equal(seen.size,pairings.length)
 assert.ok([...ends.values()].some(x=>x.size>2))
})

function after(d,n){
  for(let i=0;i<n;i++)mark(d,'glyph-'+i,'own')
  return readLedger(JSON.parse(JSON.stringify(d)))
}
test('workshop | a wrong unit or wrong equal-size region requires another genuine ambiguity, at both intervals',()=>{
 for(const [k,field,subset] of [[7,'单位',[4,5]],[8,'单位',[4,5]],...[1,3,5,10,12].map(k=>[k,'找错部分',[2,3,5]])]){
  for(const [h] of table.entries())for(const alt of [0,1]){
   let d=readLedger()
   const a=details(shopID(h,k,alt))
   mark(d,a.id,'retry',undefined,true,789,['解释结果',field])
   mark(d,a.id,'guide',undefined,false,48,['选运算'])
   d=after(d,firstGap)
   const [first]=needs(d)
   assert.ok(first.row.fields.includes(field))
   const req=prepare(d,{term:true,weak:true,track:'math',challenge:true},581)
   const row=details(req[0].id)
   assert.equal(row.concept,k)
   assert.equal(req[0].scheduled,true)
   assert.notEqual(a.context,row.context)
   assert.ok(subset.includes(row.instance))
   assert.ok(transfer(a.id,row,first.row))
   assert.notEqual(row.result,a.result)
   mark(d,row.id,'own',undefined,true,88)
   assert.ok(d.goals[a.goal].again)
   d=after(d,longGap)
   const [check]=prepare(d,{term:true,track:'math',challenge:true},589)
   const last=details(check.id)
   assert.ok(check.scheduled&&check.delayed)
   if(k!==7&&k!==8)assert.notEqual(last.context,row.context)
   assert.notEqual(last.id,a.id,'long check must avoid repeating the original prompt')
   assert.ok(subset.includes(last.instance))
   assert.notEqual(last.result,row.result)
   assert.equal(last.goal,a.goal)
  }
 }
})

test('workshop | 4 ÷ 2 can require one pair of pearls or two shells, 4 minus 2 additionally requires the correct part',()=>{
 for(const [id,picks,field] of [[144,[0,2],'单位'],[146,[1],'单位'],[132,[2],'找错部分']]){
   const run=build('workshop-'+id)
   for(const x of picks)run.reach(x)
   assert.equal(run.step.answer,2)
   const fail=run.reach(run.step.board.send)
   assert.ok(!fail.ok)
   assert.ok(run.supported.has(field))
   assert.equal(run.misses,1)
   done(run);assert.equal(run.outcome,'retry')
 }
})

test('workshop | tapping the next complete order before the fish arrives neither skips delivery nor strands the swimming player below the viewport',()=>{
 for(const size of [[320,480],[375,812],[1280,720],[568,320],[900,900]]){
   const trueHeight=fieldHeight(...size)
   for(const item of cards.filter(x=>x.instance===3||x.instance===4)){
     const w=new Dive({trip:{...focus,pick:item.id},data:readLedger(),width:trueHeight*size[0]/size[1],height:trueHeight,seed:88,skin:0})
     w.openCard()
     const r=w.run
     for(let part=0;part<2;part++){
       while(r.left.length)r.reach(r.possible()[0])
       assert.ok(r.next());w.populate()
     }
     for(const j of r.step.required){
       assert.ok(w.select(j),item.id)
       assert.equal(w.select(j),false)
     }
     assert.equal(r.done,false)
     assert.equal(w.turns.length,0)
     for(let i=0;i<60*23&&!r.done;i++)w.step(1/60)
     assert.equal(r.done,true,item.id+' '+size+' waiting on '+w.target?.i)
     assert.equal(w.turns.length,1)
     assert.equal(r.outcome,'own')
   }
 }
})


test('workshop | a child who lit both units hears how to switch off the unwanted one and can keep the good part',()=>{
 for(const k of [6,7,8])for(let h=0;h<table.length;h++)for(const order of [0,1]){
   const r=build(shopID(h,k,order)),s=r.step
   const other=s.picks.findIndex(p=>p.kind===(k===8?'pearl':'clam'))
   const cue=k===8?'再点珠串，关掉它':'再点贝壳，关掉它'
   assert.ok(r.reach(other).ok)
   assert.ok(r.reach(s.board.send).detail.includes(cue))
   for(const id of s.board.regions.at(-1))assert.ok(r.reach(id).ok)
   const miss=r.reach(s.board.send)
   assert.ok(!miss.ok&&miss.detail.includes(cue))
   assert.deepEqual(r.left,[other,s.board.send])
   assert.ok(r.reach(other).ok)
   assert.ok(r.reach(s.board.send).done)
   assert.equal(r.outcome,'retry')
 }
})

