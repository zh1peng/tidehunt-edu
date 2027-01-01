import test from 'node:test'
import assert from 'node:assert/strict'
import {Run} from '../src/school/cards.js'
import {makeCard,prepare} from '../src/school/program.js'
import {readLedger,mark} from '../src/school/ledger.js'
import {details,transfer,family} from '../src/school/term/profile.js'
import {sameSound} from '../src/school/term/literacy.js'
import {extended,returns} from '../src/school/term/homonyms.js'
import {endSizes} from '../src/school/term/catalogue.js'

const words=s=>s.required.map(i=>s.picks[i].label)
const ids=(s,tokens)=>tokens.map(v=>s.picks.find(p=>p.label===String(v)).id)
function play(run,indices=run.step.required){
  let event
  for(const i of indices)event=run.reach(i)
  return event
}

test('alternate uses | re-use the same character, or switch to a different one, at the second blank',()=>{
  const types=new Map()
  for(const item of family('soundcase')){
    const card=makeCard(item.id,true,61)
    const s=card.steps[0],letters=words(s)
    assert.ok(letters.every(ch=>sameSound[card.concept].some(e=>e.letter===ch)))
    assert.equal(letters.reduce((t,a)=>t.replace('□',a),s.cue),card.explain)
    assert.equal(s.voice.slice(1).join(' '),card.explain)
    if(item.v<80)continue
    let seen=types.get(card.concept)
    if(!seen)types.set(card.concept,seen=new Set())
    seen.add(letters.join(''))
    const [word,text,meaning]=extended[letters[1]]
    assert.ok(text.includes(word)&&word.includes(letters[1]))
    assert.equal(item.v<170?text:returns[letters[1]][1],s.voice[2])
    if(item.v>=170)assert.equal(returns[letters[0]][0],s.voice[1])
    assert.equal(meaning,s.meanings[1])
    assert.equal(s.helpVoice[1],word+'。')
    for(const j of [0,1]){
      const r=new Run(card)
      const foil=s.picks.find(p=>p.id!==s.required[j]&&s.sameSound.includes(p.label))
      const route=s.required.slice()
      route[j]=foil.id
      const event=play(r,route)
      assert.equal(event.ok,false)
      assert.equal(r.kept[1-j],s.required[1-j])
      assert.equal(r.retryVoice()[1],s.meanings[j])
      assert.equal(r.reach(s.required[j]).done,true)
    }
  }
  for(const [index,group] of sameSound.entries()){
    const wanted=new Set(group.flatMap(a=>group.map(b=>a.letter+b.letter)))
    assert.deepEqual(types.get(index),wanted)
  }
})

test('different contexts can keep or reverse the previous order and do not reveal the next answer',()=>{
  const seeds=Array.from({length:28},(_,i)=>Math.imul(i+1,2654435761)>>>0)
  for(const key of ['soundcase','signal']){
    for(const x of family(key)){
      if(key==='signal'&&x.v>=32)continue
      const d=readLedger(),patterns=new Set()
      const base=makeCard(x.id,true,31),s=base.steps[0]
      mark(d,x.id,'retry',undefined,true,31,[s.response])
      for(const seed of seeds){
        const set=prepare(d,{focus:key,track:'cn',term:true,goal:x.goal,challenge:true,spaced:true},seed)
        const next=set.at(-1)
        assert.equal(set.length,4)
        assert.ok(transfer(x.id,details(next.id)))
        assert.ok(next.scheduled)
        assert.notEqual(s.cue,next.steps[0].cue)
        if(key==='soundcase')assert.ok(!next.steps[0].voice.slice(1).some(t=>s.voice.slice(1).includes(t)))
        patterns.add(words(next.steps[0]).join(''))
      }
      assert.ok(patterns.size>1,x.id)
    }
  }
})

test('punctuation | give an intent if necessary, otherwise allow the child to locate the question unaided',()=>{
  const modes=new Map()
  for(let i=0;i<endSizes.signal;i++){
    const card=makeCard('signal-'+i,true,555)
    const q=card.steps[0],letter=card.steps[1]
    if(i>=44){
      assert.match(q.ask,/^称呼后稍停/)
      assert.ok(q.voice.includes('称呼后面稍微停一下。'))
      assert.ok(!q.ask.includes('先')&&!q.voice.join('').includes('再'))
      assert.ok(q.retryVoice.some(x=>x.includes('再')))
      if(!modes.has(q.ask))modes.set(q.ask,new Set())
      modes.get(q.ask).add(card.pauses.join(''))
      assert.equal(q.slots,3)
    }
    if(i===48){
      assert.match(letter.ask,/问句/)
      assert.equal(words(letter)[0],'海草')
    }
    if(i<32)assert.ok(q.ask.includes('先')&&q.ask.includes('再'))
  }
  assert.equal(modes.size,2)
  for(const patterns of modes.values())assert.equal(patterns.size,2)
})
test('turnabout | correct formula for a different question prompts rereading the right quantities and roles',()=>{
  for(const item of family('turnabout')){
    const card=makeCard(item.id,true,7)
    const q=card.steps[2]
    for(const opt of card.options){
      if(opt===card.options[card.second])continue
      for(const tokens of opt.recipes){
        const r=new Run(card)
        for(let i=0;i<2;i++){assert.ok(play(r).ok);r.next()}
        const e=play(r,ids(q,tokens))
        assert.equal(e.ok,false)
        assert.ok(r.supported.has(opt.op===card.options[card.second].op?'取数':'选运算'))
        assert.equal(e.detail,r.retryVoice()[0])
        assert.match(e.detail,card.bag?(card.second===2?/两种珍珠/:/白珠和金珠/):(card.second===2?/一艘船/:/哪种灯/))
        assert.doesNotMatch(e.detail,/先放总数/)
        assert.equal(play(r).ok,true)
      }
    }
  }
})

test('second division | same numbers in two meaningful roles, one unambiguous first calculation',()=>{
  const seen=new Map()
  for(const t of family('split')){
    const c=makeCard(t.id,true,1),r=new Run(c)
    const [total,teams,k]=c.values
    const signature=[c.concept,total,...[teams,k].sort()].join(',')
    if(!seen.has(signature))seen.set(signature,new Set())
    seen.get(signature).add(teams)
    const mistake=play(r,ids(r.step,[total,'÷',k]))
    assert.equal(mistake.ok,false)
    assert.ok(r.supported.has('取数'))
    assert.equal(mistake.detail,r.retryVoice()[0])
    assert.match(mistake.detail,/队.*下一步/)
    assert.equal(play(r).ok,true)
    assert.equal(c.steps[1].answer,total/teams)
    assert.equal(c.steps[4].answer,total/(teams*k))
    assert.ok(k<=9&&teams<=9&&total/teams<=9&&total%(teams*k)===0)
  }
  assert.ok([...seen.values()].filter(x=>x.size===2).length>=8)
  for(const seed of [1724930107,...Array.from({length:96},(_,i)=>(i+1)*109)]){
    const batch=prepare(readLedger(),{track:'math',term:true,focus:'split',challenge:true},seed)
    assert.equal(batch.length,4)
    assert.equal(new Set(batch.map(c=>c.values[1]<c.values[2])).size,2)
  }
})

