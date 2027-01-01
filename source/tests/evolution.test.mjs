import assert from 'node:assert/strict'
import test from 'node:test'
import {Hunt,STEP} from '../src/hunt.js'
import {mutationIds,migrationProgress,migrationXP,trophySize} from '../src/evolution.js'
import {defaults,readProfile,fileVoyage} from '../src/catalog.js'

const make=(...active)=>{
  const h=new Hunt({endless:true,seed:80357})
  h.evo.active=active
  h.evo.first=!!active.length
  h.combo=1
  h.pop()
  return h
}
const pellet=(len=45,x=300,y=350)=>({len,x,y,vx:0,key:'sprat'})
const feed=(h,t,n=1,len=63)=>{
  h.waveClock=t
  for(let i=0;i<n;i++){
    h.combo++
    h.evo.eat(h,pellet(len))
  }
}

test('a choice freezes the whole hunt, clears a buffered dash and accepts one action',()=>{
  const h=make()
  h.tier=2;h.dashBuffer=.07;h.player.boost=.7
  h.step(STEP)
  assert.equal(h.evo.pending.reason,'growth')
  assert.equal(h.dashBuffer,0)
  const first=JSON.stringify(h)
  for(let i=0;i<120;i++)h.step(STEP,{boost:true,x:-1,y:1})
  for(const n of [-1,3,1.2,NaN,null,'0',Infinity])assert.equal(h.evo.choose(h,n),false)
  assert.equal(JSON.stringify(h),first)
  const id=h.evo.pending.keys[1]
  assert(h.evo.choose(h,1))
  assert(!h.evo.choose(h,0))
  assert.deepEqual(h.evo.active,[id])
  h.step(STEP)
  assert.equal(h.evo.pending,null)
  assert.equal(h.dashes,0)
})
test('256 consecutive drafts are unique, never touch world RNG and do not replace other slots',()=>{
  const w=make(),mirror=make()
  const e=w.evo,owned=new Set()
  for(let i=0;i<256;i++){
    w.evades=1
    e.draw(w,'migration')
    const {keys,replace}=e.pending
    assert.equal(replace,i>=3)
    assert.equal(new Set([...keys,...e.active]).size,e.active.length+3)
    const old=e.active.slice(),selected=i%(i<3?3:4)
    keys.forEach(k=>owned.add(k))
    assert(e.choose(w,selected))
    if(selected===3)assert.deepEqual(e.active,old)
    else if(i>=3){
      old[selected]=keys[selected]
      assert.deepEqual(e.active,old)
    }
    assert.equal(w.rng(),mirror.rng())
  }
  assert.deepEqual([...owned].sort(),[...mutationIds].sort())
})
test('a loaded jet allows 750 ms for the second catch and enforces the cooldown',()=>{
  const w=make('surge')
  const e=w.evo
  e.update(w,.999)
  assert(!e.charged)
  e.update(w,.002)
  assert(e.charged)
  w.control({boost:true,x:1},STEP)
  assert(e.jet&&!e.charged)
  feed(w,1)
  w.player.dash=0
  feed(w,1.749)
  assert.equal(w.score,600)
  w.player.dash=.1;e.jet=true
  feed(w,3,2)
  assert.equal(w.score,600)
  feed(w,7)
  w.player.dash=0
  feed(w,7.751)
  assert.equal(w.score,600)
})
test('riposte rewards one fresh dodge, lancer needs a large fish inside the actual dash',()=>{
  const h=make('counter','stride'),e=h.evo
  h.hunger=10;h.player.dash=.1
  e.escape(h)
  feed(h,1,2,101)
  assert.equal(h.hunger,16)
  assert.equal(h.score,900)
  feed(h,1,2,102)
  assert.equal(h.score,1350)
  e.escape(h);feed(h,2)
  assert.equal(h.score,1350)
  h.player.dash=0;h.waveClock=7.01;e.escape(h)
  feed(h,10.03,1,148)
  assert.equal(h.score,1350)
})
test('bounty ends after five seconds or departure, sonar avoids ineligible fish and clears on feeding',()=>{
  const w=make('seek','prize'),e=w.evo
  const near=pellet(46,w.player.x),big=pellet(90,90)
  w.fish=[{...near,gone:true},{...near,heal:true},{...near,gold:true},{...near,len:170},big,near]
  w.waveClock=4;e.update(w,STEP)
  assert.equal(e.target,big)
  assert.equal(e.seek,near)
  w.hunger=10;e.eat(w,big)
  assert.equal(w.hunger,18)
  assert.equal(w.score,850)
  assert(!e.target&&!e.seek)
  w.waveClock=15;e.update(w,STEP)
  assert(e.target&&!e.seek)
  w.waveClock=20.01;e.update(w,STEP)
  assert(!e.target&&e.seek)
  e.eat(w,big)
  assert.equal(w.score,850)
  assert.equal(w.hunger,26)
})
test('an extra 1.2 seconds is granted to the current frenzy once and the next once',()=>{
  const w=make('frenzy')
  w.fever=5.5;w.evo.frenzy(w)
  w.combo=9;feed(w,1,11)
  assert.equal(w.fever,6.7)
  assert(w.evo.nextFever)
  w.fever=5.5;w.evo.frenzy(w)
  assert.equal(w.fever,6.7)
  assert(!w.evo.nextFever)
  assert.equal(w.evo.hits.frenzy,2)
  w.evo.active.push('stride','seek')
  w.evo.nextFever=true
  w.evo.draw(w,'migration')
  w.evo.choose(w,0)
  assert(!w.evo.nextFever)
})
test('banked repair restores after real damage but never revives a defeated fish',()=>{
  const w=make('mend'),e=w.evo
  feed(w,2,6,102)
  assert(!e.mended)
  w.player.immune=0
  assert(w.damage({x:29,y:3},'石斑'))
  assert.equal(w.player.hp,w.maxHp)
  assert(e.mended)
  w.player.immune=0
  w.damage({x:29,y:3},'石斑')
  assert.equal(w.player.hp,w.maxHp-1)
  e.resetWave();feed(w,3,6,102)
  assert.equal(w.player.hp,w.maxHp)
  e.resetWave();w.player.hp=0
  feed(w,5,10,120)
  assert.equal(w.player.hp,0)
})

test('school calls five sprats once per chain segment, with a shared heading and 14 s rest',()=>{
  const w=make('school'),e=w.evo
  const initial=w.fish.length
  feed(w,1,5)
  w.combo=0
  feed(w,2,5)
  assert(!e.called)
  feed(w,2.2)
  assert(e.called)
  e.update(w,STEP);e.update(w,STEP)
  const group=w.fish.slice(initial)
  assert.equal(group.length,5)
  assert(group.every(f=>f.key==='sprat'&&f.school===group[0].school&&f.dir===1))
  feed(w,12,8)
  assert(!e.called)
  feed(w,17,6)
  assert(e.called)
})
test('two simultaneous jets feed one existing fish in the adjacent lane and it pays once',()=>{
  const w=make()
  w.level=4;w.wave=5;w.player.x=300;w.player.y=350
  w.fish=[pellet(60,264),pellet(54,568),pellet(60,821)]
  w.hazards=[405,735].map(x=>({x,y:640,type:'vent',t:1,warn:1,until:5}))
  w.hazardsStep(STEP)
  assert.equal(w.pop().filter(e=>e.type==='seed').length,1)
  const f=w.fish[1]
  assert.equal(f.supply,7)
  w.hunger=10
  w.eat(f)
  const h=w.hunger
  w.eat(f)
  assert.equal(w.hunger,h)
  assert.equal(w.pop().filter(e=>e.type==='supply').length,1)
})
test('zero hunger waits out immunity and refills only after a real hit',()=>{
  const h=make()
  h.hunger=0;h.player.immune=.095
  h.fish=[]
  for(let i=0;i<10;i++)h.step(STEP)
  assert.equal(h.hunger,0)
  assert.equal(h.player.hp,3)
  for(let i=0;i<2;i++)h.step(STEP)
  assert.equal(h.hunger,25)
  assert.equal(h.player.hp,2)
})
test('migration by large prey takes five seconds, XP can fill sooner and a new ocean resets body size',()=>{
  const h=make('surge')
  h.tier=3;h.xp=h.cfg.goals[2];h.evo.peak=3
  h.player.visLen=h.player.len=260
  feed(h,6,3,trophySize-1)
  assert.equal(migrationProgress(h),0)
  feed(h,7.9,3,trophySize)
  assert(migrationProgress(h)<1)
  h.waveClock=8
  assert.equal(migrationProgress(h),1)
  h.evo.trophies=0;h.xp+=migrationXP
  assert.equal(migrationProgress(h),1)
  h.step(STEP)
  assert.equal(h.wave,2)
  assert.equal(h.player.visLen,h.player.len)
  assert.equal(h.evo.pending.reason,'migration')
  assert.deepEqual(h.evo.active,['surge'])
})
test('per-difficulty personal bests survive migration from legacy single high scores',()=>{
  const p=readProfile({endless:778899})
  const h=make()
  h.score=25;h.wave=2;fileVoyage(p,h)
  h.score=18;h.wave=3;fileVoyage(p,h)
  assert.equal(p.endless,778899)
  assert.deepEqual(p.voyages.normal,{wave:3,high:25})
  assert.deepEqual(p.voyages.calm,defaults().voyages.calm)
  assert.deepEqual(readProfile(p),p)
})

test('a gold fish can refresh dash without cancelling the second catch window',()=>{
  const w=make('surge')
  w.evo.update(w,1.1)
  w.control({boost:true,x:1},STEP)
  w.waveClock=1.3
  w.eat({...pellet(),gold:true,dir:1,phase:0,pitch:0})
  assert.equal(w.player.boost,0)
  const deadline=w.evo.double
  assert(deadline>=2)
  w.control({boost:true,x:1},STEP)
  assert.equal(w.evo.double,deadline)
  feed(w,1.75)
  assert.equal(w.evo.bonuses.surge,600)
  assert.equal(w.evo.double,0)
})
