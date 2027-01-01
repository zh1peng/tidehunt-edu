import {trials,visibleTrial,metals,bestFor,rankFor,suggestTrial} from './trials.js'
import {medal,tones} from './medallion.js'
import {reefs,time,num,two,preciseTime,unlocked} from './catalog.js'
import {icon,gold,link} from './icons.js'
import {heading,nav,plate,ribbon} from './showroom.js'
import {horizon,jewel} from './insignia.js'
import {seaPic} from './assets.js'

export function thresholds(i,point,rank=rankFor(i,point)){
  const m=trials[i]
  return `<div class="standards" aria-label="铜银金三档门槛">${m.threshold.map((n,j)=>
    `<div class="standard ${rank===j+1?'best':''}" style="--alloy:${tones[j+1]}">
      ${medal(i,j+1)}<span>${metals[j+1]} <strong>${n}</strong></span></div>`).join('')}</div>`
}
export function trialsChart(p,i){
  const game=trials[i],best=bestFor(p,i),open=visibleTrial(p,i),rank=rankFor(i,best)
  const count=trials.filter((a,j)=>rankFor(j,bestFor(p,j))>0).length
  const deck=trials.map((c,j)=>{
    const r=rankFor(j,bestFor(p,j)),locked=!visibleTrial(p,j)
    return `<button class="province ${locked?'sealed':''} ${i===j?'chosen':''}" data-do="track:${j}" aria-pressed="${i===j}"
     aria-label="${two(j+1)+'　'+c.name+'　'+(locked?'未解锁':metals[r])}" style="--view:url('${seaPic(reefs[j].id)}');--glint:${reefs[j].color}">
     <span class="inlet"></span><b>${two(j+1)}</b>${locked?icon('lock'):r?medal(j,r):''}
     <span class="province-name">${c.name}</span>
     <span class="personal">${locked?'待解锁':p.trials[j].runs?'最佳 '+bestFor(p,j)+' '+c.unit:time(c.duration)}</span>
    </button>`
  }).join('')
  const record=`<div class="race-best">${p.trials[i].runs?medal(i,rank):icon('time')}
    <div>${p.trials[i].pace?'对照最佳':p.trials[i].runs?'个人最佳':'限时挑战'}<b>${p.trials[i].runs?num(best)+' '+game.unit:time(game.duration)}</b></div>
   </div>`
  const entry=open?gold('race:'+i,'开始试炼','play','port')+record:
    gold('track:'+suggestTrial(p),'返回可玩试炼','compass','port outlined')+
    '<span class="needs">'+icon('lock')+'前项获牌，或解锁本海域</span>'
  const side=icon('trophy')+'<b>'+count+'</b><small>/ 6</small>'
  return plate('trials',nav('trials','TIME TRIALS','潮汐试炼',side),
    `<div class="course-main">
      <article class="course-paper" aria-live="polite">
        ${heading(two(i+1),game.en,game.name)}
        <div class="trial-meta">${icon('time')}${game.duration} 秒 <i></i>${game.tier+1} 阶 <i></i> 统一属性</div>
        <p>${game.description}</p>
        ${thresholds(i,best)}
        <div class="embark">${entry}</div>
      </article>
      <div class="course-window">
        <div class="tank" role="img" aria-label="${game.name}"></div>
        <div class="species-tag">${ribbon(reefs[i].name)}</div>
      </div>
    </div>
    <nav class="voyage-chart" aria-label="选择试炼">${deck}</nav>`,
    `style="--sea:${reefs[i].color}"`)
}

const gaps=(t,n)=>t.rank===3?'已达金牌':('距'+metals[t.rank+1]+'还差 '+(t.next-n)+' '+t.cfg.unit)
const resultTag=t=>t.rank===3?'摘得金牌':t.rank===2?'摘得银牌':t.rank===1?'摘得铜牌':'试炼结束'
export function trialReport(w,p,summary){
  const t=w.trial,n=t.points,conf=t.cfg,rank=t.rank
  const early=w.player.hp===0
  const score=bestFor(p,w.level)
  const next=rank>0&&w.level<5
  const showNext=next&&summary.better
  const primary=showNext?gold('race:'+(w.level+1),'下一试炼','arrow','passage'):gold('retry','同场再试','restart','passage')
  const secondary=showNext?link('retry','同场再试','restart'):link('races','试炼列表','map')
  const line=[
    '交替捕获 '+t.index+' 条目标鱼',
    '累计冲刺 '+w.dashes+' 次',
    '送回 '+t.collected+' 珠　满载 '+t.perfect+' 次',
    '采集 '+t.collected+' 次　合拍 '+t.perfect+' 次',
    '成功穿越 '+t.crossed+' 次',
    '破标 '+t.buoys+' 次　咬尾 '+t.tail+' 次'
  ][w.level]
  const badge=rank?medal(w.level,rank,'championship'):jewel('surge','championship')
  const goldMessage=[
    '平均每组 '+(w.clock/Math.max(1,t.points)).toFixed(2)+' 秒',
    '平均每环 '+(w.clock/Math.max(1,t.points)).toFixed(2)+' 秒',
    t.fails?'途中遗失 '+t.fails+' 颗':'珍珠零遗失',
    '合拍率 '+Math.round(100*t.perfect/Math.max(1,t.collected))+'%',
    '取珠率 '+Math.round(100*n/Math.max(1,t.crossed))+'%',
    n===18?'九轮全中':'距离全中还差 '+(18-n)+' 分'
  ][w.level]
  const caption=rank===3?goldMessage:gaps(t,n)
  return `<section class="debrief ranking ${rank?'triumph':'over'} ${p.motion&&!summary.visible?'rise':''}" aria-labelledby="report-title" style="--alloy:${tones[rank]}">
    <div class="trophy-room">
      <div class="report-head">
        <div class="honours">${horizon}<b>${conf.name}</b>${horizon}</div>
        <h2 id="report-title">${resultTag(t)}</h2>
        <div class="tender">${badge}</div>
      </div>
      <div role="img" aria-label="${conf.name}" class="tank"></div>
    </div>
    <div class="report">
      <div class="ledger-score">
        <small>潮汐试炼　<i></i>　${early?'生命耗尽':t.complete?'九轮结束':'时间到'}　${preciseTime(w.clock)}</small>
        <div class="points"><strong>${num(n)}<span> ${conf.unit}</span></strong>
          ${summary.record?'<span class="high-mark">'+icon('trophy')+'新纪录</span>':'<span class="old-mark">最佳 <b>'+num(score)+' '+conf.unit+'</b></span>'}
        </div>
        <span class="bonus-note">${line}</span>
      </div>
      ${thresholds(w.level,n,rank)}
      <div class="last-lesson"><strong>${caption}</strong><p>${conf.tactic}</p></div>
      <div class="run-actions">
        ${primary}
        <div class="detours">${secondary}${showNext?link('races','试炼列表','map'):link('home','主菜单','home')}</div>
      </div>
    </div>
  </section>`
}

export function trialRest(w,p){
  const t=w.trial,k=w.level
  const score=bestFor(p,k),m=t.cfg
  return `<div class="resume-job">${jewel('catch')}<span>${t.goal(w)}</span></div>
    <p class="rest-rule">${m.description}</p>
    ${thresholds(k,t.points)}
    <div class="personal-run">${p.trials[k].runs?'最佳 '+score+' '+m.unit:'首次挑战'}　·　${p.trials[k].pace?'计时旁对照同刻得分':gaps(t,t.points)}</div>`
}
