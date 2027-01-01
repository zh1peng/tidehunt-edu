import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {Wake} from '../src/wake.js'
import {Membrane} from '../src/membrane.js'
import {entrance} from '../src/apex.js'
import {Hunt,STEP} from '../src/hunt.js'
import {setTurn} from '../src/steering.js'

test('the shark actually approaches from the side the shadow passed into',()=>{
  for(const width of [628,830,1280,1900]){
    for(const dir of [-1,1]){
      const h=new Hunt({level:5,width})
      h.player.x=width*(.5+dir*.21)
      h.startBoss()
      const b=h.boss
      h.player.x=width-h.player.x
      const start=entrance(b,width,h.height)
      assert.equal(start.dir,-dir)
      assert.equal(start.power,0)
      let x=start.x
      while(b.mode==='approach'){
        const next=entrance(b,width,h.height)
        assert((next.x-x)*dir<=1e-5)
        x=next.x
        h.bossStep(STEP)
      }
      assert.equal(b.dir,dir)
      assert(Math.abs(x-width*.5)>width*.5)
      assert.equal(b.mode,'windup')
    }
  }
})

test('tip wake has a frame-rate independent lifetime and bounded geometry',()=>{
  for(const step of [1/240,1/120,1/60,1/16,.1]){
    const trail=new Wake(new Scene()),h=new Hunt(),p=h.player
    p.vx=853
    for(let i=0;i<4/step;i++){
      if(i%41===0)setTurn(p,-p.dir)
      p.phase+=step*12
      trail.update(p,step,1280,720,true)
      assert(trail.samples.length<=68)
    }
    assert(trail.mesh.visible)
    assert(trail.positions.array.every(Number.isFinite))
    assert(trail.wave.array.every(Number.isFinite))
    const n=trail.mesh.geometry.drawRange.count
    assert(n>=580&&n<=804)
    for(let i=0;i<.66/step+1;i++)trail.update(null,step,1280,720)
    assert(!trail.mesh.visible)
    assert.equal(trail.samples.length,0)
  }
})

test('the glass texture reads stay in-bounds near screen corners, when rotating or scaling',()=>{
  const glass=new Membrane(new Scene())
  const h=new Hunt()
  const p=h.player
  p.visLen=244
  const sea={w:1280,h:720,amb:1.22,detail:1}
  for(const [w,k] of [[320,740],[390,844],[844,390],[1280,720],[3840,2160]]){
    for(const dpr of [.59,1,1.5]){
      const width=Math.floor(w*dpr),height=Math.floor(k*dpr)
      sea.w=w;sea.h=k
      let copied=0
      const renderer={getRenderTarget:()=>null,getDrawingBufferSize:v=>v.set(width,height),copyFramebufferToTexture(tex,at){
        copied++
        assert(at.x>=0&&at.y>=0)
        assert(at.x+tex.image.width<=width&&at.y+tex.image.height<=height)
      }}
      for(const x of [0,w*.5,w])for(const y of [0,k*.5,k]){
        p.x=x;p.y=y
        glass.show(p,sea,1/60,1)
        glass.capture(renderer)
        assert(glass.u.copyBox.value.toArray().every(Number.isFinite))
      }
      assert.equal(copied,9)
    }
  }
  // At 3x zoom, only the central third is being copied. copyBox is in
  // original world coordinates while the texture is in local film pixels.
  sea.w=1280;sea.h=720;p.x=585;p.y=325
  glass.show(p,sea,0,1)
  const crop={width:2560,height:1440,viewport:{x:-2560,y:-1440,z:7680,w:4320}}
  glass.capture({getRenderTarget:()=>crop,copyFramebufferToTexture(tex,at){
    const [x,y,w,h]=glass.u.copyBox.value.toArray()
    assert.equal(x*6-2560,at.x)
    assert.equal(y*6-1440,at.y)
    assert.equal(w*6,tex.image.width)
    assert.equal(h*6,tex.image.height)
    assert(at.x>=0&&at.x+tex.image.width<=2560&&at.y>=0&&at.y+tex.image.height<=1440)
  }})
  const where={x:200,y:202,sx:235,sy:177}
  glass.strike(where)
  assert(glass.u.strike.value.x>0&&glass.u.strike.value.y>0)
  glass.show(p,sea,.15,0)
  assert(glass.mesh.visible)
  glass.show(p,sea,.254,0)
  assert(!glass.mesh.visible)
})


test('a shed boss wake keeps its colour and its newest cross-section is fully transparent as it recedes',()=>{
  const trail=new Wake(new Scene()),h=new Hunt()
  const shark={...h.player,id:28,boss:true,aimX:1,aimY:0}
  for(let k=0;k<18;k++){
    shark.x+=14
    trail.update(shark,1/60,1280,720,true)
  }
  const rgb=trail.hue.array.slice(0,3)
  assert(Math.abs(rgb[0]-.49)<1e-6)
  for(let k=0;k<25;k++){
    trail.update(null,1/60,1280,720)
    assert(trail.mesh.visible)
    const first=4*(trail.samples.length-1)
    for(let j=0;j<4;j++){
      assert.equal(trail.wave.getZ(first+j),0)
      assert.deepEqual(trail.hue.array.slice(3*(first+j),3*(first+j+1)),rgb)
    }
  }
})

import {appearance} from '../src/individual.js'
test('school members keep a visual identity across frames and gold markings stay distinct',()=>{
  const base=appearance(undefined,'sunfin',0,0)
  assert.equal(base.angle,0)
  assert.equal(base.motion,1)
  const colors=new Set()
  for(let id=1;id<=90;id++){
    const f=appearance(id,'angler',5,19)
    const g=appearance(id,'angler',.2,2)
    const gold=appearance(id,'angler',5,19,true)
    colors.add(f.warmth)
    assert.equal(f.warmth,g.warmth)
    assert.equal(f.reflectance,g.reflectance)
    assert(Math.abs(f.warmth)>=Math.abs(gold.warmth))
    assert(f.lamp>=.47&&f.lamp<=1)
    assert(Math.abs(f.angle)<.18)
    assert(Math.abs(f.roll)<.2)
    assert(Object.values(f).every(Number.isFinite))
  }
  assert.equal(colors.size,90)
})
