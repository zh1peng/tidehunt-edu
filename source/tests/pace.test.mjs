import test from 'node:test'
import assert from 'node:assert/strict'
import {validSplits,opponentAt,betterRecord,splitLabel,raceSeconds} from '../src/pace.js'
import {trials,fileTrial} from '../src/trials.js'
import {defaults,readProfile} from '../src/catalog.js'
import {combine,restoreText,backupText} from '../src/log.js'

test('personal best uses the actual split, even for a 6-point delivery and a late double',()=>{
  assert.deepEqual(raceSeconds,trials.map(t=>t.duration))
  const pace=[1900,3400,3400,3400,3400,3400,3400,4400,4400]
  assert.ok(validSplits(pace,9,2))
  for(const [time,n] of [[0,0],[1.899,0],[1.9,1],[3.399,1],[3.4,7],[4,7],[4.4,9],[65,9]])assert.equal(opponentAt(pace,time),n)
  assert.deepEqual(splitLabel(9,7,4),['behind','落后',3])
  assert.deepEqual(splitLabel(9,7,8),['ahead','领先',1])
  assert.equal(splitLabel(9,7,7)[0],'level')
  assert.equal(splitLabel(9,null,6)[0],'ready')
  assert.equal(splitLabel(9,9,10)[0],'record')
})
test('merging preserves the winning split chart. A tie selects the first to reach the score',()=>{
  const a=defaults(),b=defaults()
  fileTrial(a,{level:1,points:3,splits:[981,1562,2400],rank:0})
  fileTrial(b,{level:1,points:3,splits:[1100,1500,2250],rank:0})
  assert.equal(betterRecord(a.trials[1],b.trials[1]),b.trials[1])
  const c=combine(a,restoreText(backupText(b)))
  assert.deepEqual(c.trials[1].pace,[1100,1500,2250])
  fileTrial(c,{level:1,points:2,splits:[510,1410],rank:0})
  assert.deepEqual(c.trials[1].pace,[1100,1500,2250])
  const legacy=defaults()
  legacy.trials[1].best=4
  assert.equal(combine(c,legacy).trials[1].pace,undefined)
  fileTrial(c,{level:1,points:4,splits:[700,1400,2200,3101],rank:0})
  assert.deepEqual(c.trials[1].pace,[700,1400,2200,3101])
})
test('a bad sequence never removes the score or produces fabricated pace data',()=>{
  for(const pace of [[0,-1],[900,12],[0,64000],[542,901.25],[1],['3',6],[],null,undefined]){
    const a=readProfile({trials:[{best:2,runs:7,pace}]})
    assert.deepEqual(a.trials[0],{best:2,runs:7})
  }
  assert.equal(validSplits(Array(513).fill(0),513,0),false)
})
