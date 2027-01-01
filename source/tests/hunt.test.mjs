import test from 'node:test'
import assert from 'node:assert/strict'
import {Hunt,STEP,bodyPoint,boostTime,swept,gate,ventXs,ventRadius,biteRadius,jawRadius} from '../src/hunt.js'
import {reefs,defaults,unlocked,getStars,fishes,playerLengths} from '../src/catalog.js'

function run(w,seconds,input={}){
  const frames=Math.round(seconds/STEP)
  for(let i=0;i<frames;i++)w.step(STEP,typeof input==='function'?input(i):input)
}
function bare(opts={}){
  const h=new Hunt(opts)
  h.fish=[];h.hazards=[];h.healTimer=h.specialTimer=h.shoal=h.reinforce=h.ventTimer=1000
  h.events=[]
  return h
}
const pressing=(x,y)=>(i)=>({x,y,boost:!i})
test('reversible steering, controlled coast and pointer dead-zone',()=>{
  const w=bare(),p=w.player
  run(w,.2,{x:1});assert(p.vx>315)
  run(w,.075,{x:-1});assert(p.vx<0)
  run(w,.26,{x:-1});const x=p.x;run(w,.23)
  assert(Math.abs(p.vx)<5);assert(Math.abs(p.x-x)<19)
  const target={x:340,y:240}
  run(w,2,{pointer:target})
  assert(Math.hypot(p.x-340,p.y-240)<4.5)
  const stop=[p.x,p.y]
  run(w,1,{pointer:target})
  assert(Math.hypot(p.x-stop[0],p.y-stop[1])<.3)
})
test('dash is immediate, two initial body lengths and recovers once',()=>{
  const w=bare(),p=w.player,x=p.x
  run(w,.2,pressing(1,0))
  assert(p.x-x>185&&p.x-x<225)
  assert(p.boost>1);assert.equal(w.dashes,1)
  run(w,.15,pressing(1,0));assert.equal(w.dashes,1)
  run(w,boostTime(0));assert.equal(p.boost,0)
  run(w,STEP,pressing(-1,0));assert.equal(w.dashes,2);assert(p.vx<0)
})
test('a moving mouth catches an intervening fish, never misses an exact tangency',()=>{
  assert.equal(swept(-20,0,20,0,2),true)
  assert.equal(swept(-20,6,20,6,6),true)
  assert.equal(swept(-20,7,20,7,6),false)
  const w=bare()
  for(let i=0;i<4;i++)w.spawn('sprat',w.player.x+60+62*i,w.player.y,-1)
  run(w,.22,pressing(1,0))
  assert.equal(w.meals,4);assert.equal(w.fish.length,0)
  assert.equal(w.combo,4);assert(w.score>300)
  assert.equal(w.pop().filter(e=>e.type==='eat').length,4)
  run(w,3);assert.equal(w.combo,0);assert.equal(w.bestCombo,4)
})
test('immune interval, health and defeat freeze after one bite per window',()=>{
  const w=bare(),p=w.player
  const cause={x:p.x+60,y:p.y}
  assert(!w.damage(cause,'test'))
  run(w,2.5);assert(w.damage(cause,'test'))
  assert.equal(p.hp,2)
  assert(!w.damage(cause,'test'))
  run(w,2.6);assert(w.damage(cause,'test'))
  run(w,2.6);assert(w.damage(cause,'test'))
  assert.equal(p.hp,0);assert(!w.done.won)
  const c=w.clock;run(w,3);assert.equal(w.clock,c)
  assert.equal(w.pop().filter(e=>e.type==='end').length,1)
})
test('the original predator switches from threat to food at the right stage',()=>{
  const w=bare(),p=w.player
  const m=bodyPoint(p),f=w.spawn('grouper',m.x,m.y,1,{mark:true})
  w.step(STEP);assert(!f.gone);assert.equal(w.meals,0)
  const feed=()=>w.eat(w.spawn('sprat',p.x,p.y,-1))
  for(let i=0;i<3;i++){
    while(w.tier===i)feed()
    assert.equal(w.tier,i+1);assert.equal(p.len,playerLengths[i+1])
  }
  w.step(STEP)
  assert(w.done?.won);assert.equal(w.special,1);assert.equal(w.caught.grouper,1)
  assert(w.pop().some(e=>e.type==='grow'&&e.tier===3))
})
test('frenzy, gold, restorative and skin passive have different effects',()=>{
  const w=bare({level:1,skin:1}),p=w.player
  for(let i=0;i<12;i++)w.eat(w.spawn('sprat',0,0,1))
  assert(w.fever>0);assert.equal(w.pop().filter(e=>e.type==='fever').length,1)
  p.hp=1;p.boost=1
  w.eat(w.spawn('clown',0,0,1,{gold:true}));assert.equal(w.special,1);assert.equal(p.boost,0)
  w.eat(w.spawn('butterfly',0,0,1,{heal:true}));assert.equal(p.hp,2)
  while(!w.tier)w.eat(w.spawn('sprat',0,0,1))
  assert.equal(p.shield,1)
  run(w,3.5);w.damage({x:p.x-70,y:p.y},'test')
  assert.equal(p.hp,2);assert.equal(p.shield,0);assert.equal(w.hits,0)
})
test('current reverses, clams cannot pay twice and jelly changes state',()=>{
  const w=bare({level:1})
  run(w,2);assert(w.flow(w.current.y)>10)
  run(w,11);assert(w.flow(w.current.y)<-10)
  for(const level of [2,3]){
    const h=new Hunt({level}),a=h.hazards[0]
    h.fish=[];h.healTimer=h.reinforce=h.shoal=h.specialTimer=999
    for(let i=0;i<4.7/STEP;i++){
      h.player.x=a.x;h.player.y=a.y
      h.step(STEP)
    }
    assert.equal(h.special,1);assert(a.open)
    run(h,.45);assert.equal(h.special,1)
  }
})
test('the first vent telegraphs before it can cause damage',()=>{
  const h=new Hunt({level:4})
  h.fish=[];h.healTimer=h.reinforce=h.shoal=h.specialTimer=999
  run(h,5.1);assert.equal(h.hazards.length,0)
  run(h,1);assert.equal(h.player.hp,3)
  assert(h.hazards[0].warn>1)
  run(h,2);assert.equal(h.player.hp,2)
  assert.equal(h.lastCause,'热泉喷发')
})
test('no matter which order stars were earned, unlocking is contiguous',()=>{
  const p=defaults()
  assert.equal(unlocked(p),0);assert.equal(getStars(p),0)
  p.medals[1]=[true,true,false]
  assert.equal(unlocked(p),0)
  p.medals[0]=[true,false,false]
  assert.equal(unlocked(p),2)
  assert.equal(getStars(p),3)
  p.medals=p.medals.map(()=>[true,true,true])
  assert.equal(getStars(p),18);assert.equal(unlocked(p),5)
})
test('seeded runs and viewport rotations are deterministic',()=>{
  for(let level=0;level<reefs.length;level++){
    const a=new Hunt({seed:678,level}),b=new Hunt({seed:678,level})
    for(const w of [a,b]){
      run(w,2.5,pressing(-1,.5))
      w.resize(660,1428)
      assert(w.player.x>=0&&w.player.x<=660)
      run(w,3,{x:1,y:-1})
      assert(w.fish.every(f=>Number.isFinite(f.y+f.x+f.vx+f.vy+f.len)))
      w.resize(1280,720)
      run(w,3,{x:-1,y:1})
    }
    assert.deepEqual(a.fish,b.fish);assert.deepEqual(a.player,b.player)
    assert.strictEqual(a.score,b.score)
    assert.strictEqual(a.events.filter(e=>e.type==='eat').length,a.meals)
    assert(gate[level]>0&&a.cfg.food.every(k=>fishes[k]))
  }
})
test('endless requires food, carries score across waves, replenishes on migration',()=>{
  const h=bare({endless:true})
  run(h,20)
  assert(h.player.hp<3);assert.equal(h.lastCause,'饥饿')
  for(let i=0;i<135&&!h.done;i++){
    if(h.evo.pending)assert.equal(h.evo.choose(h,1),true)
    h.eat(h.spawn('butterfly',h.player.x,h.player.y,-1));h.step(STEP)
    if(h.wave>1)break
  }
  assert.equal(h.wave,2);assert.equal(h.level,1);assert(h.score>2200)
  assert.equal(h.hunger,100);assert.equal(h.player.hp,3)
})

test('a perfect dodge needs actual jaw contact and refunds dash without losing combo or shield',()=>{
  const w=bare(),p=w.player
  p.immune=0;p.shield=1
  const f=w.spawn('shark',p.x+120,p.y,-1,{age:3,cool:5,len:306})
  w.step(STEP,{x:1,boost:true})
  assert.equal(w.evades,1)
  assert.equal(w.score,500)
  assert.equal(p.hp,w.maxHp)
  assert.equal(p.shield,1)
  assert(p.boost<=.31&&p.immune>0)
  assert(w.pop().some(e=>e.type==='evade'))
  w.hurtCheck(f)
  assert.equal(w.evades,1)
  const bypass=bare(),q=bypass.player
  q.immune=0;q.dash=.18;q.boost=1.4
  assert.equal(bypass.damage(q,'水母放电'),false)
  assert.equal(bypass.evades,0)
  assert.equal(q.boost,1.4)
  assert.equal(bypass.damage(q,'饥饿'),true)
  assert.equal(q.hp,bypass.maxHp-1)
})

test('king shark telegraphs horizontal, angled and return runs, and only exposes the tail thrice',()=>{
  const w=bare({level:5})
  const p=w.player
  w.tier=3;p.len=p.visLen=244
  w.startBoss()
  const hits=[],attacks=[],weak=[]
  let move={pointer:{x:675,y:329}}
  while(!w.done&&w.clock<40){
    const b=w.boss
    if(b.mode==='weak')move={pointer:bodyPoint(b,-.315)}
    else if(b.mode==='windup'||b.mode==='charge') {
      const line=b.y+(p.x-b.x)*b.aimY/b.aimX
      if(b.mode==='windup')move={pointer:{x:p.x,y:line<w.height/2?w.bottom-19:w.top+24}}
    }else move={pointer:{x:675,y:329}}
    w.step(STEP,move)
    for(const e of w.pop()){
      if(e.type==='warn')attacks.push([b.hp,b.repeat,Math.abs(b.aimY)>.01])
      if(e.type==='counter')hits.push(e.hp)
      if(e.type==='weak')weak.push({x:e.x,y:e.y})
    }
  }
  assert.equal(w.done?.won,true)
  assert.deepEqual(attacks,[[3,false,false],[2,false,true],[1,false,false],[1,true,true]])
  assert.deepEqual(hits,[2,1,0])
  assert.equal(weak.length,3)
  assert(weak.every(t=>t.x>0&&t.x<w.width&&t.y>w.top&&t.y<w.bottom))
  assert.equal(w.special,3)
  assert.equal(w.caught.shark,1)
  assert.equal(w.bossHits,0)
  assert.equal(w.boss,null)
  const frozen=JSON.stringify([w.done,w.clock,w.player,w.meals,w.score])
  run(w,2,pressing(1,1))
  assert.equal(JSON.stringify([w.done,w.clock,w.player,w.meals,w.score]),frozen)
})

test('a missed tail opening repeats the attack without giving away a point',()=>{
  const w=bare({level:5,difficulty:'calm'})
  w.player.len=w.player.visLen=244;w.tier=3;w.startBoss()
  run(w,11,{pointer:{x:620,y:110}})
  const events=w.pop()
  assert(events.some(e=>e.type==='weak'))
  assert.equal(w.boss.hp,3)
  assert.equal(w.special,0)
  assert.equal(w.caught.shark,undefined)
})

test('the boss and its weak point stay in reach across a rotation',()=>{
  const w=bare({level:5})
  w.player.len=w.player.visLen=244;w.tier=3;w.startBoss()
  run(w,2.5)
  assert.equal(w.boss.mode,'windup')
  w.resize(674,1460)
  const b=w.boss
  assert(b.len<=w.width*.55)
  run(w,2.4,{pointer:{x:315,y:135}})
  assert.equal(w.boss.mode,'weak')
  w.resize(1560,720)
  const point=bodyPoint(b,-.315)
  assert(point.x>padded(w)&&point.x<w.width-padded(w))
  assert(point.y>w.top&&point.y<w.bottom)
  function padded(h){return h.player.len*.4}
})


test('vent placements leave safe lanes beside both walls even for a fully grown player',()=>{
  const len=playerLengths[3],r=ventRadius({len})
  for(const w of [418,510,560,622,674.6,741,830,1000,1280,1756,2430]){
    for(const tier of [0,2,3]){
      for(let i=0;i<=50;i++)for(const vx of [-1544,-333,0,358,1631]){
        const xs=ventXs(w,{x:w*i/50,vx},tier).sort((a,b)=>a-b)
        assert(xs[0]-r-len*.37>=21.9,'missing left clearance')
        assert(w-xs[xs.length-1]-r-len*.37>=21.9,'missing right clearance')
        if(xs.length===2)assert(xs[1]-xs[0]>=2*r+45.9)
        if(tier>1&&w>=500)assert.equal(xs.length,2)
      }
    }
  }
})
test('an already erupting pair must re-warn if moved by a rotation',()=>{
  const w=bare({level:4})
  w.tier=3;w.player.len=244;w.player.x=92;w.nextVent()
  w.hazards.forEach(a=>{a.t=2;a.erupt=true})
  w.resize(674.6,1460)
  assert.equal(w.hazards.length,2)
  for(const vent of w.hazards){
    assert.equal(vent.t,0)
    assert(!vent.erupt)
    assert(vent.x>244*.37+ventRadius(w.player))
  }
})
test('the boss lane uses exactly the biting radius and an additional margin for the flank',()=>{
  const w=bare({level:5})
  w.player.len=244;w.startBoss()
  assert(Math.abs(biteRadius(w.player,w.boss)-(244*.108+468*.091*1.38))<1e-8)
  assert(Math.abs(jawRadius(w.boss)-468*.091*1.38)<1e-8)
})


test('the same time trial is locked at entry and scales on tall screens',()=>{
  for(let level=0;level<6;level++){
    const w=new Hunt({level,width:675,height:1460})
    const limit=w.limit
    assert(limit>reefs[level].target)
    w.resize(1280,720)
    assert.equal(w.limit,limit)
    w.clock=limit+1e-10;w.finish(true)
    assert(w.done.medals[1])
    const late=new Hunt({level,width:1280,height:720})
    late.clock=late.limit+STEP
    late.finish(true)
    assert(!late.done.medals[1])
  }
})
test('black pearl is a separate paired objective, with no early collection or double payment',()=>{
  const w=new Hunt({level:2})
  w.fish=[];w.reinforce=w.shoal=w.specialTimer=w.healTimer=900
  const p=w.player
  function hover(a,amount){
    const t=Math.round(amount/STEP)
    for(let i=0;i<t;i++){
      p.x=a.x;p.y=a.y
      w.step(STEP)
    }
  }
  hover(w.hazards[0],22)
  assert.equal(w.awakeAt,null)
  assert.equal(w.special,3)
  assert.equal(w.xp,30)
  assert(!w.hazards.some(a=>a.rare||a.available))
  while(w.tier<2)w.nourish(35)
  run(w,1.2)
  const rare=w.hazards.find(a=>a.rare)
  assert(rare&&rare.available)
  assert.equal(w.hazards.filter(a=>a.available).length,1)
  const xp=w.xp
  hover(rare,11)
  assert.equal(w.xp-xp,23)
  assert.equal(w.special,4)
  assert.equal(w.pop().filter(e=>e.type==='awaken').length,1)
  assert(!w.done)
  while(w.tier<3)w.nourish(32)
  w.step(STEP)
  assert(w.done?.won)
})
test('rare jellyfish must be two distinct animals, and cannot sting on entry',()=>{
  const w=new Hunt({level:3})
  w.fish=[];w.reinforce=w.shoal=w.specialTimer=w.healTimer=900
  w.special=3;w.tier=2;w.player.len=186
  w.xp=w.cfg.goals[1]
  const initial=w.hazards.length
  run(w,.5)
  assert.equal(w.hazards.length,initial+2)
  assert(w.hazards.every(a=>!a.sting&&!a.available&&a.rare))
  run(w,.7)
  const first=w.hazards[0],next=w.hazards[1]
  w.player.x=first.x;w.player.y=first.y
  run(w,.3)
  assert.equal(w.special,4)
  assert(first.spent&&!first.available)
  w.player.x=next.x;w.player.y=next.y
  run(w,.3)
  assert.equal(w.special,5)
  assert.equal(w.xp-w.cfg.goals[1],26)
  assert.equal(w.pop().filter(e=>e.type==='special'&&e.rare).length,2)
  w.resize(680,1460)
  run(w,.2)
  assert(w.hazards.every(a=>a.x>=0&&a.x<w.width&&a.y>0&&a.y<w.height))
})


test('growth text and meter share one within-tier counter and retain the excess after a bite',()=>{
  const w=new Hunt({level:0})
  for(let level=0;level<reefs.length;level++){
    const w=new Hunt({level})
    for(let i=0;i<3;i++){
      w.tier=i
      const min=w.cfg.goals[i-1]||0
      for(let n=min;n<w.cfg.goals[i];n++){
        w.xp=n
        assert.equal(w.growthXp,n-min)
        assert.equal(w.progress,w.growthXp/w.growthTarget)
        assert.ok(w.progress>=0&&w.progress<1)
      }
    }
  }
  w.tier=2;w.xp=147
  assert.equal(w.growthXp,6);assert.equal(w.growthTarget,176)
  assert.equal(w.progress,6/176)
})
