import test from 'node:test'
import assert from 'node:assert/strict'
import {Dive} from '../src/school/dive.js'
import {STEP} from '../src/hunt.js'
import {fieldHeight} from '../src/catalog.js'
import {Ledger} from '../src/school/ledger.js'
import {topics,tracks,homePort,subjectOf} from '../src/school/topics.js'
import {sizes} from '../src/school/program.js'
import {directions} from '../src/school/numbers.js'

function realSize(width,height){const h=fieldHeight(width,height);return [h*width/height,h]}
function dive(settings={},view=[1280,720],seed=440){
  const [width,height]=realSize(...view)
  const trip={level:0,challenge:true,track:'mix',...settings}
  const w=new Dive({trip,data:new Ledger().value,width,height,seed,skin:0})
  w.history=[]
  return w
}
function focused(key,view,seed,challenge=true){
  const focus=key.split('-')[0]
  return dive({focus,level:homePort(focus),track:subjectOf(focus),pick:key,challenge},view,seed)
}
function update(w,seconds=STEP,input={}){
  for(let i=0;i<Math.round(seconds/STEP);i++){
    w.step(STEP,input)
    if(w.events.length)w.history.push(...w.pop())
  }
}
function waitFor(w,accept,seconds=7){
  for(let i=0;i<Math.ceil(seconds/STEP);i++){
    if(accept())return
    update(w)
  }
  assert.fail(JSON.stringify({snapshot:w.snapshot(),x:w.player.x,y:w.player.y,target:w.target?.i}))
}
function intro(w){
  for(let n=0;n<14&&w.leg==='free';n++){
    const m=w.huntCount
    if(!w.wait)w.hint()
    waitFor(w,()=>w.huntCount>m||w.leg!=='free')
  }
  assert.ok(w.isLesson)
  assert.equal(w.run.misses,0)
}
function finish(w,{assist=false,switchAspect=false}={}){
  let n=0,last=0
  const hp=w.player.hp
  while(!w.done&&n<30000){
    if(w.allowSelect&&!w.target){
      if(!w.isLesson)w.hint()
      else if(assist)w.hint()
      else w.select(w.run.possible()[0])
    }
    const len=w.history.length
    update(w)
    if(switchAspect&&[83,530,830,1326].includes(n))w.resize(...realSize(...(n%2?[390,844]:[896,414])))
    if(w.history.length>len)last=n
    if(n-last>2410||!Number.isFinite(w.player.x))assert.fail(JSON.stringify(w.snapshot()))
    n++
  }
  assert.ok(w.done?.won,JSON.stringify(w.snapshot()))
  assert.ok(w.player.hp>=hp)
  assert.equal(w.tier,3)
  assert.equal(w.history.filter(e=>e.type==='end').length,1)
  assert.equal(w.history.filter(e=>e.type==='stopComplete').length,w.cards.length)
  assert.equal(w.turns.length,w.cards.length)
  assert.ok(w.meals>=2)
  assert.ok(w.turns.every(t=>t.outcome===(assist?'guide':'own')),JSON.stringify(w.turns))
  assert.ok(!w.history.some(e=>['damage','death','hurt','lose'].includes(e.type)))
}
const screens=[[1280,720],[390,844],[768,768],[568,320],[320,568]]
test('dive | 6 seas × 3 tracks × 2 levels × 5 aspect ratios, with no idle penalties',()=>{
  for(let i=0;i<6;i++)for(const track of Object.keys(tracks))for(const challenge of [false,true]){
    for(const view of screens){
      const w=dive({level:i,track,challenge},view,6384+i)
      finish(w)
    }
  }
})
test('dive | all focused skills, independent and full assistance, size changes',()=>{
  for(const focus of topics)for(const assist of [false,true])for(const view of screens.slice(0,3)){
    const w=focused(focus+'-'+(sizes[focus]-1),view,2481)
    finish(w,{assist,switchAspect:true})
  }
})
test('dive | 60 seconds idle in each skill, no contact, no forced answering, no accidental feedback',()=>{
  for(const key of topics){
    const w=focused(key+'-0',[390,844])
    update(w,2)
    assert.equal(w.meals,0)
    intro(w)
    const {id}=w.currentCard
    update(w,60)
    assert.equal(w.currentCard.id,id)
    assert.equal(w.completed,0)
    assert.equal(w.run.misses,0)
    assert.equal(w.run.taken.length,0)
    assert.equal(w.run.helped,false)
    assert.equal(w.history.filter(e=>e.type==='rethink').length,0)
  }
})
test('dive | no phantom ruler click during arrival or on a deliberate start confirmation',()=>{
  for(const view of screens)for(let i=0;i<sizes.measure;i++){
    const w=focused('measure-'+i,view,5)
    intro(w);update(w,5)
    const s=w.currentStep
    assert.equal(w.run.misses,0)
    assert.deepEqual(w.run.taken,[])
    assert.ok(w.select(s.start))
    update(w,1.7)
    assert.equal(w.run.misses,0)
    assert.equal(w.run.helped,false)
    w.select(s.end)
    waitFor(w,()=>w.run.part===1)
    assert.equal(w.run.misses,0)
    w.select(w.run.possible()[0])
    waitFor(w,()=>w.completed===1)
    assert.equal(w.turns[0].outcome,'own')
  }
})
test('dive | compass starts at the flag; a held direction is one move, never a second choice',()=>{
  for(let i=0;i<sizes.compass;i++){
    const w=focused('compass-'+i,screens[i%screens.length])
    intro(w)
    update(w,5)
    const f=w.snapshot().flag
    assert.ok(Math.hypot(w.player.x-f.x,w.player.y-f.y)<6)
    const req=w.currentStep.required
    for(let k=0;k<req.length;k++){
      const d=directions[req[k]]
      const start=w.run.taken.length
      update(w,1.31,{x:d.dx,y:d.dy})
      const steps=w.run.taken.length
      assert.equal(steps,start+1)
      assert.equal(w.run.misses,0)
      update(w,.035)
    }
    assert.equal(w.turns[0].outcome,'own')
  }
})
test('dive | tap-ahead word/phoneme/path/line/digits, solution requires contact not the tap',()=>{
  for(const key of ['words-4','words-187','sound-2','read-10','line-5','times-35','facts-88']){
    const w=focused(key,[390,844],403)
    intro(w)
    const previous=w.player.x
    const tap=()=>{for(const i of w.currentStep.required)assert.ok(w.select(i))}
    tap()
    assert.equal(w.completed,0)
    assert.equal(w.player.x,previous)
    if(w.currentCard.steps.length>1){
      waitFor(w,()=>w.run.part===1);tap()
    }
    waitFor(w,()=>w.completed===1,12)
    assert.equal(w.turns[0].outcome,'own')
  }
})
test('dive | shell queue will not exceed remaining capacity or discard deliveries',()=>{
  const w=focused('share-4',[320,568],5)
  intro(w)
  const quota=w.currentStep.per
  for(let i=0;i<6;i++)w.select(0)
  assert.equal(w.queued.length+1,quota)
  update(w,4)
  assert.equal(w.run.count(0),quota)
  assert.ok(!w.select(0))
  assert.ok(w.notice.includes('够'))
  assert.equal(w.run.misses,0)
  for(let i=1;i<4;i++){
    for(let n=0;n<quota;n++)assert.ok(w.select(i))
    waitFor(w,()=>w.run.count(i)===quota)
  }
  waitFor(w,()=>w.run.part===1)
  assert.equal(w.currentStep.answer,quota)
})
test('dive | wrong turn preserves earlier captures and V reads the original clue',()=>{
  const w=focused('read-10')
  intro(w)
  const s=w.currentStep
  w.select(s.required[0])
  waitFor(w,()=>w.run.taken.length===1)
  update(w,.31);w.select(s.required[2])
  waitFor(w,()=>w.run.misses===1)
  assert.deepEqual(w.run.taken,[s.required[0]])
  w.repeat()
  assert.deepEqual(w.pop().at(-1).parts,s.voice)
  update(w,.39);w.hint()
  assert.ok(w.notice.includes(s.picks[s.required[1]].label))
  w.repeat()
  assert.deepEqual(w.pop().at(-1).parts,s.voice)
  w.select(s.required[1]);w.select(s.required[2])
  waitFor(w,()=>w.completed===1)
  assert.equal(w.turns[0].outcome,'guide')
})


test('dive | line segments allow either endpoint first on every board and viewport',()=>{
  for(const view of screens)for(let i=0;i<sizes.line;i++)for(const reverse of [true,false]){
    const w=focused('line-'+i,view,403)
    intro(w)
    w.select(w.currentStep.required[0])
    waitFor(w,()=>w.run.part===1)
    const s=w.currentStep
    const [a,b]=reverse?[s.end,s.start]:[s.start,s.end]
    assert.ok(w.select(a))
    waitFor(w,()=>w.run.taken.length===1)
    assert.deepEqual(w.run.taken,[a])
    assert.deepEqual(w.run.possible(),[b])
    assert.ok(w.select(b))
    waitFor(w,()=>w.completed===1)
    assert.equal(w.turns[0].outcome,'own')
    assert.deepEqual(w.lastCue,['这段长'+['','','两','三','四'][s.len]+'厘米。'])
  }
})
test('dive | a late hint is valid even within the short wrong-contact animation',()=>{
  for(const key of ['glyph-7','line-5','times-9','classify-0','measure-5','words-129']){
    const w=focused(key,[390,844],912,false)
    intro(w)
    const r=w.run,s=w.currentStep
    const wrong=s.picks.find(p=>!r.possible().includes(p.id)&&p.id!==s.start)
    assert.ok(w.select(wrong.id))
    waitFor(w,()=>r.misses===1)
    assert.ok(w.delay>0)
    w.hint()
    assert.equal(r.show,true)
    assert.equal(r.helped,true)
    assert.equal(w.last,'guide')
    assert.ok(w.notice)
    w.hint()
    waitFor(w,()=>r.taken.length===1)
    assert.equal(r.misses,1)
    assert.equal(r.taken[0],s.required[0])
  }
})
test('dive | second station replay keeps progress, no jump straight to the product',()=>{
  for(const k of ['times-6','times-8','times-35','facts-86','facts-88']){
    const w=focused(k,[568,320],992,false)
    intro(w)
    const s=w.currentStep
    assert.equal(s.kind,'ripple')
    assert.ok(w.select(s.required[1]))
    waitFor(w,()=>w.run.misses===1)
    assert.equal(w.run.taken.length,0)
    assert.ok(w.select(s.required[0]))
    waitFor(w,()=>w.run.taken.length===1)
    w.repeat()
    assert.deepEqual(w.pop().at(-1).parts,s.nextVoice)
    assert.doesNotMatch(w.lastCue.join(''),/开始|两站/)
    assert.ok(w.lastCue[0].includes('再加'))
    w.hint();assert.ok(w.notice.includes('＝ '+s.answer))
    w.hint()
    waitFor(w,()=>w.completed===1)
    assert.equal(w.turns[0].outcome,'guide')
    assert.deepEqual(w.lastCue,[w.currentCard.saying+'。'])
  }
})


test('dive | the fish clears the last pearl instead of harvesting a hidden target',()=>{
  for(const view of screens)for(const level of [2,3])for(const side of [0,1]){
    const w=dive({level},view,2763)
    w.completed=w.total
    w.bigCatch()
    const p=w.player,t=w.sites[side]
    p.x=t.x;p.y=t.y
    update(w,3.46)
    assert.equal(w.gathered,0)
    assert.ok(w.sites.length===2&&w.sites.every(a=>!a.gone))
    for(const a of w.sites){
      const dx=Math.abs(p.x-a.x),dy=Math.abs(p.y-a.y)
      assert.ok(dx>(p.len*.41+a.hazard.size*.26)||dy>p.len*.22+a.hazard.size*.29,view+' '+level+' '+dx+' '+dy)
    }
  }
})

test('dive | reclassifying keeps the same inhabitants instead of awarding two meals for each',()=>{
  for(const view of screens)for(let j=0;j<sizes.resurvey;j++)for(const hard of [true,false]){
    const w=focused('resurvey-'+j,view,28314,hard)
    intro(w)
    const fish=w.sites.map(t=>t.prey)
    const before=w.meals
    for(let part=0;part<2;part++){
      const s=w.currentStep,r=w.run
      assert.equal(r.part,part)
      assert.equal(s.kind,'census')
      assert.ok(w.sites.every((t,i)=>t.prey===fish[i]&&t.prey.dir===s.picks[i].heading&&t.prey.key===s.picks[i].key))
      const goals=s.picks.filter(p=>p[s.groupBy]===s.topic).map(p=>p.id)
      assert.deepEqual(s.required,goals)
      for(const target of goals.reverse()){
        waitFor(w,()=>w.allowSelect)
        assert.ok(w.select(target))
        waitFor(w,()=>r.taken.includes(target))
        assert.equal(w.meals,before)
      }
      waitFor(w,()=>r.part===part+1)
    }
    const q=w.currentStep,[m,d]=q.rows
    assert.equal(w.run.misses,0)
    for(const row of [m,d]){
      assert.equal(row.groups.reduce((a,b)=>a+b),fish.length)
      assert.deepEqual(row.types.map(q=>q.length),row.groups)
      assert.deepEqual(row.types.flat().map(x=>x.index).sort(),fish.map((_,i)=>i))
    }
    const n=fish.filter(f=>f.dir===1).length
    assert.equal(q.answer,hard?Math.abs(fish.length-n*2):fish.length)
    assert.ok(w.select(q.picks.find(x=>x.label===String(q.answer)).id))
    waitFor(w,()=>w.completed===1)
    assert.equal(w.turns[0].outcome,'own')
  }
})


test('dive | multiplicative currents join or split the original individuals, independent of retries and resize',()=>{
  for(let j=0;j<24;j++)for(const view of screens)for(const challenge of [true,false]){
    const w=focused('operation-'+j,view,412231,challenge)
    intro(w)
    const s=w.currentStep,school=w.tide.flock.slice()
    const {groups,size,divide,form}=s.flow
    const n=size*groups
    const meals=w.meals
    assert.equal(school.length,n)
    assert.equal(new Set(school).size,n)
    assert.equal(w.tide.frame.before.nets.length,divide?1:groups)
    assert.equal(w.tide.frame.after.nets.length,divide?groups:1)
    function unique(check){
      const ids=new Set()
      const points=check==='before'?w.tide.frame.before:w.tide.frame.after
      for(const p of points.points){
        assert.ok(p.x>=p.length/2&&p.x<=w.width-p.length/2)
        assert.ok(p.y>w.height*.262&&p.y<w.height*.482)
        ids.add(p.x+'-'+p.y)
      }
      assert.equal(ids.size,n)
    }
    unique('before')
    const sign=divide?'÷':'×'
    assert.equal(s.picks[s.required[0]].label,sign)
    w.select(s.picks.find(p=>p.label!==sign).id)
    waitFor(w,()=>w.run.misses)
    assert.equal(w.tide.fraction,0)
    waitFor(w,()=>w.allowSelect)
    w.select(s.picks.find(p=>p.label===sign).id)
    waitFor(w,()=>w.last==='through')
    update(w,.56)
    assert.ok(w.tide.fraction>.3&&w.tide.fraction<.65)
    w.resize(...realSize(...(view[0]>view[1]?[390,844]:[1280,720])))
    assert.ok(w.tide.flock.every((f,i)=>f===school[i]))
    waitFor(w,()=>w.run.part===1)
    assert.equal(w.tide.fraction,1)
    assert.equal(w.meals,meals)
    assert.ok(w.tide.flock.every((f,i)=>f===school[i]&&!f.gone))
    assert.equal(w.fish.filter(f=>f.drifter).length,n)
    unique('after')
    const q=w.currentStep,expected=[n,size,groups][form]
    assert.equal(q.answer,expected)
    assert.equal(q.required.map(i=>q.picks[i].label).join(''),String(expected))
    assert.equal(q.expr,form===0?groups+' × '+size:n+' ÷ '+(form===1?groups:size))
    for(const idx of q.required){
      waitFor(w,()=>w.allowSelect)
      const count=w.run.taken.length
      w.select(idx)
      waitFor(w,()=>w.run.taken.length>count)
    }
    assert.equal(w.turns[0].outcome,'retry')
    waitFor(w,()=>w.last!=='win')
    assert.ok(!school.some(f=>w.fish.includes(f)))
  }
})


test('dive | each reciprocal route, wrong turn, second question, help and replay switch references',()=>{
  for(const view of screens)for(let i=0;i<sizes.returning;i++){
    const w=focused('returning-'+i,view,4572,false)
    intro(w)
    const st=w.run.step
    const a=i%4,b=(a+2)%4
    const {home,place}=st.reverse
    assert.deepEqual(w.lastCue,[place+'在'+home+'的'+directions[a].name+'边。','去找'+place+'。'])
    w.select(a)
    waitFor(w,()=>w.run.taken.length===1)
    assert.equal(w.instruction,home+'在'+place+'的哪边？')
    assert.deepEqual(w.lastCue,['现在换个位置。',home+'在'+place+'的哪边？'])
    assert.deepEqual(w.run.possible(),[b])
    w.repeat()
    update(w,.35)
    assert.deepEqual(w.history.filter(e=>e.type==='narrate').at(-1).parts,w.lastCue)
    w.select((b+1)%4)
    waitFor(w,()=>w.last==='try')
    assert.deepEqual(w.run.taken,[a])
    assert.deepEqual(w.history.filter(e=>e.type==='narrate').at(-1).parts,['再听一遍。',...w.lastCue])
    assert.equal(w.run.misses,1)
    update(w,.48);w.hint()
    assert.deepEqual(w.run.beacons(),[b])
    assert.deepEqual(w.run.guideVoice,['向'+directions[b].name+'。'])
    w.select(b);waitFor(w,()=>w.last==='win')
    assert.equal(w.summaryLine,home+'在'+place+'的'+directions[b].name+'边')
    assert.equal(w.turns[0].outcome,'guide')
    assert.equal(w.run.misses,1)
  }
})

test('dive | orientation changes preserve the fish position within the compass',()=>{
  for(const key of ['returning-0','returning-1','returning-2','returning-3','compass-2']){
    const w=focused(key,[390,844])
    intro(w)
    w.select(w.run.possible()[0]);waitFor(w,()=>w.run.taken.length===1)
    update(w,1.2)
    for(const v of [...screens,[2048,768],[375,896]]){
      w.resize(...realSize(...v))
      assert.ok(Math.hypot(w.flag.x-w.player.x,w.flag.y-w.player.y)<16)
      assert.ok(Number.isFinite(w.player.mouth.x))
      assert.equal(w.run.misses,0)
      update(w,.4)
    }
  }
})

test('dive | all 12 pearling taps stay assigned on desktop, mobile, and on rotation',()=>{
  for(const id of ['share-6','share-7','packs-6','packs-7'])for(const view of screens)for(const interval of [0,.067,.335]){
    const w=focused(id,view,82359)
    intro(w)
    const {houses,groups,per,carry,total}=w.currentStep
    const course=Array.from({length:groups?houses:total},(_,i)=>i%houses)
    const invariant=()=>{
      const s=w.snapshot()
      const given=s.sites.reduce((n,p)=>n+p.pearls,0)
      assert.equal(s.inTransit+s.unassigned+given,total)
      assert.ok(s.unassigned>=0)
      for(let i=0;i<houses;i++)assert.ok(w.availableAt(i)>=0)
    }
    for(const [i,j] of course.entries()){
      assert.ok(w.select(j),id+' item '+i)
      invariant()
      assert.equal(w.snapshot().unassigned,total-(i+1)*carry)
      if(i===6&&interval===.067)w.resize(...realSize(568,320))
      update(w,interval)
    }
    assert.equal(w.snapshot().unassigned,0)
    assert.equal(w.select(0),false)
    w.hint()
    assert.ok(!w.run.helped)
    const t0=w.clock
    for(let j=0;j<430&&!w.wait;j++){update(w,.112);invariant()}
    assert.ok(w.wait,'must automatically deliver every assigned pearl')
    assert.ok(w.clock-t0<30)
    assert.deepEqual(w.run.taken,course)
    for(let i=0;i<houses;i++)assert.equal(w.run.count(i)*carry,per)
    assert.equal(w.run.misses,0)
  }
})
test('dive | a queued second final target never replaces the first, and one-left replay follows the count',()=>{
  for(const level of [1,2,3,4])for(const view of screens)for(const two of [true,false]){
    const w=dive({level},view,734)
    w.bigCatch()
    const initial=w.lastCue[0]
    assert.ok(w.select(1));assert.ok(!w.select(1))
    if(two){assert.ok(w.select(0));assert.ok(!w.select(0))}
    waitFor(w,()=>w.gathered===1,12)
    assert.equal(w.sites[1].gone,true)
    assert.equal(w.sites[0].gone,false)
    assert.equal(w.instruction,w.lastCue[0])
    assert.notEqual(w.instruction,initial)
    assert.match(w.instruction,/一/)
    assert.match(w.title,/1 \/ 2/)
    if(!two){w.repeat();assert.ok(w.select(0))}
    waitFor(w,()=>w.gathered===2,12)
    assert.deepEqual(w.pending,[])
    assert.match(w.title,/2 \/ 2/)
    assert.equal(w.lastCue.length,0)
    waitFor(w,()=>w.done)
    assert.equal(w.done.won,true)
  }
})

test('dive | a miss on an independent fish does not cancel later taps',()=>{
  for(const id of ['classify-0','root-3','groups-9','resurvey-6','resurvey-11']){
    for(const view of [[568,320],[320,568],[1280,720]]){
      const w=focused(id,view,13955,true)
      intro(w)
      const s=w.currentStep
      const wrong=s.picks.find(p=>!s.required.includes(p.id)).id
      assert.ok(w.independentTargets)
      w.select(wrong)
      const next=s.required.slice().reverse()
      for(const n of next)assert.ok(w.select(n))
      assert.deepEqual(w.pending,[wrong,...next])
      waitFor(w,()=>w.run.misses>0,10)
      assert.deepEqual(w.pending,next)
      waitFor(w,()=>w.wait,21)
      assert.deepEqual(w.run.taken,next)
      assert.equal(w.run.misses,1)
      assert.equal(w.run.helped,false)
    }
  }
})
