import {targetStep} from './step-label.js'
export {targetStep}
import {icon,gold} from '../../icons.js'
import {picture,seaPic} from '../../assets.js'
import {reefs} from '../../catalog.js'
import {family,firstGap} from './profile.js'
import {endFields} from './description.js'
import {tracks} from '../topics.js'
import {sameSound} from './literacy.js'

// Stable artwork makes the large banks recognizable even before a child
// can read every title. The specimen is never an answer key.
const emblems={
  workshop:'shell',
  construct:'tang',choice:'clown',turnabout:'shell',lanterns:'lantern',
  split:'mahi',neighbours:'butterfly',within:'anthias',units:'tuna',
  pieces:'emperor',missing:'jelly',balance:'grouper',broken:'fusilier',
  spans:'mackerel',atlas:'marlin',pilot:'tuna',shoaldata:'parrot',soundcase:'clown',
  polycase:'butterfly',recover:'anthias',register:'lion',passage:'mahi',post:'tang',note:'anthias',
  theatre:'lantern',timing:'butterfly',signal:'jelly',wordfit:'emperor'
}
const names=new Map()
export const emblem=skill=>emblems[skill]||'sunfin'
export function pointsFor(skill){
  if(!names.has(skill)){
    const points=new Map()
    for(const c of family(skill)){
      const {goal,unit,label,concept}=c
      const p=points.get(goal)||{goal,unit,label,concept,samples:new Set()}
      p.samples.add(c.sample)
      points.set(goal,p)
    }
    names.set(skill,Array.from(points.values(),p=>({
      ...p,title:skill==='recover'?p.label.split(' · ').at(-1):
        skill==='soundcase'?sameSound[p.concept].map(s=>s.letter).join('、'):
        p.label.replace('语境搭配 · ','').replace('多音字',''),
      count:Math.min(p.samples.size,4)
    })))
  }
  return names.get(skill)
}
export function badge(d,p){
  const state=d.goals[p.goal]
  if(!state)return '未练'
  if(state.anchor)return '再练'+(targetStep(state)?' · '+targetStep(state):'')
  if(state.delayed)return '隔段答对'
  if(state.checks)return '换题答对'
  return state.own>0?'独立做过':'练过'
}
export function drillButton(k){
  return pointsFor(k).length<2?'':`<button type="button" class="choose-point" data-do="term-drill:${k}" aria-label="细选${endFields[k][1]}">${icon('target')}<span>细选</span></button>`
}
export function choosePoint(d,skill,unit,tools){
  const {section,titleLine,voiceSwitch,chip}=tools
  const [track,name,theme,part,sea,guide]=endFields[skill]
  const rows=pointsFor(skill),album=skill==='recover'
  const show=album?rows.filter(p=>p.unit===unit):rows
  const intro=`<div class="ed-top">${titleLine('TIDEHUNT  /  '+tracks[track],name)}${voiceSwitch(d)}</div>`
  const buttons=`<div class="season-tools">
    <b>${theme}</b><div class="subject-tabs difficulty" aria-label="期末难度">${chip(d,0,'跟着学')}${chip(d,1,'自己闯')}</div>
  </div>`
  const units=album?`<div class="drill-units" aria-label="听词单元">
    ${Array.from({length:8},(_,i)=>`<button type="button" data-do="drill-unit:${i+1}" aria-pressed="${unit===i+1}">${i+1}</button>`).join('')}
  </div>`:''
  const head=album?'第 '+unit+' 单元':name
  const summary=guide.replace(/“[^”]+”|第几位|出场|以前|以后|举旗|敲鼓|按顺序/g,'<span class="intact">$&</span>')
  const play=album?'term-unit:'+unit:'term-focus:'+skill
  return section('drill-page term-page',intro+buttons+`<div class="learning-roll drill-scroll chosen-${skill}-${unit}" tabindex="0">
    <div class="drill-head" style="--bay:url('${seaPic(reefs[sea].id)}')">
      <div><h3>${head}</h3><p>${summary}</p>${gold(play,album?'整组听词':'合练 4 题','play','small')}</div>
      <img alt="" draggable="false" src="${picture(emblem(skill))}">
    </div>
    ${units}
    ${skill==='theatre'?`<div class="solo-project">
       <span>道具已经分好，专练谁先谁后。</span>
       <button type="button" data-do="term-focus:timing" class="term-little">只排顺序 · 4 题 ${icon('play')}</button>
    </div>`:''}
    <div class="drill-tally"><h3>想单练哪一项？</h3><span>练过 ${show.filter(p=>d.goals[p.goal]).length} / ${show.length}</span></div>
    <div class="goal-grid ${album?'word-goals':''}">
    ${show.map(p=>{
      const row=d.goals[p.goal],review=row?.anchor
      const due=review&&d.total-row.since>=firstGap
      const once=review&&row.strict&&!d.termHard
      const label=skill==='soundcase'?p.label.replace('同音字 ','')+'　'+p.title:p.title
      const prompt=due?`<button type="button" class="goal-retry" data-do="${once?'term-once':'term-spaced'}:${p.goal}">
        ${icon('target')} ${once?'自己闯一次':'换题再试'}<span class="sr-only"> · ${label}</span></button>`:''
      return `<div class="goal-options">
        <button type="button" data-do="term-goal:${p.goal}" class="goal-point ${review?'due':''}">
          <b>${label}</b><small>${badge(d,p)}</small>
          <span class="goal-launch">练 ${p.count} 题 ${icon('play')}</span>
        </button>${prompt}
      </div>`
    }).join('')}</div>
    <p class="end-fine">点一项就能专练。隔开几题后，可以点“换题再试”。</p>
  </div>`)
}
