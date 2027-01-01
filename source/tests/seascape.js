// Screen test harness. This file is bundled separately for component tests.
// It is never included in the production HTML.
import {Ocean} from '../src/ocean.js'
import {loadMedia} from '../src/assets.js'
import {Hunt,STEP} from '../src/hunt.js'
import {defaults} from '../src/catalog.js'

const images=await loadMedia(()=>{})
const canvas=document.createElement('canvas')
document.body.appendChild(canvas)
const ocean=new Ocean(canvas,images)
const settings=defaults()
let game
window.sceneFrame=({level,t,seed=80357,clean,quality='high',at,hover,variant})=>{
  Object.assign(settings,{quality})
  ocean.resize(innerWidth,innerHeight,1)
  const w=ocean.w,h=ocean.h
  const trial=variant?.startsWith('trial')
  game=new Hunt({level,seed,trial,width:w,height:h,difficulty:'normal',skin:0,endless:false})
  game.player.immune=140
  const input={x:0,y:0}
  for(let i=0;i<t/STEP;i++){game.step(STEP,input);game.pop()}
  if(clean)game.fish=[]
  if(hover){
    game.player.x=w*hover[0]
    game.player.y=h*hover[1]
  }
  ocean.reset()
  delete ocean.membrane.capture
  ocean.time=t-.05;ocean.amb=t-.05
  if(trial){
    if(variant==='trialpearls')game.trial.cargo=3
    if(variant==='trialignite')game.trial.armed=game.clock+1.5
    if(variant==='trialwrong')game.player.x=game.trial.target.x+90
    if(variant==='trialapproach')game.player.x=w*.23
  }
  if(variant?.startsWith('ray')){
    game.fish=[];game.hazards=[]
    game.player.x=-190
    const [yaw=.99,bank=-.67,scale=1.41]=variant.slice(3).split(',').map(Number)
    const update=ocean.manta.update.bind(ocean.manta)
    ocean.manta.update=(o,at,L,hunt,f,c)=>{
      update(o,11.5,L,hunt,f,c)
      const m=ocean.manta
      m.u.stroke.value.set(t*2.11,0,.882)
      for(const mesh of [m.primer,m.mesh]){
        mesh.position.set(-63.,0.,-260)
        mesh.scale.setScalar(o.h*scale)
        mesh.rotation.set(bank,yaw,-.03,'ZYX')
      }
    }
    ocean.render(.05,game,settings,null)
    delete ocean.manta.update
    return {}
  }
  if(variant?.startsWith('shoal')){
    const key=variant.slice(5)||'angler'
    const size=key==='angler'?209:149
    game.fish=[];game.hazards=[];game.player.x=76
    game.player.y=h*.93
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      const s=game.spawn(key,w*(.156+i*.232+.019*Math.cos(i*1.22+j)),h*(.22+.264*j-.047*Math.sin(j+.3*i)),-1,{age:2,cool:6})
      Object.assign(s,{len:size,pitch:-.13+.153*j,phase:t*5+i*2.67+j*1.23,vx:-105,vy:0})
    }
  }
  if(variant?.startsWith('glass')){
    const p=game.player,code=variant.slice(5)
    settings.skin=1
    p.shield=1;p.visLen=p.len=244;p.dir=-1
    p.pitch=code==='dive'?.831:.037
    p.turn=code==='head'?.461:0
    if(code==='edge'){p.x=93;p.y=146}
    ocean.membrane.age=1
    if(code==='hit'||code==='gone'){
      const a={x:p.x-108,y:p.y-29}
      p.immune=0;game.damage(a,'旗鱼')
      for(const e of game.pop())ocean.fx(e,game,settings)
      ocean.membrane.crack=code==='hit'?.05:.56
      ocean.membrane.age=1
    }
  }
  if(variant?.startsWith('king')){
    const p=game.player
    p.len=p.visLen=244;game.tier=3;game.xp=423
    p.x=w*.477;p.y=h*.617;p.dir=1;p.pitch=-.193;p.bite=0
    game.startBoss()
    const seconds=+variant.slice(4)
    for(let i=0;i<Math.ceil(seconds*120);i++){
      const b=game.boss
      game.step(STEP,{pointer:{x:w*.434,y:h*(b?.mode==='charge'||b?.mode==='windup'?.237:.613)}})
      const recent=i>=Math.ceil(seconds*120)-59
      for(const e of game.pop())if(recent)ocean.fx(e,game,settings)
      if(recent&&i%4===3)ocean.render(1/30,game,settings,null)
    }
    ocean.render(1/120,game,settings,null)
  }else if(variant?.startsWith('wake')){
    const p=game.player,code=variant.slice(4)
    p.x=345;p.y=h*.618;p.dir=1;p.bite=0;p.vx=0
    game.fish=[];game.tier=2;p.len=p.visLen=186
    p.shield=code==='shield'?1:0
    if(p.shield)settings.skin=1
    game.fever=code==='hot'?3:0
    const ticks=+code||23
    for(let i=-37;i<ticks;i+=2){
      for(let j=i;j<i+2;j++){
        const y=code==='up'?-.97:j<0?-.19:Math.sin((j-20)*.117)*.82
        const x=code==='up'?.34:j>28&&code==='bank'?-1:1
        game.control({x,y,boost:j===0},STEP)
        for(const e of game.pop())ocean.fx(e,game,settings)
      }
      ocean.render(1/60,game,settings,null)
    }
    console.log('wake frame',ticks,p.x,p.y)
  }else for(let i=0;i<4;i++)ocean.render(.0125,game,settings,null)
  if(variant==='glassdry')ocean.membrane.capture=function(){
    this.u.detail.value=0
  }
  if(ocean.renderer.getContext().getError())throw Error('WebGL reported an invalid call')
  return {width:w,height:h,flow:game.current,hazards:game.hazards,boss:game.boss,time:game.clock,player:game.player}
}
window.ready=true


window.cost=async(frames=170)=>{
  if(!game)throw Error('sample first')
  const points=[]
  if(game.level===4&&game.hazards.length===1){
    const f=game.hazards[0]
    f.x=game.width*.282
    game.hazards.push({...f,x:game.width*.721,id:f.id+1})
  }
  // Fixed game state at peak coverage, real-time camera, integrated waves
  // and particle systems moving. Two vents stay fully extended for this test.
  let prev=0
  await new Promise(end=>{
    function step(t){
      if(prev)points.push(t-prev)
      prev=t
      for(const fish of game.fish)fish.phase+=.096
      ocean.render(1/60,game,settings,null)
      if(points.length>=frames+30)end()
      else requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  })
  const sorted=points.slice(30).sort((a,b)=>a-b)
  const pct=x=>+sorted[Math.floor(x*(frames-1))].toFixed(2)
  return {fps:+(1000*frames/sorted.reduce((a,b)=>a+b,0)).toFixed(2),
    frames,p50:pct(.5),p95:pct(.95),p99:pct(.99),max:pct(1),
    level:game.level+1,quality:settings.quality,draws:ocean.renderer.info.render.calls,tri:ocean.renderer.info.render.triangles}
}
