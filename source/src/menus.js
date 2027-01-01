import { caseLink } from './cabinet.js'
import { reefs, num, time, preciseTime, two, unlocked } from './catalog.js'
import { cmd,icon,link,gold } from './icons.js'

export const audioCmd=p=>cmd('mute',p.muted?'开启声音 (M)':'静音 (M)',p.muted?'mute':'audio')
export const screenCmd=()=>cmd('screen',document.fullscreenElement?'退出全屏 (F)':'全屏 (F)',document.fullscreenElement?'shrink':'expand')
const controls=p=>`<nav class="tools">${audioCmd(p)}${screenCmd()}${cmd('settings','设置','gear')}</nav>`
export {guide} from './guide.js'
export function menu(p){
  const next=unlocked(p), started=p.medals[0][0]
  const label=started&&!p.medals[5][0]?'继续狩猎':started?'再次狩猎':'开始狩猎'
  return `<section id="home">
    ${controls(p)}
    <div class="mainBlock">
      <h1><span>潮猎</span></h1>
      <div class="latin"><i></i>TIDEHUNT<i></i></div>
      <div class="startRow">${gold('play',label,'play','start')}</div>
      <div class="choices">${link('map','海域<span>选择</span>','map')}<em></em>${link('trials','<span>潮汐</span>试炼','trial')}<em></em>${link('endless','无尽<span>模式</span>','repeat')}</div>
      ${started?`<div class="continue">${p.medals[5][0]?'六片海域全部通关':'第 '+two(next+1)+' 海域　'+reefs[next].name}</div>`:''}
    </div>
    <nav class="bottomNav">
      ${link('book','鱼类图鉴','book')}
      ${link('skins','我的鱼','fish')}
      ${link('guide','玩法指南','question')}
    </nav>
    ${caseLink(p)}
  </section>`
}
export {settingsMenu} from './calibration.js'
export {stages,fieldBook,wardrobe} from './showroom.js'

import {choice} from './selection.js'
export const selectTrait=(h,p)=>choice(h,audioCmd(p)+cmd('pause','暂停','pause'))

import {pauseContent} from './record.js'
export function paused(h,p,automatic=false){
  const tools=cmd('camera','水下相机 (C)','camera','round photo-open')+audioCmd(p)+cmd('settings','游戏设置','gear')+cmd('guide','玩法指南','question')+screenCmd()
  return pauseContent(h,p,tools,automatic)
}
export {result} from './record.js'
