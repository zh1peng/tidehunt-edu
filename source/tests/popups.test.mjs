import test from 'node:test'
import assert from 'node:assert/strict'
import {popupSlot} from '../src/popups.js'
import {rnd,preciseTime} from '../src/catalog.js'

test('numbers stay in the viewport for their entire rise, including burst catches',()=>{
  const r=rnd(837)
  for(const [w,h] of [[320,568],[704,396],[390,844],[1280,720],[2560,1080]]){
    const stacks=[]
    for(let i=0;i<150;i++){
      const from={x:r()*w,y:r()*h,w:59,h:23,gap:46}
      const slot=popupSlot(from,{w,h},stacks,i%4===3)
      if(!slot)continue
      const {x,y,w:sw,h:sh,rise}=slot
      assert(x-sw*.5>=0&&x+sw*.5<=w)
      assert(y+sh*.5<=h&&y-sh*.5-rise>=0)
      stacks.push({x,y:y-rise/2,w:sw,h:sh+rise})
      if(stacks.length>7)stacks.shift()
    }
  }
})
test('at the ceiling, points fall beside or below the objective instead of over it',()=>{
  const objective={x:640,y:50,w:310,h:100}
  const s=popupSlot({x:640,y:80,w:62,h:24,gap:70},{w:1280,h:720},[objective],true)
  assert(s.y-s.rise-12>100||Math.abs(640-s.x)>186)
})
test('displayed trial time cannot round down to a missed medal',()=>{
  assert.equal(preciseTime(62.0000000001),'01:02.0')
  assert.equal(preciseTime(62.0083333333),'01:02.1')
  assert.equal(preciseTime(59.97),'01:00.0')
})


import {quietZone} from '../src/popups.js'
test('feedback attenuates where a moving mouth or weak point crosses it without moving the label',()=>{
  const label={x:170,y:268,w:62,h:21}
  let prev=1
  for(let x=0;x<=170;x++){
    const v=quietZone(label,[{x,y:268,w:29,h:35}])
    assert(v<=prev)
    if(x<108)assert.equal(v,1)
    prev=v
  }
  assert(prev<.06)
  assert.deepEqual(label,{x:170,y:268,w:62,h:21})
})
