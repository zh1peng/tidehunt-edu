import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Hunt,bodyPoint,STEP} from '../src/hunt.js'
import {setTurn,heading,splitSchool} from '../src/steering.js'

test('reversing midway through a bank preserves the mouth location, even on a dive',()=>{
  for(let k=0;k<=100;k++)for(const pitch of [-.853,.171,.94]){
    const f={x:92,y:305,dir:-1,pitch,len:244,turn:k*.01}
    const start=bodyPoint(f)
    setTurn(f,1)
    const after=bodyPoint(f)
    assert(Math.hypot(start.x-after.x,start.y-after.y)<1e-10)
  }
})

test('rapid alternating commands never teleport a fully grown mouth through the body',()=>{
  const h=new Hunt({level:2})
  const p=h.player
  p.len=p.visLen=244
  let max=0
  for(let i=0;i<90;i++){
    const m=bodyPoint(p)
    h.control({x:(Math.floor(i/6)%2?1:-1),y:.25},STEP)
    const len=Math.hypot(p.mouth.x-m.x,p.mouth.y-m.y)
    max=Math.max(max,len)
    assert(len<41)
  }
  assert(max>13)
})

test('a marked predator brakes and turns without biting through the player',()=>{
  const h=new Hunt({level:4})
  h.fish=[];h.player.immune=0;h.waveClock=9
  const f=h.spawn('marlin',71,320,-1,{mark:true,age:2.4,cool:4.4})
  const p=h.player
  p.x=146;p.y=320
  h.fishStep(f,STEP)
  assert.equal(f.dir,1)
  assert.equal(f.turn,1)
  assert(heading(f)<-.99&&f.bankDelay>.3)
  for(let i=0;i<36;i++){
    const m=bodyPoint(f,.355)
    p.x=m.x;p.y=m.y
    h.fishStep(f,STEP)
  }
  assert.equal(h.hits,0)
  for(let i=0;i<16;i++)h.fishStep(f,STEP)
  assert.equal(h.hits,1)
})

test('head-on crossing fish choose opposite sides before overlap',()=>{
  const h=new Hunt()
  h.fish=[]
  const a=h.spawn('tang',350,360,1),b=h.spawn('tang',501,360,-1)
  const sa=splitSchool(h,a,a.vx,0,3),sb=splitSchool(h,b,b.vx,0,3)
  assert(a.x+a.len*.5<b.x-b.len*.5)
  assert(sa.vy*sb.vy<0)
  assert(Math.abs(sa.vy)>8)
})

test('a school parts before the king shark enters its lane',()=>{
  const h=new Hunt({level:5})
  h.fish=[]
  h.startBoss()
  const b=h.boss
  h.telegraph(b,1)
  b.y=374;b.pitch=0;b.aimY=0
  const a=h.spawn('sprat',521,363,1)
  const c=h.spawn('sprat',623,387,-1)
  const sa=splitSchool(h,a,a.vx,0,3),sc=splitSchool(h,c,c.vx,0,3)
  assert(sa.vy< -140&&sc.vy>140)
})
