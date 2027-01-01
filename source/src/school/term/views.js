import {chartNeeds} from './chart-planner.js'
import {courseBook} from './itinerary.js'
import {drillButton,emblem,choosePoint,pointsFor,targetStep} from './drill.js'
import {icon,gold,link} from '../../icons.js'
import {picture} from '../../assets.js'
import {tracks} from '../topics.js'
import {endFields,termName} from './description.js'
import {needs,summary,details,firstGap,longGap,later,practiceWords} from './profile.js'
import {order,retryPlan} from './planner.js'
import {parentClue} from './coach.js'

const accents=['gold','mist','mint','sky','blush','jade']
export const chartSelection=(d,tools)=>courseBook(d,{...tools,chip})
export const detailSelection=(d,k,unit,tools)=>choosePoint(d,k,unit,{...tools,chip})
const action=(key,text,cls='')=>`<button type="button" class="${cls}" data-do="${key}">${text}</button>`
export function homeActions(d){
  const left=needs(d,d.track).length
  return `<div class="startRow">${gold('term-sail','期末闯关','play','start')}</div>
    <div class="term-links">
      ${action('courses',icon('compass')+'难点航线','underway exam cruise')}
      <i></i>${action('term',icon('target')+'选考点'+(left?' <b title="建议再练 '+left+' 项">'+(left>99?'99+':left)+'</b>':''),'underway')}
      <i></i>${action('sail',icon('fish')+'日常探险','underway')}
    </div>`
}
const chip=(d,num,label)=>`<button type="button" aria-pressed="${+d.termHard===num}" data-do="term-pace:${num}"><i></i>${label}</button>`
function retryButton(d,selected,track=''){
  const steps=retryPlan(d,selected)
  const n=steps.length
  const again=!d.termHard&&selected.slice(0,4).some(t=>t.row.strict)
  return action('term-weak'+(track?':'+track:''),(again?'自己闯':'难点合练')+' '+n+' 题'+icon('restart'),'term-little')
}
const weakCard=(d,t)=>{
  const {goal,row,label,skill}=t
  const gap=Math.max(0,row.since+firstGap-d.total)
  const focus=skill==='note'&&targetStep(row)||label
  const fields=row.fields.filter(x=>x!==focus)
  if(focus!==label)fields.unshift(label)
  const words=practiceWords(row)
  const note=words.length?'换句再辨　'+words.join('、'):fields.length?fields.join('、'):termName(skill)===label?'':termName(skill)
  const once=row.strict&&!d.termHard
  const count=pointsFor(skill).find(p=>p.goal===goal)?.count||1
  const test=once?'自己闯一次':gap?'热身 '+gap+' 题再试':'换题再试'
  const link=skill==='theatre'&&row.fields.includes('出场先后')?action('term-focus:timing','只排顺序'+icon('play'),'term-little seats-only'):''
  const check=action((once?'term-once:':'term-spaced:')+goal,test+icon('target'),'term-little spaced')
  return `<div class="focus-item">
   <div><b>${focus}</b> <span>${note}</span></div>
   <small>${once?(gap?'先热身 '+gap+' 题，':'')+'只这次用“自己闯”':gap?'先热身 '+gap+' 题，再换题试试':'可换题试一试'}</small>
   <nav>${action('term-goal:'+goal,(once?'跟练':'专练')+' '+count+' 题'+icon('play'),'term-little')}${link}${check}</nav></div>`
}
export function endSelection(d,tools){
  const {section,titleLine,classTabs,voiceSwitch}=tools
  const groups=d.track==='mix'?['cn','math']:[d.track],selected=needs(d,d.track)
  const totals=summary(d)
  const difficulty=`<div class="subject-tabs difficulty" aria-label="期末难度">${chip(d,0,'跟着学')}${chip(d,1,'自己闯')}</div>`
  const group=subject=>`<div class="term-section">
    <h3>${tracks[subject]} <small>${order[subject].length} 个考点</small></h3>
    <div class="term-grid">${order[subject].map(k=>{
      const [,name,subject,unit,port,explain]=endFields[k]
      const s=totals[k]
      return `<div class="term-isle season-${accents[port]}"><button type="button" class="isle-start" data-do="term-focus:${k}" title="${explain}">
        <span class="isle-art"><img src="${picture(emblem(k))}" alt="" draggable="false"></span>
        <span class="isle-detail"><b>${name}</b><span>${subject}</span></span>
        <span class="isle-next ${s.weak.length?'marked':''}">${s.weak.length?'<small>再练</small>':s.count?icon('check'):icon('play')}</span>
      </button>${drillButton(k)}</div>`
    }).join('')}</div>
    ${subject==='cn'?`<aside class="season-drill"><b>按单元听词辨字</b><div>
       ${[1,2,3,4,5,6,7,8].map(i=>action('term-unit:'+i,i,'round-choice')).join('')}
     </div></aside>`:`<aside class="season-drill"><b>专练易混口诀</b><div>
       ${[6,7,8,9].map(i=>action('term-table:'+i,i+' 的口诀','round-choice')).join('')}
     </div></aside>`}</div>`
  return section('term-page',`<div class="ed-top">${titleLine('TIDEHUNT  /  02','期末复习')}${voiceSwitch(d)}</div>
    <div class="season-tools">${classTabs(d)}${difficulty}</div>
    <div class="learning-roll term-scroll" tabindex="0">
      <div class="term-callout">
        <div><h3>${d.track==='mix'?'语文和数学轮流来':tracks[d.track]+'闯关'}</h3>
        <p>每次 6 个任务。${d.termHard?'自己读线索，拼答案。':'先练基本题，再去试难题。'}不计时。</p></div>
        ${gold('term-sail','开始闯关','play','small')}
      </div>
      ${selected.length?`<section class="weak-bay">
        <header><h3>下次再练</h3>${retryButton(d,selected)}</header>
        ${selected.slice(0,3).map(t=>weakCard(d,t)).join('')}
        ${selected.length>3?'<p>还有 '+(selected.length-3)+' 项，家长记录里可以逐项查看。</p>':''}
      </section>`:''}
      <div class="term-crossing">${action('courses',icon('compass')+'难点航线'+icon('arrow'),'term-little')}<span>一次围绕一个难点，走 4 站或 6 站。</span></div>
      <div class="term-lede">点小鱼练一组，点「细选」挑题。</div>
      ${groups.map(group).join('')}
      <p class="end-fine">认字、计算和阅读都可以慢慢想。点喇叭再听，点灯看提示。点“撤回”可以改刚才选的字或数字。</p>
    </div>`)
}
export function recordForTerm(d,track){
  const rows=summary(d,track),which=needs(d,track),laterList=later(d,track,false)
  const own=Object.values(rows).reduce((n,v)=>n+v.own,0)
  const hard=Object.values(rows).reduce((n,v)=>n+v.hardOwn,0)
  return `<h3>期末复习 · ${tracks[track]}</h3>
    ${own?`<p class="end-stats">独立完成　自己闯 <b>${hard}</b> 项　跟着学 <b>${own-hard}</b> 项</p>`:''}
    ${which.length?`<div class="weak-bay">
      <header><b>建议再练 ${which.length} 项</b>${retryButton(d,which,track)}</header>
      ${which.map(t=>weakCard(d,t)+parentClue(t,d)).join('')}</div>`:
        '<p>目前没有标记的难点。点表格右边的图标，可以单独练一个考点。</p>'}
    ${laterList.length?`<p class="checks-later"><strong>换题已独立答对　${laterList.length} 项</strong><br>${later(d,track).length?'其中 '+later(d,track).length+' 项已可自动抽查。':'隔一段再练。'}之后闯关时自动安排，不用另外做。<br>${laterList.slice(0,4).map(t=>t.label+(practiceWords(t.row).length?'（'+practiceWords(t.row).join('、')+'）':'')).join('、')}${laterList.length>4?' 等':''}</p>`:''}
    <div class="parent-table final-table">
      <header><strong>期末考点</strong><b>独立</b><b>重试</b><b>提示</b><b>再练</b></header>
      ${order[track].map(k=>{
        const s=rows[k]
        return `<div><span>${endFields[k][2]}<small>${s.checks?'换题独立完成 '+s.checks+' 次'+(s.delayed?' · 隔段再答对 '+s.delayed+' 次':''):s.count?'已练 '+s.count+' 次':'待练'}</small></span>
          <b>${s.own||'·'}</b><b>${s.retry||'·'}</b><b>${s.guide||'·'}</b>
          ${action('term-focus:'+k,icon('play')+'<span class="sr-only">练习'+endFields[k][2]+'</span>','try-again')}</div>`
      }).join('')}
    </div>
    <p>期末闯关每趟最多自动安排 2 次难点复习。出现重试或提示后，至少间隔 ${firstGap} 个其他任务，换题独立完成才移出建议。数值题还需换得数。同样长或总用量相等时，改换共同的长度或用量。“自己闯”遇到的难点，要在同一难度完成检验。再隔 ${longGap} 个任务，会在后续闯关抽查。每趟最多抽查 1 项。同音字按需要复练的字换句，多个字可能要分几次完成。同一知识点再次练习，间隔从那次重新算起。“细选”指定内容、即时重练、重做原题或看过提示后完成，都会记作练习，不会移出复习建议。</p>
    <h3>日常探险 · ${tracks[track]}</h3>`
}
function reflect(w,d){
  const latest=new Map(w.turns.filter(t=>t.status).map(t=>[t.goal,t]))
  for(const status of ['partial','pending','delayed','checked']){
    const target=w.trip?.spaced&&latest.get(w.trip.goal)
    const turn=target?(target.status===status?target:null):[...latest.values()].find(t=>t.status===status)
    if(turn){
      const row=d?.goals[turn.goal]
      const ready=status==='pending'&&row?.anchor&&d.total-row.since>=firstGap
      const report=ready?'ready':status==='pending'&&turn.outcome==='own'?'practice':status
      const item=details(turn.id)
      const point=targetStep(row)
      const label=(item?.skill==='theatre'||item?.skill==='note')&&point?point:item?.label
      return {status:report,label,goal:turn.goal,reviewed:turn.reviewed,left:practiceWords(row)}
    }
  }
  return {}
}
export function reflectionVoice(w,d){
  const {status}=reflect(w,d)
  const praise={partial:['换了句子，也答对了！','剩下的字，下次再练。'],practice:'这道题答对了，过几题再试试。',ready:'现在可以换道题，再试一次啦！',pending:'这次改对了。过几题，再自己试一次。',checked:'换了一道题，你也能自己完成了！',delayed:'隔了一段时间，还记得怎么做！'}
  return ['太棒啦，找到了海底宝藏！',praise[status]].flat().filter(Boolean)
}
export function reflection(w,d){
  const {status,label,reviewed,left}=reflect(w,d)
  const cue={partial:'换句也对了，下次再练',practice:'这题答对了，过几题再试',ready:'现在可以换题再试',pending:'过几题，再自己试试',checked:'换题也答对了',delayed:'隔了好一阵，还会做'}
  const own=w.turns.filter(t=>t.outcome==='own').length
  const part=status==='partial'&&left?.length&&reviewed?.length?
    `<p><strong>${reviewed.join('、')}</strong> 换句也对了，下次练 <strong>${left.join('、')}</strong></p>`:''
  return `<div class="reflection"><p>完成 <b>${w.completed}</b> 项　独立完成 <b>${own}</b> 项</p>
    ${part||(label?`<p><strong>${label}</strong>　${cue[status]}</p>`:own===w.completed?'<p>所有任务都是自己一次完成的！</p>':'<p>这一趟的任务都完成了！</p>')}</div>`
}
export function termNext(w,d){
  const left=w.itinerary?chartNeeds(d,w.itinerary,true):needs(d,w.trip.track)
  const report=reflect(w,d)
  const mentioned=left.find(t=>t.goal===report.goal)
  const next=mentioned||left.find(t=>!t.row.strict||d.termHard)||left[0]
  const again=!!(report.goal&&next&&!mentioned)
  const lead=again?'另练 · ':'再练 · '
  const gap=next?Math.max(0,next.row.since+firstGap-d.total):0
  const once=next?.row.strict&&!d.termHard
  const redo=next?link((once?'term-once:':'term-spaced:')+next.goal,
    `<strong>${lead}${report.status==='partial'&&mentioned?practiceWords(next.row).join('、'):targetStep(next.row)||termName(next.skill)}</strong><small>${once?'自己闯一次':gap?'先热身 '+gap+' 题':'换一道题再试'}</small>`,'target','next-goal'):
    w.itinerary?link('courses','换条航线','compass'):left.length?link('term','练难点','target'):link('term','选考点','compass')
  return `${gold('after',w.itinerary?'再走这条线':w.trip.focus&&!w.trip.pick&&!w.trip.spaced||w.trip.table?'再练一组':'换题闯关','play','passage')}
    <div>${link('home','休息一下','home')}${redo}</div>`
}

