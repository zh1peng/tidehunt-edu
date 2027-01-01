// Separate component lab. Nothing in this file or its seeded profiles is
// reachable from the game. Verify the same responsive DOM used in a real run.
import {curio,cabinet} from '../src/cabinet.js'
import {traitBook} from '../src/selection.js'
import {mutationIds} from '../src/evolution.js'
import {medalArt} from '../src/medallion.js'
import {trialsChart} from '../src/races.js'
import {trials} from '../src/trials.js'
import {lessonFocus} from '../src/guide.js'
import {Hunt} from '../src/hunt.js'
import {defaults,fieldHeight,fishKeys,skins} from '../src/catalog.js'
import {materials} from '../src/insignia.js'
import {Ocean} from '../src/ocean.js'
import {loadMedia} from '../src/assets.js'
import {exhibit,podium,measureShowcase} from '../src/exhibit.js'
import * as ui from '../src/menus.js'
import {voyageLog} from '../src/vault.js'
const $=s=>document.querySelector(s)
$('#game').insertAdjacentHTML('afterbegin',materials+medalArt)
const visuals=new URLSearchParams(location.search).has('ocean')
const o=visuals?new Ocean($('#sea'),await loadMedia(()=>{})):null
function rect(el){
  if(!el)return null
  const {x,y,width:w,height:h}=el.getBoundingClientRect()
  if(!w||!h||+getComputedStyle(el).opacity===0)return null
  return {x,y,w,h}
}
function inspect(name){
  const width=innerWidth,height=innerHeight,problems=[]
  const record=(flag,items)=>problems.push([flag,items])
  const buttons=[...document.querySelectorAll('button,input')].map(b=>({action:b.dataset.do||b.dataset.opt,...rect(b)})).filter(b=>b.w)
  const keys=['.report','.report-head','.trophy-room .tank','.completed','.trophy-room .lost-to',
  '.folio-caption','.folio-chart','.folio-sums','.folio-notes','.mount .tank','.dedication','.career-totals','.case-rack',
  '.ledger-score','.run-stats','.ledger','.last-lesson','.run-actions','.treasure',
  '.chapter','.chapter-title','.pause-menu','.course-paper','.course-window','.standards','.trial-meta','.trait-title','.trait-detail','.folio','.timeout-bar','.schools','.trait-foot','.dive-record','.panel','.mix-board','.mix-finish','.lesson-copy','.lesson-scene','.lesson-dock','.lesson-arrows',
  '.bottomNav','.tools','.mainBlock','.record','.chart-head','.ocean-window','.voyage-info','.voyage-chart','.negatives','.caption','.tailor']
  const boxes=Object.fromEntries(keys.map(k=>[k,rect($(k))]).filter(([,v])=>v))
  const list=[...buttons,...Object.entries(boxes).map(([action,b])=>({action,...b}))]
  if(boxes['.mount .tank'])boxes['.mountTank']=boxes['.mount .tank']
  const crosses=(a,b)=>a&&b&&a.x+a.w>b.x+1&&b.x+b.w>a.x+1&&a.y+a.h>b.y+1&&b.y+b.h>a.y+1
  for(const el of list){
    if(el.x<-1||el.y<-1||el.x+el.w>width+1||el.y+el.h>height+1)record('outside',[el.action])
    if(el.action.endsWith('.tank')&&el.h<Math.min(61,height*.144))record('portrait',[el.action])
  }
  function adjacent(items){
    for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){
      const a=items[i],b=items[j]
      if(crosses(a,b))record('collision',[a.action,b.action])
    }
  }
  adjacent(buttons)
  for(const selectors of [
    '.chart-head .folio-caption .folio-chart .folio-sums .folio-notes',
    '.chart-head .mountTank .dedication .case-rack .career-totals',
    '.ledger-score .run-stats .ledger .last-lesson .run-actions .treasure',
    '.chart-head .voyage-info .ocean-window .voyage-chart .negatives .caption .tailor',
    '.mainBlock .record .bottomNav .tools',
    '.chapter-title .pause-menu .dive-record',
    '.timeout-bar .trait-title .schools .trait-foot',
    '.chart-head .trait-detail .folio',
    '.chart-head .course-paper .course-window .voyage-chart',
    '.chart-head .mix-board .mix-finish',
    '.chart-head .lesson-copy .lesson-scene .lesson-dock .lesson-arrows'
  ])adjacent(selectors.split(' ').filter(k=>boxes[k]).map(action=>({action,...boxes[action]})))
  if(crosses(boxes['.report'],boxes['.report-head']))record('collision',['portrait','report'])
  const overSelectors='button,.stat,.ledger-item,.run-actions,.points,.tags,.chart-label,.caption,.settingsFoot,.guideFoot,.select,.option,.province-name'
  for(const el of document.querySelectorAll(overSelectors)){
    if(el.clientWidth&&el.scrollWidth>el.clientWidth+2&&!el.matches('.gold,.pigment,.province,.round,.chart-back'))record('overflow',[el.dataset.do||el.className])
  }
  return {name,width,height,buttons,boxes,problems}
}
window.hudFrame=async name=>{
 const width=innerWidth,height=innerHeight
 const L=({death:1,win:2,apex:5,flight:5,stung:3,timed:2,full:2,endless:0,still:0})[name]??0
 const tall=fieldHeight(width,height),endless=['endless','hungry','still'].includes(name)||name.startsWith('choice')||name.startsWith('traits')
 const hero=endless?3:L?1:0
 const g=new Hunt({width:tall*width/height,height:tall,level:L,skin:hero,seed:55147,endless})
 const cfg=defaults(),summary={record:['award','apex','endless'].includes(name)}
 cfg.skin=hero
 cfg.medals=cfg.medals.map(()=>[true,true,true])
 cfg.high=cfg.high.map(()=>48445);cfg.endless=1245660
 g.wave=11;g.score=endless?1234567:35865;g.bestCombo=endless?124:32;g.meals=endless?1159:89;g.evades=endless?105:4
 g.clock=endless?774.63:({win:68.2,apex:88.68})[name]??38.81
 g.tier=3;g.player.len=g.player.visLen=244
 g.lastCause=({death:'大魣',stung:'水母放电',flight:'白鲨之王',endless:'蓝鳍金枪鱼',hungry:'饥饿'})[name]||''
 g.special=2;g.hits=L===2?2:0
 if(g.evo){
   g.evo.active=['surge','counter','prize'];g.evo.hits={surge:124,counter:17,prize:51}
   cfg.voyages.normal={wave:13,high:1378224}
 }
 if(name==='award')summary.award=skins[1].name
 let view=null,world=null
 const layer=$('#layer'),mod=$('#modal')
 layer.innerHTML='';mod.innerHTML=''
 const [,area,option]=/^([a-z]+)(.*)$/.exec(name)
 const touch=width<=600||height<=500
 if(area==='settings'&&option==='2')cfg.difficulty='calm'
 if(area==='home'){
   if(!option)Object.assign(cfg,defaults())
   layer.innerHTML=ui.menu(cfg)
 }else if(area==='log'){
   cfg.career={pin:2,seen:1,dodge:2,plumes:7,first:true,photo:61}
   cfg.medals.forEach(row=>row.fill(true))
   cfg.trials.forEach(t=>{t.runs=1;t.best=60})
   cfg.found=fishKeys
   cfg.high[1]=999999999
   cfg.bestChain=74
   cfg.voyages.normal.wave=7
   const local=defaults()
   mod.innerHTML=voyageLog(option==='1'?local:cfg,option==='1'?cfg:null,option!=='2')
 }else if(area==='case'){
   const i=parseInt(option)||0
   cfg.found=fishKeys
   cfg.eaten={sprat:3197,tang:1394};cfg.bestChain=53
   cfg.career={pin:5,seen:2215,dodge:2,plumes:2,first:true,photo:43}
   if(option.endsWith('x'))Object.assign(cfg,defaults())
   if(option.endsWith('a')){
     cfg.career.photo=63;cfg.career.seen=4095;cfg.career.plumes=7
     cfg.trials=trials.map(t=>({best:t.threshold[2],runs:2}))
     cfg.voyages.normal.wave=8
   }
   mod.innerHTML=cabinet(cfg,i)
   view=curio(cfg,i)
 }else if(area==='trials'){
   const i=parseInt(option)||0
   for(const [k,t] of trials.entries())cfg.trials[k]={runs:14,best:t.threshold[Math.min(k,2)]}
   if(option.endsWith('x'))Object.assign(cfg,defaults())
   mod.innerHTML=trialsChart(cfg,i)
   view=exhibit('trials',i,'',0,cfg)
 }else if(area==='race'||area==='rest'){
   const i=parseInt(option)||0
   const r=new Hunt({trial:true,level:i,width:g.width,height:tall})
   r.clock=34;r.trial.points=option.endsWith('x')?1:r.trial.cfg.threshold[2]
   cfg.trials[i]={best:36,runs:12}
   if(area==='rest'){
     layer.innerHTML=ui.paused(r,cfg);world=r
   }else {
     r.finish(true)
     layer.innerHTML=ui.result(r,cfg,{record:true,better:true})
     view=podium(r,cfg)
   }
 }else if(area==='traits'){
    world=g;g.evo.hits.school=115;g.evo.bonuses.surge=74400
    mod.innerHTML=traitBook(g,mutationIds[+option]||'surge')
 }else if(area==='choice'){
    const n=+option||0
    g.evo.active=['school','prize','counter'].slice(0,n)
    g.evo.draw(g,n?'migration':'growth')
    if(n===0)g.evo.pending.keys=['mend','surge','prize']
    if(n===2)g.evo.pending.keys=['seek','frenzy','stride']
    if(n===3)g.evo.pending.keys=['seek','surge','stride']
    layer.innerHTML=ui.selectTrait(g,cfg);world=g
 }else if(['skins','map','book'].includes(area)){
   const index=+option||0
   cfg.found=fishKeys
   if(option.endsWith('x'))Object.assign(cfg,defaults())
   const n=parseInt(option)||0,key=fishKeys[n]
   mod.innerHTML=area==='map'?ui.stages(cfg,n,tall):area==='skins'?ui.wardrobe(cfg,n):ui.fieldBook(cfg,key)
   view=exhibit(area,n,key,n,cfg)
 }else if(area==='guide'){
    const [page,clock]=option.split('t').map(Number)
    mod.innerHTML=ui.guide(touch,page);view=lessonFocus(page,cfg.skin);view.time=clock||0
 }
 else if(area==='settings')mod.innerHTML=ui.settingsMenu(cfg,!!option)
 else if(['pause','timed','full','still'].includes(area)){
   if(area==='full'){g.special=3;g.player.shield=1}
   if(area==='timed')g.clock=89.54
   layer.innerHTML=ui.paused(g,cfg,area==='timed'||area==='still');world=g
 }else {
   g.finish(!g.lastCause)
   layer.innerHTML=ui.result(g,cfg,summary)
   view=podium(g,cfg)
 }
 document.body.getBoundingClientRect()
 await document.fonts.ready
 if(o){
   await Promise.all([...document.images].map(img=>img.decode()))
   o.resize(width,height,1);o.reset();o.time=o.amb=3.14
   if(view)measureShowcase(view,$('.tank'))
   for(let i=0;i<3;i++)o.render(.016,world,cfg,{x:.45,y:.33},view)
 }
 return inspect(name)
}
window.ready=true

