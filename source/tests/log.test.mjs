import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,readProfile,reefs,fishKeys,getStars} from '../src/catalog.js'
import {honors} from '../src/accolades.js'
import {Journal,combine,restoreText,backupText} from '../src/log.js'
import {Soundscape} from '../src/audio.js'

function library(){
  let disk=defaults(),writes=0,blocked=false
  return {
    tab:()=>new Journal(readProfile(disk),()=>readProfile(disk),next=>{
      if(blocked)return false
      writes++
      disk=readProfile(next)
      return true
    }),
    deny:x=>blocked=x,read:()=>readProfile(disk),writes:()=>writes
  }
}
test('an idle tab does not overwrite another player session even after a stale checkpoint',()=>{
  const db=library(),a=db.tab(),b=db.tab()
  a.view.sound=21
  a.view.medals[0]=[true,true,true]
  a.view.eaten.sprat=137
  a.view.trials[0]={best:47,runs:1}
  a.view.career.pin=0
  a.sync();b.sync()
  assert.equal(db.writes(),1)
  b.view.ambient=85;b.view.trials[0]={best:23,runs:1}
  b.view.eaten.sprat=53
  b.sync(true,false)
  assert.equal(b.view.sound,78)
  assert.equal(db.read().sound,21)
  b.view.eaten.sprat+=4;b.sync(true,false)
  a.view.music=51;a.sync()
  assert.deepEqual(db.read().trials[0],{best:47,runs:2})
  assert.equal(db.read().eaten.sprat,194)
  assert.equal(db.read().ambient,85)
  assert.equal(db.read().career.pin,0)
  assert.equal(getStars(db.read()),3)
  b.sync(false,true)
  assert.equal(b.view.sound,21)
  assert.equal(b.view.career.pin,0)
  assert.equal(db.writes(),4)
})
test('refused storage retains unsent catches without duplicating the next successful write',()=>{
  const db=library(),a=db.tab()
  a.view.eaten.clown=7;a.sync()
  db.deny(true)
  a.view.eaten.clown=13;assert.ok(!a.sync())
  a.view.eaten.clown=17;assert.ok(!a.sync())
  assert.equal(db.read().eaten.clown,7)
  assert.equal(a.view.eaten.clown,17)
  db.deny(false);assert.ok(a.sync())
  a.sync()
  assert.equal(db.read().eaten.clown,17)
})
test('backup previews are reversible and a repeated merge keeps settings, maxima, unions and shortest times',()=>{
  const a=defaults(),b=defaults()
  a.medals[0]=[true,true,false];b.medals[0]=[true,false,true]
  a.fast[0]=30.247;b.fast[0]=33.1;b.fast[1]=42.6
  b.high[0]=9999;b.voyages.wild.wave=6
  a.eaten.clown=64;b.eaten.clown=42;b.eaten.tuna=9
  a.trials[4]={best:10,runs:2};b.trials[4]={best:5,runs:15}
  a.found.push('clown');b.found.push('tuna')
  b.career.photo=63;b.career.pin=10;b.career.dodge=3
  b.sound=16;b.ambient=12;b.muted=true;b.skin=1
  const output=backupText(b)
  for(const key of ['muted','pin','skin','ambient','sound'])assert.ok(!output.includes('"'+key+'"'))
  const file=restoreText(output),previous=JSON.stringify(a)
  const chosen=combine(a,file)
  assert.equal(previous,JSON.stringify(a))
  assert.equal(chosen.career.pin,-1)
  assert.equal(chosen.skin,0);assert.equal(chosen.muted,false)
  assert.deepEqual(chosen.eaten,{clown:64,tuna:9})
  assert.deepEqual(chosen.fast.slice(0,2),[30.247,42.6])
  assert.deepEqual(chosen.trials[4],{best:10,runs:15})
  assert.equal(chosen.career.plumes,10)
  assert.equal(chosen.career.photo,63)
  assert.equal(getStars(chosen),3)
  assert.deepEqual(combine(chosen,file),chosen)
  assert.equal(honors(chosen).all[9].earned,true)
})
test('reject unrecognized and oversized files and ignore unknown elements in recognized files',()=>{
  for(const x of ['','{}','null','<div>',JSON.stringify(defaults()),' '.repeat(66000)])assert.throws(()=>restoreText(x))
  const b=JSON.parse(backupText(defaults()))
  b.progress.found.push('<script>','cuda','unknown')
  b.progress.music='loud'
  b.progress.high[0]='<img>'
  assert.deepEqual(restoreText(JSON.stringify(b)).found,['sunfin','cuda'])
  assert.equal(restoreText(JSON.stringify(b)).high[0],0)
  b.version=6
  assert.throws(()=>restoreText(JSON.stringify(b)))
})
test('the trial-five legacy minimum never infers extra vent crossings from a different event',()=>{
  for(let i=0;i<6;i++)for(let n=0;n<=15;n++){
    const p=defaults();delete p.career;p.trials[i]={best:n,runs:1}
    const q=readProfile(p)
    assert.equal(q.career.plumes,i===4?n:0)
    assert.equal(honors(q).all[4].earned,i===4&&n>=6)
  }
})
test('a growth chord leaves room for the boss and a rapid dash does not mask trial scoring',()=>{
  let now=40
  class Mixing extends Soundscape {
    get now(){return now}
    cue(key,strength){if(key==='dash')this.lastWave=this.now;this.levels.push([key,strength])}
    bubble(){}sweep(){}
  }
  const s=new Mixing({})
  s.ctx={};s.levels=[]
  const w={player:{x:120},width:1280,tier:3,trial:true}
  const voices=[{type:'fever'},{type:'grow'},{type:'boss'}]
  s.prepare(voices);voices.forEach(e=>s.event(e,w))
  assert.ok(s.levels[0][1]<.16)
  assert.ok(s.levels[1][1]<.25)
  now=43;s.event({type:'dash'},w);now+=.41;s.event({type:'dash'},w)
  assert.ok(s.levels.at(-1)[1]<s.levels.at(-2)[1]*.55)
})
