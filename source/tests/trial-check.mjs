import {tryTrial} from './trial-pilot.mjs'
import {Hunt,STEP} from '../src/hunt.js'
import {fieldHeight} from '../src/catalog.js'
const sizes=[[1280,720],[390,844],[320,740],[844,390],[768,1024],[3440,1440]]
for(const [x,y] of sizes){
  const H=fieldHeight(x,y)
  for(let i=0;i<6;i++){
    const w=new Hunt({level:i,trial:true,width:H*x/y,height:H})
    while(!w.done){w.step(STEP);w.pop()}
    const scores=[],times=[],ranks=[0,0,0,0]
    for(let j=0;j<(+process.argv[2]||6);j++){
      const q=tryTrial(i,j,x,y)
      scores.push(q.points);times.push(q.duration);ranks[q.rank]++
    }
    console.log([x+'x'+y,i+1,'idle '+w.trial.points,'score '+scores.join(','),'time '+Math.round(times.reduce((a,b)=>a+b,0)/times.length),'rank '+ranks.join('/')].join(' | '))
  }
}
