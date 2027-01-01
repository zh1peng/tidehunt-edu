import {icon,link} from '../../icons.js'
import {picture,seaPic} from '../../assets.js'
import {reefs} from '../../catalog.js'
import {tracks} from '../topics.js'
import {charts,chartGroups,chartBy} from './routes.js'
import {twinStops} from './mirror.js'
import {chartNeeds} from './chart-planner.js'
import {details} from './profile.js'
import {termName} from './description.js'

const launch=(c,text,cls)=>`<button type="button" data-do="course-play:${c.id}" class="${cls}">${text}</button>`
const flags={own:'独立完成',retry:'重试后完成',guide:'用了提示'}
const outcome=s=>s.stops.filter(t=>t.outcome==='own').length
const coursePath=stops=>`<span class="waymarks" aria-hidden="true">${stops.map((_,i)=>`<i class="${i===stops.length-1?'harbour':''}">${i===stops.length-1?icon('flag'):''}</i>`).join('')}</span>`
const poster=(c,d)=>{
  const check=chartNeeds(d,c,true)
  const stamp=d.stamps?.[c.id]
  const status=check.length?'可再练 '+check.length+' 项':stamp?'已走过 '+stamp.trips+' 次':''
  const tile=`<span class="course-scene"><img src="${picture(c.animal)}" alt="" draggable="false"></span>
   <span class="course-text">
      <span class="course-small">${icon('compass')} ${c.tag}</span>
      <strong>${c.name}</strong>
      <span class="course-cta"><span>${icon('play')} ${c.stops.length} 站</span>${coursePath(c.stops)}</span>
      ${status?`<small class="course-status${check.length?' has-return':''}">${icon(check.length?'target':'check')}${status}</small>`:''}
   </span>`
  return `<div class="course" style="--ocean:url('${seaPic(reefs[c.sea].id)}');--lagoon:${reefs[c.sea].color}">
    ${launch(c,tile,'course-main')}
    <button type="button" class="round course-audio" data-do="course-listen:${c.id}" aria-label="听听${c.name}练什么">${icon('audio')}</button>
  </div>`
}
export function courseBook(d,tools){
  const {section,titleLine,classTabs,voiceSwitch,chip}=tools
  const show=d.track==='mix'?['mix','math','cn']:[d.track]
  const collection=k=>`<div class="itinerary-set">
    <h3>${tracks[k]}<span>${k==='mix'?'语文和数学轮流来':k==='math'?'用算式和图说清理由':'听词语，读懂故事'}</span></h3>
    <div class="itinerary-grid">${chartGroups[k].map(id=>poster(charts[id],d)).join('')}</div></div>`
  return section('term-page course-page',`<div class="ed-top">${titleLine('TIDEHUNT  /  02','难点航线')}${voiceSwitch(d)}</div>
    <div class="season-tools">${classTabs(d)}
     <div class="subject-tabs difficulty" aria-label="期末难度">${chip(d,0,'跟着学')}${chip(d,1,'自己闯')}</div>
    </div>
    <div class="learning-roll term-scroll course-scroll" tabindex="0">
      <div class="course-help"><span>点喇叭，听听练什么。</span>${link('term','选考点','target')}</div>
      ${show.map(collection).join('')}
      <p class="end-fine">一次走一条就好。碰到难题，点小灯慢慢想。“可再练”表示这条线会练到相同的本领。在“自己闯”里遇到的难点，要回到“自己闯”换题检验。想只练其中一项，点“选考点”。</p>
    </div>`)
}
export function courseJournal(d){
  const keys=Object.keys(charts).filter(key=>d.stamps?.[key])
  if(!keys.length)return ''
  const line=key=>{
    const c=chartBy(key),s=d.stamps[key]
    const marks=s.stops.map(({id,outcome})=>`<li><span>${details(id)?.label||termName(id.split('-')[0])}</span><b>${flags[outcome]}</b></li>`).join('')
    return `<details class="voyage-note" data-stamp="${key}">
     <summary><strong>${c.name}</strong><span>${s.hard?'自己闯':'跟着学'} · 独立 ${outcome(s)} / ${s.stops.length}</span></summary>
     <ol>${marks}</ol>
     <footer><span>已走过 ${s.trips} 次</span>${twinStops(s.stops).length?`<button type="button" data-do="mirror:${key}" class="term-little">比一比 ${icon('book')}</button>`:''}${launch(c,'再走这条线 '+icon('play'),'term-little')}</footer>
    </details>`
  }
  return `<section class="stamps"><h3>难点航线</h3><p>按航线查看上一次走完全程的情况。每一站也会记在相应的学科里。只走了一部分的，见最近的练习。</p>${keys.map(line).join('')}</section>`
}

