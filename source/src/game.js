import {syncPlay} from './school/term/show.js'
import {loadMedia} from './assets.js'
import {Ocean} from './ocean.js'
import {FrameRate} from './frame-rate.js'
import {Camera} from './camera.js'
import {curio,cabinet} from './cabinet.js'
import {honors,filePhoto,fileSkill,readHonor,pinHonor} from './accolades.js'
import {Hunt,STEP,gate,bodyPoint} from './hunt.js'
import {getStars,skins,reefs,loadProfile,SAVE,fileVoyage,unlocked,clamp,fishKeys,fishes} from './catalog.js'
import {Journal} from './log.js'
import {voyageLog,downloadLog,loadLog} from './vault.js'
import {exhibit,measureShowcase,podium} from './exhibit.js'
import {Hud} from './hud.js'
import {chapters,lessonFocus,lessonText} from './guide.js'
import {Meter,rangePosition,resetControls} from './calibration.js'
import {materials} from './insignia.js'
import {medalArt} from './medallion.js'
import {trialsChart} from './races.js'
import {visibleTrial,suggestTrial,fileTrial} from './trials.js'
import * as ui from './menus.js'
import {Soundscape} from './audio.js'
import {icon} from './icons.js'
import {Controller,focusMenu,moveMenu} from './controller.js'
import {traitBook} from './selection.js'
import {mutationIds} from './evolution.js'

import {Dive} from './school/dive.js'
import {stopStatus,checkedLetters} from './school/term/profile.js'
import {reflectionVoice} from './school/term/views.js'
import {playKey,boardFocus} from './school/keyboard.js'
import {DiveHUD} from './school/dive-hud.js'
import {Ledger,STUDY} from './school/ledger.js'
import {Reader,lengthOf} from './school/reader.js'
import {Harbor} from './school/harbor.js'
import {schoolHome,toLearning,resting,endDive} from './school/views.js'

const $=id=>document.getElementById(id)
const settings=loadProfile()
const journal=new Journal(settings)
const audio=new Soundscape(settings)
const ledger=new Ledger()
const reader=new Reader(audio,ledger)
const education=new Harbor(ledger,reader,{open,close:closeOverlay,redraw:display,launch:startDive,reset:home,notice:toast,drain:deliverEvents,read:readAloud})
const meter=new Meter()
document.getElementById('game').insertAdjacentHTML('afterbegin',materials+medalArt)
const canvas=$('sea'),hudEl=$('hud'),layer=$('layer'),modal=$('modal')
const pad=new Controller()
let touch=matchMedia('(pointer:coarse)').matches,padMode=false,padX=0,padY=0
function device(value,gamepad=false){
  if(value===touch&&padMode===gamepad)return
  touch=value
  if(gamepad!==padMode){
    padMode=gamepad
    document.body.classList.toggle('gamepad',padMode)
    if(gamepad){
      clearInput()
      if(mode!=='play'&&mode!=='settle')focusMenu(screen?modal:layer,screen,mode)
    }else{
      padX=padY=0
      document.activeElement?.blur?.()
    }
  }
  if(hud){
    hud.touch=touch;hud.pad=padMode
    const caption=hudEl.querySelector('.dashSlot small')
    if(caption)caption.textContent=touch?'冲刺':padMode?'A · 冲刺':'空格 · 冲刺'
  }
  if(camera){camera.touch=touch;camera.pad=padMode;camera.refresh()}
  if(screen==='guide')modal.querySelector('.lesson-body').innerHTML=lessonText(touch,lesson,padMode)
}
const diagnostics=new URLSearchParams(location.search)
let camera=null,medal=0,mergeOffer=null
let mode='loading',screen='',world=null,summary=null,ocean,hud,selected=0,specimen='sunfin',skin=settings.skin
let gallery=null,lesson=0,trait='seek'
const stack=[]
const galleryArea=new ResizeObserver(entries=>{
  const frame=entries.at(-1)?.target
  if(!gallery||!frame?.isConnected)return
  measureShowcase(gallery,frame)
  if(manual)paint(0)
})
let lastFrame=0,accum=0,manual=false,settle=0
let tracing=null,pointer=null,aim={x:.5,y:.5},axes={x:0,y:0},joystick=null,boost=false,pausedBy=false
const held=new Set()
const frameRate=new FrameRate()
let saveWarning=false
const setScreen=m=>{mode=m;document.body.classList.toggle('swimming',mode==='play')}
let toastTimeout=0,listenOffer=null
function hideOffer(){
  if(!listenOffer)return
  listenOffer=null
  $('toast').classList.remove('on','ask-audio')
  $('toast').replaceChildren()
  clearTimeout(toastTimeout)
}
function toast(t){
  hideOffer()
  $('toast').innerText=t
  $('toast').classList.add('on')
  clearTimeout(toastTimeout)
  toastTimeout=setTimeout(()=>$('toast').classList.remove('on'),2600)
}
function persist(backup=null){
  if(!journal.sync(true,!world,backup)&&!saveWarning){
    saveWarning=true
    toast('浏览器未允许本地存档，本次记录暂存于当前页面。')
  }
  if(journal.available)saveWarning=false
  return journal.available
}
function reloadProgress(){
  if(mode!=='menu'||screen)return
  const prev=JSON.stringify(ledger.value)
  if(!education.classic&&prev!==JSON.stringify(ledger.reload()))display()
  if(!journal.available)return
  const before=JSON.stringify(settings)
  const quality=settings.quality
  journal.sync(false,true)
  if(before!==JSON.stringify(settings)){
    if(quality!==settings.quality){frameRate.reset();resize()}
    audio.update();display()
  }
}
function quality(){
  const def=Math.min(devicePixelRatio,1.6)
  const hi=settings.quality==='high',low=settings.quality==='low'
  const budget=hi?4300000:low?980000:2350000
  return Math.max(.48,Math.min(hi?Math.min(devicePixelRatio,2):low?.84:def,Math.sqrt(budget/(innerWidth*innerHeight)))*(hi||low?1:frameRate.scale))
}
function resize(){
  if(!ocean||innerWidth<1||innerHeight<1)return
  const w=ocean.w,h=ocean.h
  ocean.resize(innerWidth,innerHeight,quality())
  if(world){
    if(world.width!==ocean.w||world.height!==ocean.h){
      world.resize(ocean.w,ocean.h)
      if(pointer){pointer.x*=ocean.w/w;pointer.y*=ocean.h/h}
      clearStick()
      ocean.reset()
      hud.popups?.clear();if(hud.space)hud.space.invalid=true
    }
    hud.render(world)
  }
  if(camera){camera.expose();return}
  if(screen==='map'&&h!==ocean.h)display()
  else if(gallery)measureShowcase(gallery,(screen?modal:layer).querySelector('.tank'))
  paint(0)
}
function clearStick(){
  joystick=null;axes.x=axes.y=0
  if(hud?.stick)hud.stick.hidden=true
}
function clearInput(){
  held.clear()
  if(tracing?.actorDrag)finishHandOff(tracing)
  tracing=null;pointer=null;boost=false;padX=padY=0
  clearStick()
  if(world){world.dashBuffer=0;if(world.school)world.stop()}
}
function openStamps(){
  return [...modal.querySelectorAll('.voyage-note[open]')].map(t=>t.dataset.stamp)
}
function display({toTop=false,stamps}={}){
  const expanded=stamps??(screen==='parents'?openStamps():[])
  hideOffer()
  const list=modal.querySelector('.letter-split,.shelf-scroll,.learning-roll,.how-scroll')
  const wasAt=toTop?0:list?.scrollTop||0
  const oldFocus=padMode&&(document.activeElement?.dataset?.do||document.activeElement?.id)
  // Menus own keyboard focus while visible. The ocean remains live beneath home.
  const showing=['skins','book','map','guide','trials','cabinet'].includes(screen)
  const result=mode==='result'&&!world?.school&&!showing&&screen!=='traits'
  const entering=gallery?.kind!==(result?'result':screen)
  const leaving=gallery&&!showing&&!result
  galleryArea.disconnect()
  gallery=screen==='cabinet'?curio(settings,medal):screen==='guide'?lessonFocus(lesson,settings.skin):showing?exhibit(screen,selected,specimen,skin,settings):result?podium(world,settings):null
  const landing=result&&world.done.won&&!summary.visible&&settings.motion
  if(landing){
    const f=ocean.outroPose(world,settings)
    gallery.origin={dir:f.dir,x:f.x/world.width,y:f.y/world.height,length:f.visLen/world.width,
      pitch:f.pitch,phase:f.phase}
  }else if(showing||leaving||result)ocean.reset()
  if(showing||education.isPage(screen)||screen==='settings'||screen==='log'||screen==='traits'||screen&&mode==='pause')layer.innerHTML=''
  else if(mode==='menu')layer.innerHTML=education.classic?ui.menu(settings)+toLearning():schoolHome(settings,ledger)
  else if(mode==='choice')layer.innerHTML=ui.selectTrait(world,settings)
  else if(mode==='pause')layer.innerHTML=world.school?resting(world,ledger.value,settings):ui.paused(world,settings,pausedBy)
  else if(mode==='result'&&world.school){
    layer.innerHTML=endDive(world,ledger.value)
    if(!summary.visible){
      audio.trophies([true,false,false])
      readAloud(world.trip.term?reflectionVoice(world,ledger.value):['太棒啦，找到了海底宝藏！'])
    }
    summary.visible=true
  }
  else if(mode==='result'){
    layer.innerHTML=ui.result(world,settings,summary)
    if(!summary.visible&&world.done.won)audio.trophies(world.trial?[true,false,false]:world.done.medals)
    summary.visible=true
  }
  else layer.innerHTML=''
  modal.innerHTML=screen==='settings'?ui.settingsMenu(settings,mode==='pause',education.classic?null:{...ledger.value,challenge:world?.trip?.challenge??ledger.value.challenge})
      :screen==='log'?voyageLog(settings,mergeOffer,journal.available)
      :screen==='cabinet'?cabinet(settings,medal)
      :screen==='trials'?trialsChart(settings,selected)
      :screen==='map'?ui.stages(settings,selected,ocean.h)
      :screen==='book'?ui.fieldBook(settings,specimen)
      :screen==='skins'?ui.wardrobe(settings,skin)
      :screen==='traits'?traitBook(world,trait)
      :screen==='guide'?ui.guide(touch,lesson,padMode):education.render(screen)
  if(expanded.length&&screen==='parents'){
    for(const note of modal.querySelectorAll('.voyage-note'))note.open=expanded.includes(note.dataset.stamp)
  }
  if(wasAt){
    const replacement=modal.getElementsByClassName(list.className)[0]
    // Parent records and comparisons both use a scrolling container.
    // Opening a different one should start at its title, not at the
    // record's scroll offset. Only carry the offset on the same page.
    if(replacement?.className===list.className)replacement.scrollTop=wasAt
  }
  if(camera)camera.mount(modal,ocean,settings,padMode,touch)
  meter.mount(screen==='settings'?modal.querySelector('.mix-vu'):null,audio)
  layer.inert=!!screen
  document.body.classList.toggle('steady',!settings.motion)
  document.body.classList.toggle('study',!education.classic)
  hudEl.classList.toggle('reduced',!settings.motion)
  hudEl.inert=mode!=='play'||!!screen
  hudEl.hidden=!world||showing||['choice','result','pause'].includes(mode)
  if(gallery){
    const frame=(result?layer:modal).querySelector('.tank')
    if(frame){
      galleryArea.observe(frame)
      measureShowcase(gallery,frame)
    }
    if(entering&&settings.motion)modal.firstElementChild?.animate([{opacity:.77},{opacity:1}],{duration:210})
    if(settings.motion&&!landing)canvas.animate([{opacity:.71},{opacity:1}],{duration:246,easing:'ease-out'})
  }
  if(leaving&&mode!=='menu')paint(0)
  const trackGame=mode==='menu'?null:world
  audio.phase(trackGame,['choice','result','pause'].includes(mode),manual)
  if(screen||mode!=='play')document.activeElement?.blur?.()
  if(mode==='play')hud?.render(world)
  else if(padMode&&mode!=='settle'){
    focusMenu(screen?modal:layer,screen,mode,screen==='cabinet'?'honor:'+medal:oldFocus)
    pad.stopScroll()
  }
}
function beginPhoto(){
  if(!world||world.school||screen||!['play','pause'].includes(mode))return
  const paused=mode==='pause'
  if(!paused){clearInput();setScreen('pause');saveDiscoveries()}
  camera=new Camera(world,paused,toast,audio,level=>{
    if(filePhoto(settings,level))persist()
  })
  screen='camera'
  display()
}
function closeOverlay(){
  reader.stop()
  if(screen==='log'&&mergeOffer){mergeOffer=null;display();return}
  if(camera){
    const wasPaused=camera.old
    camera.dispose();camera=null
    screen=''
    if(wasPaused)display()
    else resume()
    paint(0)
    return
  }
  const previous=stack.pop()
  screen=previous?.screen||''
  if(previous){
    selected=previous.selected;specimen=previous.specimen;skin=previous.skin
  }
  display({stamps:previous?.stamps,toTop:true})
  if(previous?.scroll){
    const list=modal.querySelector('.learning-roll')
    if(list)list.scrollTop=previous.scroll
  }
  if(!screen)reloadProgress()
}
function showHonor(i){
  if(!Number.isInteger(i)||i<0||i>=12)return
  medal=i
  const fresh=readHonor(settings,medal)
  if(fresh){persist();audio.cue('glint',.257,.913+.024*i)}
  display()
}
function open(id='',chapter=undefined){
  if((screen==='courses'&&id==='term'||screen==='term'&&id==='courses')&&stack.at(-1)?.screen===id){
    closeOverlay();return
  }
  reader.stop()
  const enteringPage=screen!==id
  if(screen&&screen!==id)stack.push({screen,selected,specimen,skin,stamps:screen==='parents'?openStamps():[],scroll:modal.querySelector('.learning-roll')?.scrollTop||0})
  screen=id
  if(id==='cabinet'){showHonor(honors(settings).preferred);return}
  if(id==='map')selected=chapter??unlocked(settings)
  if(id==='trials')selected=chapter??suggestTrial(settings)
  if(id==='skins'){skin=mode==='result'&&summary?.award?Math.max(0,skins.findIndex(s=>s.name===summary.award)):settings.skin}
  if(id==='book')specimen='sunfin'
  if(id==='guide')lesson=mode!=='pause'?0:world.endless?5:world.boss?4:[0,2,3,3,3,4][world.level]
  display({toTop:enteringPage})
}
function saveDiscoveries(){
  if(!world||world.school)return
  // A hidden tab can be restored from the browser's back-forward cache.
  // Commit only the difference since the last checkpoint for each species.
  const banked=world.banked??={}
  for(const key of world.seen)if(!settings.found.includes(key))settings.found.push(key)
  for(const [key,value] of Object.entries(world.caught)){
    const amount=Math.max(0,value-(banked[key]||0))
    if(amount)settings.eaten[key]=(settings.eaten[key]||0)+amount
    banked[key]=value
  }
  settings.bestChain=Math.max(settings.bestChain,world.bestCombo)
  fileSkill(settings,world)
  if(world.endless)fileVoyage(settings,world)
  persist()
}
function home(){
  reader.stop();clearInput();saveDiscoveries()
  hud?.dispose()
  stack.length=0
  screen='';world=null;hud=null;hudEl.innerHTML='';hudEl.removeAttribute('data-ending')
  ocean.reset();setScreen('menu');display();reloadProgress();paint(0)
}
function readAloud(parts,requested=false,transition=false){
  if(requested&&(settings.muted||!ledger.value.voice)){
    hideOffer()
    listenOffer={parts,sequence:world?.sequence,clue:world?.lastCue}
    const dialog=$('toast')
    dialog.innerHTML='<span>声音已关</span><button data-do="enable-voice">'+icon('audio')+' 开声音，听一听</button><button data-do="no-voice" aria-label="保持静音">'+icon('close')+'</button>'
    dialog.classList.add('on','ask-audio')
    clearTimeout(toastTimeout)
    toastTimeout=setTimeout(hideOffer,6000)
    return
  }
  if(requested&&reader.bad)toast('声音暂时不可用，可以看上方的字。')
  const session=world,sequence=session?.sequence
  const hold=seconds=>{
    if(mode==='play'&&session?.school&&world===session&&sequence===session.sequence&&session.wait>0)
      session.wait=Math.max(session.wait,seconds+(requested?.52:session.run?.helped||session.run?.misses?1.32:.57))
  }
  const allow=(requested||reader.audible)&&!audio.off&&!settings.muted&&ledger.value.voice>0
  const reserve=allow&&parts?.length&&(requested||session?.last==='win')
  if(reserve)hold(lengthOf(parts)+(transition?reader.tail:0))
  const show=session?.performance
  const align=show&&show.manual==null&&parts===session.lastCue
  // Give a finishing phrase and the decoder time to yield to the first
  // actor. A bounded fallback also plays the show without a working bus.
  if(align&&reserve)syncPlay(session,.4+(transition?reader.tail:0))
  const start=align?seconds=>{
    if(world===session&&session.performance===show)syncPlay(session,0)
    hold(seconds)
  }:hold
  return reader.say(parts,requested,transition,reserve?start:null)
}
function startDive(trip){
  const seed=Number(diagnostics.get('seed'))||Math.random()*0x100000000
  if(trip.level<0||trip.level>=reefs.length||!Number.isInteger(trip.level))return
  const data=ledger.reload()
  if(trip.review&&!Object.keys(data.items).length){home();toast('在这里先玩一关，就能回来复习。');return}
  clearInput();saveDiscoveries();reader.stop()
  education.classic=false
  stack.length=0
  screen='';summary=null;settle=0;accum=0;pausedBy=false
  ocean.reset()
  // Fix the learner's avatar so the orange fish matches the spoken tutorial.
  world=new Dive({trip,data,seed:seed>>>0,skin:0,width:ocean.w,height:ocean.h})
  hud?.dispose()
  hud=new DiveHUD(world,settings,touch,padMode,reader)
  setScreen('play')
  audio.init()
  display()
  deliverEvents()
  if(settings.motion)canvas.animate([{opacity:.69},{opacity:1}],{duration:270})
  lastFrame=performance.now()
  paint(0)
}
function start(level=0,endless=false,trial=false){
  if(trial?!visibleTrial(settings,level):level>unlocked(settings)&&!endless)return
  clearInput();saveDiscoveries()
  stack.length=0
  screen='';summary=null;settle=0;accum=0;pausedBy=false
  ocean.reset()
  const seed=Number(diagnostics.get('seed'))||Math.random()*0x100000000
  world=new Hunt({level,seed:seed>>>0,endless,trial,skin:settings.skin,difficulty:settings.difficulty,width:ocean.w,height:ocean.h})
  if(trial)world.ready=2.25
  else if(!endless)settings.last=level
  else world.openingHigh=settings.voyages[settings.difficulty].high
  hud?.dispose()
  hud=new Hud(world,settings,touch,padMode)
  setScreen('play');display()
  deliverEvents()
  if(settings.motion)canvas.animate([{opacity:.66},{opacity:1}],{duration:280})
  lastFrame=performance.now()
  audio.init()
  paint(0)
}
function pause(auto=false){
  if(mode!=='play'&&mode!=='choice')return
  if(auto&&mode==='choice')return
  reader.stop();clearInput();setScreen('pause');pausedBy=auto
  saveDiscoveries()
  display()
}
function resume(){
  if(mode!=='pause')return
  reader.stop();clearInput();screen='';setScreen(world.evo?.pending?'choice':'play');pausedBy=false
  lastFrame=performance.now();display()
  if(world.school&&(!world.wait||world.last==='win'&&world.currentCard?.successVoice?.length))
    readAloud(world.lastCue)
}
function record(){
  const h=world,i=h.level,score=h.score
  if(h.school){
    ledger.finish(h.trip,h.turns)
    summary={visible:false}
    setScreen('settle');audio.phase(h,false,manual)
    h.outro=0;settle=1.22;clearInput();return
  }
  const stars=getStars(settings)
  const record=score>(h.endless?h.openingHigh:settings.high[i])
  if(!h.trial&&h.done.won){
    settings.medals[i]=settings.medals[i].map((m,index)=>m||h.done.medals[index])
    settings.fast[i]=Math.min(settings.fast[i]||Infinity,h.clock)
  }
  if(!h.trial&&!h.endless)settings.high[i]=Math.max(score,settings.high[i])
  saveDiscoveries()
  summary=h.trial?fileTrial(settings,h.trial):{record:record&&score>0,award:skins.find(s=>s.stars>stars&&s.stars<=getStars(settings))?.name}
  if(h.trial)persist()
  setScreen('settle')
  audio.phase(h,false,manual)
  h.outro=0
  settle=h.done.won?(h.level===5?2.07:1.46):.69
  clearInput()
}
function retry(){if(world.school)return startDive(world.trip)
  start(world.endless?0:world.level,world.endless,!!world.trial)}
function resultAction(){
  if(world.school)return 'after'
  if(world.trial)return world.done.won&&summary?.better&&world.level<5?'race:'+(world.level+1):'retry'
  return world.done.won?world.level===5?'endless':'next':'retry'
}
async function fullscreen(){
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
    else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen()
    else toast('此浏览器不支持全屏，可用横屏游玩')
  }catch{toast('浏览器未允许全屏，仍可在窗口中游玩。')}
}
function syncQuick(){
  document.querySelectorAll('[data-do=mute]').forEach(b=>{
    if(b.classList.contains('round'))b.outerHTML=ui.audioCmd(settings)
    else b.innerHTML=icon(settings.muted?'mute':'audio')+'<span>'+(settings.muted?'开启声音':'全部静音')+'</span>'
  })
  document.querySelectorAll('[data-do=screen]').forEach(b=>b.outerHTML=ui.screenCmd())
}
function deliverEvents(){
  const batch=world.pop()
  if(!batch.length)return
  audio.prepare(batch)
  for(const e of batch)events(e)
}
function events(e){
  if(world.school){
    if(e.type==='narrate'){
      readAloud(e.parts,false,e.transition);return
    }
    if(e.type==='stopComplete'){
      const before=e.card.term?{...ledger.value.goals[e.card.goal]}:null
      const state=ledger.visit(e.card,e.result,e.fields)
      if(e.card.term){
        const turn=world.turns.at(-1)
        if(turn?.id===e.card.id){
          const row=state.goals[e.card.goal]
          turn.status=stopStatus(before,row)
          if(turn.status==='partial')turn.reviewed=checkedLetters(before,row)
        }
        world.replan(state)
      }
      if(!ledger.local&&!saveWarning){saveWarning=true;toast('浏览器未允许保存，本次学习记录仅在此页生效。')}
      return
    }
    if(e.type==='rethink'){audio.cue('glint',.12,.81);return}
  }
  hud.event(e,world)
  ocean.fx(e,world,settings)
  audio.event(e,world)
  if(e.type==='choose'){
    clearInput();setScreen('choice');display();saveDiscoveries()
  }
  if(e.type==='end')record()
}
function execute(action){
  if(!ocean||mode==='loading')return
  const [key,value,opt]=action.split(':')
  if(camera&&!['close','mute'].includes(key)){
    if(key==='tone'||key==='dial'||key==='plate'&&value!=='shoot')audio.click()
    camera.action(key,value);return
  }
  if(listenOffer&&['buoy','dash','help-edu'].includes(key))hideOffer()
  if(!['dash','mute','buoy','repeat-voice','say-char','say-word','say-example','story-voice','gem-voice','howread'].includes(key))audio.click(['close','home'].includes(key))
  if(education.act(key,value,world,mode,screen)){
    if(manual)paint(0)
    return
  }
  switch(key){
    case 'enable-voice':{
      if(!listenOffer)break
      const {parts,sequence}=listenOffer
      hideOffer()
      settings.muted=false
      if(!ledger.value.voice)ledger.write(d=>{d.voice=86})
      audio.update();persist();syncQuick()
      if(screen==='settings')display()
      readAloud(sequence===world?.sequence?parts:world?.lastCue,true)
      break
    }
    case 'no-voice':hideOffer();break
    case 'play':start(settings.medals[5][0]?0:unlocked(settings));break
    case 'endless':start(0,true);break
    case 'go':start(+value);break
    case 'race':start(+value,false,true);break
    case 'races':open('trials',world.level);break
    case 'track':selected=+value;display();break
    case 'retry':retry();break
    case 'next':start(world.level+1);break
    case 'home':home();break
    case 'camera':beginPhoto();break
    case 'pause':pause();break
    case 'resume':resume();break
    case 'evolve':
      if(mode==='choice'&&world.evo?.choose(world,+value)){
        clearInput();setScreen('play');display()
        lastFrame=performance.now()
        deliverEvents()
        paint(0)
      }
      break
    case 'dash':if(mode==='play')boost=true;break
    case 'screen':fullscreen();break
    case 'mute':
      hideOffer()
      settings.muted=!settings.muted
      if(settings.muted)reader.stop()
      audio.update();persist();syncQuick()
      if(!settings.muted)audio.click()
      break
    case 'log':
      if(mode!=='menu'||screen!=='settings')return
      mergeOffer=null
      if(journal.available)journal.sync(false,true)
      open('log');break
    case 'export-log':
      if(screen!=='log'||mergeOffer)return
      if(journal.available)journal.sync(false,true)
      try{downloadLog(settings);toast('已生成航海档案，请保留下载的 JSON 文件。')}
      catch{toast('导出失败，请检查浏览器的下载权限。')}
      break
    case 'import-log':if(screen==='log'&&!mergeOffer)$('logfile').click();break
    case 'cancel-log':mergeOffer=null;display();break
    case 'join-log':
      if(screen==='log'&&mergeOffer){
        const saved=persist(mergeOffer)
        mergeOffer=null;display()
        audio.cue('glint',.28,1.09)
        toast(saved?'已合并存档　本机设置保持不变':'合并仅在本页有效，请导出备份。')
      }
      break
    case 'defaults':
      resetControls(settings,mode==='pause'||!education.classic)
      if(!education.classic){
        ledger.write(d=>{d.voice=86;d.speak=true;if(mode!=='pause')d.challenge=false})
        reader.adjust()
      }
      frameRate.reset()
      audio.update();persist();resize();display();syncQuick();break
    case 'opt':case 'toggle':
      if(value==='difficulty'&&mode==='pause')return
      settings[value]=key==='toggle'?!settings[value]:opt
      if(value==='quality'){frameRate.reset();resize()}
      persist();display();break
    case 'locate':open('map',+value);break
    case 'cabinet':if(mode==='menu')open('cabinet');break
    case 'heatRace':open('trials',4);break
    case 'honor':if(screen==='cabinet')showHonor(+value);break
    case 'nearest':if(screen==='cabinet')showHonor(honors(settings).near);break
    case 'pin':
      if(screen==='cabinet'&&pinHonor(settings,+value)){
        persist();audio.cue('raise',.28,1.04)
        display()
      }
      break
    case 'stage':selected=+value;display();break
    case 'lesson':case 'following':case 'previous':
      lesson=key==='lesson'?+value:(lesson+(key==='previous'?-1:1)+chapters.length)%chapters.length
      display();break
    case 'traits':
      if(world?.evo?.active.length){trait=world.evo.active[0];open(key)}
      break
    case 'trait':
      if(screen==='traits'&&mutationIds.includes(value)){trait=value;display()}
      break
    case 'specimen':specimen=value;display();break
    case 'skin':skin=+value;display();break
    case 'wear':
      if(education.classic&&screen==='skins'&&skins[+value]?.stars<=getStars(settings)){
        settings.skin=skin=+value;persist();audio.cue('glint',.25)
        closeOverlay()
      }
      break
    case 'close':closeOverlay();break
    case 'trials':case 'map':case 'settings':case 'book':case 'guide':case 'skins':open(key);break
  }
  if(manual)paint(0)
}
document.addEventListener('input',e=>{
  const el=e.target,key=el.dataset.opt
  if(!key)return
  if(key==='voice'){ledger.write(d=>{d.voice=Number(el.value)});reader.adjust()}
  else settings[key]=Number(el.value)/(key==='mouse'?100:1)
  rangePosition(el)
  if(settings.muted&&key!=='mouse'&&+el.value>0){settings.muted=false;syncQuick()}
  persist();audio.update()
})
document.addEventListener('change',async e=>{
  if(e.target.dataset.opt==='voice'&&+e.target.value>0)readAloud(['听一听。'],true)
  if(e.target.dataset.opt==='sound')audio.cue('glint',.23)
  const input=e.target
  if(input.id!=='logfile'||screen!=='log'||!input.files?.length)return
  const file=input.files[0]
  input.value=''
  try{
    const offer=await loadLog(file)
    if(!input.isConnected||screen!=='log')return
    if(journal.available)journal.sync(false,true)
    mergeOffer=offer;display()
  }catch{
    if(input.isConnected)toast('请选择《潮猎·学海奇航》自由狩猎导出的 JSON 文件。')
  }
})
// Mobile browsers enlarge touch targets. A tap in open water can be
// retargeted to a pearl strand and even have its click coordinates
// replaced. Check the original pointer contact, before click adjustment.
const inflatedHits=new WeakSet()
function checkFleetContact(e){
  const frame=e.target.closest?.('.buoy-fleet,.buoy-cast')
  if(!frame)return
  if(e.type==='pointerdown')inflatedHits.delete(frame)
  const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('.buoy-fleet,.buoy-cast')
  if(hit!==frame)inflatedHits.add(frame)
}
for(const action of ['pointerdown','pointerup'])document.addEventListener(action,checkFleetContact,true)
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]')
  if(e.detail>0&&inflatedHits.has(b)){
    if(document.activeElement===b)b.blur()
    return
  }
  if(b&&!(b.dataset.do==='dash'&&e.detail>0)){
    execute(b.dataset.do)
    if(e.detail>0)b.blur()
  }
  if(e.target.classList.contains('veil')&&screen)execute('close')
})
const navKeys=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
addEventListener('keydown',e=>{
  if(mode==='loading'||e.ctrlKey||e.metaKey||e.altKey)return
  audio.init()
  const k=e.code
  if(education.classic&&k==='KeyJ'&&!e.repeat&&mode==='menu'&&(!screen||screen==='cabinet')){
    e.preventDefault();execute(screen?'close':'cabinet');return
  }
  if(!world?.school&&k==='KeyC'&&!e.repeat&&(!screen||camera)&&world&&['pause','play'].includes(mode)){
    e.preventDefault();execute(camera?'close':'camera');return
  }
  if(camera&&!['Escape','KeyP','KeyF','KeyM'].includes(k)){camera.keyboard(e);return}
  if(navKeys.includes(k)||k==='Enter'||k==='Space'||k==='Tab')device(false)
  if(k==='Space'||navKeys.includes(k)) {
    if(!screen&&mode==='play')e.preventDefault()
  }
  if(e.repeat)return
  if(mode==='play'&&world.school&&!screen){
    if(k==='KeyL'&&world.last==='win'){e.preventDefault();execute('linger');return}
    if(k==='KeyH'||k==='KeyV'){e.preventDefault();execute(k==='KeyH'?'help-edu':'repeat-voice');return}
    if(world.currentStep?.board&&k.startsWith('Arrow')){
      e.preventDefault()
      if(!world.wait)boardFocus(document.querySelector('#hud'),k)
      return
    }
    if(world.currentStep?.fleet&&navKeys.includes(k)){
      // A directional key highlights a school. Enter or the number
      // shortcuts commit it. Cruising across a diagram cannot grade it.
      e.preventDefault()
      const i=['KeyS','KeyD','ArrowDown','ArrowRight'].includes(k)?1:0
      if(!e.repeat&&!world.wait)document.querySelectorAll('#hud .buoy-fleet')[i]?.focus({preventScroll:true})
      return
    }
    if(playKey(world,e)){e.preventDefault();deliverEvents();return}
  }
  if(k==='KeyF'){fullscreen();return}
  if(k==='KeyM'){execute('mute');return}
  if(k==='Escape'||k==='KeyP'){
    if(screen)execute('close')
    else if(mode==='play'||mode==='choice')execute('pause')
    else if(mode==='pause')execute('resume')
    return
  }
  if(mode==='choice'&&!screen){
    if(/^(Digit|Numpad)[1-3]$/.test(k)){e.preventDefault();execute('evolve:'+(+k.at(-1)-1));return}
    if(k==='Digit4'||k==='Numpad4'){e.preventDefault();execute('evolve:3');return}
  }
  if(e.target.matches('button,input')&&['Space','Enter','NumpadEnter'].includes(k))return
  const arrow={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[k]
  if(arrow&&!e.target.matches('input')&&(education.isPage(screen)||screen==='settings'||screen==='log'||screen==='traits'||!screen&&['pause','choice','menu','result'].includes(mode))){
    e.preventDefault()
    moveMenu(screen?modal:layer,arrow,screen,mode)
    return
  }
  if(screen){
    if(education.isPage(screen)&&['Enter','NumpadEnter','Space'].includes(k)){
      e.preventDefault()
      if(screen==='chart'||screen==='how'||screen==='album')modal.querySelector('.gold')?.click()
      else focusMenu(modal,screen,mode)
      return
    }
    if(screen==='cabinet'){
      const dir={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1,ArrowUp:-4,KeyW:-4,ArrowDown:4,KeyS:4}[k]
      if(dir){e.preventDefault();execute('honor:'+clamp(medal+dir,0,11))}
      if(k==='Enter'||k==='Space'){e.preventDefault();modal.querySelector('.engrave').click()}
      return
    }
    if(screen==='guide'){
      if(k==='ArrowRight'||k==='KeyD')execute('following')
      if(k==='ArrowLeft'||k==='KeyA')execute('previous')
      if(k==='Enter')execute(lesson===chapters.length-1?'close':'following')
      return
    }
    if(['map','trials','skins','book'].includes(screen)){
      const dx=(k==='ArrowLeft'||k==='KeyA')?-1:(k==='ArrowRight'||k==='KeyD')?1:0
      const dy=(k==='ArrowUp'||k==='KeyW')?-1:(k==='ArrowDown'||k==='KeyS')?1:0
      const span=(screen==='map'||screen==='trials')&&matchMedia('(max-aspect-ratio:10999/10000)').matches?3:screen==='book'?5:0
      const dir=dx||dy*span
      if(dir){
        e.preventDefault()
        if(screen==='trials')execute('track:'+clamp(selected+dir,0,5))
        if(screen==='map')execute('stage:'+clamp(selected+dir,0,5))
        if(screen==='book')execute('specimen:'+fishKeys[clamp(fishKeys.indexOf(specimen)+dir,0,fishKeys.length-1)])
        if(screen==='skins')execute('skin:'+clamp(skin+dir,0,3))
      }else if(k==='Enter'){
        if(screen==='trials')execute('race:'+selected)
        if(screen==='map')execute('go:'+selected)
        if(screen==='skins')execute('wear:'+skin)
      }
    }
    return
  }
  if(k==='Enter'||k==='NumpadEnter'){
    e.preventDefault()
    if(mode==='menu')execute(education.classic?'play':'term-sail')
    else if(mode==='pause')execute('resume')
    else if(mode==='result')execute(resultAction())
    return
  }
  if(k==='KeyR'&&(mode==='pause'||mode==='result'))execute('retry')
  if(mode==='play'){
    if(navKeys.includes(k)){
      held.add(k);pointer=null
      if(world.compassMode){
        const [x,y]=[[0,-1],[-1,0],[0,1],[1,0],[0,-1],[0,1],[-1,0],[1,0]][navKeys.indexOf(k)]
        world.steerGrid(x,y)
      }
    }
    if(k==='Space'||k==='ShiftLeft'||k==='ShiftRight')boost=true
  }
})
addEventListener('keyup',e=>{
  held.delete(e.code)
  if(world?.compassMode&&navKeys.includes(e.code))world.gridHeld=false
})
function pointerPosition(x,y){
  aim.x=x/innerWidth;aim.y=y/innerHeight
  return {x:aim.x*ocean.w,y:aim.y*ocean.h}
}
// A release on an actual actor is a request to deliver, not a graded
// answer. The fish still has to make the swim. Merely crossing a fish,
// cancelling, changing scenes or releasing in open water never commits.
function receivingFish(e){
  const el=document.elementFromPoint(e.clientX,e.clientY)?.closest('.buoy-cast')
  return el&&!el.disabled?el:null
}
function finishHandOff(trace,e){
  trace.highlight?.classList.remove('drop-ready')
  const w=trace.actorDrag
  w.carried=null
  if(w!==world||trace.scene!==w.sequence)return
  w.pointer=null
  if(mode!=='play'||screen||e?.type!=='pointerup'||!w.currentStep?.pack)return
  const receiver=receivingFish(e)
  if(receiver)execute(receiver.dataset.do)
}
function drag(e){
  if(!joystick||e.pointerId!==joystick.id)return
  const dx=e.clientX-joystick.x,dy=e.clientY-joystick.y,len=Math.hypot(dx,dy)
  if(len>65){
    joystick.x=e.clientX-dx*65/len;joystick.y=e.clientY-dy*65/len
  }
  const mod=Math.max(33,len)
  axes.x=dx/mod;axes.y=dy/mod
  hud.stick.style.left=joystick.x+'px';hud.stick.style.top=joystick.y+'px'
  hud.stick.firstElementChild.style.transform='translate('+axes.x*33+'px,'+axes.y*33+'px)'
}
addEventListener('pointermove',e=>{
  if(!ocean)return
  if(padMode&&e.pointerType==='mouse'&&(e.movementX||e.movementY))device(false)
  if(gallery){
    const d=gallery.drag
    if(d&&d.id===e.pointerId){
      const x=(e.clientX-d.x)/Math.max(174,innerWidth*gallery.slot.w)
      const y=(e.clientY-d.y)/Math.max(136,innerHeight*gallery.slot.h)
      const limit=gallery.key==='shark'||gallery.key==='sunfin'||gallery.key==='shell'?1.22:.81
      gallery.orbit=clamp(d.orbit+x*3.61,-limit,limit)
      gallery.lean=clamp(d.lean-y*1.75,-.386,.386)
    }else if(e.pointerType!=='touch')pointerPosition(e.clientX,e.clientY)
    return
  }
  if(mode==='play'&&world?.school){
    if(tracing&&tracing.id===e.pointerId&&Math.hypot(e.clientX-tracing.x,e.clientY-tracing.y)>=8){
      const pos=pointerPosition(e.clientX,e.clientY)
      if(world.currentStep?.pack){
        if(world.sequence!==tracing.scene||world.wait||world.pending.length)return
        tracing.actorDrag=world
        const el=receivingFish(e)
        if(el!==tracing.highlight){
          tracing.highlight?.classList.remove('drop-ready')
          el?.classList.add('drop-ready')
          tracing.highlight=el
        }
        world.carried=pos
      }
      world.aimAt(pos,true)
    }
    return
  }
  if(e.pointerType==='touch'){
    if(mode==='play')drag(e)
    return
  }
  if(e.target!==canvas||screen||joystick)return
  const pos=pointerPosition(e.clientX,e.clientY)
  if(mode==='play'){if(e.pointerType==='mouse')device(false);pointer=pos}
})
addEventListener('pointerdown',e=>{
  if(!ocean)return
  audio.init()
  if(e.pointerType==='touch'||e.pointerType==='mouse')device(e.pointerType==='touch')
  if(screen==='guide'&&e.target.closest('.lesson')&&e.button===0){
    gallery.swipe={id:e.pointerId,x:e.clientX,y:e.clientY}
    modal.setPointerCapture(e.pointerId)
    return
  }
  if(gallery&&gallery.kind!=='guide'&&e.target.closest('.tank')&&!gallery.drag&&e.button===0){
    const frame=e.target.closest('.tank')
    gallery.drag={id:e.pointerId,x:e.clientX,y:e.clientY,orbit:gallery.orbit,lean:gallery.lean}
    frame.setPointerCapture(e.pointerId)
    return
  }
  if(mode!=='play'||screen)return
  if(e.target.closest('[data-do=dash]')){e.preventDefault();boost=true;return}
  if(e.target!==canvas){
    // Chromium may send pointerdown to a nearby actor instead of the
    // visible prop. The original coordinates remain on open water.
    const frame=e.target.closest('.buoy-cast')
    if(!frame||!world.currentStep?.pack||!inflatedHits.has(frame)||document.elementFromPoint(e.clientX,e.clientY)!==canvas)return
    e.preventDefault()
  }
  if(world.school){
    if(e.button!==0||tracing)return
    tracing={id:e.pointerId,x:e.clientX,y:e.clientY,scene:world.sequence}
    canvas.setPointerCapture(e.pointerId)
    world.aimAt(pointerPosition(e.clientX,e.clientY))
    return
  }
  if(e.pointerType==='touch'){
    if(joystick){boost=true;return}
    canvas.setPointerCapture(e.pointerId)
    pointer=null
    joystick={x:e.clientX,y:e.clientY,id:e.pointerId}
    hud.stick.hidden=false
    drag(e)
  }else if(e.button===0){
    pointer=pointerPosition(e.clientX,e.clientY)
    boost=true
  }
})
for(const type of ['pointerup','pointercancel','lostpointercapture'])addEventListener(type,e=>{
  if(tracing?.id===e.pointerId){
    const trace=tracing
    tracing=null
    if(trace.actorDrag)finishHandOff(trace,e)
  }
  if(gallery?.swipe?.id===e.pointerId){
    const dx=e.clientX-gallery.swipe.x,dy=e.clientY-gallery.swipe.y
    gallery.swipe=null
    if(e.type==='pointerup'&&Math.abs(dx)>Math.max(52,Math.abs(dy)*1.37))execute(dx<0?'following':'previous')
  }
  if(gallery?.drag?.id===e.pointerId){
    gallery.drag=null
    gallery.inspect=1.62
  }
  if(joystick?.id===e.pointerId)clearStick()
})
canvas.addEventListener('contextmenu',e=>e.preventDefault())
addEventListener('blur',()=>{pad.sleep();clearInput();pause(true)})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pad.sleep();clearInput();pause(true)}
  else reloadProgress()
  audio.visibility(document.hidden)
  lastFrame=performance.now()
})
document.addEventListener('fullscreenchange',()=>{resize();syncQuick()})
addEventListener('resize',resize)
addEventListener('pagehide',()=>{if(world)saveDiscoveries()})
addEventListener('pageshow',reloadProgress)
addEventListener('storage',e=>{if(e.key===SAVE||e.key===STUDY)reloadProgress()})
let available=typeof navigator.getGamepads==='function'
function pollPad(now,dt){
  if(!available||!document.hasFocus())return
  let raw
  try{raw=navigator.getGamepads()}
  catch{available=false;return}
  const s=pad.read(raw,now)
  if(s?.lost){
    if(padMode){
      clearInput();device(false);pause(true)
      toast('手柄已断开，可用键盘或鼠标继续')
    }
    return
  }
  if(!s||!s.active&&!padMode)return
  if(!padMode){
    device(false,true)
    audio.init()
    if(audio.ctx?.state==='suspended')toast('如需声音，按任意键或轻点屏幕')
  }
  padX=s.x;padY=s.y
  const back=s.pressed(1),start=s.pressed(9)
  if(back||start){
    if(screen)execute('close')
    else if(mode==='play'||mode==='choice')execute('pause')
    else if(mode==='pause')execute('resume')
    else if(mode==='menu'&&start)execute(education.classic?'play':'term-sail')
    else if(mode==='result')execute(back?'home':resultAction())
    return
  }
  if(mode==='play'){
    if(s.pressed(2)){execute(world.school?'help-edu':'camera');return}
    if(world.school&&s.pressed(3)){execute('repeat-voice');return}
    if(s.pressed(0)||s.pressed(5)||s.pressed(7))boost=true
    return
  }
  if(mode==='settle')return
  if(gallery&&gallery.kind!=='guide'&&(s.look.x||s.look.y)){
    const limit=gallery.key==='shark'||gallery.key==='sunfin'||gallery.key==='shell'?1.22:.81
    gallery.orbit=clamp(gallery.orbit+s.look.x*dt*2.52,-limit,limit)
    gallery.lean=clamp(gallery.lean-s.look.y*dt*1.43,-.386,.386)
    gallery.inspect=1.62
  }
  if(camera){
    if(s.pressed(2)){camera.save();return}
    if(s.pressed(3)){camera.state.focus(.5,.5);camera.focus();camera.refresh();return}
    if(camera.state.clean&&s.pressed(0)){camera.action('plate','clean');return}
    if(s.look.x||s.look.y)camera.shift(s.look.x*dt*.52,s.look.y*dt*.52)
    if(s.pressed(4)||s.pressed(5)){camera.edit=0;camera.action('plate',s.pressed(4)?'minus':'plus');return}
  }
  const group=s.pressed(4)?-1:s.pressed(5)?1:0
  if(group){
    if(screen==='cabinet')execute('honor:'+clamp(medal+group,0,11))
    else if(screen==='guide')execute(group<0?'previous':'following')
    else if(screen==='traits')moveMenu(modal,group>0?'cycle':'reverse',screen,mode)
    else if(screen==='map'||screen==='trials')execute((screen==='map'?'stage:':'track:')+clamp(selected+group,0,5))
    else if(screen==='skins')execute('skin:'+clamp(skin+group,0,3))
    else if(screen==='book')execute('specimen:'+fishKeys[clamp(fishKeys.indexOf(specimen)+group,0,fishKeys.length-1)])
    else moveMenu(screen?modal:layer,group>0?'cycle':'reverse',screen,mode)
    return
  }
  if(!screen&&(mode==='menu'||mode==='pause'&&education.classic)&&s.pressed(3)){
    execute(education.classic?'guide':'how')
    return
  }
  const action=s.pressed(0)?'confirm':s.move
  if(!action)return
  moveMenu(screen?modal:layer,action,screen,mode)
  if(!s.repeat&&action!=='confirm')audio.click(true)
}
function update(dt){
  if(listenOffer&&(listenOffer.sequence!==world?.sequence||listenOffer.clue!==world?.lastCue))hideOffer()
  if(mode==='settle'){
    world.outro+=dt;settle-=dt
    if(settle<=0){setScreen('result');display()}
    return
  }
  if(mode!=='play')return
  if(world.ready>0){
    const beat=Math.ceil(world.ready/.75-1e-7)
    world.ready=Math.max(0,world.ready-dt)
    if(world.ready<1e-7)world.ready=0
    if(Math.ceil(world.ready/.75-1e-7)!==beat)audio.event({type:'starter',n:beat-1},world)
    boost=false
    return
  }
  const x=Number(held.has('ArrowRight')||held.has('KeyD'))-Number(held.has('ArrowLeft')||held.has('KeyA'))
  const y=Number(held.has('ArrowDown')||held.has('KeyS'))-Number(held.has('ArrowUp')||held.has('KeyW'))
  world.step(dt,{boost,x:x||padX||axes.x,y:y||padY||axes.y,pointer:x||y||padMode?null:pointer,sensitivity:settings.mouse})
  boost=false
  deliverEvents()
  if(mode==='play'&&world.clock>=(world.nextSave??9)){
    world.nextSave=world.clock+9
    saveDiscoveries()
  }
}
function paint(dt){
  if(!ocean)return
  if(camera){camera.lens.draw(camera.state);return}
  const paused=['choice','pause','result'].includes(mode)
  if(world&&mode!=='result')hud.render(world)
  if(world&&mode==='play')audio.phase(world,false,manual)
  ocean.render(paused&&!gallery?0:dt,gallery?null:world,settings,aim,gallery)
}
function step(delta){
  accum+=delta
  while(accum>=STEP-1e-9){update(STEP);accum-=STEP}
  paint(Math.min(.1,delta))
}
function frame(now){
  const delta=Math.max(0,(now-lastFrame)/1000)
  lastFrame=now
  if(!document.hidden&&mode!=='loading')pollPad(now,Math.min(.065,delta))
  if(screen==='settings'&&!document.hidden)meter.render()
  if(!manual&&!document.hidden){
    if((!['pause','result','choice'].includes(mode))||gallery)step(Math.min(.1,delta))
    if(mode==='play'&&frameRate.sample(delta,settings.quality==='auto'))resize()
  }
  requestAnimationFrame(frame)
}
function stateText(){
  const round=Math.round,d=v=>Number((v??0).toFixed(2))
  const info={mode,camera:camera?.info(),screen:screen||undefined,muted:settings.muted,soundState:audio.ctx?.state||'locked',audioReady:audio.isReady,
    layers:Object.keys(audio.loops),audioFailed:audio.unavailable,quality:settings.quality,fps:frameRate.fps,
    frame:ocean?[canvas.width,canvas.height]:null,
    input:padMode?'gamepad':touch?'touch':'mouse/keyboard',focus:document.activeElement?.dataset?.do||undefined,
    controls:'Standard gamepad stick + A/RT dash, Start pause, B back. Mouse move or WASD/arrows, click/Space dash, Esc pause/back, C photo, M sound, F fullscreen, J honors from main menu. Touch drag + dash button.',
    skin:settings.skin,difficulty:settings.difficulty,unlocked:unlocked(settings)+1,stars:getStars(settings),best:Math.max(...settings.high,settings.endless),
    found:settings.found,trials:settings.trials.map(({best,runs})=>({best,runs})),voyages:settings.voyages,buttons:[...(screen?modal:mode==='play'?hudEl:layer).querySelectorAll('button')].map(b=>b.dataset.do)}
  if(!education.classic){
    info.classic=false
    info.school=world?.school?world.snapshot():null
    const {track,challenge,level,total,maps}=ledger.value
    info.study={track,challenge,level,total,maps,local:ledger.local}
    info.narration=reader.state()
    info.controls='Tap a fish / beacon or hold to swim. WASD / arrows, Space dash, H hint, V listen, L linger at result, Esc pause, M sound.'
  }else info.classic=true
  if(screen==='cabinet'){
    const h=honors(settings)
    info.honors={earned:h.all.filter(a=>a.earned).map(a=>a.title),worn:h.pinned?.title,display:h.all[medal],photos:settings.career.photo}
  }
  if(gallery&&screen){
    info.selected=screen==='cabinet'?medal:screen==='guide'?lesson+1:screen==='map'||screen==='trials'?selected+1:screen==='book'?specimen:skin
    if(screen==='guide')info.lesson={title:chapters[lesson].title,cue:gallery.overlay?.caption.textContent}
    info.display={area:reefs[gallery.level].name,visible:!gallery.hidden,angle:d(gallery.yaw),tilt:d(gallery.roll)}
  }
  if(!world)return JSON.stringify(info)
  const w=world,p=w.player,b=w.boss
  const pt=v=>({x:round(v.x),y:round(v.y)})
  const item=f=>({...pt(f),id:f.id,key:f.key,dir:f.dir,vx:round(f.vx),vy:round(f.vy),length:round(f.len),mode:f.mode,
    edible:f.len<=p.len&&!f.distant,special:f.mark||f.gold||f.heal||undefined,gold:f.gold||undefined,heal:f.heal||undefined,supply:f.supply||undefined,
    attackIn:f.mode==='windup'?d(f.wait):undefined,aim:f.mode==='windup'?[d(f.aimX),d(f.aimY)]:undefined})
  return JSON.stringify({...info,level:w.level+1,area:w.cfg.name,ready:d(w.ready),trial:w.trial?.state(w),pace:hud.pace?{record:hud.record,then:hud.previous,lead:hud.pace.dataset.lead}:undefined,
    rule:w.school?w.title:w.trial?w.trial.cfg.description:w.endless?'Feed to survive advancing waves':w.cfg.info,
    progress:w.school?[w.completed,w.total]:[w.special,gate[w.level]],objective:hud.goal.textContent,endless:w.endless,wave:w.wave,hunger:w.endless?d(w.hunger):undefined,
    evolution:w.evo?{active:w.evo.active,offer:w.evo.pending,triggers:w.evo.hits,score:w.evo.bonuses,charged:w.evo.charged,
      prize:w.evo.target?.id,seek:w.evo.seek?.id,large:w.evo.trophies}:undefined,
    score:w.trial?w.trial.points:w.score,meals:w.meals,perfectDodges:w.evades,ventCrossings:w.crossings,scalds:w.scalds,shocks:w.shocks,firstPearl:w.firstPearl,combo:w.combo,bestCombo:w.bestCombo,comboSec:d(w.chain),rush:d(w.rush),feverSec:d(w.fever),
    time:d(w.clock),trialSec:w.endless?null:w.limit,units:'world units, top-left origin, +x right, +y down. Scale x/width and y/height to viewport.',
    width:round(w.width),height:round(w.height),player:{...pt(p),mouth:pt(bodyPoint(p)),vx:round(p.vx),vy:round(p.vy),dir:p.dir,hp:p.hp,maxHp:w.maxHp,shield:p.shield,
    length:p.len,tier:w.tier+1,xp:w.xp,next:w.cfg.goals[w.tier]??null,growth:w.trial?undefined:[w.growthXp,w.growthTarget],immune:d(p.immune),dash:d(p.dash),cooldown:d(p.boost)},
    fish:w.fish.filter(f=>f.x>=-f.len*.4&&f.x<=w.width+f.len*.4).map(item),
    hazards:w.hazards.map(a=>({...pt(a),kind:a.type,collectible:a.available,stings:!!a.sting,rare:!!a.rare,spent:!!a.spent,changesIn:d(a.tick),eruptsIn:a.type==='vent'?d(a.warn-a.t):undefined})),
    current:w.current?{y:round(w.current.y),vx:round(w.flow(w.current.y)),next:d(w.current.timer)}:undefined,
    boss:b?{...item(b),hp:b.hp,remaining:d(b.wait),weakSpot:b.mode==='weak'?pt(bodyPoint(b,-.315)):null}:undefined,damage:w.lastCause,
    result:w.done,seed:w.seed})
}
window.render_game_to_text=stateText
async function main(){
  try{
    const images=await loadMedia(n=>$('loading').querySelector('i').style.width=82*n+'%')
    $('loading').querySelector('span').textContent='折射阳光'
    ocean=new Ocean(canvas,images)
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause(true);toast('图形设备已暂停，正在恢复画面…')})
    canvas.addEventListener('webglcontextrestored',()=>{ocean.optics.last=-1;resize();display()})
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)settings.motion=false
    resize()
    $('loading').querySelector('i').style.width='94%'
    await ocean.prime()
    $('loading').querySelector('i').style.width='100%'
    setScreen('menu')
    display()
    window.advanceTime=ms=>{
      manual=true
      if(!Number.isFinite(ms)||ms<0)return
      step(Math.min(ms/1000,300))
    }
    window.resumeRealtime=()=>{manual=false;lastFrame=performance.now()}
    $('loading').hidden=true
    lastFrame=performance.now()
    requestAnimationFrame(frame)
  }catch(err){
    $('loading').querySelector('span').textContent='海域载入失败。请在支持 WebGL 2 的 Chrome 或 Edge 中开启图形加速并重新打开。'
    console.error(err)
  }
}
main()
