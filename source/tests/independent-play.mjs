// Offline, repeatable playability probes. Every action, including the final
// counterattack, is a normal pointer/key command. Never write to Hunt state,
// advance timers, force event outcomes, spawn fish or read the game's RNG.
// Run with e.g. node tests/independent-play.mjs 12 normal 0 1280 720
import { mkdirSync,writeFileSync } from 'node:fs'
import { Hunt, STEP, gate } from '../src/hunt.js'
import { reefs, rnd, distance } from '../src/catalog.js'

const [iterations='10',difficulty='normal',skin='0',width='1280',height='720',label='run',agentFilter=''] = process.argv.slice(2)
const output='output/playability'
mkdirSync(output,{recursive:true})
const opts = {difficulty,skin:+skin,width:+width,height:+height}
const round = n=>n==null?null:+n.toFixed(2)
const quantile = (a,k=.5) => {
  const sorted = a.filter(Number.isFinite).sort((a,b)=>a-b)
  return sorted.length ? round(sorted[Math.floor((sorted.length-1)*k)]) : null
}
function controls(){
  const h=new Hunt(opts), p=h.player
  const press=(input,ms)=>{
    const before={x:p.x,y:p.y}
    for(let i=0;i<Math.round(ms/(1000*STEP));i++) h.step(STEP,input)
    return {vx:round(p.vx),dx:round(p.x-before.x),vy:round(p.vy),dy:round(p.y-before.y)}
  }
  const accel=press({x:1},200)
  let reversal=0
  while(p.vx>=0&&reversal<100){press({x:-1},8);reversal++}
  press({x:-1},300)
  const stop=press({},200),dash=press({boost:true,x:1},200),coast=press({},200)
  const target={x:p.x-70,y:p.y+32}
  let flips=0,dir=p.dir
  for(let i=0;i<240;i++){
    press({pointer:target},8)
    if(dir!==p.dir){flips++;dir=p.dir}
  }
  return {accel,reversalMs:round(reversal*STEP*1000),stop,dash,coast,pointerRestError:round(distance(p,target)),flips}
}

import {pilots,decide} from './pilot.mjs'
const controllers=pilots.filter(c=>!agentFilter||agentFilter.split(',').includes(c.name))

function run(level,seed,c){
  const h=new Hunt({...opts,level,seed})
  const rng=rnd(seed+988437)
  const memory={},events=[],grows=[],suffered=[]
  let next=.35+rng()*.42,input={},tFirst,tBoss,tObj,weak=0,dry=0,maxDry=0,fevers=0
  while(!h.done&&h.clock<230){
    if(h.clock>=next){
      input=decide(h,c,rng,memory)
      next+=c.period*(.7+rng()*.6)
      if(rng()<.027)next+=.3
    }
    h.step(STEP,input)
    if(input.boost)input.boost=false
    dry+=STEP
    for(const e of h.pop()){
      const t=round(h.clock)
      if(e.type==='eat'){
        if(tFirst==null)tFirst=t
        dry=0
      }
      if(e.type==='grow')grows.push(t)
      if(e.type==='hit'&&!e.shield)suffered.push({t,cause:e.cause})
      if(e.type==='fever')fevers++
      if(e.type==='boss')tBoss=t
      if(e.type==='weak')weak++
      if(e.type==='counter'||e.type==='special'||e.type==='hit'||e.type==='eat'&&e.special)events.push([t,e.type,e.cause??e.key])
    }
    if(h.special>=gate[level]&&tObj==null)tObj=round(h.clock)
    if(!h.boss)maxDry=Math.max(maxDry,dry)
  }
  return {level:level+1,seed,controller:c.name,result:h.done?(h.done.won?'won':'lost'):'timeout',
    seconds:round(h.clock),first:tFirst,grows,tObj,tBoss,weak,bossHits:h.bossHits,score:h.score,
    medals:h.done?.medals,meals:h.meals,combo:h.bestCombo,fevers,dashes:h.dashes,maxDry:round(maxDry),
    special:h.special,hits:h.hits,suffered,events}
}

const probes=controls()
console.log('controls',probes)
const samples=[],summary=[]
for(const c of controllers)for(let i=0;i<reefs.length;i++){
  const batch=Array.from({length:+iterations},(_,n)=>run(i,80357+7343*n,c))
  samples.push(...batch)
  const wins=batch.filter(t=>t.result==='won'),boss=batch.filter(t=>t.tBoss)
  const row={
    agent:c.name,level:i+1,won:wins.length,late:batch.filter(t=>t.result==='timeout').length,
    first:quantile(batch.map(t=>t.first)),grow1:quantile(batch.map(t=>t.grows[0])),grow3:quantile(batch.map(t=>t.grows[2])),
    tWin:quantile(wins.map(t=>t.seconds)),slowWin:quantile(wins.map(t=>t.seconds),.9),
    tLost:quantile(batch.filter(t=>t.result==='lost').map(t=>t.seconds)),
    combo:quantile(batch.map(t=>t.combo)),damage:quantile(batch.map(t=>t.hits)),
    speedMedal:wins.filter(t=>t.medals[1]).length,bonusMedal:wins.filter(t=>t.medals[2]).length,
    boss:boss.length,bossT:quantile(boss.map(t=>t.seconds-t.tBoss)),
    bossDamage:boss.reduce((s,t)=>s+t.bossHits,0),maxDry:quantile(batch.map(t=>t.maxDry),.9),
  }
  summary.push(row)
  console.log(Object.values(row).join(' '))
}
console.table(summary)
writeFileSync(`${output}/${label}.json`,JSON.stringify({opts,iterations:+iterations,probes,summary,samples},null,2))

