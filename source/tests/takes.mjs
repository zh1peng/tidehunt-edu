// Extract an edit decision list from the same deterministic, pointer-driven
// campaign used by automated smoke tests. Only used by offline capture tools.
import {Hunt,STEP,bodyPoint} from '../src/hunt.js'
import {actionTicks,route} from './route.mjs'
import {runTrial} from './trial-pilot.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'

export const seed=80357
export function timeline(n,trial=false){
  const idx=n-1
  const r=trial?runTrial(idx):route(idx,seed,idx?1:0)
  const world=new Hunt({level:idx,seed:trial?undefined:seed,trial,skin:r.skin??0})
  const stamps=[],events=[]
  const round=Math.round
  const marker=f=>[round(f.x),round(f.y),round(f.visLen||f.len),f.key,f.dir,+f.pitch.toFixed(2),+f.turn.toFixed(2)]
  let tick=0
  for(const [i,[x,y,boost]] of r.path.entries()){
    for(let j=0;j<actionTicks;j++){
      world.step(STEP,{pointer:{x,y},boost:j===0&&boost})
      for(const e of world.pop()){
        const {type,x,y,n,shield,combo,big,heal,gold,special,kind,won,rank,by,points}=e
        if(['born','tutorial'].includes(type))continue
        events.push({tick,i,tier:world.tier,type,x,y,n,shield,combo,big,heal,gold,special,kind,won,rank,by,points,fx:round(world.player.x)})
      }
      tick++
    }
    const p=world.player,b=world.boss
    const clear=world.fish.filter(f=>f.x>0&&f.x<world.width)
    const closest=clear.reduce((best,f)=>Math.min(Math.hypot(f.x-p.x,f.y-p.y)-(f.len+p.visLen)*.5,best),1e5)
    const snapshot={i:i+1,sec:+world.clock.toFixed(2),hero:marker(p),shield:p.shield,
      bite:+p.bite.toFixed(2),tier:world.tier,combo:world.combo,free:round(closest),fever:+world.fever.toFixed(2)}
    if(b)Object.assign(snapshot,{king:marker(b),stance:b.mode,tail:bodyPoint(b,-.315)})
    stamps.push(snapshot)
  }
  return {level:n,trial,stamps,events,score:trial?world.trial.points:world.score,path:r.path}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const root='output/'+(process.argv[2]||'takes')+'/'
  await mkdir(root,{recursive:true})
  for(const trial of [false,true])for(let n=1;n<=6;n++){
    const t=timeline(n,trial)
    const key=(trial?'t':'c')+n
    await writeFile(root+key+'.json',JSON.stringify(t))
    if(trial){
      const best=t.events.filter(e=>e.type==='scoreTrial'&&e.by>1).slice(0,7)
      console.log(key,t.score,best.map(e=>e.i).join(' '))
      continue
    }
    const great=t.stamps.filter(({shield,hero:[x,y,,,,pitch,turn],free,tier,bite})=>
       !shield&&tier>=2&&Math.abs(pitch)<.32&&turn<.03&&free>-23&&x>232&&x<1060&&y>186&&y<554&&bite<.8)
    console.log(key,t.score,'details',great.map(e=>e.i).slice(-20).join(' '))
    console.log(t.events.filter(e=>['grow','vent','returning','fever','special','awaken','evade','counter','boss','warn','lunge','weak'].includes(e.type))
       .map(e=>e.type+'@'+e.i).join(' '))
    if(n===6)console.log(t.stamps.filter(s=>s.stance==='weak'||s.stance==='charge'&&s.king[0]>342&&s.king[0]<935)
      .map(s=>[s.i,s.stance,s.hero.slice(0,2),s.king.slice(0,2)].join(' ')).join('\n'))
  }
}
