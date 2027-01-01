import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCard,prepare} from '../src/school/program.js'
import {Run} from '../src/school/cards.js'
import {family,details,transfer,needs} from '../src/school/term/profile.js'
import {readLedger,mark} from '../src/school/ledger.js'
import {adviceFor} from '../src/school/term/coach.js'
import {feedbackFor} from '../src/school/term/response.js'
const manifest=family('construct').filter(t=>t.variantType==='convoy')
const norm=x=>x.replace(/\s/g,'')
const textOf=(st,path=st.required)=>path.map(i=>st.picks[i].label)
// Derive the solution from the order, numeric fields and names presented.
// The little proof deliberately does not read any authored answer fields.
function read(row,ask){
  const header=norm(ask)
  const s=norm(row.fields.join(','))
  const qty=re=>+s.match(re)?.[1]
  let fish=qty(/(\d+)条鱼/),load=qty(/每条(\d+)颗/),total=qty(/共(\d+)颗/)
  const per=s.includes('平分'),byLoad=header.endsWith('要几条鱼？')
  if(per){
    if(!total)total=qty(/,(\d+)颗$/)
    assert.match(header,/每条鱼运几颗？/)
    assert.ok(!load)
    load=total/fish
  }else if(byLoad){
    assert.ok(!fish)
    fish=total/load
  }else{
    assert.match(header,/一共运几颗珍珠？/)
    assert.ok(!total)
    total=load*fish
  }
  for(const n of [fish,load])assert.ok(Number.isInteger(n)&&n>1&&n<10,s)
  assert.notEqual(fish,load)
  assert.equal(total,fish*load)
  const value=per?load:byLoad?fish:total
  const recipes=(per||byLoad?[total+'÷'+(per?fish:load)]:[fish+'×'+load,load+'×'+fish]).sort()
  return {fish,load,total,value,recipes,unit:byLoad?'条':'颗'}
}
test('convoy | recompute each visible order, crossed groupings and target from its rows alone',()=>{
  assert.equal(manifest.length,480)
  for(const {id} of manifest)for(const seed of [7,36,2974])for(const hard of [true,false]){
    const c=makeCard(id,hard,seed)
    const [a,b,d]=c.steps
    assert.deepEqual(c.steps.map(st=>st.kind),['formula','numeral','fleet'])
    assert.equal(a.teams.length,hard?2:1)
    const goal=a.teams.find(t=>a.ask.startsWith(t.name))
    const {fish,load,total,recipes,value,unit}=read(goal,a.ask)
    assert.equal(a.voice.filter(x=>x===a.ask).length,1)
    assert.deepEqual(a.teams.flatMap(t=>t.script),a.voice.slice(0,-(hard?1:2)))
    assert.deepEqual(a.recipes.map(path=>textOf(a,path).join('')).sort(),recipes,id)
    assert.equal(textOf(b).join(''),String(value))
    assert.equal(d.answer,value)
    assert.doesNotMatch(d.cue,/平分，/)
    assert.ok(norm(a.cue).includes(norm(d.cue)))
    assert.equal(d.unitAfter,unit)
    assert.equal(d.picks.length,2)
    const real=d.picks[d.required[0]],cross=d.picks[1-d.required[0]]
    assert.equal(real.key,a.ask.startsWith('蓝队')?'tang':'anthias')
    assert.equal(real.key,cross.key)
    assert.deepEqual([real.count,real.batch,cross.count,cross.batch],[fish,load,load,fish],id)
    for(const q of d.picks){
      assert.equal(norm(q.label),q.count+'条鱼，每条'+q.batch+'颗')
      assert.equal(q.count*q.batch,total)
    }
    assert.match(c.parentAnswer,new RegExp('＝ '+value+' '+unit))
    if(!hard){
      assert.deepEqual(a.exchange.other,[])
      for(const p of a.picks.filter(t=>t.role!=='op'))for(const q of a.picks.filter(t=>t.role!=='op')){
        const path=[p.id,a.required[1],q.id]
        if(a.recipes.some(r=>r.every((v,i)=>v===path[i])))continue
        const diag=feedbackFor(a,path)
        assert.notEqual(diag.errorType,'选错鱼队',id)
        assert.ok(!diag.text.includes(goal.name==='红队'?'蓝队':'红队'),id)
      }
      continue
    }
    const other=read(a.teams.find(t=>t!==goal),a.ask)
    assert.deepEqual(a.exchange.other.map(seq=>seq.join('')).sort(),other.recipes)
    for(const seq of a.exchange.other){
      const path=seq.map(x=>a.picks.findIndex(p=>p.label===String(x)))
      assert.ok(path.every(n=>n>=0))
      const test=feedbackFor(a,path)
      assert.equal(test.errorType,'选错鱼队')
      assert.ok(test.text.endsWith('问的是'+goal.name+'。'))
      const r=new Run(c)
      for(const i of path)r.reach(i)
      assert.equal(r.slips,1)
      assert.ok(r.supported.has('选错鱼队'))
      assert.deepEqual(r.retryVoice(path.at(-1)),[test.text])
      for(const i of a.required)r.reach(i)
      assert.equal(r.left.length,0)
    }
  }
})
test('convoy | the full question and ordered buttons without the two team rows do not identify the formula',()=>{
  for(const seed of [0,19,5826]){
    const tasks=new Map()
    for(const {id} of manifest){
      const [a]=makeCard(id,true,seed).steps
      const key=[a.ask,...a.picks.map(p=>p.label)].join(';')
      if(!tasks.has(key))tasks.set(key,[])
      tasks.get(key).push(a.recipes.map(r=>textOf(a,r).join('')))
    }
    assert.equal([...tasks.values()].flat().length,480)
    let best=0
    for(const rows of tasks.values()){
      const trials=rows.flat().map(formula=>rows.filter(r=>r.includes(formula)).length)
      assert.ok(rows.length>=2)
      assert.ok(Math.max(...trials)<=rows.length/2)
      best+=Math.max(...trials)
    }
    assert.ok(best/manifest.length<=.5)
  }
})
const opts={term:true,track:'math',challenge:true,focus:'construct'}
test('convoy | wrong team forces an opposite team, a changed fact and a different result after three other tasks',()=>{
  for(const a of manifest){
    const d=readLedger()
    mark(d,a.id,'retry',undefined,true,17,['取数','选错鱼队'])
    const restored=readLedger(d)
    const pending=needs(restored)[0]
    assert.match(adviceFor(pending),/盖住/)
    const path=prepare(restored,{...opts,goal:a.goal,spaced:true},7)
    assert.equal(path.length,4)
    assert.ok(path.slice(0,-1).every(c=>c.goal!==a.goal))
    const last=path.at(-1),other=details(last.id)
    assert.notEqual(a.context,other.context)
    assert.notEqual(a.result,other.result)
    assert.ok(last.scheduled&&transfer(a.id,other,pending.row))
  }
})
test('math | on a fresh voyage harder products lead; an arithmetic error brings back a related new fact',()=>{
  for(const focus of ['construct','missing','choice']){
    for(const challenge of [true,false])for(let seed=0;seed<32;seed++){
      const [c]=prepare(readLedger(),{...opts,focus,challenge},seed)
      assert.equal(details(c.id).factors.every(x=>x>=6),challenge,c.id)
    }
    for(const a of family(focus)){
      const d=readLedger()
      mark(d,a.id,'retry',undefined,true,1,[focus==='missing'?'找除数':'乘除计算'])
      const other=details(prepare(d,{...opts,focus,goal:a.goal,spaced:true},57).at(-1).id)
      assert.ok(transfer(a.id,other),a.id)
      assert.ok(other.factors.some(x=>a.factors.includes(x)),a.id+' '+other.id)
    }
  }
})


test('math | the single-story interpretation task cannot erase practical fleet work on the same role',()=>{
  for(const form of [0,1,2]){
    const id='construct-'+(288+form),old='construct-'+form
    const d=readLedger()
    mark(d,id,'retry',undefined,true,11,['按题意编队'])
    mark(d,old,'retry',undefined,true,12,['解释结果'])
    const fresh=readLedger(d)
    const g=details(id).goal,k=details(old).goal
    assert.notEqual(g,k)
    assert.equal(fresh.goals[g].anchor,id)
    assert.equal(fresh.goals[k].anchor,old)
    for(const [key,convoy] of [[g,true],[k,false]]){
      const p=prepare(fresh,{...opts,goal:key,spaced:true},22)
      assert.equal(p.at(-1).goal,key)
      assert.equal(!!p.at(-1).convoy,convoy)
      assert.ok(p.at(-1).scheduled)
    }
  }
})

test('math | both reference errors survive storage and require both directions of reasoning',()=>{
  for(const reverse of [false,true]){
    const d=readLedger()
    const sequence=[['atlas-49','调换参照物'],['atlas-28','按图辨方向']]
    for(const [id,field] of reverse?sequence.reverse():sequence)
      mark(d,id,'retry',undefined,true,42,[field])
    const data=readLedger(d)
    const goal=details('atlas-49').goal
    const row=data.goals[goal]
    assert.deepEqual([...row.fields].sort(),['按图辨方向','调换参照物'].sort())
    assert.ok(!transfer(row.anchor,details('atlas-75'),row))
    for(let seed=1;seed<36;seed++){
      const p=prepare(data,{...opts,focus:'atlas',goal,spaced:true},seed)
      const q=p.at(-1)
      assert.ok(q.scheduled)
      assert.equal(new Set(details(q.id).roles).size,2)
    }
    for(let n=0;n<3;n++)mark(data,'glyph-'+n,'own')
    mark(data,'atlas-75','own',undefined,true,17)
    assert.equal(row.checks,0)
    assert.ok(row.anchor)
  }
})

test('math | no three repeats in a harder 4-stop sequence, contrast may occur third or fourth',()=>{
  const links=new Set(),orders=new Set(),teams=new Set()
  for(let seed=1;seed<=256;seed++){
    const p=prepare(readLedger(),opts,seed)
    const repeated=p.findIndex(c=>c.contrast)
    assert.ok(p.filter(c=>c.compareOperands).length<=1)
    for(const c of p)if(!c.compareOperands)for(const team of c.steps[0].teams)assert.ok(team.groups>=6&&team.each>=6,c.id)
    assert.equal(new Set(p.map(c=>c.context)).size,2)
    assert.equal(new Set(p.map(c=>details(c.id).orderRow)).size,2)
    const facts=p.map(c=>[...c.fact].sort().join('×'))
    const earlier=facts.indexOf(facts[repeated])
    assert.ok(repeated-earlier>=2)
    assert.equal(new Set(facts).size,3)
    assert.equal(new Set(p.map(c=>c.instance)).size,3)
    assert.equal(new Set(p.map(c=>c.concept)).size,3)
    links.add(earlier+'-'+repeated)
    orders.add(p.map(c=>c.concept).join('-'))
    teams.add(p[earlier].context===p[repeated].context)
  }
  assert.equal(links.size,3)
  assert.ok(orders.size>=30)
  assert.equal(teams.size,2)
})


test('navigation | a skipped square is distinct from an inverse-reference mistake',()=>{
  const c=makeCard('pilot-72',true,1),r=new Run(c)
  r.reach(r.step.required[0])
  const leg=r.segment
  assert.equal(leg.role,'who')
  const beyond=2*leg.dest-leg.start
  assert.equal(r.step.picks[beyond].label,'水母')
  const e=r.reach(beyond)
  assert.equal(e.ok,false)
  assert.deepEqual([...r.supported],['沿格移动'])
  assert.match(e.detail,/一格/)
})
test('navigation | both delayed attempts require choosing between two valid sides of the reference',()=>{
  for(const a of family('pilot')){
    const d=readLedger()
    const field='调换参照物'
    mark(d,a.id,'retry',undefined,true,1,[field])
    for(const [n,wait] of [3,12].entries()){
      for(let j=0;j<wait;j++)mark(d,'glyph-'+j,'own')
      const follow=n?prepare(d,{...opts,focus:''},201).find(c=>c.goal===a.goal):
        prepare(d,{...opts,focus:'pilot',goal:a.goal,spaced:true},200).at(-1)
      assert.ok(follow?.scheduled&&follow.goal===a.goal,a.id+' '+n)
      const inverse=follow.steps[0].legs.find(l=>l.role==='who')
      const dx=inverse.dest-inverse.start
      assert.ok(Math.abs(dx)===1?inverse.start%3===1:Math.floor(inverse.start/3)===1)
      mark(d,follow.id,'own',undefined,true,201)
    }
    assert.equal(d.goals[a.goal].delayed,1)
  }
})


test('convoy | unused buttons cannot give away an unseen product or quotient',()=>{
  for(const {id} of manifest)for(const hard of [false,true])for(const seed of [191,51,928,566534665,1171377917]){
    const c=makeCard(id,hard,seed),s=c.steps[0]
    const shown=s.cue.match(/\d+/g).map(Number)
    const buttons=s.picks.map(x=>+x.label).filter(Boolean)
    const extras=buttons.filter(n=>!shown.includes(n))
    assert.ok(extras.length&&shown.every(n=>buttons.includes(n)),id)
    for(const row of s.teams){
      const {value}=read(row,s.ask)
      assert.ok(!extras.includes(value),id)
    }
  }
})

test('convoy | a retry voyage still varies operations, row position and team when mistakes have accumulated',()=>{
  for(const initial of [2148616011,566534665,1171377917,2316508503])for(let mask=1;mask<16;mask++){
    let d=readLedger()
    const a=prepare(d,opts,initial)
    for(const [j,c] of a.entries())mark(d,c.id,mask&(1<<j)?'retry':'own',undefined,true,c.seed,['取数','选错鱼队'])
    d=readLedger(d)
    for(const seed of [2316508503,566534665,1171377917]){
      const q=prepare(d,opts,seed)
      assert.equal(q.length,4)
      const first=needs(d)[0]
      const due=Math.max(0,3+first.row.since-d.total)
      assert.ok(q.slice(0,due).every(c=>c.goal!==first.goal))
      assert.equal(q[due].goal,first.goal)
      assert.ok(q[due].scheduled)
      const teams=q.filter(c=>c.convoy)
      assert.equal(new Set(teams.map(c=>c.concept)).size,3)
      assert.equal(new Set(teams.map(c=>c.context)).size,2)
      assert.equal(new Set(teams.map(c=>details(c.id).orderRow)).size,2)
      const replay=readLedger(d)
      for(const [i,c] of q.entries()){
        mark(replay,c.id,'own',undefined,true,c.seed)
        if(i===due)assert.equal(replay.goals[first.goal].checks,1)
      }
    }
  }
})


test('convoy | two identical numeric sequences and team names can require multiplication or division',()=>{
  const trial=new Map()
  for(const a of manifest.filter(x=>x.compareOperands)){
    const first=makeCard(a.id,true,12).steps[0]
    const key=JSON.stringify([first.chosen,first.teams.map(t=>[t.side,t.fields.map(f=>+f.match(/\d+/)[0])])])
    if(!trial.has(key))trial.set(key,new Set())
    trial.get(key).add(first.exchange.op)
  }
  assert.ok(trial.size>=8)
  for(const x of trial.values())assert.deepEqual([...x].sort(),['×','÷'])
})
test('convoy | a one-digit sharing error cannot be discharged with a two-digit cue, even on delayed recall',()=>{
  for(const a of manifest.filter(x=>x.compareOperands)){
    const d=readLedger()
    mark(d,a.id,'retry',undefined,true,31,['选运算','选错鱼队'])
    assert.match(adviceFor(needs(d)[0]),/平分/)
    for(const [n,wait] of [3,12].entries()){
      for(let j=0;j<wait;j++)mark(d,'glyph-'+j,'own')
      const prev=details(d.goals[a.goal][n?'again':'anchor'])
      const check=n?prepare(d,{...opts,focus:''},119840).find(c=>c.scheduled):
        prepare(d,{...opts,goal:a.goal,spaced:true},119839).at(-1)
      assert.ok(check.scheduled&&check.compareOperands&&check.goal===a.goal,a.id)
      assert.notEqual(check.context,prev.context)
      assert.notEqual(check.reviewValue,prev.result)
      assert.notEqual(details(check.id).sample,prev.sample)
      mark(d,check.id,'own',undefined,true,check.seed)
    }
    assert.equal(d.goals[a.goal].delayed,1)
  }
})
test('convoy | diagnoses of the final fleet and the quantity survive a six-field record',()=>{
  const d=readLedger(),id='construct-289'
  const fields=['取数','选错鱼队','选运算','被除数','乘除计算','按题意编队']
  mark(d,id,'retry',undefined,true,31,fields)
  assert.deepEqual(new Set(readLedger(d).goals[details(id).goal].fields),new Set(fields))
})


test('convoy | a later fleet mistake cannot erase an unresolved operation on single-digit quantities',()=>{
  for(const a of manifest.filter(t=>t.compareOperands)){
    for(const b of manifest.filter(t=>t.goal===a.goal&&!t.compareOperands)){
      const d=readLedger()
      mark(d,a.id,'retry',undefined,true,31,['选运算'])
      mark(d,b.id,'retry',undefined,true,57,['按题意编队'])
      const restored=readLedger(d),row=restored.goals[a.goal]
      assert.equal(row.latest,b.id)
      assert.equal(row.since,2)
      assert.ok(row.fields.includes('选运算')&&row.fields.includes('按题意编队'))
      assert.equal(row.pairFrom,a.id)
      assert.equal(row.anchor,a.id)
      const other=manifest.find(q=>q.compareOperands&&transfer(row.anchor,q,row))
      assert.ok(other,a.id+' / '+b.id)
      assert.notEqual(other.sample,a.sample)
      assert.notEqual(other.result,a.result)
      assert.ok(!transfer(row.anchor,b,row))
    }
  }
})


test('convoy | the operation comparison and the last incorrectly chosen team can come from different orders',()=>{
  for(const a of manifest.filter(t=>t.compareOperands)){
    for(const b of manifest.filter(t=>t.goal===a.goal&&!t.compareOperands&&t.context!==a.context)){
      const d=readLedger()
      mark(d,a.id,'retry',undefined,true,31,['选运算'])
      mark(d,b.id,'retry',undefined,true,57,['取数','选错鱼队'])
      const row=readLedger(d).goals[a.goal]
      assert.equal(row.pairFrom,a.id)
      assert.equal(row.teamFrom,b.id)
      const match=manifest.filter(x=>x.compareOperands&&transfer(row.anchor,x,row))
      assert.ok(match.length)
      assert.ok(match.every(x=>x.context!==b.context&&x.result!==a.result&&x.sample!==a.sample))
    }
  }
})

