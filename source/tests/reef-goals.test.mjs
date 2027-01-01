import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Hunt,STEP} from '../src/hunt.js'
import {harvestStage,preyLesson} from '../src/objectives.js'
import {fishes,playerLengths,reefs} from '../src/catalog.js'

test('area lessons present newly edible local species at each growth step',()=>{
  for(let level=0;level<6;level++){
    const h=new Hunt({level})
    for(let tier=1;tier<=3;tier++){
      const unlock=preyLesson(h,tier)
      if(level===5&&tier===3)assert.equal(unlock.length,0)
      else assert(unlock.length>0)
      for(const key of unlock){
        assert(fishes[key].len<=playerLengths[tier]&&fishes[key].len>playerLengths[tier-1])
        assert(h.cfg.food.includes(key)||h.cfg.danger.includes(key)||h.fish.some(f=>f.key===key))
      }
    }
  }
})
function pearl(takeAt){
  const h=new Hunt({level:2})
  const p=h.player
  h.special=3;h.tier=2;h.xp=210;p.len=186
  h.hazardsStep(STEP)
  assert.equal(harvestStage(h),'rare')
  const a=h.hazards.find(a=>a.rare)
  p.x=a.x;p.y=a.y;h.waveClock=takeAt
  h.hazardsStep(STEP)
  return h
}
test('the pearl bonus is limited to the first opening and can coexist with one hit',()=>{
  assert.equal(pearl(.72).special,3)
  for(const t of [1.04,2.73,4.58]){
    const h=pearl(t)
    assert.equal(h.special,4)
    assert.equal(h.firstPearl,true)
    assert.equal(h.score,3750)
    assert(h.cfg.test(h))
    h.hits=1
    assert(h.cfg.test(h))
    h.hits=2
    assert(!h.cfg.test(h))
    h.hazardsStep(STEP)
    assert.equal(h.score,3750)
  }
  assert.equal(pearl(4.65).special,3)
  const late=pearl(7.5)
  assert.equal(late.special,4)
  assert.equal(late.score,1250)
  assert(!late.firstPearl)
  assert(!late.cfg.test(late))
})
test('water hazards award distinct medals and a shield can absorb a blow',()=>{
  for(const [level,key,cause] of [[3,'shocks','水母放电'],[4,'scalds','热泉喷发']]){
    const h=new Hunt({level,skin:1})
    const p=h.player
    p.shield=1;p.immune=0
    h.damage({x:p.x+8,y:p.y},cause)
    assert.equal(h[key],0)
    assert(h.cfg.test(h))
    p.immune=0
    h.damage({x:p.x-8,y:p.y},cause)
    assert.equal(h[key],1)
    assert(!h.cfg.test(h))
    if(level===4){
      h.crossings=1
      assert(!h.cfg.test(h))
      h.crossings++
      assert(h.cfg.test(h))
    }
  }
})
test('mid-size endless relief schools are edible and only replace rift shoals after growth',()=>{
  for(let level=0;level<reefs.length;level++)for(const tier of [0,1,2]){
    const h=new Hunt({endless:true,level})
    h.fish=[]
    h.tier=tier;h.player.len=playerLengths[tier];h.shoal=0
    h.replenish(STEP)
    const school=h.fish.filter(f=>f.school!=null)
    assert(school.length>=4)
    for(const f of school){
      assert(f.len<=h.power)
      assert.equal(['mackerel','mahi'].includes(f.key),level===4&&tier>0)
    }
  }
})

