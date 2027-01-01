import test from 'node:test'
import assert from 'node:assert/strict'
import {liftThermal,laneCutout,missionSlot,playerPennant} from '../src/hud-space.js'

test('thermal warning stays above both lower instruments and the current tip',()=>{
  const boxes={growth:{x:116,y:763,w:207,h:68},dash:{x:335,y:768,w:72,h:92},tip:{x:195,y:681,w:265,h:30}}
  assert.equal(liftThermal(80,787,16,boxes),642)
  assert.equal(liftThermal(358,787,16,boxes),698)
  assert.equal(liftThermal(80,494,16,boxes),494)
  assert.equal(liftThermal(198,780,19,{}),780)
})
test('moving arrow exclusion follows the head, trunk and tail on tilted charges',()=>{
  const player={x:620,y:320,visLen:186,len:186,dir:1,turn:0,pitch:.21}
  const a=.21
  for(const dir of [1,-1]){
    const angle=a+(dir===1?0:Math.PI)
    const x=620-390*Math.cos(angle),y=320-390*Math.sin(angle)
    const mask=laneCutout({player},1,x,y,angle,780,60)
    assert.equal(mask.match(/radial-gradient/g).length,3)
    assert(!/NaN|undefined/.test(mask))
    assert.equal(laneCutout({player},1,x,y+350,angle,780,60),'')
  }
})
test('a pennant overlapping the objective docks the mission clear of the player',()=>{
  const original=globalThis.innerWidth
  try{
    globalThis.innerWidth=844
    const p={x:440,y:188,visLen:244,pitch:0}
    const scale=390/720
    const marker=playerPennant(p,scale)
    const rect=(x,w)=>({x,w,y:marker.y,h:46})
    const boxes={score:rect(82,140),tools:rect(710,192),mission:rect(422,159)}
    const collision=[{...marker,x:396}]
    const shift=missionSlot(844,boxes,collision)
    assert(shift!==null)
    assert(Math.abs(shift)>65)
  }finally{if(original===undefined)delete globalThis.innerWidth;else globalThis.innerWidth=original}
})
