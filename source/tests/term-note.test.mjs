import assert from 'node:assert/strict'
import test from 'node:test'
import {Run} from '../src/school/cards.js'
import {makeCard,prepare} from '../src/school/program.js'
import {readLedger,mark} from '../src/school/ledger.js'
import {details,family,transfer} from '../src/school/term/profile.js'
import {noteCount,postGoals} from '../src/school/term/note.js'
import {repair} from '../src/school/term/note-feedback.js'
import {paper} from '../src/school/term/stationery.js'

function *all(){
 for(const hard of [true,false])for(let v=0;v<noteCount;v++)yield makeCard('note-'+v,hard,9123+v)
}
const dateDay=x=>Number(x.match(/月(\d+)日/)[1])
const dayNumber=x=>{
 const [month,day]=x.match(/\d+/g).map(Number)
 const d=new Date(Date.UTC(2026,month-1,day))
 assert.equal(d.getUTCDate(),day)
 return +d/86400000
}
const words=(s,path=s.required)=>path.map(i=>s.picks[i].label)
const by=(s,name)=>s.picks.findIndex(p=>p.label===name)
function solve(r){
 while(r.left.length){
   const i=r.possible()[0]
   assert.ok(i>=0)
   assert.ok(r.reach(i).ok)
 }
}
function at(c,n){
 const r=new Run(c)
 while(r.part<n){solve(r);assert.ok(r.next())}
 return r
}
function tryAll(r,path){
 let reply
 for(const i of path){
   reply=r.reach(i)
   assert.ok(reply)
 }
 return reply
}
test('correspondence | the author, addressee and each kind of amended plan are independent of date order on both levels',()=>{
 const variety=new Map(),events=new Set()
 for(const c of all()){
   const o=c.mail,[a,b,d,e]=c.steps
   assert.deepEqual(c.steps.map(s=>s.mail),['roles','body','time','format'])
   assert.notEqual(o.from,o.to)
   assert.ok(a.cue.includes(o.from)&&a.cue.includes(o.to))
   assert.equal(postGoals[o.change],c.focus)
   assert.deepEqual(words(a),[o.to,o.from])
   assert.ok(b.cue.includes(o.item)&&b.cue.includes(o.where)&&b.cue.includes(o.when))
   if(o.change){
     assert.ok(b.cue.includes(o.old))
     assert.ok(by(b,o.old)>=0)
     assert.ok(!o.body.includes(o.old))
     events.add([c.hard,o.change,b.cue.indexOf(o.old)<b.cue.indexOf(o.requested[o.change-1])].join())
   }
   assert.ok(d.cue.includes(o.sentAt)&&d.cue.includes(o.otherDate+o.otherPeriod))
   assert.notEqual(o.period,o.otherPeriod)
   assert.ok(by(d,o.otherDate)>=0&&by(d,o.otherPeriod)>=0)
   if(o.calendar==='start'){
      assert.equal(dayNumber(o.otherDate)+1,dayNumber(o.date))
      assert.ok(d.cue.includes('就开始准备'))
   }else assert.ok(d.cue.includes(o.appointment))
   assert.equal(o.clockLines.join(''),d.cue)
   assert.equal(o.clockLines.find(t=>t.includes(o.sentAt)),'这张留言条是'+o.date+o.period+'写的。')
   assert.equal(d.voice.length,3)
   assert.equal(dayNumber(o.date)+(o.pattern==='same'?0:1),dayNumber(o.appointment))
   assert.ok(o.appointment.endsWith(({明早:'上午',明晚:'晚上',今天下午:'下午',今晚:'晚上'})[o.when]))
   if(o.pattern==='cross')assert.equal(dateDay(o.appointment),1)
   if(o.pattern==='same'){
     assert.ok(['上午','中午'].includes(o.period))
     assert.ok(['今天下午','今晚'].includes(o.when))
   }
   assert.ok(!o.clockLines.some((line,j)=>line.includes('写')!==d.voice[j].includes('写')))
   assert.ok(!d.voice.some(line=>line.includes('三零日')||line.includes('三一日')||line.includes('一零月')))
   assert.deepEqual(words(d),[o.date,o.period])
   const days=d.picks.map(p=>p.label).filter(x=>x.includes('月')).map(dayNumber)
   assert.equal(days.length,3)
   const id=[c.hard,o.change,o.back].join()
   if(!variety.has(id))variety.set(id,new Set())
   variety.get(id).add(Math.min(...days)===dayNumber(o.date))
   assert.deepEqual(words(e),['留言条',o.to,'正文',o.from,o.date])
   assert.equal(e.picks[by(e,o.date)].period,o.period)
   assert.deepEqual(o.rows,['留言条',o.to+'：',o.when+'，请带上'+o.item+'，到'+o.where+'和我见面。',o.from,o.sentAt])
   assert.equal(c.solution.split('\n')[2],'　　'+o.body)
   assert.equal(paper(o).match(/data-line=/g).length,5)
 }
 assert.equal(variety.size,16)
 for(const [id,dates] of variety)assert.equal(dates.size,2,id)
 assert.equal(events.size,9)
})
test('correspondence | all six collection orders keep the same meaning, draft words and reward',()=>{
 for(const c of all()){
   const s=c.steps[1]
   assert.equal(new Set(s.recipes.map(p=>p.join())).size,6)
   for(const path of s.recipes){
     const r=at(c,1)
     assert.deepEqual(words(s,path).sort(),[...c.mail.requested].sort())
     assert.ok(tryAll(r,path).complete)
     assert.ok(r.next());solve(r);assert.ok(r.next());solve(r)
     assert.equal(r.outcome,'own')
     assert.deepEqual(r.expressions[3],words(r.step))
     assert.equal(r.next(),false)
   }
 }
})
test('correspondence | wrong, duplicated and out-of-order fragments retain only correct content once, with a reversible repair',()=>{
 for(const c of all()){
   const s=c.steps[1]
   const [a,b,f]=s.required,other=s.picks.find(p=>!s.required.includes(p.id)).id
   const r=at(c,1)
   assert.ok(r.reach(b).ok)
   assert.equal(r.usable(b),false)
   assert.equal(r.reach(b),null)
   assert.equal(r.misses,0)
   assert.equal(r.undo(),true)
   assert.equal(r.usable(b),true)
   const same=s.required[s.picks[other].category]
   const another=s.required.find(i=>i!==same)
   assert.equal(tryAll(r,[same,other,another]).detail,repair.double)
   assert.deepEqual(r.taken,[same,another]);assert.equal(r.undo(),false)
   assert.equal(r.outcome,null)
   assert.equal(r.usable(same),false)
   assert.equal(r.usable(another),false)
   solve(r)
   assert.equal(r.misses,1)
   if(c.mail.change){
      const pos=c.mail.change-1
      const q=at(c,1),path=[...s.required]
      path[pos]=by(s,c.mail.old)
      assert.equal(tryAll(q,path.reverse()).detail,repair.changed)
      assert.ok(q.supported.has('改约线索'))
      assert.ok(q.supported.has(['约定时间','见面地点','携带物品'][pos]))
      assert.deepEqual(q.retryVoice(path[2]),[repair.changed])
      assert.equal(q.kept.length,2);assert.ok(q.reach(s.required[pos]).complete)
   }
 }
})
test('correspondence | time and period mistakes are recorded separately and must both change on delayed practice',()=>{
 for(const c of all()){
    const r=at(c,2),s=r.step,o=c.mail
    const wrongTime=s.picks.find(p=>!p.label.includes('月')&&p.label!==o.period)
    const wrongDate=by(s,o.tomorrow)
    const swapped=at(c,2)
    assert.equal(tryAll(swapped,[...s.required].reverse()).detail,repair.flipped)
    assert.deepEqual([...swapped.supported],['写条时间'])
    const partial=at(c,2)
    assert.equal(tryAll(partial,[s.required[1],wrongDate]).detail,repair.flipped)
    assert.deepEqual([...partial.supported],['写条时间','写条日期'])
    assert.equal(tryAll(r,[wrongDate,wrongTime.id]).detail,repair[o.calendar]||repair.date)
    assert.deepEqual([...r.supported].sort(),['写条日期','写条时段'].sort())
    assert.equal(tryAll(r,[s.required[0],wrongTime.id]).detail,repair.period)
    assert.deepEqual(r.taken,[s.required[0]])
    assert.ok(r.reach(s.required[1]).complete)
    assert.ok(r.next());solve(r);assert.equal(r.outcome,'retry')
    const d=readLedger(null)
    mark(d,c.id,r.outcome,c.entry,c.hard,c.seed,[...r.supported])
    const data=readLedger(JSON.parse(JSON.stringify(d)))
    const row=data.goals[c.goal]
    assert.deepEqual(row.fields.sort(),['写条日期','写条时段'].sort())
    const opts={track:'cn',term:true,challenge:c.hard,spaced:true,goal:c.goal,focus:'note'}
    const next=prepare(data,opts,0).at(-1)
    assert.ok(next.scheduled&&next.goal===c.goal,c.id)
    assert.ok(transfer(c.id,details(next.id),row))
    assert.notEqual(next.mail.calendar,'same')
    assert.equal(o.calendar==='start',next.mail.calendar==='start')
    for(const field of ['date','period','to','from'])assert.notEqual(o[field],next.mail[field],field+' '+c.id)
 }
})
test('correspondence | preserve address and body while trying the signature again, with optional guidance after three submissions',()=>{
 for(const c of all()){
   const r=at(c,3),[a,b,f,d,e]=r.step.required
   assert.equal(tryAll(r,[a,b,f,e,d]).detail,repair.sign)
   assert.equal(r.kept.length,3)
   assert.equal(r.undo(),false)
   assert.equal(tryAll(r,[e,d]).detail,repair.sign)
   assert.equal(r.show,false)
   assert.equal(tryAll(r,[e,d]).detail,repair.sign)
   assert.equal(r.show,true)
   assert.equal(r.outcome,null)
   solve(r)
   assert.equal(r.outcome,'guide')
   assert.equal(r.misses,3)
   assert.equal(r.undo(),false)
 }
})


test('correspondence | a deliberately varied, age-appropriate set never reduces to one calendar shortcut',()=>{
 const items=family('note')
 const fields=['写条日期','写条时段','约定时间','见面地点','携带物品']
 for(const t of items){
   const next=items.filter(v=>transfer(t.id,v,{fields}))
   assert.ok(next.length>=2,t.id)
   for(const x of next){
     assert.notEqual(x.calendar,'same')
     assert.equal(x.calendar==='start',t.calendar==='start')
     assert.ok(x.postal.every((w,i)=>w!==t.postal[i]))
   }
 }
 for(const hard of [true,false])for(const style of ['next','start','same','cross']){
   const set=[...all()].filter(c=>c.hard===hard&&c.mail.calendar===style)
   const expected={start:96,cross:24,same:24,next:48}[style]
   assert.equal(set.length,expected)
   assert.equal(set.filter(c=>c.mail.clockLines[0].includes('写')).length,expected/2)
   for(const change of [0,1,2,3])assert.equal(set.filter(c=>c.mail.change===change).length,expected/4)
 }
})


test('correspondence | the two time clues on the same original story are contrasts, never a transfer check',()=>{
 for(let i=0;i<96;i++){
    const a=details('note-'+i),b=details('note-'+(i+96))
    assert.equal(a.sample,b.sample);assert.notEqual(a.goal,b.goal)
    assert.notEqual(a.calendar==='start',b.calendar==='start')
    assert.equal(transfer(a.id,b),false);assert.equal(transfer(b.id,a),false)
    assert.deepEqual(a.postal.slice(0,3),b.postal.slice(0,3))
    assert.deepEqual(a.postal.slice(4),b.postal.slice(4))
 }
})


test('correspondence | later preparation and earlier appointment errors remain distinct in a reloaded family log',()=>{
 for(let i=0;i<96;i++){
    let d=readLedger(null)
    const a=details('note-'+i),b=details('note-'+(i+96))
    const put=(id,labels)=>mark(d,id,'retry',undefined,true,4521,labels)
    put(a.id,['写条时段','写条日期']);put(b.id,['写条日期'])
    d=readLedger(JSON.parse(JSON.stringify(d)))
    assert.equal(d.goals[a.goal].anchor,a.id)
    assert.equal(d.goals[b.goal].anchor,b.id)
    for(const t of [a,b]){
       const gap=prepare(d,{track:'cn',term:true,challenge:true,spaced:true,goal:t.goal,focus:'note'},i)
       const q=gap.at(-1)
       assert.ok(q.scheduled)
       assert.equal(q.goal,t.goal)
       assert.notEqual(q.mail.base,i)
       assert.equal(q.mail.calendar==='start',t.calendar==='start')
       assert.notEqual(q.mail.calendar,'same')
       assert.notEqual(q.mail.date,t.postal[2])
    }
 }
})
test('correspondence | new topic practice always mixes both chronologies and covers the four reading objectives',()=>{
 for(let seed=1;seed<=48;seed++){
    for(const challenge of [false,true]){
      const selection=prepare(readLedger(null),{track:'cn',term:true,challenge,focus:'note'},seed)
      assert.equal(selection.length,4)
      assert.equal(new Set(selection.map(q=>q.concept)).size,4)
      assert.equal(selection.filter(t=>t.mail.calendar==='start').length,2)
      assert.equal(new Set(selection.map(q=>q.mail.calendar)).size,3)
    }
 }
})


import {targetStep} from '../src/school/term/drill.js'
import {adviceFor} from '../src/school/term/coach.js'
test('mail | primary feedback on the debrief and in parent coaching agrees even with several mistakes',()=>{
 const goals=[
   ['写条日期',/4 月 30 日/],['写条时段',/上午留言/],['写条时间',/纸片/],
   ['称呼',/玩偶/],['署名',/玩偶/],['称呼和署名',/玩偶/],['改约线索',/旧安排/],
   ['见面地点',/地点/],['约定时间',/见面时间/],['携带物品',/带的那一样/],['留言条格式',/标题/]
 ]
 const anchor='note-36'
 assert.equal(details(anchor).calendar,'cross')
 for(let i=0;i<goals.length;i++)for(const flip of [false,true]){
    const fields=goals.slice(i).map(p=>p[0])
    if(flip)fields.reverse()
    const row={anchor,fields}
    assert.equal(targetStep(row),goals[i][0])
    assert.match(adviceFor({row,skill:'note'}),goals[i][1])
 }
 for(const [label,re] of [['start',/准备/],['same',/日期相同/],['next',/日历/],['cross',/5 月 1 日/]]){
    const item=family('note').find(item=>item.calendar===label)
    const row={anchor:item.id,fields:['称呼和署名','改约线索','写条日期','留言条格式']}
    assert.equal(targetStep(row),'写条日期')
    assert.match(adviceFor({row,skill:'note'}),re)
 }
})

