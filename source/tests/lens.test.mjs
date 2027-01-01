import test from 'node:test'
import assert from 'node:assert/strict'
import {Composition,fitFilm,filmWindow,covers,needsRefinement,pickSubject} from '../src/lens.js'
const near=(p,q)=>p.forEach((v,i)=>assert.ok(Math.abs(v-q[i])<1e-8,v+' != '+q[i]))

test('zoom gestures preserve the scene point under each finger, even after a pan',()=>{
  const a=new Composition(.622,.413)
  const t=a.project(.67,.21)
  a.scale(2.7,.67,.21)
  near(a.project(.67,.21),t)
  a.pan(.44,.597)
  a.focus(.38,.27)
  a.reframe(3.45)
  near(a.subject(),[.38,.27])
  a.pan(-10,55)
  near(a.project(0,1),[0,1])
  a.scale(.2)
  assert.equal(a.zoom,1)
  near(a.project(.33,.19),[.33,.19])
  a.reset()
  near(a.subject(),[.622,.413])
})

test('high quality virtual viewports cover the whole crop, respecting GPU limits at all edges',()=>{
  let cases=0
  for(const [w,h] of [[3840,2160],[3840,1440],[2055,3126],[1440,2560],[960,1900]]){
    for(const max of [4096,8192,16384])for(const z of [1,1.25,1.292,1.55,1.73,2.25,3.28,3.5]){
      const s=new Composition()
      s.scale(z)
      for(let y=0;y<=5;y++)for(let x=0;x<=5;x++){
        s.pan(x/5,y/5)
        const box=filmWindow(s,w,h,max)
        assert.ok(Math.max(box.W,box.H)<=max)
        assert.ok(covers(box,s))
        assert.ok(!needsRefinement(box,s,max),'refinement must settle on small GPUs')
        cases++
      }
    }
  }
  assert.equal(cases,4320)
})

test('autofocus ignores lone particles, resolves near misses and leaves open water alone',()=>{
  const mask=new Uint8Array(41*41*4)
  const hit=(x,y)=>{mask[(x+y*41)*4]=255}
  assert.equal(pickSubject(mask),null)
  hit(20,20)
  assert.equal(pickSubject(mask),null)
  for(let y=23;y<=25;y++)for(let x=16;x<=22;x++)hit(x,y)
  near(pickSubject(mask),[0,4/41])
  for(let y=19;y<=21;y++)for(let x=19;x<=21;x++)hit(x,y)
  near(pickSubject(mask),[0,0])
})

test('capture resolution keeps viewport aspect within one pixel on phones, 4:3 and ultrawide displays',()=>{
  for(const [vw,vh] of [[320,568],[390,844],[1440,900],[2256,1504],[1280,720],[1152,1152],[3440,1440]]){
    const [w,h]=fitFilm(vw,vh,2560,4160000)
    assert.ok(w*h<4163000)
    assert.ok(Math.max(w,h)<=2560)
    assert.ok(Math.min(Math.abs(w-h*vw/vh),Math.abs(h-w*vh/vw))<1)
  }
})
