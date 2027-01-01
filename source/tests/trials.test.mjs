import test from 'node:test'
import assert from 'node:assert/strict'
import {Hunt,STEP,ventRadius,bodyPoint} from '../src/hunt.js'
import {Trial,rankFor,visibleTrial,fileTrial,suggestTrial,delivery,trials,trialSeed} from '../src/trials.js'
import {defaults,readProfile,getStars,unlocked,fieldHeight} from '../src/catalog.js'
import {tryTrial} from './trial-pilot.mjs'

const course=(level,x=1280,y=720)=>{
  const height=fieldHeight(x,y)
  return new Hunt({level,trial:true,height,width:height*x/y})
}
test('trial records are independent of stars, unlock both by medal and by campaign, retain only best',()=>{
  const p=defaults()
  assert.equal(visibleTrial(p,0),true)
  for(const i of [-1,1,5,6,19,NaN])assert.equal(visibleTrial(p,i),false)
  assert.equal(suggestTrial(p),0)
  const t=new Trial(0)
  t.points=t.next
  assert.deepEqual(fileTrial(p,t),{record:true,old:0,better:true})
  assert.equal(suggestTrial(p),1)
  assert(visibleTrial(p,1))
  assert.equal(unlocked(p),0);assert.equal(getStars(p),0)
  const best=t.points
  t.points=0;fileTrial(p,t)
  assert.deepEqual(p.trials[0],{best,runs:2})
  assert.equal(p.high[0],0)
  assert.equal(p.endless,0)
  assert.deepEqual(readProfile(p),p)
  assert.deepEqual(readProfile({trials:[{best:'20',runs:-1}]}).trials,defaults().trials)
  p.medals[0][0]=p.medals[1][0]=true
  assert(visibleTrial(p,2))
})
test('the course fixes difficulty, size, power and seed while the game RNG can advance independently',()=>{
  for(let i=0;i<6;i++){
    const a=course(i),b=new Hunt({trial:true,level:i,difficulty:'wild',endless:true,seed:234,skin:3})
    assert.equal(a.tier,trials[i].tier)
    assert.equal(a.player.len,a.player.visLen)
    assert.equal(a.seed,trialSeed(i))
    assert.deepEqual(a.player,b.player)
    assert.equal(b.maxHp,3);assert.equal(b.skin,0);assert.equal(b.evo,null)
    for(let j=0;j<34;j++)b.rng()
    assert.deepEqual(a.trial.course,b.trial.course)
    assert.deepEqual(a.trial.target,b.trial.target)
    for(const [idx,threshold] of trials[i].threshold.entries()){
      assert.equal(rankFor(i,threshold-1),idx)
      assert.equal(rankFor(i,threshold),idx+1)
    }
  }
})
test('relay follows the requested species in order, wrong catches do not increase pairs',()=>{
  const h=course(0)
  for(const key of ['anthias','anthias','sprat','sprat','clown','anthias','sprat']){
    h.eat(h.spawn(key,211,331,1))
  }
  assert.equal(h.trial.points,1)
  assert.equal(h.trial.quarry,'anthias')
  assert.equal(h.xp,0)
})
test('passing the centre in the wrong direction or above it never awards a gate',()=>{
  const h=course(1),p=h.player,t=h.trial,a=t.target
  p.y=a.y;p.px=a.x+10;p.x=a.x-10
  t.ring(h)
  assert.equal(t.points,0)
  p.y=a.y-a.r-1;p.px=a.x-10;p.x=a.x+10
  t.ring(h)
  assert.equal(t.points,0)
  p.y=a.y;t.ring(h)
  assert.equal(t.points,1)
  assert.notDeepEqual(t.target,a)
})
test('a courier trades risk for value, a wound loses only undelivered pearls',()=>{
  const h=course(2),t=h.trial,p=h.player
  for(let q=1;q<=3;q++){
    t.cargo=q
    Object.assign(p,{x:t.target.x,y:t.target.y})
    const old=t.points
    t.dock(h);t.dock(h)
    assert.equal(t.points-old,delivery[q])
    assert.equal(t.cargo,0)
  }
  assert.equal(t.perfect,1)
  t.cargo=3;p.immune=0
  h.damage({x:p.x+20,y:p.y},'巨石斑')
  assert.equal(t.points,10);assert.equal(t.fails,3);assert.equal(t.cargo,0)
})
test('each jelly can score once in a beat. A precise contact is worth three',()=>{
  const h=course(3),t=h.trial
  h.clock=2.09;t.bloom(h)
  const a=t.target
  assert(a.beatPeak&&a.available)
  t.harvest(h,a)
  assert.equal(t.points,3)
  t.bloom(h)
  assert(!t.target.available&&!t.target.sting)
  h.clock=2.7+1.1;t.bloom(h)
  assert(t.target.available&&!t.target.beatPeak)
  t.harvest(h,t.target)
  assert.equal(t.points,4)
  assert.equal(t.perfect,1)
})
test('a trial jet accepts a dash immediately on eruption in either orientation and only pays the pearl once',()=>{
  for(const [x,y] of [[1280,720],[390,844],[320,740],[5120,1440]])for(const sign of [1,-1]){
    const h=course(4,x,y),p=h.player,t=h.trial
    h.clock=1.2;t.tick(h)
    const a=h.hazards[0]
    const r=ventRadius(p)
    a.erupt=true;a.t=a.warn
    p.y=h.height*.4;p.vx=810*sign;p.bx=sign;p.dash=.18
    p.px=a.x-(r+1)*sign;p.x=a.x-(r-2)*sign
    h.crossVent(a,p)
    p.x=a.x+(r+1)*sign
    a.t+=.15;h.clock+=.15
    h.crossVent(a,p)
    assert.equal(t.crossed,1);assert.equal(h.crossings,1)
    assert.equal(t.points,0)
    p.x=t.target.x;p.y=t.target.y
    t.catchGem(h);t.catchGem(h)
    assert.equal(t.points,1)
    a.rewarded=false;a.t=a.until-.16
    assert(!t.goal(h).startsWith('横向'))
  }
})
test('an expired pearl disappears, a new cycle has a distinct pearl, rotating keeps the column centred',()=>{
  const h=course(4),t=h.trial
  h.clock=2;t.tick(h)
  const y=t.target.y
  t.ignite(h,1)
  h.clock=4.51;t.tick(h)
  assert.equal(t.armed,0)
  h.hazards[0].t=h.hazards[0].until
  h.control({},STEP);h.hazardsStep(STEP)
  assert.equal(h.hazards.length,0)
  h.clock=7.94;t.tick(h)
  assert.notEqual(t.target.y,y)
  h.resize(645,1396)
  assert(h.hazards.every(a=>a.x===322.5))
  assert(t.target.x>0&&t.target.x<h.width)
})
test('all nine locks and counters are attainable across aspect ratios and no medal is awarded for idling',()=>{
  for(const [x,y] of [[390,844],[1280,720],[5120,1440]]){
    const r=tryTrial(5,0,x,y)
    assert.equal(r.points,18)
    for(const verb of ['咬尾','破标'])assert.equal(r.flags.filter(q=>q.verb===verb).length,9)
    for(let i=0;i<6;i++){
      const h=course(i,x,y)
      for(let j=0;j<9500&&!h.done;j++)h.step(STEP,{})
      assert.ok(h.done)
      assert.equal(h.done.rank,0,'idle course '+i+' at '+x)
    }
  }
})
test('rotating the device cannot renew, retarget, or cancel a locked white shark',()=>{
  const measure=rotate=>{
    const h=course(5)
    h.player.immune=100 // isolate the attack clock from lethal idle hits
    const markers=[]
    for(let j=0;j<9100&&!h.done;j++){
      if(rotate&&j%57===0){
        const w=j%114===0?390:1280,y=w===390?844:720
        const height=fieldHeight(w,y)
        h.resize(height*w/y,height)
      }
      h.step(STEP,{})
      for(const e of h.pop())if(e.kind==='boss'||e.type==='weak'||e.type==='lunge'&&e.boss)markers.push([e.type,j])
    }
    return markers
  }
  const fixed=measure(false),varied=measure(true)
  assert.equal(fixed.length,27);assert.deepEqual(varied,fixed)
})
