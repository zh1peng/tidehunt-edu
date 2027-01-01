import test from 'node:test'
import assert from 'node:assert/strict'
import {topics,fields,pathFor,subjectOf,tracks} from '../src/school/topics.js'
import {alphabet} from '../src/school/lexicon.js'
import {sizes,makeCard,prepare,reviewItems,validID} from '../src/school/program.js'
import {Run} from '../src/school/cards.js'
import {Ledger,STUDY,mark,totals,readLedger} from '../src/school/ledger.js'
import {SAVE} from '../src/catalog.js'

const total=Object.values(sizes).reduce((a,b)=>a+b,0)
const empty=()=>new Ledger().value
function* fixtures(rolls=[1],keys=topics){
  for(const k of keys)for(let i=0;i<sizes[k];i++)for(const hard of [true,false])for(const seed of rolls)
    yield makeCard(k+'-'+i,hard,seed)
}
const fakeDevice=()=>{
  const store=new Map()
  return {store,getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
}

test('study | catalogue, school term and separation',()=>{
  assert.equal(total,864)
  assert.equal(topics.length,28)
  assert.equal(alphabet.length,192)
  assert.equal(new Set(alphabet.map(x=>x.letter)).size,192)
  assert.equal(new Set(alphabet.map(x=>x.word)).size,192)
  assert.equal(new Set(alphabet.map(x=>x.chapter)).size,27)
  for(let i=1;i<=8;i++)assert.equal(alphabet.filter(x=>x.unit===i).length,24)
  for(const a of alphabet){
    assert.equal(a.word.length,a.reading.split(' ').length)
    assert.equal(a.reading.split(' ')[a.word.indexOf(a.letter)],a.py)
    assert.equal(a.py,a.py.normalize())
  }
  assert.ok(fields.sound[2].includes('一年级'))
  assert.ok(fields.tones[2].includes('一年级'))
  assert.notEqual(SAVE,'tidehunt.profile.1')
  assert.notEqual(STUDY,SAVE)
  assert.notEqual(STUDY,'tidehunt.profile.1')
  for(const key of ['','__proto__','x-3','sound-999','汉字','chart-01','glyph-00','words-192','chart--1',[],null,undefined,9]){
    assert.ok(!validID(key))
  }
})
test('study | starter voyage, related subject filters, 8 unit selectors, focused voyage',()=>{
  const data=empty()
  const trip={level:0,track:'mix',challenge:false}
  assert.deepEqual(prepare(data,trip,4321).map(c=>c.skill),['glyph','groups','words','times','root'])
  const seen=new Set()
  for(let level=0;level<6;level++)for(const track of Object.keys(tracks))for(const pass of [0,1]){
    const path=pathFor({level,track,pass})
    assert.equal(path.length,5)
    path.forEach((k,i)=>{
      if(track!=='mix')assert.equal(subjectOf(k),track)
      else{
        if(i>0)assert.notEqual(subjectOf(k),subjectOf(path[i-1]))
        seen.add(k)
      }
    })
  }
  assert.deepEqual([...seen].sort(),topics.slice().sort())
  for(const focus of topics){
    const track=subjectOf(focus)
    const list=prepare(data,{level:0,track,focus},2242)
    assert.equal(list.length,4)
    assert.equal(new Set(list.map(c=>c.id)).size,4)
    assert.ok(list.every(c=>c.skill===focus))
  }
  for(let unit=1;unit<=8;unit++)for(const focus of ['glyph','words']){
    const list=prepare(data,{level:0,unit,track:'cn',focus},5199)
    assert.ok(list.every(c=>alphabet[c.entry].unit===unit))
  }
})
test('study | every exercise can be finished without hints, either difficulty, multiple layouts',()=>{
  let n=0
  for(const c of fixtures([0,1,823,958228,0xfffffff0])){
    n++
    const r=new Run(c)
    let actions=0
    assert.ok(c.title&&c.solution&&c.focus)
    while(!r.done){
      const s=r.step
      assert.ok(s.ask&&s.help&&s.cue&&s.voice?.length,c.id)
      assert.ok(s.picks.length>=2)
      while(r.left.length){
        const ids=r.possible()
        assert.ok(ids.length&&ids.every(id=>r.usable(id)),c.id)
        const pick=ids.at(-1)
        const ev=r.reach(pick)
        assert.ok(ev?.ok)
        assert.ok(++actions<=25,c.id)
      }
      if(!r.done)assert.ok(r.next())
    }
    assert.equal(r.outcome,'own')
    assert.equal(r.possible().length,0)
    assert.equal(r.reach(0),null)
    if(c.skill==='glyph'||c.skill==='words')assert.equal(c.entry,c.variant)
  }
  assert.equal(n,total*10)
})
test('study | wrong turn keeps the partial response, retry versus assisted follow',()=>{
  for(const c of fixtures([259])){
    for(const hint of [false,true]){
      const r=new Run(c)
      assert.equal(r.outcome,null)
      let retry=false
      for(let i=0;i<24&&!r.done;i++){
        if(!r.left.length){r.next();continue}
        const s=r.step
        const bad=s.picks.find(p=>r.usable(p.id)&&!r.possible().includes(p.id))
        if(!retry&&bad&&!r.show){
          const prev=[...r.left],stored=[...r.taken]
          const wrong=r.reach(bad.id)
          assert.equal(wrong.ok,false)
          assert.ok(wrong.detail)
          assert.deepEqual(r.left,prev)
          assert.deepEqual(r.taken,stored)
          assert.equal(r.show,false)
          if(hint){
            r.reach(bad.id)
            assert.ok(r.show&&r.beacons().length&&r.guidance&&r.guideVoice.length)
          }
          retry=true
        }
        if(hint&&!r.show)r.hint()
        assert.ok(r.reach(r.beacons()[0]).ok)
      }
      assert.equal(r.outcome,hint?'guide':retry?'retry':'own',c.id)
    }
  }
})
test('study | no position shortcut for short school, conserve totals, stable encounters across layouts',()=>{
  for(let i=0;i<sizes.patch;i++){
    const seen=new Set()
    for(let k=1;k<20;k++){
      const step=makeCard('patch-'+i,false,k*655371).steps[0]
      const m=Math.min(...step.picks.map(p=>p.count))
      assert.equal(step.picks[step.required[0]].count,m)
      seen.add(step.required[0])
    }
    assert.ok(seen.size>1)
  }
  for(const c of fixtures([532,135,240],['related','groups','packs','share','patch'])){
    const s=c.steps.at(-1)
    const sum=s.units.reduce((a,b)=>a+b)
    if(c.skill==='related'){
      const a=c.steps[0]
      assert.notEqual(a.units[0],s.units[0])
      assert.equal(a.answer,sum)
      assert.equal(s.units.length,s.answer)
      assert.ok(s.answer>0&&s.answer<=9)
    }else if(c.skill==='share'||c.skill==='packs'){
      const a=c.steps[0]
      assert.equal(a.required.length*a.carry,sum)
      assert.equal(a.houses*a.per,sum)
      assert.equal(s.answer,a.groups?a.houses:a.per)
    }else assert.equal(sum,s.answer)
  }
  for(const c of fixtures([1],['chart','root','related','compass','words','poly','glyph'])){
    assert.equal(makeCard(c.id,c.hard,32514).solution,c.solution)
  }
})
test('study | every combination that fills one metre works and no intermediate step dead-ends',()=>{
  for(let i=8;i<=11;i++)for(const hard of [true,false]){
    const card=makeCard('length-'+i,hard,5)
    const s=card.steps[0]
    const queue=[[]],seen=new Set()
    let completed=0
    while(queue.length){
      const path=queue.pop(),r=new Run(card)
      let n=0
      for(const id of path){
        assert.ok(r.reach(id).ok)
        n+=s.picks[id].cm
      }
      assert.equal(r.centimetres,n)
      if(r.done){assert.equal(n,100);completed++;continue}
      if(seen.has(n))continue
      seen.add(n)
      assert.ok(n<100&&r.possible().length>0)
      for(const p of s.picks){
        if(n+p.cm<=100)queue.push([...path,p.id])
        else{
          assert.equal(r.reach(p.id).ok,false)
          assert.equal(r.centimetres,n)
        }
      }
    }
    assert.ok(completed>=2)
  }
})
test('study | practice spacing and manual review, no clock, no compulsory test',()=>{
  const data=empty()
  mark(data,'poly-1','retry')
  for(let i=0;i<3;i++){
    assert.deepEqual(reviewItems(data,{dueOnly:true}),[])
    mark(data,'chart-'+i,'own')
  }
  assert.deepEqual(reviewItems(data,{track:'cn',dueOnly:true}),['poly-1'])
  assert.deepEqual(reviewItems(data,{track:'math',dueOnly:true}),[])
  const first=prepare(data,{track:'cn',level:3},912)
  assert.equal(first.filter(c=>c.scheduled).length,1)
  assert.ok(first.some(c=>c.id==='poly-1'))
  for(const step of [7,12,20,28,28]){
    mark(data,'poly-1','own')
    assert.equal(data.items['poly-1'].due-data.total,step)
  }
  mark(data,'poly-1','guide')
  assert.equal(data.items['poly-1'].due-data.total,3)
  const immediate=prepare(data,{track:'mix',level:2,review:true},999)
  assert.equal(immediate.length,4);assert.ok(immediate.every(c=>c.returning&&!c.scheduled))
  assert.equal(prepare(data,{track:'cn',level:1,review:true},91).length,1)
  const single=prepare(data,{track:'cn',focus:'glyph',level:1,pick:'glyph-44'},942)
  assert.equal(single[0].id,'glyph-44')
})
test('study | privacy, cross-window merge on write, exact recall, reset and inaccessible storage',()=>{
  const store=fakeDevice()
  store.setItem('tidehunt.profile.1','untouched')
  store.setItem(SAVE,'separate')
  const one=new Ledger(store),two=new Ledger(store)
  for(const c of fixtures([923813,1],['chart','root','compass'])){
    one.visit(c,'retry')
    const row=two.reload().items[c.id]
    const exact=makeCard(c.id,row.challenge,row.seed)
    assert.deepEqual(exact.steps,c.steps)
    assert.equal(exact.solution,c.solution)
  }
  const previous=one.value.total
  two.visit(makeCard('words-49',false,8123),'own')
  one.visit(makeCard('glyph-49',false,8111),'guide')
  assert.equal(one.value.total,previous+2)
  assert.deepEqual(one.value.seen,[49])
  assert.deepEqual(totals(one.value).sum,{guide:1,retry:previous,own:1})
  one.finish({track:'cn',level:1,focus:'glyph'})
  assert.equal(one.value.maps,0)
  one.finish({track:'cn',level:1})
  assert.equal(one.value.maps,1)
  assert.equal(one.value.visits.cn[1],1)
  assert.equal(two.reload().level,2)
  assert.ok(one.local&&one.clear())
  assert.equal(store.getItem(SAVE),'separate')
  assert.equal(store.getItem('tidehunt.profile.1'),'untouched')
  assert.equal(store.getItem(STUDY),null)
  const denied=new Ledger({getItem(){throw Error('denied')}})
  assert.equal(denied.local,false)
  denied.visit(makeCard('glyph-8'),'own')
  assert.equal(denied.value.total,1)
  assert.deepEqual(readLedger({v:1,items:{'words-100000':{last:'own',own:42}}}).items,{})
  assert.equal(readLedger({v:1,track:'__proto__'}).track,'mix')
})


test('study | all 45 table sayings, 81 ordered pairs, ripple routes and 81 physical division groups',()=>{
  const mnemonics=new Set(),x=new Set(),divide=new Set(),ripple=new Set()
  const nums='零一二三四五六七八九'
  const spell=n=>n<10?nums[n]:(n<20?'':nums[Math.floor(n/10)])+'十'+(n%10?nums[n%10]:'')
  for(const a of fixtures([1929,98124],['facts','times','divide'])){
    const [m,n]=a.pair,p=m*n
    const saying=nums[Math.min(m,n)]+nums[Math.max(m,n)]+(p<10?'得':p===10?'一':'')+spell(p)
    assert.equal(a.saying,saying)
    assert.deepEqual(a.successVoice,[saying+'。'])
    mnemonics.add(saying)
    const s=a.steps[0]
    const key=m+'·'+n
    if(a.division){
      assert.equal(s.kind,'quota')
      assert.equal(s.pools,m);assert.equal(s.whole,p);assert.equal(s.answer,n)
      assert.equal(s.picks.filter(t=>t.count===n).length,1)
      for(const t of s.picks){
        assert.equal(+t.label,t.count);assert.ok(t.count>=1&&t.count<=9)
        if(t.count===n)assert.equal(t.id,s.required[0])
        else{
          const made=m*t.count,delta=Math.abs(p-made)
          assert.equal(t.why,m+' × '+t.count+' ＝ '+made+'，'+(made<p?'还差 ':'多了 ')+delta+' 条。')
        }
      }
      divide.add(key)
    }else{
      x.add(key)
      if(m>=2&&!a.hard){
        assert.equal(s.kind,'ripple')
        assert.equal(s.from,p-2*n);assert.equal(s.jump,n)
        assert.deepEqual(s.required.map(i=>+s.picks[i].label),[p-n,p])
        assert.ok(s.nextVoice[0].startsWith('再加'+nums[n]+'，'))
        ripple.add(key)
      }else{
        assert.equal(s.answer,p)
        assert.equal(s.required.map(i=>s.picks[i].label).join(''),String(p))
      }
    }
  }
  assert.equal(mnemonics.size,45);assert.equal(x.size,81);assert.equal(divide.size,81);assert.equal(ripple.size,72)
})
test('study | 12 unique reading lengths with direction and answer, every task has a spoken result',()=>{
  const seen=new Set()
  for(const c of fixtures([123],['measure'])){
    const s=c.steps[0]
    assert.match(s.cue,/向右游/);assert.match(s.voice[0],/向右游/)
    const r=new Run(c)
    assert.match(r.feedback(0),/向右/)
    seen.add([s.start,s.len].join(':'))
  }
  assert.equal(seen.size,12)
  for(const c of fixtures([123])){
    assert.ok(c.successVoice?.length,c.id)
    for(const text of c.successVoice){
      assert.ok(text&&typeof text==='string')
      assert.doesNotMatch(text,/undefined|NaN/,c.id)
    }
  }
})
test('study | visited areas, charm wear, removal and invalid worn states',()=>{
  const local=fakeDevice()
  const log=new Ledger(local)
  for(let level=0;level<6;level++){
    log.finish({track:'math',level,focus:'facts'})
    log.finish({track:'cn',level,review:true})
    assert.equal(log.value.charm,0)
    assert.equal(log.value.collection.length,level+1)
    assert.equal(log.value.maps,0)
  }
  log.write(d=>{d.charm=5})
  assert.equal(new Ledger(local).value.charm,5)
  log.write(d=>{d.charm=-1})
  log.finish({track:'cn',level:3})
  assert.equal(log.value.charm,-1)
  assert.equal(log.value.maps,1)
  assert.equal(log.value.collection.length,6)
  assert.equal(readLedger({v:1,collection:[5,6,null,-1],charm:4}).charm,-1)
  assert.deepEqual(readLedger({v:1,collection:[5,1,1,6,null,-1]}).collection,[1,5])
})
test('study | repeated mixed visits and individual subject still reach later unit shelves',()=>{
  for(const track of ['cn','mix']){
    const data=empty(),reached=new Set()
    for(let level=0;level<6;level++)for(let pass=0;pass<4;pass++){
      data.visits[track][level]=pass
      const planned=prepare(data,{level,track,challenge:false},435+pass)
      for(const c of planned)if(c.entry!=null)reached.add(alphabet[c.entry].unit)
    }
    assert.deepEqual([...reached].sort(),[1,2,3,4,5,6,7,8])
  }
})
test('study | 192 original word contexts cover each item exactly once',()=>{
  const unique=new Set()
  for(const a of alphabet){
    assert.equal(a.example.split(a.word).length,2)
    assert.ok(a.example.length<=18)
    assert.match(a.example,/^[一-鿿，]+[。？！]$/u)
    unique.add(a.example)
  }
  assert.equal(unique.size,192)
})


test('study | focused comparison sets expose inverse problems and all four Mandarin tones',()=>{
  for(const seed of [12,32,414841175,...Array.from({length:210},(_,i)=>i*83315)])for(const challenge of [true,false]){
    const d=empty()
    for(const focus of ['operation','facts','tones','poly']){
      const track=subjectOf(focus),opts={track,level:2,focus,challenge}
      const c=prepare(d,opts,seed)
      assert.equal(new Set(c.map(a=>a.id)).size,4)
      if(focus==='operation'){
        const groups=c.map(x=>x.steps[0].flow)
        assert.deepEqual(groups.map(x=>x.form).sort(),[0,0,1,2])
        assert.notEqual(groups[0].divide,groups[1].divide)
        assert.equal(groups[0].groups,groups[1].groups)
        assert.equal(groups[0].size,groups[1].size)
        c.forEach(x=>{
          const a=x.steps[0],s=a.flow
          if(s.form===1)assert.ok(a.retry.includes('求每群几条')&&a.retry.includes(s.groups))
          if(s.form===2)assert.ok(a.retry.includes('求能分几群')&&a.retry.includes(s.size))
        })
      }else if(focus==='facts'){
        assert.equal(c.filter(x=>x.division).length,2)
        assert.deepEqual(c[0].pair,c[1].pair)
      }else if(focus==='tones')assert.deepEqual(c.map(a=>a.steps[0].tone).sort(),[0,1,2,3])
      else{
        assert.equal(c[0].steps[0].mark,c[1].steps[0].mark)
        assert.notEqual(c[0].reading,c[1].reading)
      }
      for(const [i,x] of c.entries())mark(d,x.id,i===0?'retry':'own',x.entry,challenge,x.seed)
      const repeat=prepare(d,opts,seed)
      assert.equal(new Set(repeat.map(x=>x.id)).size,4)
      if(focus==='operation')assert.deepEqual(repeat.map(x=>x.steps[0].flow.form).sort(),[0,0,1,2])
    }
  }
})
test('study | counting by species and direction produces two visibly different partitions',()=>{
  for(const c of fixtures([4,8424],['resurvey'])){
    const [a,b,q]=c.steps
    assert.notDeepEqual(a.counts.slice().sort(),b.counts.slice().sort())
    for(const p of q.picks){
      if(q.compare)assert.ok(+p.label>=0&&+p.label<=a.picks.length)
      else assert.ok(+p.label>0)
    }
    assert.equal(q.picks.length,c.hard?3:2)
  }
})
