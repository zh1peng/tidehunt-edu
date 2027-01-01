// Reproduce a tester's concrete shortcut with no access to the clue.
// This is a check for an exploitable curriculum pattern, not a child's score.
import {prepare} from '../../src/school/program.js'
import {readLedger,mark} from '../../src/school/ledger.js'
import {createHash} from 'node:crypto'
import {Run} from '../../src/school/cards.js'
import assert from 'node:assert/strict'
const opts={term:true,track:'math',challenge:true,level:0,focus:'choice'}
const spells={},seen=new Set()
const seeds=Number(process.argv[2]||128)
const gaps=[0,0,0],positions=[0,0,0],labels={}
let solved=0,hits=0,total=0,paired=0,perfect=0,consecutive=0
const step=(r,t)=>r.reach(r.step.picks.findIndex(p=>p.label===String(t)))
const sample=card=>{
  const r=new Run(card),raw=r.step.picks.map(p=>Number(p.label)).filter(Number.isFinite).sort((a,b)=>b-a)
  const [x,y]=raw
  const op=total%2?'×':'＋'
  step(r,x);step(r,op)
  const right=step(r,y).ok
  const shape=card.concept?'×':'＋'
  const score=Number(op===shape)
  hits+=score;total++;solved+=Number(right)
  labels[shape]=(labels[shape]||0)+1
  const extra=raw.find(n=>!card.values.includes(n))
  gaps[raw.indexOf(extra)]++
  const numbers=r.step.cue.match(/[0-9]+/g).map(Number)
  const index=numbers.indexOf(extra)
  if(index>=0)positions[index]++
  return right
}
for(let seed=0;seed<seeds;seed++){
  const data=readLedger()
  let last=false
  for(let round=0;round<4;round++){
    const layout=(1850521358+seed*2017+round*811)>>>0
    const cards=prepare(data,opts,layout)
    const pattern=cards.map(c=>c.concept?'×':'＋').join('')
    spells[pattern]=(spells[pattern]||0)+1
    const contrast=cards.some((a,i)=>cards.some((b,j)=>j>i&&a.values.join('.')===b.values.join('.')&&a.context===b.context&&a.concept!==b.concept))
    if(contrast)paired++
    const clean=cards.map(c=>sample(c)).every(Boolean)
    if(clean){perfect++;if(last)consecutive++}
    last=clean
    for(const c of cards)mark(data,c.id,'own',undefined,true,c.seed)
    seen.add(createHash('sha256').update(cards.map(c=>c.id).join('_')).digest('hex'))
  }
}
console.log({total,solved,hits,perfect,consecutive,paired,gaps,positions,labels,spells,layouts:seen.size})
if(!process.argv.includes('--baseline')){
  assert.ok(total>0)
  assert.ok(solved/total<.28,'the numeric shortcut still works too often')
  assert.ok(Math.abs(hits/total-.5)<.055,'alternating signs remains informative')
  assert.ok(Math.abs(labels['＋']/total-.5)<.06)
  assert.ok(Object.keys(spells).length>=12)
  assert.ok(positions.every(n=>n>total*.22)&&positions.reduce((a,b)=>a+b)===total)
  assert.ok(gaps.every(n=>n>=total*.1)&&Math.max(...gaps)<total*.52)
  assert.ok(4*paired===total)
  assert.ok(consecutive<seeds*.03)
}
