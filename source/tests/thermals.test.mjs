import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Hunt,STEP,ventRadius,comboLimit} from '../src/hunt.js'
import {playerLengths} from '../src/catalog.js'

function active(tier=0,dir=1,gap=72){
  const h=new Hunt({level:4,width:1280,height:720})
  h.fish=[];h.reinforce=h.healTimer=h.shoal=h.specialTimer=h.ventTimer=9
  const a={x:640,y:h.bottom+20,type:'vent',warn:1.65,until:3.8,erupt:true,t:2.09,id:255}
  h.hazards=[a]
  const p=h.player
  h.tier=tier
  p.len=p.visLen=playerLengths[tier]
  p.immune=0;p.dir=dir;p.x=a.x-dir*(ventRadius(p)+gap);p.y=h.height*.5
  return {h,a,p}
}
function run(h,n,x,y=0,dash=false){
  for(let i=0;i<n;i++)h.step(STEP,{x,y,boost:dash&&i===0})
}

test('a fully crossed jet rewards the dash in both directions and at any stage',()=>{
  for(const dir of [-1,1])for(let tier=0;tier<4;tier++){
    const {h,p}=active(tier,dir)
    h.combo=4;h.chain=.8
    run(h,31,dir,.15,true)
    assert.equal(h.score,350)
    assert.equal(h.crossings,1)
    assert.equal(h.player.hp,3)
    assert.equal(h.evades,0)
    assert.equal(h.combo,4)
    assert(h.chain>1.5&&p.boost<=.43)
    assert.equal(p.immune,0)
    assert.equal(h.pop().filter(e=>e.type==='crossing').length,1)
  }
})
test('a hot plume still hurts a regular swimmer or a stalled dodge',()=>{
  const {h}=active(1)
  run(h,70,1)
  assert.equal(h.hits,1)
  assert.equal(h.crossings,0)
  const {h:w,a,p}=active(0,1,140)
  while(!a.passage&&w.clock<.25)w.step(STEP,{x:1,boost:w.clock===0})
  assert(a.passage)
  p.dash=0;p.vx=0
  run(w,50,0)
  assert.equal(w.hits,1)
  assert.equal(w.score,0)
})
test('the same eruption cannot be farmed twice and does not start an empty combo',()=>{
  const {h,a,p}=active()
  run(h,25,1,0,true)
  assert.equal(h.crossings,1)
  assert.equal(h.chain,0)
  p.boost=0;p.x=a.x+122
  run(h,35,-1,0,true)
  assert(p.x<a.x-ventRadius(p))
  assert.equal(h.score,350)
  assert.equal(h.crossings,1)
  assert.equal(h.hits,0)
})
test('escaping from the middle or turning back before the far edge gives no points',()=>{
  const {h,p,a}=active()
  p.x=a.x
  run(h,20,1,0,true)
  assert.equal(h.crossings,0)
  assert.equal(h.hits,0)
  const u=active()
  run(u.h,10,1,0,true)
  assert(u.a.passage)
  u.p.dash=0;u.p.vx=-391
  run(u.h,28,-1)
  assert.equal(u.h.crossings,0)
  assert.equal(u.h.hits,0)
})
test('rare finds can extend a chain without overfilling the meter or banking endless time',()=>{
  const {h}=active()
  h.skin=3
  h.holdChain(2.25)
  assert.equal(h.chain,0)
  h.combo=2;h.chain=2.31
  for(let i=0;i<20;i++)h.holdChain(2.25)
  assert(h.chain>comboLimit(3))
  assert.equal(h.chain,h.chainMax)
  assert(h.chain<4.6)
  run(h,625,0)
  assert.equal(h.combo,0)
})
