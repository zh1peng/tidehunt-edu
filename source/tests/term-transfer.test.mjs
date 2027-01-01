import test from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../src/school/cards.js'
import {makeCard} from '../src/school/program.js'
import {feedbackFor} from '../src/school/term/response.js'
import {endSizes} from '../src/school/term/catalogue.js'
import {details} from '../src/school/term/profile.js'
import {readLedger,mark} from '../src/school/ledger.js'
import {reflection,reflectionVoice} from '../src/school/term/views.js'

const complete=r=>{while(r.left.length)assert.ok(r.reach(r.possible()[0]).ok)}
function* casesFor(key,seed=509){
  for(const hard of [false,true])for(let i=0;i<endSizes[key];i++)yield makeCard(key+'-'+i,hard,seed)
}
const bits=(s,route=s.required)=>route.map(i=>s.picks[i].label)

test('two lengths | the endpoints, zero difference and the new origin really determine the game',()=>{
  const seen=new Set()
  for(const c of casesFor('spans')){
    const [[l,r],[a,b]]=c.bars
    assert.ok(l!==a&&l>0&&a>0&&r<=12&&b<=12&&r>l&&b>a)
    const diff=Math.abs(r-l-b+a)
    const [compare,move]=c.steps.slice(-2)
    if(c.hard){
      assert.deepEqual(bits(c.steps[0]).map(Number),[r-l,b-a])
      assert.ok(c.steps[0].paired)
    }else assert.deepEqual(c.steps.slice(0,2).map(p=>p.answer),[r-l,b-a])
    assert.equal(details(c.id).result,diff||r-l)
    assert.equal(compare.answer,diff)
    assert.equal(move.answer,move.start+(diff||r-l)*(move.west?-1:1))
    assert.equal(move.len,Math.abs(move.required[0]-move.start))
    assert.ok(move.start>0&&move.start<move.max&&move.start!==move.end)
    assert.notEqual(move.start,move.end)
    if(!diff)seen.add('equal')
    if(r>b&&r-l<b-a)seen.add('offset')
    if(b>r&&b-a<r-l)seen.add('reverse')
    if(move.west)seen.add('west')
    else seen.add('east')
    const run=new Run(c)
    while(!run.done){complete(run);run.next()}
    assert.equal(run.outcome,'own')
  }
  assert.equal(seen.size,5)
})
test('two lengths | retain the correct rope only after a whole response',()=>{
  for(const c of casesFor('spans')){
    if(!c.hard)continue
    for(const index of [0,1]){
      const r=new Run(c),a=r.step.required
      const wrong=a.slice()
      wrong[index]=(wrong[index]+1)%10
      assert.equal(r.reach(wrong[0]).complete,false)
      assert.equal(r.slips,0)
      const ev=r.reach(wrong[1])
      assert.ok(!ev.ok)
      assert.match(ev.detail,c.bars[index][0]===1?/右端刻度还要减去左端刻度/:/数间隔/)
      assert.equal(r.kept[1-index],a[1-index])
      assert.equal(r.left.length,1)
      assert.ok(r.reach(a[index]).complete)
      assert.deepEqual(r.taken,a)
      assert.ok(r.supported.has(index?'量下绳':'量上绳'))
    }
  }
})
test('two divisions | referring to the original stock a second time prompts a look at the chosen team',()=>{
  for(const c of casesFor('split')){
    if(!c.hard)continue
    const [amount,teams,k]=c.values
    const r=new Run(c)
    for(let i=0;i<3;i++){complete(r);r.next()}
    const raw=r.step
    const pick=x=>raw.picks.findIndex(p=>p.label===String(x))
    const bad=[pick(amount),pick('÷'),pick(k)]
    const {text,field}=feedbackFor(raw,bad)
    assert.equal(field,'取一队的数量')
    assert.match(text,/这一队/)
    assert.doesNotMatch(text,/先放总数/)
    const attempt=bad.map(i=>r.reach(i)).at(-1)
    assert.equal(attempt.detail,text)
    assert.ok(r.supported.has(field))
    assert.equal(r.retryVoice()[0],text)
    complete(r)
    assert.deepEqual(r.expressions[3],[String(amount/teams),'÷',String(k)])
  }
})
test('nested census | a wrong heading gives a species observation, not the answer or an arrow',()=>{
  for(const c of casesFor('within')){
    const r=new Run(c)
    complete(r);r.next()
    const s=r.step
    const wrong=s.picks.find(p=>p.key===s.sample&&p.heading!==s.topic)
    const alien=s.picks.find(p=>p.key!==s.sample)
    assert.deepEqual(r.retryVoice(alien.id),s.retryVoice)
    const info=r.reach(wrong.id)
    assert.equal(info.detail,s.observe)
    assert.ok(s.observe.length>8)
    assert.ok(!s.observe.includes(s.topic===1?'右':'左'))
    assert.deepEqual(r.retryVoice(wrong.id),[s.observe])
    if(s.sample==='butterfly')assert.match(s.observe,/圆斑/)
  }
})
test('same-voyage debrief | ready after 3 intervening tasks, including the third-to-sixth landing',()=>{
  const d=readLedger()
  const id='polycase-40',goal=details(id).goal
  mark(d,id,'retry',undefined,true,9)
  const w={completed:6,turns:[{outcome:'retry',status:'pending',id,goal}]}
  for(let i=0;i<3;i++){
    assert.match(reflection(w,d),/过几题/)
    mark(d,'glyph-'+i,'own')
  }
  assert.match(reflection(w,d),/现在可以/)
  assert.match(reflectionVoice(w,d)[1],/现在可以/)
  assert.doesNotMatch(reflection(w,d),/过几题/)
})


test('lamp plans | two prices for exactly the same number of lamps, including ties and either cheaper plan',()=>{
  const set=new Set(),visited=new Set()
  for(const c of casesFor('lanterns')){
    const [{n},second]=c.plans
    assert.equal(second.n,n)
    assert.equal(c.steps.length,c.hard?5:4)
    const [source,pack,alone]=c.steps
    const blue=c.plans[0],gold=c.plans[1],group=c.plans.find(p=>p.lamps>1)
    assert.ok(group)
    const key=[c.hard,n,blue.lamps,gold.lamps,blue.price,gold.price].join(':')
    assert.ok(!visited.has(key),key)
    visited.add(key)
    for(const p of c.plans){
      assert.equal(p.lamps*p.fish,n)
      assert.equal(p.price*p.fish,p.cost)
      assert.ok(p.price<=9&&p.fish<=9)
    }
    assert.equal(source.picks.filter(t=>t.count*group.lamps===n).length,1)
    assert.equal(source.picks[source.required[0]].count,group.fish)
    assert.equal(pack.answer,group.cost)
    assert.equal(alone.answer,n*alone.lampChart.price)
    const decision=blue.cost===gold.cost?2:blue.cost<gold.cost?0:1
    const lamp=c.steps.at(-1)
    assert.equal(lamp.lightCount,n)
    assert.equal(lamp.picks[lamp.required[0]].type,decision)
    assert.equal(details(c.id).result,Math.abs(blue.cost-gold.cost)||blue.cost)
    if(c.hard)assert.equal(c.steps[3].answer,Math.abs(blue.cost-gold.cost))
    set.add([c.concept,c.context,decision].join('-'))
  }
  assert.equal(set.size,2*2*3)
})
test('family feedback | every dictionary step and matrix direction is recoverable from the record',async()=>{
  const {adviceFor,questionFor,answerFor}=await import('../src/school/term/coach.js')
  for(const c of casesFor('register')){
    const {letter,rad,page,strokes}=c.entryRef
    const key=answerFor(c)
    assert.ok(questionFor(c).includes(letter))
    for(const part of [rad,c.steps[1].radCount+' 画',strokes+' 画',page+' 页',c.solution])assert.ok(key.includes(part),key)
  }
  for(const c of casesFor('neighbours')){
    const {horizontal,holes:[,[x,y]]}=c.steps[0].matrix
    const note=adviceFor({row:{anchor:c.id,fields:[]},skill:c.skill})
    const direction=horizontal?y>1?'右':'左':x>1?'下':'上'
    assert.ok(questionFor(c).includes(direction+'面'))
    assert.ok(note.includes(horizontal?'左、右':'上、下'))
    assert.ok(answerFor(c).includes(c.why))
  }
})
test('reading | genuine alternative contexts, including repeated words and reference before a distractor',()=>{
  const seq=new Set(),where=new Set()
  for(const c of casesFor('wordfit')){
    const s=c.steps[0]
    const names=bits(s)
    const flat=names.reduce((t,n)=>t.replace('□',n),s.cue)
    assert.ok(!flat.includes('□'))
    assert.equal(flat,c.solution)
    assert.ok(new Set(s.picks.map(x=>x.label)).size>=4)
    if(c.concept===12)assert.ok(!s.picks.find(x=>x.label==='带'))
    seq.add(s.slots+'/'+new Set(names).size)
  }
  assert.deepEqual([...seq].sort(),['2/1','2/2','3/2'])
  for(const c of casesFor('passage')){
    if(c.steps.length<2)continue
    const [,s]=c.steps
    const candidates=s.picks.map(x=>s.cue.indexOf(x.label)).filter(n=>n>=0)
    assert.ok(candidates.length>=2)
    const i=s.cue.indexOf(s.picks[s.required[0]].label)
    assert.ok(i>=0)
    where.add(i===Math.max(...candidates)?'last':'earlier')
  }
  assert.equal(where.size,2)
})
test('supplementary voyage | warm-up, hard revisit, delayed recall and a new sea even after switching modes',async()=>{
  const {Ledger}=await import('../src/school/ledger.js')
  const {coast}=await import('../src/school/term/planner.js')
  const {prepare}=await import('../src/school/program.js')
  const {firstGap,needs}=await import('../src/school/term/profile.js')
  const a=details('missing-14')
  const d=readLedger()
  mark(d,a.id,'retry',null,true,11)
  const prefs={term:true,challenge:true,focus:a.skill,track:'math',goal:a.goal}
  for(let i=0;i<6;i++){
    const [b]=prepare(d,prefs,90+i)
    mark(d,b.id,'own',null,true,b.seed)
    assert.equal(d.goals[a.goal].since,d.total)
    assert.equal(needs(d,'math',true).length,0)
  }
  const check=prepare(d,{...prefs,spaced:true},73612)
  assert.equal(check.length,1+firstGap)
  for(const warm of check.slice(0,firstGap)){
    assert.ok(warm.bridge)
    assert.notEqual(warm.skill,a.skill)
    assert.equal(warm.track,'math')
    mark(d,warm.id,'own',null,true,warm.seed)
  }
  const card=check.at(-1)
  assert.equal(card.goal,a.goal)
  assert.ok(card.scheduled)
  assert.notEqual(details(card.id).result,a.result)
  mark(d,card.id,'own',null,true,card.seed)
  assert.equal(d.goals[a.goal].checks,1)
  const memo=new Map()
  const ledger=new Ledger({getItem:k=>memo.get(k),setItem:(k,v)=>memo.set(k,v)})
  let last=-1
  for(let i=0;i<24;i++){
    const track=['cn','math','mix'][i%3],focus=i%4?'broken':''
    const sample=coast(ledger.value,track,focus)
    assert.notEqual(sample,last)
    ledger.finish({term:true,track,level:sample,focus})
    ledger.reload()
    assert.equal(ledger.value.collection.length,Math.min(6,i+1))
    assert.equal(ledger.value.lastSea,sample)
    if(i%6===5)assert.equal(new Set(ledger.value.termSeas).size,1)
    last=sample
  }
  assert.equal(ledger.value.maps,0)
})


test('turnabout | all three word problems have distinct answers and the second question really changes the operation or operands',()=>{
  for(const c of casesFor('turnabout')){
    const [x,y,z]=c.values
    const [ask,calc,build,finish]=c.steps
    assert.equal(ask.cue,build.cue)
    assert.notEqual(c.first,c.second)
    assert.ok(ask.byFormula)
    assert.equal(bits(ask).join('')+'？',calc.ask)
    assert.ok(ask.ask.includes(c.options[c.first].expression))
    assert.equal(build.ask,c.options[c.second].ask)
    const correct=c.bag?[x/z,y/z,Math.abs(x-y)]:[x*y,x*z,y+z]
    assert.equal(new Set(correct).size,3)
    assert.equal(calc.answer,correct[c.first])
    assert.equal(finish.answer,correct[c.second])
    assert.deepEqual(c.options.map(q=>q.value),correct)
    assert.ok(correct.every(x=>Number.isInteger(x)&&x>0&&x<=81))
    const expr=c.options[c.second]
    for(const path of build.recipes){
      const [a,sign,b]=bits(build,path)
      assert.equal(sign,expr.op)
      assert.deepEqual([+a,+b].sort(),[expr.x,expr.y].sort())
      if(sign==='－'||sign==='÷')assert.equal(+a,expr.x)
    }
    assert.equal(ask.picks.find(x=>x.type===c.first).id,ask.required[0])
  }
})
test('word meaning | five same-tone non-album foils get a meaning clue regardless of layout',()=>{
  for(const [family,letter] of [[7,'胡'],[12,'未'],[15,'壮'],[16,'林'],[18,'史']]){
    for(let v=0;v<4;v++){
      let tested=false
      for(let seed=0;seed<250&&!tested;seed++){
        const c=makeCard('soundcase-'+(family*4+v),true,seed)
        const run=new Run(c),s=run.step,foil=s.picks.find(p=>p.label===letter)
        if(!foil)continue
        tested=true
        run.reach(foil.id)
        const ev=run.reach(s.required[1])
        assert.equal(ev.ok,false)
        assert.equal(run.retryVoice()[1],s.meanings[0])
        assert.match(ev.detail,/第 1 空/)
        assert.doesNotMatch(ev.detail,/要读|再听/)
      }
      assert.ok(tested)
    }
  }
})


test('rechecks | the error cannot disappear on a different operation, a non-tie or the same first calculation',async()=>{
  const {family,transfer,firstGap}=await import('../src/school/term/profile.js')
  const {prepare}=await import('../src/school/program.js')
  const regress=[
    ['turnabout-8','turnabout-35',1,'选运算'],['turnabout-2','turnabout-29',1,'换问列式'],
    ['spans-13','spans-23',1,'向左量一段'],['split-4','split-28',2,'第一步计算'],
    ['neighbours-2','neighbours-12',16,'同行规律'],['balance-2','balance-11',2,'比大小'],
    ['lanterns-8','lanterns-21',4,'一鱼多灯的总数'],['atlas-1','atlas-9',20,'相对方向']
  ]
  for(const [source,foil,seed,issue] of regress){
    assert.equal(transfer(source,details(foil)),false,source+' → '+foil)
    const d=readLedger(),{goal,skill}=details(source)
    mark(d,source,'retry',undefined,true,9,[issue])
    const journey=prepare(d,{track:'math',level:0,term:true,focus:skill,goal,spaced:true,challenge:true},seed)
    assert.equal(journey.length,firstGap+1)
    const fresh=journey.at(-1)
    assert.ok(transfer(source,details(fresh.id)),source+' ⇢ '+fresh.id)
    for(const card of journey.slice(0,-1))mark(d,card.id,'own',undefined,true,18)
    const before=JSON.parse(JSON.stringify(d))
    mark(before,foil,'own',undefined,true,19)
    assert.equal(before.goals[goal].anchor,source)
    assert.equal(before.goals[goal].checks,0)
    mark(d,fresh.id,'own',undefined,true,20)
    assert.equal(d.goals[goal].checks,1)
    assert.equal(d.goals[goal].anchor,undefined)
    assert.equal(d.goals[goal].again,fresh.id)
  }
  for(const k of ['turnabout','split','neighbours','balance','atlas','lanterns','spans']){
    const all=family(k),cards=all.map(t=>makeCard(t.id,true,7))
    for(const a of all){
      const c=cards[a.v],candidates=all.filter(b=>transfer(a.id,b))
      assert.ok(new Set(candidates.map(b=>b.sample)).size>=2,a.id)
      for(const b of candidates){
        const d=cards[b.v]
        if(k==='turnabout')for(const key of ['first','second']){
          assert.equal(c.options[c[key]].op,d.options[d[key]].op)
          assert.notEqual(c.options[c[key]].value,d.options[d[key]].value)
        }
        if(k==='split')for(const n of [1,4])assert.notEqual(c.steps[n].answer,d.steps[n].answer)
        if(k==='atlas')assert.notDeepEqual(c.steps[0].required,d.steps[0].required)
        if(k==='balance')assert.equal(bits(c.steps[0])[0]==='＝',bits(d.steps[0])[0]==='＝')
        if(k==='neighbours'){
          assert.deepEqual(c.steps[0].matrix.holes,d.steps[0].matrix.holes)
          for(const n of [0,1])assert.notEqual(c.steps[n].answer,d.steps[n].answer)
        }
        if(k==='lanterns'){
          assert.equal(c.decision===2,d.decision===2)
          for(const n of [0,1,2])assert.notEqual(c.steps[n].answer,d.steps[n].answer)
          if(c.decision!==2){assert.notEqual(c.decision,d.decision);assert.notEqual(c.answer,d.answer)}
        }
        if(k==='spans'){
          assert.equal(c.answer===0,d.answer===0)
          const x=c.steps.at(-1),y=d.steps.at(-1)
          assert.equal(x.west,y.west)
          assert.notEqual(x.end,y.end)
          for(let n=0;n<2;n++)assert.notEqual(c.bars[n][1]-c.bars[n][0],d.bars[n][1]-d.bars[n][0])
          if(c.answer)assert.notEqual(c.answer,d.answer)
        }
      }
    }
  }
})


test('the same choice of numbers, wording or colour cannot signal the operation or answer',()=>{
  for(const seed of [4,19,187]){
    const pools=new Map(),words=new Map()
    const blue=[0,0],gold=[0,0]
    for(const c of casesFor('construct',seed)){
      if(!c.hard)continue
      const s=c.steps[0],tokens=s.picks.map(p=>+p.label).filter(n=>n>0).sort((a,b)=>a-b).join('/')
      if(!pools.has(tokens))pools.set(tokens,[0,0,0])
      pools.get(tokens)[c.concept]++
    }
    const classic=[...pools].filter(([s])=>s.split('/').length===3)
    const convoy=[...pools].filter(([s])=>s.split('/').length===5)
    assert.equal(classic.length,28)
    assert.equal(classic.length+convoy.length,pools.size)
    for(const [tokens,bins] of classic)assert.deepEqual(bins,[2,2,2],tokens)
    // Each unseen convoy result has been removed from the numeric tray.
    // Both division meanings still have identical operands, and small
    // orders also admit multiplication on the same numeric tray.
    for(const [tokens,[total,per,groups]] of convoy){
      assert.equal(per,groups,tokens)
      assert.equal((total+per+groups)%4,0)
    }
    assert.ok(convoy.filter(([tokens,[total,per]])=>total&&per).length>=2)
    for(let i=0;i<3;i++)assert.equal(convoy.reduce((N,[,cols])=>N+cols[i],0),160)
    for(const c of casesFor('choice',seed)){
      if(!c.hard)continue
      const s=c.steps[0],op=bits(s)[1]
      if(!words.has(op))words.set(op,[0,0])
      words.get(op)[Number(s.cue.includes('每'))]++
    }
    assert.deepEqual(words.get('＋'),[24,24])
    assert.deepEqual(words.get('×'),[24,24])
    for(const c of casesFor('turnabout',seed)){
      if(!c.hard)continue
      const [x,y,z]=c.values
      const k=+c.bag
      if(c.bag?x>y:y>z)blue[k]++
      else gold[k]++
    }
    assert.deepEqual(blue,[36,36])
    assert.deepEqual(gold,[36,36])
  }
})
test('swapping intent reverses the destination without giving it away in the directions',()=>{
  for(let i=0;i<32;i+=2){
    const [a,b]=[i,i+1].map(n=>makeCard('signal-'+n,true,4872))
    assert.deepEqual(a.parts,b.parts)
    assert.equal(a.steps[1].ask,b.steps[1].ask)
    assert.deepEqual(a.steps[1].voice.slice(-1),b.steps[1].voice.slice(-1))
    assert.notDeepEqual(bits(a.steps[1]),bits(b.steps[1]))
  }
})

