import test from 'node:test'
import assert from 'node:assert/strict'
import {readProfile,defaults,getStars} from '../src/catalog.js'

test('older saves preserve all progress and migrate the former combined effects and sea bus',()=>{
 const a=defaults()
 a.medals[0]=[true,true,false];a.skin=1
 a.sound=17;a.last=1;a.high[1]=41903;a.fast[0]=40.72
 a.found.push('grouper','tang');a.eaten.tang=5
 delete a.ambient
 const b=readProfile(a)
 assert.deepEqual(b,{...a,ambient:17})
 b.medals[0][0]=false
 assert.equal(a.medals[0][0],true)
})
test('malformed individual fields cannot erase the rest of the book or become markup',()=>{
 const a=readProfile(JSON.parse('{"__proto__":{"evil":true},"muted":1,"difficulty":"wrong","high":["<b></b>",100],"medals":[[true,false,true],null,[false]],"sound":500,"music":-9,"ambient":0,"mouse":12,"skin":3,"found":["tuna","<b>","tuna",1],"last":99,"eaten":{"tuna":"x","clown":37,"zebra":83}}'))
 assert.equal(a.evil,undefined)
 assert.deepEqual([a.sound,a.music,a.ambient,a.mouse],[100,0,0,1.55])
 assert.deepEqual([a.muted,a.difficulty,a.skin,a.last],[false,'normal',0,1])
 assert.deepEqual(a.high,[0,100,0,0,0,0])
 assert.equal(getStars(a),2)
 assert.deepEqual(a.found,['sunfin','tuna'])
 assert.deepEqual(a.eaten,{clown:37})
 for(const input of [null,undefined,3,[],{},''])assert.deepEqual(readProfile(input),defaults())
})
