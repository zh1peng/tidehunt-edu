import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCard} from '../src/school/program.js'
import {Run} from '../src/school/cards.js'
import {family,details,transfer} from '../src/school/term/profile.js'
import {playBeats,newShow,showFrame,nextProp,theatreSlot} from '../src/school/term/show.js'

// Reading keys fixed by a separate reviewer from the stories as shown,
// not derived from the product's coded assignments. Left in prop order,
// right in stage order. See reviews/curriculum/18小剧场独立核算.mjs.
const keys=[
  '蓝红葵/鼓灯旗','葵蓝蝶/灯鼓旗','蓝蝶红/灯旗鼓','葵蝶红/旗灯鼓','葵红蝶/旗鼓灯','蝶蓝葵/鼓旗灯',
  '蓝蝶葵/球铃旗','红蓝葵/铃旗球','红葵蝶/旗球铃','蓝红蝶/铃球旗','蝶蓝红/旗铃球','蓝葵蝶/球旗铃',
  '葵蝶红/旗灯鼓','红蝶蓝/旗鼓灯','红蝶葵/灯鼓旗','葵红蓝/鼓旗灯','蓝葵红/灯旗鼓','蓝蝶红/鼓灯旗',
  '红蓝蝶/球旗铃','葵蓝蝶/旗球铃','葵蓝红/铃球旗','红葵蝶/球铃旗','蓝红葵/铃旗球','蝶蓝葵/旗铃球',
  '蝶葵蓝/灯旗鼓','红葵蓝/鼓旗灯','红蓝蝶/旗鼓灯','蝶红葵/灯鼓旗','葵蓝蝶/鼓灯旗','红蓝葵/旗灯鼓',
  '蝶蓝葵/旗球铃','葵蝶红/球铃旗','蝶红蓝/球旗铃','葵红蓝/旗铃球','葵红蝶/铃球旗','蓝红蝶/铃旗球'
]
const names={蓝:'蓝鱼',红:'小红鱼',葵:'海葵鱼',蝶:'金蝶鱼'}
const verbs={灯:'点灯',鼓:'敲鼓',旗:'举旗',球:'拍球',铃:'摇铃'}
const orderings=['012','021','102','120','201','210'].map(s=>[...s].map(Number))
const labels=(s,path=s.required)=>path.map(i=>s.picks[i].label)
function scenario(v,hard,seed=79){
  const c=makeCard('theatre-'+v,hard,seed)
  const [roles,script]=keys[v].split('/')
  const all=script.includes('鼓')?'灯旗鼓':'铃球旗'
  const actor=p=>names[roles[all.indexOf(p)]]
  const lines=[...script].map(p=>actor(p)+verbs[p]+'。')
  return {c,actor,script,lines}
}

test('theatre / 36 stories and their guided adaptations all match the independent readings',()=>{
  assert.equal(keys.length,family('theatre').length)
  for(const hard of [true,false])for(const v of keys.keys()){
    const {c,actor,script,lines}=scenario(v,hard)
    const [s,t]=c.steps
    assert.equal(new Set(s.pack).size,3)
    assert.deepEqual(labels(s),s.pack.map(actor))
    assert.deepEqual(labels(t),[...script].map(actor))
    assert.deepEqual(t.castLines,lines)
    assert.deepEqual(c.successVoice,lines)
    assert.equal(c.solution,lines.join('').replaceAll('。','，').slice(0,-1)+'。')
    assert.deepEqual(s.picks.map(x=>x.label),t.picks.map(x=>x.label))
    const arrangements=new Set(Array.from({length:72},(_,i)=>scenario(v,hard,i*16091).c.steps[0].required.join('')))
    assert.equal(arrangements.size,6)
    assert.equal(new Set(s.picks.map(x=>x.art)).size,3)
  }
})
test('theatre / all orders are played to completion before feedback, including a retained middle actor',()=>{
  for(const hard of [true,false])for(const v of keys.keys()){
    const {c}=scenario(v,hard)
    for(const part of [0,1])for(const command of orderings){
      const r=new Run(c)
      if(part){r.step.required.forEach(i=>r.reach(i));assert.ok(r.next())}
      const w={run:r,pending:[]}
      const s=r.step,correct=s.required
      const pass=correct.join()===command.join()
      for(let j=0;j<3;j++){
        const i=command[j]
        assert.equal(nextProp(w),part?-1:j)
        const hit=r.reach(i)
        if(j<2){
          assert.equal(hit.complete,false)
          assert.equal(r.misses,0)
          assert.equal(r.reach(i),null)
          assert.equal(theatreSlot(w,i),j)
        }else{
          assert.equal(hit.ok,pass)
          if(!pass){
            const kept=command.findIndex((id,l)=>id===correct[l])
            const msg=kept>=0?s.keptTips[kept]:s.retry
            assert.equal(hit.detail,msg)
            assert.deepEqual(r.retryVoice(i),[msg])
            if(kept>=0&&s.ordering)assert.match(msg,[/^第一位对了/,/^第二位对了/,/^最后一位对了/][kept])
            if(kept>=0&&!s.ordering){
              assert.ok(msg.startsWith(s.pack[kept]+'送对了。'))
              assert.ok(msg.endsWith(verbs[s.pack[kept===0?1:0]]+'？'))
            }
          }
        }
      }
      assert.equal(r.misses,pass?0:1)
      if(!pass){
        assert.ok(r.supported.has(s.response))
        const todo=[]
        for(const [j,x] of correct.entries()){
          if(command[j]===x){
            assert.equal(r.kept[j],x)
            assert.equal(r.reach(x),null)
          }else todo.push(j)
        }
        assert.equal(r.left.length,todo.length)
        assert.ok(!r.undo())
        assert.ok(r.reach(correct[todo[0]]).ok)
        assert.equal(nextProp(w),part?-1:todo[1])
        assert.ok(r.undo())
        for(const j of todo){
          assert.equal(nextProp(w),part?-1:j)
          assert.ok(r.reach(correct[j]).ok)
        }
      }
      assert.deepEqual(r.taken,correct)
      assert.equal(r.outcome,part?(pass?'own':'retry'):null)
    }
  }
})
test('theatre / undo, help and the waiting queue never give one prop or actor twice',()=>{
  for(const v of keys.keys()){
    const {c}=scenario(v,true)
    const r=new Run(c)
    const [a,b,d]=r.step.required
    const w={run:r,pending:[b,a,d]}
    assert.equal(nextProp(w),-1)
    w.pending=[]
    r.reach(b)
    r.reach(d)
    assert.ok(r.undo())
    assert.deepEqual(r.taken,[b])
    assert.deepEqual(r.hint(),[a])
    assert.equal(nextProp(w),0)
    assert.equal(r.guideVoice.at(-1),r.step.castLines[0])
    assert.equal(r.reach(d).ok,false)
    assert.equal(r.reach(b).ok,false)
    assert.equal(nextProp(w),0)
    assert.deepEqual(r.possible(),[a])
    w.pending=[a]
    assert.equal(nextProp(w),1)
    w.pending.push(b)
    assert.equal(nextProp(w),2)
    w.pending=[]
    r.reach(a)
    assert.equal(r.reach(d).ok,false)
    assert.deepEqual(r.possible(),[b])
    assert.equal(r.misses,0)
    r.reach(b)
    assert.equal(nextProp(w),2)
    assert.equal(r.guideVoice.at(-1),r.step.castLines[2])
    r.reach(d)
    r.next()
    r.step.required.forEach(x=>r.reach(x))
    assert.equal(r.outcome,'guide')
  }
})
test('theatre / a spoken show and self-led retelling use the same actors, sound events fire once',()=>{
  for(const v of keys.keys()){
    const {c,script,lines}=scenario(v,true)
    const step=c.steps[1],sounds=[]
    const w={run:{step},clock:21,currentCard:c,currentStep:step,wait:0,
      sites:step.picks.map((q,i)=>({x:i,y:0,prey:{}})),
      emit:(key,data)=>sounds.push([key,data]),respond(){},announce(parts){this.lastCue=parts}}
    for(const manual of [null,0,1,2]){
      sounds.length=0
      newShow(w,0,manual)
      assert.deepEqual(w.lastCue,manual==null?lines:[lines[manual]])
      if(manual===null)assert.ok(w.wait>w.performance.parts[2].start+w.performance.parts[2].dur)
      const seen=new Set()
      for(let t=0;t<8;t+=.016){
        w.clock+=.016
        playBeats(w)
        const pose=showFrame(w)
        if(pose.active){
          seen.add(pose.part.i)
          assert.equal(pose.part.slot,step.required[pose.part.i])
          assert.equal(pose.part.prop,script[pose.part.i])
          assert.ok(showFrame(w,pose.part.slot).active)
        }
        assert.ok(step.required.filter(i=>showFrame(w,i).active).length<=1)
      }
      const acts=manual==null?[0,1,2]:[manual]
      assert.deepEqual([...seen],acts)
      assert.deepEqual(sounds.map(([k,d])=>[k,d.x,d.hit]),acts.flatMap(i=>[0,...script[i]==='球'?[1]:[]].map(hit=>['performance',step.required[i],hit])))
    }
  }
})
test('theatre / repeat prompts must change even when a child changes support level',()=>{
  for(const v of keys.keys()){
    const from='theatre-'+v,base=details(from)
    const eligible=family('theatre').filter(t=>transfer(from,t))
    assert.ok(eligible.length>1)
    for(const it of eligible){
      assert.equal(base.concept,it.concept)
      assert.notEqual(base.sample,it.sample)
      base.compareAgain.forEach((s,i)=>assert.notEqual(s,it.compareAgain[i]))
      assert.notEqual(base.result,it.result)
    }
  }
})


import {prepare} from '../src/school/program.js'
import {readLedger,mark} from '../src/school/ledger.js'
import {reflection,termNext} from '../src/school/term/views.js'
import {badge} from '../src/school/term/drill.js'
import {retryPlan} from '../src/school/term/planner.js'
import {needs} from '../src/school/term/profile.js'
import {syncPlay} from '../src/school/term/show.js'
const rehearsal={term:true,track:'cn',level:4,focus:'theatre',challenge:true}
test('theatre / four separate story clues and four separate chronology clues, independent of cast',()=>{
  const d=readLedger()
  const base=details('theatre-0')
  for(const challenge of [true,false]){
    for(const goal of ['',base.goal,details('theatre-12').goal,details('theatre-24').goal]){
      for(let i=1;i<=512;i++){
        const list=prepare(d,{...rehearsal,challenge,goal},Math.imul(i,2654435761)>>>0)
        assert.equal(list.length,4)
        for(const n of [0,1])assert.equal(new Set(list.map(c=>c.steps[n].cue)).size,4,list.map(c=>c.id).join(' '))
        if(!goal)assert.equal(new Set(list.map(c=>c.goal)).size,3)
        assert.equal(new Set(list.map(c=>c.context)).size,2)
      }
    }
  }
})
test('theatre / a missed chronology is named separately on the result and in goal selection',()=>{
  const d=readLedger()
  const id='theatre-12',g=details(id)
  mark(d,id,'retry',null,true,333,['出场先后'])
  const w={trip:rehearsal,completed:1,turns:[{id,goal:g.goal,outcome:'retry',status:'pending'}]}
  assert.match(badge(d,g),/出场先后/)
  assert.match(reflection(w,d),/出场先后/)
  assert.match(termNext(w,d),/出场先后/)
  assert.equal(retryPlan(d,needs(d,'cn')).length,4)
  mark(d,'theatre-14','guide',null,false,333,['分清收送'])
  assert.deepEqual(d.goals[g.goal].fields.sort(),['出场先后','分清收送'].sort())
  for(const v of [1,2,3])mark(d,'post-'+v,'own',null,true,333,[])
  assert.equal(retryPlan(d,needs(d,'cn')).length,1)
})
test('theatre / finishing narration does not trigger early foley, replay resets only the spoken performance',()=>{
  const {c}=scenario(6,true),step=c.steps[1],hits=[]
  const w={run:{step},clock:22,currentCard:c,currentStep:step,wait:0,sites:step.picks.map(()=>({prey:{}})),
    emit:(_,data)=>hits.push(data.sound),respond(){},announce(){}}
  newShow(w)
  syncPlay(w,1.17)
  w.clock+=.99;playBeats(w)
  assert.deepEqual(hits,[])
  assert.equal(showFrame(w).active,false)
  syncPlay(w,0)
  w.clock+=.53;playBeats(w)
  assert.deepEqual(hits,['bounce'])
  syncPlay(w,0)
  w.clock+=.65;playBeats(w)
  assert.deepEqual(hits,['bounce','bounce'])
  newShow(w,0,1)
  const prior=w.performance.start
  syncPlay(w,.34)
  assert.equal(w.performance.start,prior)
})


test('theatre / an old successfully rechecked delivery is not silently added to a new order mistake',()=>{
  for(const from of family('theatre').filter(x=>x.concept===1)){
    const data=readLedger()
    mark(data,from.id,'retry',null,true,173,['分清收送','出场先后'])
    for(const v of [1,2,3])mark(data,'post-'+v,'own',null,true,131,[])
    const check=family('theatre').find(b=>transfer(from.id,b))
    mark(data,check.id,'own',null,true,131,[])
    assert.equal(data.goals[from.goal].again,check.id)
    const reopened=readLedger(data)
    const lesson=family('theatre').find(t=>t.goal===from.goal&&t.id!==from.id&&t.id!==check.id)
    mark(reopened,lesson.id,'retry',null,true,131,['出场先后'])
    const row=readLedger(reopened).goals[from.goal]
    assert.equal(row.anchor,lesson.id)
    assert.equal(row.checks,1)
    assert.deepEqual(row.fields,['出场先后'])
  }
})

