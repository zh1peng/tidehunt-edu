import test from 'node:test'
import assert from 'node:assert/strict'
import {STEP} from '../src/hunt.js'
import {fieldHeight} from '../src/catalog.js'
import {Dive} from '../src/school/dive.js'
import {readLedger} from '../src/school/ledger.js'
import {homePort,subjectOf} from '../src/school/topics.js'
import {endSizes} from '../src/school/term/catalogue.js'

const standard=[[320,568],[568,320],[390,844],[1024,768],[1280,720]]
function ocean([x,y]){
  const h=fieldHeight(x,y)
  return [h*x/y,h]
}
function begin(id,screen,hard=true,seed=6286){
  const [width,height]=ocean(screen),focus=id.split('-')[0]
  const trip={level:homePort(focus),challenge:hard,track:subjectOf(focus),term:true,focus,pick:id}
  const w=new Dive({trip,width,height,data:readLedger(),seed,skin:0})
  w.harvest=[]
  return w
}
function tick(w){
  w.step(STEP)
  if(w.events.length)w.harvest.push(...w.pop())
}
function until(w,done,limit=15){
  for(let i=0;i<limit/STEP;i++){
    if(done())return
    tick(w)
  }
  assert.fail('physics timed out '+JSON.stringify(w.snapshot()))
}
function start(w){
  until(w,()=>{
    if(w.leg!=='free')return true
    if(w.allowSelect&&!w.target)w.hint()
  },26)
  assert.equal(w.leg,'task')
}
function end(w,own){
  until(w,()=>{
    if(w.done)return true
    if(w.allowSelect&&!w.target)w.hint()
  },42)
  assert.ok(w.done.won)
  assert.equal(w.turns.length,1)
  assert.equal(w.turns[0].outcome,own?'own':'guide')
  assert.equal(w.tier,3)
  assert.equal(w.harvest.filter(e=>e.type==='stopComplete').length,1)
  assert.equal(w.harvest.filter(e=>e.type==='end').length,1)
  assert.ok(!w.harvest.some(e=>['damage','death','hurt','lose'].includes(e.type)))
}
function solve(w,assist,reverse){
  const original=w.cards[0]
  let stage=0
  while(w.isLesson&&stage++<7){
    const seq=w.sequence
    const s=w.currentStep
    if(!assist){
      const path=reverse&&s.recipes?s.recipes.at(-1):s.required
      if(s.kind==='compass'||s.pilot){
        for(const i of path){
          const prev=w.run.left.length
          assert.ok(w.select(i))
          until(w,()=>w.run.left.length<prev)
          if(w.run.left.length)until(w,()=>w.allowSelect)
        }
      }else{
        for(const i of path)assert.equal(w.select(i),true,original.id+' failed to buffer '+i)
        assert.deepEqual(w.pending,path)
      }
    }
    until(w,()=>{
      if(w.wait)return true
      if(assist&&w.allowSelect&&!w.target)w.hint()
    },28)
    assert.deepEqual(w.run.left,[],original.id)
    const exp=w.run.expressions[w.run.part]
    if(s.recipes){
      assert.ok(exp)
      assert.ok(s.recipes.some(r=>r.every((i,j)=>s.picks[i].label===exp[j])))
    }
    until(w,()=>w.sequence!==seq)
    if(s.kind==='formula'&&w.currentStep?.useExpression!=null)
      assert.equal(w.currentStep.cue,exp.join(' ')+' ＝ ？')
  }
  assert.equal(w.leg,'gift')
  end(w,!assist)
}

test('term sea | full task and treasure in five viewport shapes with queued taps and assistance',()=>{
 for(const [skill,n] of Object.entries(endSizes))for(const screen of standard){
   for(const assisted of [false,true]){
     const id=skill+'-'+(assisted?n-1:Math.floor(n/2))
     const w=begin(id,screen)
     start(w);solve(w,assisted,true)
   }
 }
})
test('term sea | every kind of operation, including a repeated number, can be queued, edited and entered by hand',()=>{
 for(const id of ['construct-0','pieces-4','pieces-22','choice-33','split-19','recover-187','polycase-1','wordfit-22'])for(const screen of standard){
   const w=begin(id,screen)
   start(w)
   const s=w.currentStep,a=s.required
   for(const opt of a)assert.ok(w.select(opt))
   assert.equal(w.pending.length,a.length)
   assert.ok(!w.select(a[0]))
   for(let i=a.length-1;i>=0;i--){assert.ok(w.undo());assert.equal(w.pending.length,i)}
   assert.equal(w.undo(),false)
   assert.ok(w.select(a[0]))
   until(w,()=>w.run.taken.length===1)
   assert.ok(w.undo())
   assert.deepEqual(w.run.taken,[])
   assert.equal(w.run.misses,0)
   for(let i=0;i<130;i++)tick(w)
   if(s.kind==='formula'){
     assert.equal(w.select(a[1]),false)
     assert.equal(w.run.misses,0)
     assert.equal(w.run.helped,false)
     assert.equal(w.target,null)
     assert.ok(w.select(a[0]));assert.equal(w.select(a[0]),false);w.undo()
   }
   solve(w,false,false)
 }
})
test('term sea | wrong sequence, early guided rescue, rotation and second rescue never deadlock a journey',()=>{
 for(const id of ['construct-11','pieces-12','recover-184','wordfit-42','polycase-0','soundcase-30','units-2','choice-81','split-7']){
   const w=begin(id,standard[0])
   start(w)
   const r=w.run,s=w.currentStep
   const bad=s.picks.find(x=>!r.possible().includes(x.id)&&x.role!=='op')?.id
   if(bad==null)continue
   for(const i of [bad,...s.required.slice(1)])assert.ok(w.select(i))
   until(w,()=>r.misses===1)
   assert.deepEqual(r.taken,[])
   assert.equal(r.outcome,null)
   assert.equal(w.turns.length,0)
   if(r.left.length===1){
     assert.ok(r.kept.length);w.hint();solve(w,true);continue
   }
   until(w,()=>w.allowSelect)
   w.select(bad)
   until(w,()=>r.taken.length===1)
   assert.deepEqual(r.possible(),[])
   w.hint();assert.equal(r.taken.length,0)
   assert.ok(r.show)
   w.resize(...ocean(standard[1]))
   until(w,()=>w.allowSelect)
   w.select(bad)
   until(w,()=>r.taken.length===1)
   until(w,()=>w.allowSelect)
   w.hint();assert.ok(w.target);assert.ok(r.possible().length)
   solve(w,true)
 }
})
test('term sea | projected returns are solvable from every compass branch',()=>{
 for(let i=0;i<96;i++){
   const w=begin('atlas-'+i,standard[i%standard.length])
   start(w)
   solve(w,false,true)
 }
})


test('term sea | replay after help includes both the question and the method without advancing the fish',()=>{
  for(const id of ['neighbours-13','register-10','spans-25','turnabout-42']){
    const w=begin(id,[390,844])
    start(w)
    assert.deepEqual(w.repeatLines,w.currentStep.voice)
    w.hint()
    const parts=w.repeatLines
    assert.ok(w.currentStep.voice.every(t=>parts.includes(t)))
    assert.ok(w.run.guideVoice.every(t=>parts.includes(t)))
    w.repeat()
    assert.equal(w.target,null)
    assert.equal(w.run.misses,0)
    assert.equal(w.run.helped,true)
    assert.equal(w.completed,0)
    const spoken=w.pop().filter(e=>e.type==='narrate').at(-1)
    assert.deepEqual(spoken.parts,parts)
  }
})


test('story characters escort the swimmer, stay across a mistake, leave when the next board opens',()=>{
  for(const screen of standard){
    const w=begin('polycase-59',screen)
    start(w)
    for(const i of w.run.step.required)assert.ok(w.select(i))
    until(w,()=>w.run?.step.echo&&w.allowSelect)
    const [first,last]=w.run.step.required,wrong=w.sites.find(t=>![first,last].includes(t.i)).i
    const guide=w.sites[last].prey
    assert.ok(w.select(last))
    until(w,()=>w.run.taken.includes(last)&&w.allowSelect)
    assert.equal(w.snapshot().escorts,1)
    assert.ok(!guide.gone&&guide.escort&&w.fish.includes(guide))
    const x=guide.x,y=guide.y
    assert.ok(w.select(wrong))
    until(w,()=>w.run.misses===1&&w.allowSelect)
    assert.equal(w.snapshot().escorts,1)
    assert.ok(Math.hypot(x-guide.x,y-guide.y)>5)
    assert.ok(w.select(first))
    until(w,()=>w.run.done)
    assert.equal(w.snapshot().escorts,2)
    until(w,()=>!w.isLesson)
    assert.ok(!w.fish.includes(guide))
  }
})


test('rope repair | direct endpoint, counting by hand, changing the preview and explicit confirmation',()=>{
 for(const id of ['spans-33','spans-32','spans-39','spans-30'])for(const screen of standard){
  for(const preview of [false,true]){
   const w=begin(id,screen)
   start(w)
   while(!w.currentStep?.repair){
     const seq=w.sequence
     for(const digit of w.currentStep.required)assert.ok(w.select(digit))
     until(w,()=>seq!==w.sequence)
   }
   const s=w.currentStep
   until(w,()=>w.allowSelect&&!w.returningToFlag)
   if(preview){
     assert.equal(w.select(s.start),true)
     assert.equal(w.tapeMark,s.start)
     const opposite=s.start+(s.west?1:-1)
     if(opposite>=0&&opposite<=s.max){
       assert.ok(w.select(opposite))
       assert.ok(!w.target)
       assert.equal(w.run.misses,0)
     }
     assert.ok(w.undo())
     assert.equal(w.tapeMark,null)
     assert.ok(w.select(s.start))
     for(let i=1;i<=s.len;i++){
       const a=s.start+i*(s.west?-1:1)
       assert.ok(w.select(a))
       for(let j=0;j<Math.round(.8/STEP);j++)tick(w)
       assert.equal(w.tapeMark,a)
       assert.equal(w.run.misses,0)
       assert.equal(w.run.helped,false)
       assert.equal(w.run.done,false)
       assert.ok(!w.target)
     }
   }
   assert.ok(w.select(s.end))
   assert.equal(w.tapeMark,null)
   assert.equal(w.target?.i,s.end)
   until(w,()=>w.completed===1)
   assert.equal(w.turns[0].outcome,'own')
  }
 }
})
test('echo | a harmless trip to the wrong fish must not erase an escort or ask for two more',()=>{
 for(const id of ['polycase-2','polycase-42']){
   const w=begin(id,[390,844])
   start(w)
   for(const pick of w.currentStep.required)assert.ok(w.select(pick))
   until(w,()=>w.currentStep.echo)
   const s=w.currentStep
   const [one,two]=s.required
   assert.ok(w.select(two))
   until(w,()=>w.run.taken.length===1&&w.allowSelect)
   assert.ok(w.repeatLines.includes(s.voice[1]))
   assert.ok(!w.repeatLines.includes(s.voice.at(-1)))
   const wrong=s.picks.find(p=>!s.required.includes(p.id))
   assert.ok(w.select(wrong.id))
   until(w,()=>w.last==='try'&&w.allowSelect)
   assert.deepEqual(w.run.left,[one])
   assert.ok(w.notice.includes('还差一条'))
   assert.deepEqual(w.repeatLines,s.nextVoice)
   assert.deepEqual(w.run.guideVoice,[s.picks[one].label+'。'])
   assert.ok(w.select(one))
   until(w,()=>w.completed===1)
   assert.equal(w.turns[0].outcome,'retry')
 }
})

