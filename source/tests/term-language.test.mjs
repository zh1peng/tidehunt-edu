import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCard,prepare} from '../src/school/program.js'
import {Run} from '../src/school/cards.js'
import {readLedger,Ledger,mark} from '../src/school/ledger.js'
import {details,family,transfer,firstGap} from '../src/school/term/profile.js'
import {endSizes} from '../src/school/term/catalogue.js'
import {questionFor,answerFor} from '../src/school/term/coach.js'
import {pointsFor} from '../src/school/term/drill.js'
import {stations} from '../src/school/language.js'
const bits=(s,route=s.required)=>route.map(i=>s.picks[i].label)
const variants=k=>Array.from({length:endSizes[k]},(_,i)=>k+'-'+i)

test('post | delivery and syntax agree; both changes of subject work and swapped roles cannot pass',()=>{
  const routes=['AB','BA','BA','AB','AB','BA','BA','AB','CA','AC','AC','CA','CA','AC','AC','CA',
    'BC','CB','CB','BC','BC','CB','CB','BC','CB','BC','BA','BA','CA','CB','AC','AB']
  for(const id of variants('post'))for(const seed of [1,7,18,103])for(const hard of [true,false]){
    const c=makeCard(id,hard,seed),[s,blocks]=c.steps,{from,to,gift,speaker,listener,story}=c.post
    if(c.variant<24){
      const heard=Array.from(new Set(story.match(/小红鱼|蓝鱼|金蝶鱼|海葵鱼/g)))
      assert.equal(heard[0],speaker)
      assert.equal(heard[1],listener)
      const names={A:speaker,B:listener,C:heard[2]}
      assert.deepEqual(bits(s),[...routes[c.variant]].map(k=>names[k]))
    }
    assert.ok(story.includes(from)&&story.includes(to)&&story.includes(gift)&&from!==to)
    assert.deepEqual(bits(s),[from,to])
    assert.equal(s.picks.length,hard?4:3)
    for(const p of s.picks)assert.equal(p.art,stations[p.label])
    const forward=from+'把'+gift+'送给'+to+'。'
    const reverse=to+'接过'+from+'送的'+gift+'。'
    assert.equal(blocks.recipes.length,hard?2:1)
    assert.deepEqual(c.retell,hard?[forward,reverse]:[forward])
    for(const phrase of c.retell)assert.ok(answerFor(c).includes(phrase))
    assert.ok(questionFor(c).includes(story))
    for(const path of blocks.recipes){
      const r=new Run(c)
      assert.ok(!r.reach(s.required[1]).ok)
      for(const n of s.required)r.reach(n)
      assert.ok(r.next())
      const wrong=path.map(n=>s.route.includes(blocks.picks[n].label)?
        blocks.picks.find(v=>s.route.includes(v.label)&&v.id!==n).id:n)
      for(const n of wrong)r.reach(n)
      assert.ok(!r.done&&r.supported.has('分清收送')&&r.taken.length===0)
      assert.ok(r.reach(path[0]).ok)
      const text=bits(blocks,path).join('')+'。'
      assert.ok(r.guideVoice.includes(text))
      for(const n of path.slice(1))r.reach(n)
      assert.ok(r.done)
      assert.ok(c.retell.includes(r.expressions[1].join('')+'。'))
    }
  }
})
test('signal | the same visible words, heard with the opposite intention, change the real destination',()=>{
  for(const id of variants('signal')){
    for(const hard of [false,true]){
      const c=makeCard(id,hard,23)
      const [s,route]=c.steps
      assert.ok(s.signal&&s.restore)
      let i=0
      assert.equal(s.cue.replace(/□/gu,()=>bits(s)[i++]),route.cue)
      assert.equal(i,s.slots)
      assert.equal(route.cue,c.explain)
      assert.ok(c.successVoice.includes(c.explain))
      assert.ok(answerFor(c).includes(bits(route).join(' → ')))
      for(const name of bits(route))assert.ok(s.cue.includes(name))
      for(const p of route.picks)assert.equal(p.art,stations[p.label])
      if(c.variant<32){
        const next=makeCard('signal-'+(c.variant^1),hard,7)
        assert.equal(next.steps[0].cue,s.cue)
        assert.notDeepEqual(bits(s),bits(next.steps[0]))
        assert.notDeepEqual(bits(route),bits(next.steps[1]))
        assert.deepEqual(c.pauses.slice().sort(),(c.variant<16?['。','？']:['！','？']).sort())
        assert.ok(!transfer(id,details(next.id)))
        const wanted=route.ask.includes('问')?'？':route.ask.includes('感叹句')?'！':'。'
        const at=c.pauses.indexOf(wanted)
        assert.ok(at>=0&&c.parts[at].includes(bits(route)[0]))
      }else assert.equal(c.pauses[0],'，')
      for(const j of s.required.keys()){
        const r=new Run(c)
        const path=s.required.slice();path[j]=(path[j]+1)%s.picks.length
        for(const n of path)r.reach(n)
        assert.equal(r.left.length,1)
        assert.ok(!r.done)
        assert.equal(r.left[0],s.required[j])
        assert.ok(r.reach(s.required[j]).complete)
        assert.ok(r.next())
        for(const n of r.step.required)r.reach(n)
        assert.ok(r.done&&r.outcome==='retry')
      }
    }
  }
})
test('detail picker | choose each named subgoal and get exactly the announced number of distinct tasks',()=>{
  const d=readLedger()
  for(const skill of Object.keys(endSizes)){
    const choices=pointsFor(skill)
    assert.deepEqual(new Set(choices.map(p=>p.goal)),new Set(family(skill).map(c=>c.goal)))
    for(const p of choices){
      const track=makeCard(family(skill)[0].id).track
      const set=prepare(d,{track,term:true,focus:skill,challenge:true,goal:p.goal},103)
      assert.equal(set.length,p.count,p.goal)
      assert.ok(set.every(c=>c.goal===p.goal&&c.targeted))
      assert.equal(new Set(set.map(c=>c.id)).size,p.count)
    }
  }
  const k='recover-0'
  const memory=new Map(),l=new Ledger({setItem:(k,s)=>memory.set(k,s),getItem:k=>memory.get(k)})
  l.write(d=>{
    mark(d,k,'retry',null,true,14)
    for(let i=0;i<firstGap;i++)mark(d,'glyph-'+i,'own')
  })
  const [c]=prepare(l.value,{track:'cn',term:true,challenge:true,focus:'recover',goal:k},90)
  assert.notEqual(c.id,k)
  l.visit(c,'own')
  assert.equal(l.reload().goals[k].anchor,k)
})


test('inference has sufficient context instead of relying on an ambiguous pronoun, tone or a colour',async()=>{
  const text=(k,v)=>makeCard(k+'-'+v,true,114).steps[0].cue
  for(const v of [3,6,14,15,20,22,27,31]){
    const q=text('post',v)
    assert.match(q,/送给[你我它]|送[我你]的画|收到了.{2,3}送的灯/)
  }
  assert.match(text('wordfit',78),/不浑/)
  assert.match(text('wordfit',89),/彩笔/)
  assert.match(text('wordfit',93),/顺水/)
  const {echoWords}=await import('../src/school/term/echo.js')
  assert.ok(!echoWords.flat(2).includes('爸爸背着我'))
  assert.ok(echoWords[5][0].includes('爸爸背我爬山'))
  const clue=makeCard('polycase-42',true,114).extraSounds
  assert.equal(clue.find(c=>c.text==='爸爸背我爬山').py,'bēi')
})

