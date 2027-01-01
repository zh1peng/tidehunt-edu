import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCard} from '../src/school/program.js'
import {twinCard,twinStops,bookOf} from '../src/school/term/mirror.js'
import {family} from '../src/school/term/profile.js'
import {proofOrder} from '../src/school/term/strand.js'
import {shopID,pairs} from '../src/school/term/workshop.js'
import {pairings} from '../src/school/term/bench.js'
const all=family('workshop')
test('diagrams | every revealed quantity is the answer for the original givens, including the unit, with no request to do it again',()=>{
 for(const {id} of all){
   const c=makeCard(id,true,62078),t=twinCard(id)
   const selected=t.rows.flatMap(r=>r.parts).filter(x=>x.on)
   assert.ok(selected.every(x=>x.kind===(c.concept===8?'clam':'pearl')))
   assert.equal(selected.reduce((n,q)=>n+q.count,0),c.reviewValue)
   assert.equal(t.chooseOne,c.concept===7)
   assert.equal(t.story,c.steps[0].cue)
   assert.equal(t.ask,c.steps[0].ask)
   assert.deepEqual(t.reply,c.successVoice)
   assert.deepEqual(t.read,c.steps[0].voice.slice(0,-1))
   assert.ok(!t.line.includes('？'))
 }
 assert.deepEqual(twinStops([{id:'__proto__'},{id:'words-7'},{id:'workshop-1'}]),[])
 assert.equal(twinCard('glyph-86'),null)
})
test('diagrams | two readings of each of the 13 contrasts can be reconstructed from the same local stamp',()=>{
 for(const [a,b] of pairings)for(const [index] of pairs.entries())for(const i of [0,1]){
   const one=shopID(index,a,i),two=shopID(index,b,i)
   const turns=[{id:one},{id:'broken-43'},{id:two}]
   const {show,sheets}=bookOf(turns)
   assert.deepEqual(show,[false,false])
   assert.deepEqual(sheets.map(x=>x.id),[one,two])
   assert.notEqual(sheets[0].story+sheets[0].ask,sheets[1].story+sheets[1].ask)
   if(a===7&&b===8){
     assert.equal(sheets[0].reviewValue,sheets[1].reviewValue)
     assert.notEqual(sheets[0].unit,sheets[1].unit)
   }
 }
})
test('diagrams | tab order goes left-to-right and top-to-bottom. Answers do not move with hidden indices',()=>{
 for(const [width,height] of [[320,480],[480,320],[390,844],[1340,620]])for(const {id} of all){
   const s=makeCard(id,true,0).steps[2]
   const sites=s.picks.map((pick,i)=>({i,pick}))
   const ids=proofOrder({width,height,currentStep:s,sites})
   assert.equal(ids.at(-1),s.board.send)
   const rows=ids.slice(0,-1).map(j=>s.picks[j])
   if(width/height<=1.33||s.board.rows<3){
     assert.deepEqual(rows,rows.slice().sort((a,b)=>a.row-b.row||a.col-b.col))
   }
   if(s.board.groups)for(let j=0;j<rows.length;j+=2){
     assert.equal(rows[j].kind,'clam')
     assert.equal(rows[j+1].kind,'pearl')
     assert.equal(rows[j].row,rows[j+1].row)
   }
 }
})

