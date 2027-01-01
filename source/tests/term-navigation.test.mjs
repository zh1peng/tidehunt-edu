import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCard,prepare} from '../src/school/program.js'
import {Run} from '../src/school/cards.js'
import {readLedger,mark} from '../src/school/ledger.js'
import {endSizes} from '../src/school/term/catalogue.js'
import {family,details,transfer,firstGap} from '../src/school/term/profile.js'
const opposite={东:'西',南:'北',西:'东',北:'南'}
const atlasOpts={term:true,track:'math',focus:'atlas',challenge:true}
function leg(line,start,finish){
  const [,a,b,d]=line.match(/^(.+)在(.+)的([东南西北])边。$/u)
  if(start===a&&finish===b)return opposite[d]
  if(start===b&&finish===a)return d
  assert.fail('Wrong places '+line)
}
test('map | parse both printed clauses by reference, never assume a fixed order or reversed direction',()=>{
  const routes=new Set(),clues=new Map()
  for(const hard of [false,true])for(let v=0;v<endSizes.atlas;v++){
    const c=makeCard('atlas-'+v,hard,187),s=c.steps[0]
    const stops=s.ask.split(' → ')
    const path=stops.slice(1).map((stop,i)=>{
      const sentence=s.cue.match(/[^。]+。/gu).find(q=>q.includes(stop)&&q.includes(stops[i]))
      assert.equal(s.legs[i].line,sentence)
      assert.ok(s.legs[i].voice.includes(sentence))
      const dest=leg(sentence,stops[i],stop)
      assert.equal(s.picks[s.required[i]].label,dest)
      assert.ok(s.legs[i].help.includes('向'+dest))
      return dest
    }).join('')
    if(v<24){
      const dir=[...s.cue].filter(ch=>opposite[ch])
      assert.equal(path,dir.reverse().map(ch=>opposite[ch]).join(''))
    }
    assert.equal(path.length,2)
    assert.notEqual(path[0],path[1])
    assert.notEqual(path[0],opposite[path[1]])
    if(!hard)continue
    const key=s.ask+s.cue
    assert.equal(routes.has(key),false)
    routes.add(key)
    const words=[...s.cue].filter(ch=>opposite[ch]).join('')
    if(!clues.has(words))clues.set(words,new Set())
    clues.get(words).add(path)
  }
  assert.equal(routes.size,endSizes.atlas)
  for(const entries of clues.values())assert.ok(entries.size>=4)
})
test('map | the second leg gets its own hint, speech and error classification',()=>{
  for(const topic of ['atlas','pilot'])for(let n=0;n<endSizes[topic];n++){
    const card=makeCard(topic+'-'+n,true,2),r=new Run(card),s=r.step
    for(const [i,part] of s.legs.entries()){
      const wrong=s.picks.find(t=>t.id!==s.required[i]&&t.id!==part.start).id
      assert.equal(r.show,false)
      assert.equal(r.reach(wrong).ok,false)
      assert.deepEqual(r.retryVoice(wrong),r.outsideLeg(wrong)?['只找紧挨着的一站。']:part.retryVoice)
      assert.ok(r.supported.has(r.outsideLeg(wrong)?'沿格移动':part.response))
      r.hint()
      assert.equal(r.guidance,part.help)
      assert.deepEqual(r.guideVoice,part.helpVoice)
      assert.deepEqual(r.beacons(),[s.required[i]])
      assert.ok(r.reach(s.required[i]).ok)
    }
    assert.equal(r.outcome,'guide')
  }
})
test('map | each four-stop focus mixes all four role pairs, rechecks retain the relation that was missed',()=>{
  for(let i=0;i<256;i++){
    const cards=prepare(readLedger(),atlasOpts,i)
    assert.equal(new Set(cards.map(c=>c.context)).size,4)
    assert.equal(new Set(cards.map(c=>c.steps[0].required.join())).size,4)
  }
  for(const old of family('atlas'))for(const err of old.roles){
    let d=readLedger()
    mark(d,old.id,'retry',undefined,true,193,[err])
    d=readLedger(JSON.parse(JSON.stringify(d)))
    const row=d.goals[old.goal]
    assert.ok(row.fields.includes(err))
    for(const other of family('atlas'))if(transfer(old.id,other,row)){
      assert.ok(other.roles.includes(err))
      assert.notEqual(other.result,old.result)
    }
    const cards=prepare(d,{...atlasOpts,spaced:true,goal:old.goal},1418)
    assert.equal(cards.length,firstGap+1)
    assert.ok(cards.at(-1).scheduled)
    assert.ok(details(cards.at(-1).id).roles.includes(err))
  }
})


test('pilot | independently reconstruct every leg and both alternatives from the printed clues',()=>{
  const maps=new Set(),used=new Set(),forms=new Set()
  const away={北:-3,东:1,南:3,西:-1}
  const possible=(i,k)=>i+k>=0&&i+k<=8&&(Math.abs(k)===3||Math.floor(i/3)===Math.floor((i+k)/3))
  for(const hard of [false,true])for(let i=0;i<endSizes.pilot;i++){
    const c=makeCard('pilot-'+i,hard,333),s=c.steps[0],lock=makeCard(c.id,!hard,1).steps[0]
    assert.equal(s.kind,'seamap')
    assert.equal(s.picks.length,9)
    assert.deepEqual(s.picks,lock.picks)
    assert.deepEqual(s.required,lock.required)
    maps.add(s.picks.map(p=>p.label).join(''))
    const index=word=>s.picks.findIndex(x=>x.label===word)
    const seen=[s.start]
    forms.add(s.legs.map(x=>x.role).join(''))
    for(const [j,t] of s.legs.entries()){
      assert.equal(t.start,seen.at(-1))
      assert.equal(index(t.a),seen.at(-1))
      let k
      if(t.role==='who'){
        assert.match(t.title,/紧挨/)
        const [,who,dir]=t.cue.match(/^(.+)在谁的([东南西北])边？$/)
        assert.equal(index(who),t.start)
        k=-away[dir]
      }else if(t.role==='go'){
        const [,dir]=t.cue.match(/^往([东南西北])游一格。$/)
        k=away[dir]
      }else{
        const [,f,to,ask]=t.cue.match(/^和(.+)到(.+)的方向(相同|相反)。$/)
        const example=index(to)-index(f)
        assert.equal(possible(index(f),example),true)
        assert.ok(Object.values(away).includes(example))
        k=ask==='相反'?-example:example
        assert.ok(possible(t.start,-k))
        assert.equal(t.example.includes(t.start),false)
        assert.equal(t.example.includes(s.required[j]),false)
      }
      assert.ok(possible(t.start,k),c.id+' '+t.cue)
      assert.equal(t.start+k,s.required[j])
      assert.equal(index(t.b),s.required[j])
      used.add(t.role+' '+k)
      seen.push(t.start+k)
    }
    assert.equal(c.solution,seen.map(i=>s.picks[i].label).join(' → '))
  }
  assert.equal(used.size,12)
  assert.equal(forms.size,6)
  assert.equal(maps.size,endSizes.pilot)
})


test('pilot | show both halves of a backtrack and every stop on the final chart',async()=>{
  const {chart,mapNodes}=await import('../src/school/term/sea-map.js')
  let backtracks=0
  for(const hard of [false,true])for(let i=0;i<endSizes.pilot;i++){
    const r=new Run(makeCard('pilot-'+i,hard,15)),s=r.step
    const points=[s.start,...s.required]
    const sites=s.picks.map((pick,i)=>({pick,i,x:100+155*(i%3),y:150+108*Math.floor(i/3)}))
    const w={run:r,trip:{challenge:hard},sites,width:510,height:570}
    r.hint()
    for(const n of s.required)r.reach(n)
    assert.ok(r.done)
    r.show=true
    const draw=chart(w)
    assert.doesNotMatch(draw,/model-way|outward/)
    const arrows=[...draw.matchAll(/data-link="(\d)-(\d)" style="left:([\d.]+)%;top:([\d.]+)%;rotate:([\d-]+)deg"/g)].map(m=>m.slice(1).map(Number))
    assert.equal(arrows.length,3)
    for(const [j,[a,b,x,y,deg]] of arrows.entries()){
      assert.equal(a,points[j])
      assert.equal(b,points[j+1])
      assert.equal(deg,b-a===1?0:b-a===-1?180:b-a===3?90:-90)
      if(j&&arrows[j-1][0]===b){
        backtracks++
        const other=arrows[j-1]
        assert.ok(Math.hypot(x-other[2],y-other[3])>2)
      }
    }
    if(points[1]===points[3])assert.match(mapNodes(w,sites[points[1]]),/>1·3</)
  }
  assert.ok(backtracks>0)
})

