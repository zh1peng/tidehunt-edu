// Reproducible behaviour review. Commands are issued at human-scale sample
// intervals. Every measurement is made on unmodified, publicly playable runs.
import {mkdir,writeFile} from 'node:fs/promises'
import {Hunt,bodyPoint,STEP} from '../src/hunt.js'
import {fishes,fieldHeight,rnd} from '../src/catalog.js'
import {pilots,decide} from './pilot.mjs'

const [label='traffic',n='8',difficulty='normal',levels='123456']=process.argv.slice(2)
const folder='output/'+label+'/'
await mkdir(folder,{recursive:true})
const cases=[]
const round=x=>Math.round(x*100)/100
const agents=pilots.filter(c=>['regular','practised'].includes(c.name))

function track(h,c){
  const random=rnd(h.seed+11827),memory={}
  let next=.37+random()*.4,input={},tick=0
  const stats={level:h.level+1,agent:c.name,seed:h.seed,width:Math.round(h.width),difficulty,visible:0,samples:0,
    touches:0,overlap:0,threat:0,similar:0,weakSeen:0,weakCrowded:0,weakCover:0,turnHits:0,marlinHits:0,marlinTurns:0,vent:0,crossings:0}
  const dirs=new Map(),flips=new Map()
  while(!h.done&&h.clock<151){
    if(h.clock>=next){
      input=decide(h,c,random,memory)
      next+=c.period*(.71+.58*random())
      if(random()<.027)next+=.31
    }
    h.step(STEP,input)
    input.boost=false
    for(const f of h.fish)if(f.mark||f.key==='marlin'){
      if(dirs.has(f.id)&&dirs.get(f.id)!==f.dir){
        flips.set(f.id,h.clock)
        if(f.key==='marlin')stats.marlinTurns++
      }
      dirs.set(f.id,f.dir)
    }
    for(const e of h.pop()){
      if(e.type==='crossing')stats.crossings++
      if(e.type!=='hit')continue
      if(e.cause==='热泉喷发')stats.vent++
      if(e.cause!=='旗鱼')continue
      stats.marlinHits++
      const a=h.fish.filter(f=>f.key==='marlin'&&f.bite>.33)
      if(a.some(f=>h.clock-(flips.get(f.id)??-10)<.272))stats.turnHits++
    }
    if(++tick%12)continue
    stats.samples++
    const fish=h.fish.filter(f=>f.x>1&&f.x<h.width-1)
    stats.visible+=fish.length
    for(let i=0;i<fish.length;i++)for(let j=i+1;j<fish.length;j++){
      const a=fish[i],b=fish[j]
      const r=(a.len+b.len)*.412
      const dx=Math.abs(a.x-b.x)
      if(dx>=r)continue
      const ry=.46*(fishes[a.key].height*a.len+fishes[b.key].height*b.len)
      const d=(dx/r)**2+((a.y-b.y)/ry)**2
      if(d>=1)continue
      stats.touches++
      if(d>.61)continue
      stats.overlap++
      if(a.key===b.key)stats.similar++
      if(a.len>h.power&&b.len>h.power)stats.threat++
    }
    const b=h.boss
    if(b?.mode==='weak'){
      const point=bodyPoint(b,-.315)
      stats.weakSeen++
      if(fish.some(f=>Math.hypot(f.x-point.x,f.y-point.y)<72+f.len*.2))stats.weakCrowded++
      if(fish.some(f=>Math.hypot(f.x-point.x,f.y-point.y)<35+f.len*.19))stats.weakCover++
    }
  }
  Object.assign(stats,{clock:round(h.clock),wins:+!!h.done?.won,fast:+!!h.done?.medals[1],hits:h.hits,combo:h.bestCombo,meals:h.meals,cause:h.lastCause})
  cases.push(stats)
}
for(const level of [...levels].map(i=>+i-1))for(const [w,h] of [[1280,720],[390,844]]){
  const height=fieldHeight(w,h),width=height*w/h
  for(const c of agents)for(let k=0;k<+n;k++){
    const seed=88821+17231*level+9347*k
    track(new Hunt({level,width,height,seed,difficulty}),c)
  }
}
function overview(rows){
  const sum=k=>rows.reduce((s,row)=>s+row[k],0)
  const pct=(a,b)=>round(100*sum(a)/Math.max(1,sum(b)))
  const wins=rows.filter(r=>r.wins)
  const times=wins.map(r=>r.clock).sort((a,b)=>a-b)
  return {n:rows.length,won:wins.length,fast:sum('fast'),time:times[Math.floor(times.length/2)]??0,
    hits:round(sum('hits')/rows.length),crowd:pct('touches','visible'),overlap:pct('overlap','visible'),
    doubles:pct('similar','visible'),threat:pct('threat','samples'),weak:sum('weakSeen'),
    near:pct('weakCrowded','weakSeen'),cover:pct('weakCover','weakSeen'),
    marlin:sum('marlinHits'),postTurn:sum('turnHits'),blasts:sum('vent'),crossed:sum('crossings')}
}
const report={all:overview(cases)}
for(const i of [...levels])for(const mode of ['wide','tall']){
  report[i+'-'+mode]=overview(cases.filter(r=>r.level===+i&&((mode==='wide')===(r.width>1000))))
}
await writeFile(folder+'runs.json',JSON.stringify(cases,null,2))
await writeFile(folder+'report.json',JSON.stringify(report,null,2))
console.table(report)
