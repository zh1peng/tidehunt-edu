// A component laboratory for inspecting layout, not part of the delivered game.
import {medalArt} from '../src/medallion.js'
import {Hunt,STEP,bodyPoint} from '../src/hunt.js'
import {defaults,fieldHeight,playerLengths} from '../src/catalog.js'
import {Hud} from '../src/hud.js'
import {materials} from '../src/insignia.js'
import {Ocean} from '../src/ocean.js'
import {loadMedia} from '../src/assets.js'

const $=s=>document.querySelector(s)
$('#game').insertAdjacentHTML('afterbegin',materials+medalArt)
const render=new URLSearchParams(location.search).has('ocean')
const ocean=render?new Ocean($('#sea'),await loadMedia(()=>{})):null
let prev
const area={
  intro:0,hurt:0,charge:1,collector:2,long:3,flood:4,paired:4,marlin:4,
  awake:3,approach:5,ambush:5,weak:5,regen:5,growth:2,fever:1,final:5,
  calm:0,small:1,combo:4,illume:3,longscore:5,blitz:5,endless:2,report:0,
  standard:0,tip:0
}
function preset(name){
  const width=innerWidth,height=innerHeight
  const h=fieldHeight(width,height),w=h*width/height,level=name.startsWith('trial')?+name[5]:area[name]||0
  const touch=width<1024||height<550,endless=['endless','longscore','combo'].includes(name)
  const difficulty=['long','calm','small','longscore','report'].includes(name)?'calm':'normal'
  const skin=name==='intro'||name==='tip'||name==='hurt'||name==='standard'?0:1
  const game=new Hunt({width:w,height:h,level,difficulty,endless,trial:name.startsWith('trial'),skin,seed:35301})
  const cfg={...defaults(),skin}
  if(game.trial){
    cfg.skin=0
    if(name.endsWith('ready'))game.ready=1.91
    else {
      const state=+name.slice(6)||[2.14,.74,5.63,1.97,3.72,1.64][level]
      for(let i=0;i<state/STEP;i++){game.step(STEP);game.pop()}
    }
    if(name.includes('pace')){
      cfg.trials[level]={best:46,runs:2,pace:Array.from({length:46},(_,i)=>201+i*460)}
      game.trial.points=name.endsWith('plus')?61:name.endsWith('more')?19:0
      if(name.endsWith('ready'))game.ready=1.91
    }
    if(name.endsWith('full')){
      game.trial.cargo=3;game.trial.points=game.trial.next
    }
    return {game,touch,cfg}
  }
  const p=game.player
  p.immune=0
  p.x=w*.42;p.y=h*.511
  p.pitch=-.153;p.phase=2
  game.tier=['intro','tip','hurt'].includes(name)?0:2
  game.xp=game.tier===0?18:228
  p.len=p.visLen=playerLengths[game.tier]
  p.shield=skin&&name!=='standard'&&name!=='awake'?1:0
  game.fish=game.fish.filter(f=>!f.learner)
  game.clock=game.waveClock=name==='intro'||name==='tip'?.63:37.4
  game.score=game.tier===0?1740:endless?1273460:32185
  game.hunger=33.8;game.wave=11
  if(game.evo){
    const e=game.evo
    e.active=name==='longscore'?['surge','school','mend']:name==='combo'?['prize','stride','counter']:['seek','frenzy','mend']
    e.charged=true;e.wake=1;e.tiny=5;e.mature=4;e.mended=name==='endless';e.double=38.1
    e.seekReady=42.1;e.lancer=38.9;e.expiry=39.2
  }
  game.chain=1.74;game.combo=name==='intro'?0:name==='longscore'?143:game.tier===0?5:26
  game.rush=7
  let e
  if(name==='hurt'){p.hp=1;p.boost=.77;game.chain=.33;game.combo=0;e={type:'hit',cause:'巨石斑'}}
  if(name==='charge'||name==='marlin'){
    if(name==='charge'){p.len=p.visLen=138;game.tier=1;game.xp=109}
    const a=game.spawn(name==='charge'?'cuda':'marlin',w*.73,h*.382,-1,{age:2,cool:0,mode:'windup',warningTime:.9,wait:.25,aimX:-.942,aimY:.335})
    if(name==='marlin'){game.nextVent();game.hazards.forEach(a=>{a.t=2.37;a.erupt=true})}
  }
  if(name==='long'){game.special=4;game.clock=69.9;p.boost=1.32}
  if(name==='longscore'){p.boost=.1;game.clock=601.36;game.wave=87}
  if(name==='collector'){game.special=1;game.clock=31;p.boost=.47}
  if(name==='flood'){game.nextVent();for(const a of game.hazards)a.t=1.1;p.boost=.82}
  if(name==='paired'){game.nextVent();game.ventCount=3;for(const a of game.hazards){a.erupt=true;a.t=2.29}}
  if(name==='awake'){game.special=3;game.hazardsStep(STEP);e=game.pop().find(e=>e.type==='awaken')}
  if(name==='growth'){e={type:'grow',tier:2}}
  if(name==='fever'){e={type:'fever'};game.fever=2.17}
  if(name==='small'){game.tier=1;p.len=p.visLen=138;game.special=4;game.combo=7;game.xp=137}
  if(['approach','ambush','weak','regen','final','blitz'].includes(name)){
    game.tier=3;game.xp=411;p.len=p.visLen=244
    game.startBoss()
    const b=game.boss
    p.y=h*.73
    if(name==='approach'){
      b.wait=1.337;e={type:'boss'}
    }else{
      p.y=h*.44
      game.telegraph(b,-1)
      if(['weak','regen'].includes(name)){
        b.hp=2;b.mode='weak';b.weakPeriod=2.87;b.wait=name==='regen'?.32:1.38;b.y=h*.596;b.x=b.len*.46
        p.x=w*.677;p.y=h*.373;p.pitch=.447;p.dir=-1
      }else if(['ambush','blitz'].includes(name)){
        b.hp=1;b.wait=.371
        b.x-=33
        if(name==='ambush')p.y=h*.264
        else{
          b.aimX=-Math.cos(.21);b.pitch=.21;b.aimY=Math.sin(.21)
          b.y=p.y-(b.x-p.x)*Math.tan(.21)
          p.shield=0
        }
      }else{
        game.boss=null
        game.done={won:true};game.outro=.3;e={type:'end',won:true}
      }
    }
  }
  if(name==='report')e={type:'evade'}
  if(name==='illume'){game.special=3;game.hazardsStep(STEP);game.waveClock+=1.77;game.hazardsStep(STEP)}
  return {game,touch,e,cfg}
}
function rect(el){
  const {x,y,width:w,height:h}=el.getBoundingClientRect()
  if(!w||!h||+getComputedStyle(el).opacity===0)return null
  return {x,y,w,h}
}
const frames=async()=>{
  await document.fonts.ready
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
}
window.hudFrame=async name=>{
  prev?.dispose()
  const {game,touch,e,cfg}=preset(name)
  const hud=new Hud(game,cfg,touch)
  prev=hud
  if(e)hud.event(e,game)
  if(ocean){
    ocean.resize(innerWidth,innerHeight,1)
    ocean.reset()
    ocean.time=ocean.amb=game.clock-.066
    for(let i=0;i<4;i++)ocean.render(.0165,game,cfg)
  }
  hud.render(game)
  await frames()
  hud.render(game)
  await frames()
  const boxes={}
  const selectors=['.leftHUD','.tools','.mission','.growth','.dashSlot','.tip','.ann','.score','.hp','.region','.bars','.timepiece','.objective']
  for(const s of selectors)boxes[s]=rect($(s))
  if(game.ready)boxes['.prestart']=rect($('.prestart'))
  const buttons=Array.from($('#hud').querySelectorAll('button')).map(b=>({action:b.dataset.do,...rect(b)}))
  const overflow=[]
  for(const e of $('#hud').querySelectorAll('.size, .bars, .streak, .score, .region,.objective,.tip, .timepiece')){
    if(e.clientWidth&&e.scrollWidth>e.clientWidth+2)overflow.push([e.className,e.clientWidth,e.scrollWidth])
  }
  return {name,width:innerWidth,height:innerHeight,boxes,buttons,overflow,job:hud.goal.textContent,screen:{x:game.width,y:game.height},focus:hud.space.focus(game)}
}
window.ready=true
