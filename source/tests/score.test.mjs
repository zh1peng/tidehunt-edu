import assert from 'node:assert/strict'
import test from 'node:test'
import {musicTime,errorTime,raceLength,soundtrack,strongBeat,beatWindow,period} from '../src/score.js'
import {Hunt,STEP} from '../src/hunt.js'
import {startSlot} from '../src/hud-space.js'
import {fieldHeight} from '../src/catalog.js'

test('the trial lead-in and all twenty downbeats keep their alignment after a loop',()=>{
  const h=new Hunt({level:3,trial:true})
  const t=h.trial
  h.ready=2.25
  const lead=musicTime(h)
  h.ready=0
  assert(Math.abs(errorTime(lead+2.25,musicTime(h)))<1e-5)
  for(let i=0;i<20;i++){
    h.clock=beatWindow+i*period
    t.bloom(h)
    assert(t.target.beatPeak)
    for(const lag of [0,.032,.09,.2]){
      const sample=musicTime(h,lag)
      assert(Math.abs(errorTime(sample-lag,strongBeat+i*period+raceLength))<1e-6)
    }
  }
})
test('the live mix follows play mode, the white shark and its victory',()=>{
  const g=new Hunt({level:5})
  assert.equal(soundtrack(null),'harbor')
  assert.equal(soundtrack(g),'hunt')
  g.startBoss()
  assert.equal(soundtrack(g),'apex')
  g.finish(true)
  assert.equal(soundtrack(g),'laurel')
  assert.equal(soundtrack(new Hunt({trial:true,level:5})),'apex')
  assert.equal(soundtrack(new Hunt({level:1,trial:true})),'race')
})
test('on a green light, the trial shark aims at the current depth, even with vertical momentum',()=>{
  for(const v of [-393,-160,0,240,393]){
    const h=new Hunt({trial:true,level:5})
    const t=h.trial
    h.player.y=t.target.y-7;h.player.vy=v
    h.telegraph(h.boss)
    assert(Math.abs(h.boss.y-t.target.y)<t.target.r)
    h.player.immune=5
    for(let i=0;i<355;i++)h.step(STEP,{x:0,y:1})
    assert.equal(t.buoys,1)
  }
})
test('a countdown never lands on the player or the first trigger',()=>{
  for(const [W,H] of [[390,844],[320,568],[844,390],[1280,720],[3840,1080]]){
    const height=fieldHeight(W,H),width=W*height/H
    for(let level=0;level<6;level++){
      const h=new Hunt({width,height,trial:true,level}),s=W/width
      const face={x:h.player.x*s,y:h.player.y*s,w:h.power*s,h:61}
      const item=startSlot(h,W,H,Math.min(H*.14,W*.225),{},[face])
      assert(item.cost<1e6)
      assert(Math.abs(face.x-item.x)>(face.w+item.w)/2||Math.abs(face.y-item.y)>(face.h+item.h)/2)
    }
  }
})
test('the opening plume gives time to line up without charging headfirst into a waiting giant',()=>{
  const x=844,y=390,H=fieldHeight(x,y),W=x*H/y
  const h=new Hunt({width:W,height:H,trial:true,level:4})
  for(let j=0;j<3.16/STEP;j++)h.step(STEP,{pointer:{x:W*.5-117,y:410}})
  assert.equal(h.player.hp,3)
  assert(h.fish.every(f=>f.mode!=='windup'&&f.mode!=='charge'))
})
