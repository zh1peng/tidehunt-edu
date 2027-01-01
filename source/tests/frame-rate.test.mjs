import test from 'node:test'
import assert from 'node:assert/strict'
import {FrameRate} from '../src/frame-rate.js'
const see=(r,rate,seconds,dynamic=true)=>{
  let changes=0
  for(let i=0;i<rate*seconds;i++)if(r.sample(1/rate,dynamic))changes++
  return changes
}
test('a performance dip lowers resolution, then three stable periods recover it in small increments',()=>{
  const r=new FrameRate()
  assert.equal(see(r,35,3),1)
  assert.equal(r.scale,.86)
  assert.equal(see(r,60,6),0)
  see(r,60,5);assert.equal(r.scale,.93)
  see(r,60,9);assert.equal(r.scale,1)
})
test('repeated pressure reaches a bounded floor and an unsuccessful increase backs off',()=>{
  const r=new FrameRate()
  assert.equal(see(r,30,15),3)
  assert.equal(r.scale,.62)
  see(r,60,10);assert.equal(r.scale,.69)
  see(r,30,4)
  assert.equal(r.scale,.62)
  see(r,60,25);assert.equal(r.scale,.62)
  see(r,60,16);assert.ok(r.scale>.62)
})
test('explicit settings and time spent offscreen never trigger automatic resizes',()=>{
  const r=new FrameRate()
  for(let i=0;i<100;i++)for(const gap of [0,NaN,1,10,300,-1])assert.equal(r.sample(gap,true),false)
  assert.equal(see(r,16,31,false),0)
  assert.equal(r.fps,16)
  assert.equal(r.scale,1)
  r.reset()
  assert.equal(see(r,60,81),0)
})
