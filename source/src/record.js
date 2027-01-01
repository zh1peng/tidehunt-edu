import {clearBonus} from './hunt.js'
import {reefs,skins,grades,num,two,preciseTime,time,getStars} from './catalog.js'
import {goalLine,gate,objectives} from './objectives.js'
import {icon,link,gold} from './icons.js'
import {gildedStar,jewel,horizon} from './insignia.js'

import {loadout} from './selection.js'
import {trialRest,trialReport} from './races.js'
const tally=(caption,value)=>`<div class="stat"><b>${value}</b><span>${caption}</span></div>`
const bars=(h,fourth=false)=>`<div class="run-stats">
 ${tally('捕食',num(h.meals))}${tally('最高连猎','×'+num(h.bestCombo))}
 ${fourth?tally('完美闪避',num(h.evades)):''}
 ${tally('用时',preciseTime(h.clock))}
</div>`

const frond=Array.from({length:7},(_,i)=>{
  const angle=8.36*i
  return `<g transform="rotate(${angle} 12 22)">
  <path d="M12 112q-9.1-8.5-8.2-18.4Q10.92 98 12 112Z" fill="url(#ivory)"/>
  <path d="M12 112q-5.5 5.1-4.9 12 4.8-1.97 4.9-12Z" fill="url(#brass)"/>
  </g>`
}).join('')
const laurel=`<svg aria-hidden="true" viewBox="-92 49 112 80" class="laurel">
 <path fill="none" stroke="url(#brass)" stroke-width="1.72" d="M19 111a90 90 0 0 1-86-47"/>
 ${frond}
 <path d="M-65 67q-11-7-12-21 11.7 7.4 12 21Z" fill="url(#ivory)"/>
</svg>`

export function progressRow(h){
  const L=h.level
  if(h.endless)return ['浪潮 '+two(h.wave),'饱食度 '+Math.ceil(h.hunger)+'%']
  const details=[
    '最高 '+h.bestCombo+' 连',
    '受伤 '+h.hits+' 次',
    (h.firstPearl?'已取':h.done||h.special>=4?'错过':'待取')+' · 受伤 '+h.hits+' 次',
    '电伤 '+h.shocks+' 次',
    '喷伤 '+h.scalds+' · 穿越 '+h.crossings,
    h.boss||h.done?.won?'受伤 '+h.bossHits+' 次':'尚未交战'
  ]
  const tasks=['达成 24 连猎','受伤至多 1 次','首开取珠，伤 ≤ 1','全程不被水母电伤','免喷伤或穿越 2 次','决战中不受伤']
  return [tasks[L],details[L]]
}
const entry=(label,value,state='')=>`<div class="ledger-item ${state}">
  ${gildedStar(state==='earned')}<span>${label}</span><b>${value}</b>
</div>`
export function ledger(h){
  const clear=h.done?.won
  const [objective,value]=progressRow(h)
  const earned=index=>h.done?.medals[index]?'earned':h.done?'miss':''
  const fast=h.limit+1e-7>=h.clock
  const first=clear?'通过海域':'成长至 4 阶'
  const status=clear?'剩余 '+h.player.hp+' 颗心':(1+h.tier)+' 阶'
  return `<div class="ledger">
    ${entry(first,status,earned(0))}
    ${entry(time(h.limit)+' 内通关',clear?preciseTime(h.clock):fast?'还剩 '+preciseTime(Math.max(0,h.limit-h.clock)):'已超时',fast?earned(1):'miss')}
    ${entry(objective,value,earned(2))}
  </div>`
}
export function incident(h){
 const name=h.lastCause
 const names={
   '热泉喷发':['热泉灼伤','预警时先游到一侧，等热泉喷发再横向冲刺。'],
   '水母放电':['水母放电','避开粉色伞盖。等它转蓝，再靠近中央的亮点。'],
   '白鲨之王':['白鲨突袭','横向切出红色水道，等金色弱点出现再冲向鱼尾。'],
   '饥饿':['饱食度耗尽','先追成群的小鱼，顺着队形游动，连续进食恢复饱食度。']
 }
 return names[name]||['遭遇'+name,'避开鱼嘴，从侧后方绕过天敌。快被咬到时冲刺，可以完美闪避。']
}
const medalRack=row=>`<div class="ceremony" aria-label="本次获得 ${row.filter(Boolean).length} 颗海星">
  ${laurel}${row.map((lit,n)=>`<span style="--delay:${n*.146+.075}s" class="deco ${lit?'won':''}">${gildedStar(lit)}</span>`).join('')}${laurel}
</div>`
const nextButton=(won,final)=>won?gold(final?'endless':'next',final?'挑战无尽':'下一海域',final?'repeat':'play','passage'):gold('retry','再来一次','restart','passage')
const champion=name=>`<span class="honours">${horizon}<b>${name}</b>${horizon}</span>`

export function result(h,p,summary){
 if(h.trial)return trialReport(h,p,summary)
 const won=h.done.won,final=won&&h.level===reefs.length-1
 const title=final?'称霸深海':won?'海域征服':h.endless?'远航结束':'狩猎结束'
 const [reason,hint]=incident(h)
 const big=h.score>=1e6?'long-total':h.score>=1e5?'medium-total':''
 const saved=h.endless?p.voyages[h.difficulty].high:p.high[h.level]
 const earn=summary.award,index=earn?skins.findIndex(s=>s.name===earn):null
 const worn=typeof index==='number'&&p.skin===index
 const top=h.endless?'无尽模式　/　第 '+h.wave+' 波':two(h.level+1)+'　/　'+h.cfg.name
 const finalLine=final?`<p class="completed">${icon('trophy')} 六片海域全部通关　${gildedStar()}${getStars(p)} / 18</p>`:''
 return `<section class="debrief ${won?'triumph':'over'} ${final?'complete':''} ${p.motion&&!summary.visible?'rise':''}" aria-labelledby="report-title">
   <div class="trophy-room">
     <div class="report-head">
       ${champion(top)}
       <h2 id="report-title">${title}</h2>
       ${won?medalRack(h.done.medals):`<p class="lost-to">${jewel('alert')} ${reason}</p>`}
     </div>
     <div class="tank" role="img" aria-label="${won?'星斑鳃鲈':reason}"></div>
     ${finalLine}
   </div>
   <div class="report">
    <div class="ledger-score">
      <small>${h.endless?'远航得分':'本局得分'} <i></i> ${grades[p.difficulty]}</small>
      <div class="points ${big}"><strong>${num(h.score)}</strong>${summary.record?`<span class="high-mark">${icon('trophy')}新纪录</span>`:`<span class="old-mark">最高分 <b>${num(saved)}</b></span>`}</div>
      ${won?`<span class="bonus-note">含剩余生命与时间奖励　<b>+${num(clearBonus(h))}</b></span>`:''}
    </div>
    ${bars(h,true)}
    ${won?ledger(h):`<div class="last-lesson"><strong>${h.endless?h.cfg.name+'　·　第 '+h.wave+' 波':h.cfg.name+'　·　'+objectives[h.level]+' '+Math.min(h.special,gate[h.level])+' / '+gate[h.level]}</strong><p>${hint}</p></div>`}
    ${h.endless?loadout(h,true):''}
    ${earn?`<button class="treasure" data-do="skins" style="--reward:${skins[index].color}">${jewel(worn?'aegis':'flash')}<span>${worn?'已装备':'解锁外观'}「${earn}」</span><small>${skins[index].power}</small>${icon('arrow')}</button>`:''}
    <div class="run-actions">
       ${nextButton(won,final)}
       <div class="detours">${won?link('retry','再挑战','restart'):link('map','海域选择','map')}${link('home','主菜单','home')}</div>
    </div>
   </div>
 </section>`
}


function pausedStarStatus(h){
 const stage=h.level
 if(h.endless)return ''
 const [goal,note]=progressRow(h)
 const done=h.clock>h.limit+1e-7
 const lost=(stage===1||stage===2)&&h.hits>1||stage===2&&h.special>=4&&!h.firstPearl
   ||stage===3&&h.shocks||stage===5&&h.bossHits
 const secured=stage===0&&h.bestCombo>=24||stage===4&&h.crossings>=2
 const word=h.tier===3?'已达巅峰':'目前 '+(h.tier+1)+' 阶'
 return `<div class="ledger">
  ${entry('通过海域',word)}
  ${entry(time(h.limit)+' 内通关',done?'已超时':'还剩 '+preciseTime(h.limit-h.clock),done?'miss':'')}
  ${entry(goal,note,lost?'miss':secured?'earned':'')}
 </div>`
}
export function pauseContent(h,p,tools,automatic=false){
 const stage=h.trial?'试炼 '+two(h.level+1)+'　/　'+h.trial.cfg.name:(h.endless?'浪潮 '+two(h.wave):two(h.level+1))+'　/　'+h.cfg.name
 const body=h.player,skin=skins[h.skin]
 const hearts=Array.from({length:h.maxHp},(_,n)=>jewel(n<body.hp?'life':'hollow')).join('')
 const title=automatic?'自动暂停':'已暂停'
 const job=h.endless?(h.tier===3?'填满迁徙条，或吃 3 条大鱼':(h.wave===1&&!h.evo.first?'保持饱食度，升三阶开启进化':'保持饱食度，长大后继续迁徙')):goalLine(h)
 const endless=h.endless?`<div class="ration"><span>饱食度<b>${Math.ceil(h.hunger)}%</b></span>
   <span class="nutrition"><i style="width:${h.hunger}%"></i></span>
   <span class="best-run">${grades[h.difficulty]}纪录 <b>${num(Math.max(p.voyages[h.difficulty].high,h.score))}</b> · 第 ${Math.max(p.voyages[h.difficulty].wave,h.wave)} 波</span>
   </div>`:''
 return `<section class="intermission" aria-label="游戏暂停">
   <header class="timeout-bar">
     <div class="pause-symbol">${icon('pause')}PAUSED</div>
     <nav>${tools}</nav>
   </header>
   <div class="breakdown">
    <div class="pause-commands">
      <div class="chapter-title">
        ${champion(stage)}
        <h2>${title}</h2>
      </div>
      <div class="pause-menu">
        ${gold('resume','继续游戏','play','passage')}
        ${link('retry','重新开始','restart')}
        ${link('home','返回主菜单','home')}
      </div>
    </div>
    <article class="dive-record">
      <div class="pause-title">
        <div class="pause-status"><span>${hearts}${body.shield?jewel('aegis'):''}</span>
        <span>${h.trial?'统一属性 · '+(h.tier+1)+' 阶':grades[p.difficulty]+' · '+skin.name}</span></div>
        <strong>${h.trial?num(h.trial.points):num(h.score)} <small>${h.trial?h.trial.cfg.unit:'得分'}</small></strong>
      </div>
      ${h.trial?trialRest(h,p):`${bars(h)}
      <div class="resume-job">${jewel(h.endless?'surge':'catch')}<span>${job}</span></div>
      ${pausedStarStatus(h)}
      ${endless}
      ${h.endless?loadout(h,true):''}`}
    </article>
   </div>
  </section>`
}

