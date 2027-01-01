import test from 'node:test'
import assert from 'node:assert/strict'
import {travelInCurrent} from '../src/kelp.js'
import {lattice,density} from '../src/volume.js'
import {rnd} from '../src/catalog.js'

test('current streamlines integrate the same surge and slack as the world',()=>{
  const force=t=>Math.max(0,Math.min(1,t,10.5-t))
  const dt=1/120
  let integral=0
  for(let i=0;i<1260;i++){
    integral+=force(dt*(i+.5))*dt
    assert(Math.abs(travelInCurrent((i+1)*dt)-integral)<1e-9)
  }
})
test('suspended material has continuous boundaries in each spatial direction',()=>{
  const random=rnd(527975),n=lattice(7,random)
  for(let i=0;i<180;i++){
    const x=random()*4-2,y=random()*12-6,z=random()*43
    const v=n(x,y,z)
    assert(v>=0&&v<=1&&Math.abs(n(x+1,y-1,z+2)-v)<1e-12)
  }
})
test('every vent uses a single compact volume with independent motion channels',()=>{
  const tex=density()
  assert.equal(tex,density())
  assert(tex.image.data.byteLength<512*1024)
  assert(tex.image.data.some(a=>a>224)&&tex.image.data.some(a=>a<24))
})


import {inJet,ventRise,ventRadius} from '../src/hunt.js'
import {ventPhase} from '../src/thermal.js'

test('the leading edge drawn for a rising jet is the damaging wavefront',()=>{
  const a={x:345,y:1320,t:0,erupt:false,warn:1.65,until:3.8}
  for(const len of [94,138,186,244])for(let frame=0;frame<456;frame++){
    a.t=frame/120;a.erupt=a.t>=a.warn
    const fx=ventPhase(a)
    const p={x:a.x,y:a.y-fx.tip-.1,len}
    if(p.y>=0)assert(!inJet(a,p))
    else assert.equal(inJet(a,{...p,y:0}),a.t<a.until-.22)
    if(fx.tip>1&&fx.tip<a.y&&a.t<a.until-.22){
      assert.equal(fx.tip,ventRise(a))
      assert(inJet(a,{...p,y:p.y+.2}))
      assert(!inJet(a,{...p,y:p.y+.2,x:a.x+ventRadius(p)+.01}))
    }
  }
})
