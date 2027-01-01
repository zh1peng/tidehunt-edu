import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,readProfile,fishKeys} from '../src/catalog.js'
import {trials} from '../src/trials.js'
import {honors,filePhoto,fileSkill,pinHonor,readHonor} from '../src/accolades.js'
import {dieGeometry} from '../src/foundry.js'
import {rayGeometry,passage} from '../src/manta.js'

test('legacy awards reconstruct only what the saved challenge stars prove',()=>{
  const p=readProfile({medals:[[1,0,0],null,[1,1,1],null,[1,0,1],[1,0,1]],bestChain:41})
  const shelf=honors(p)
  assert.deepEqual(shelf.all.filter(a=>a.earned).map(a=>a.id),[0,1,3,5])
  assert.equal(shelf.all[4].earned,false)
  assert.equal(shelf.all[2].best,0)
  assert.equal(shelf.all[9].best,0)
  assert.equal(shelf.all[10].best,0)
  assert.ok(!pinHonor(p,10))
  assert.equal(p.career.pin,-1)
  assert.ok(pinHonor(p,3))
  assert.equal(honors(p).pinned.title,'沧海遗珠')
  assert.ok(readHonor(p,3))
  assert.equal(honors(p).all[3].new,false)
  assert.equal(readHonor(p,3),false)
  assert.ok(pinHonor(p,3))
  assert.equal(honors(p).pinned,undefined)
})

test('dodge and vent awards are single-voyage records, never added across repeated saves',()=>{
  const p=defaults()
  for(let i=0;i<4;i++)fileSkill(p,{evades:1,crossings:5,firstPearl:true,trial:true,level:2})
  assert.deepEqual(honors(p).all.slice(2,5).map(a=>a.best),[1,0,5])
  fileSkill(p,{evades:2,crossings:7,level:2,firstPearl:true})
  fileSkill(p,{evades:0,crossings:1})
  assert.deepEqual(honors(p).all.slice(2,5).map(a=>a.best),[2,1,7])
})

test('photographs are stored as six flags. The crown requires all eleven other awards',()=>{
  const p=defaults()
  assert.ok(!filePhoto(p,-1));assert.ok(!filePhoto(p,6));assert.ok(!filePhoto(p,1.23))
  for(let i=0;i<5;i++){
    assert.ok(filePhoto(p,i));assert.ok(!filePhoto(p,i))
  }
  p.medals.forEach(row=>row.fill(true))
  p.found=fishKeys
  p.bestChain=40
  p.voyages.wild.wave=6
  fileSkill(p,{evades:2,crossings:6})
  for(let i=0;i<4;i++)p.trials[i].best=trials[i].threshold[2]
  const h=honors(p)
  assert.equal(h.count,10);assert.equal(h.all[11].best,10)
  assert.equal(h.all[10].best,5);assert.equal(h.near,10)
  assert.ok(!pinHonor(p,11))
  filePhoto(p,5)
  assert.equal(honors(p).preferred,11)
  assert.ok(pinHonor(p,11))
  for(let i=0;i<12;i++)assert.ok(readHonor(p,i))
  const final=honors(readProfile(JSON.parse(JSON.stringify(p))))
  assert.equal(final.count,12);assert.equal(final.pinned.id,11);assert.equal(final.fresh.length,0)
})

test('bad career fields do not inject awards or reveal a locked badge',()=>{
  const p=readProfile({career:{dodge:'2',plumes:-6,first:1,photo:64,pin:13,seen:4096}})
  assert.deepEqual(p.career,defaults().career)
  const altered=readProfile({career:{pin:5}})
  assert.equal(honors(altered).pinned,undefined)
  assert.equal(honors(altered).count,0)
})

test('the ray and struck medal use bounded, finite, indexed meshes',()=>{
  for(const g of [rayGeometry(),rayGeometry(false),dieGeometry()]){
    const n=g.attributes.position.count
    assert.ok(n<20000)
    assert.ok(g.index.array.every(i=>i>=0&&i<n))
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
    g.dispose()
  }
})
test('background ray crossings are uncommon, confined to open seas, and fade at both ends',()=>{
  for(const area of [2,3,4])for(let n=0;n<100;n++)assert.equal(passage(n,area,false,1.77),null)
  for(const area of [0,1,5]){
    let count=0
    for(let n=0;n<500;n++){
      const p=passage(n/10,area,false,.46)
      if(!p)continue
      count++
      assert.ok(p.y>.11&&p.y<.4)
      assert.ok(p.width<.341)
      assert.ok(p.opacity<.54)
    }
    assert.ok(count>=140&&count<=215)
  }
})

test('the photo collection routes to the first missing unlocked area and names the final pair',()=>{
  for(let bitmap=0;bitmap<63;bitmap++)for(let level=0;level<6;level++){
    const p=defaults()
    p.career.photo=bitmap
    for(let i=0;i<level;i++)p.medals[i][0]=true
    const card=honors(p).all[10]
    const left=Array.from({length:6},(_,n)=>n).filter(n=>!(bitmap&1<<n))
    assert.equal(card.best,6-left.length)
    assert.equal(card.action,left[0]<=level?'locate:'+left[0]:'map')
    assert.equal(card.goal.includes('尚未留影'),left.length<=2)
    if(card.action!=='map')assert.ok(card.location.startsWith('去'))
  }
})
