import {shopCaption} from './term/workshop.js'
import {proofState,seatProof} from './term/strand.js'
import {seatControls,rankOf} from './term/places.js'
import {spotlight} from './term/playbill.js'
import {FleetProof} from './term/formation.js'
import {goalTap} from './term/landfall.js'
import {canUndo} from './term/response.js'
import {termCaption,termAnswer,bannerTerm} from './term/display.js'
import {icon,cmd} from '../icons.js'
import {two,clamp} from '../catalog.js'
import {range} from './cards.js'
import {Courier} from './courier.js'
import {clue,siteFace,labelOf,learningAid,siteWidth} from './overlays.js'

const prompts={
  glyph:'点一下带字的小鱼',fish:'把合适的字带回去',word:'找到一个字，再找下一个',
  root:'把两个同伴都找回来',tone:'点一下读音，跟上那条鱼',spell:'先点声母，再点韵母',
  digits:'先十位，再个位',school:'点鱼群，带它们一起走',sort:'找齐和样图一样的鱼',
  survey:'看一看，再点选鱼群',shell:'点贝壳，送珍珠',gate:'点一下光圈，游过去',line:'点两个端点之间的线',
  path:'点画里的伙伴，游过去',ruler:'点尺子上的数',metre:'点一段，看看还差多少',compass:'从小旗出发，点旁边的光圈'
}
function caption(w,readFirst=false){
  const r=w.run
  if(w.last==='win')return w.summaryLine
  if(w.last==='finish')return '找到宝藏啦！'
  if(w.last==='through'&&w.currentStep?.kind==='shell')return w.currentStep.groups?'数一数，装满了几只？':'看一看，每只分了几颗？'
  if(w.numberEntry){
    const complete=w.sites.some(t=>t.pick.label===w.numberEntry)
    return '已输入 '+w.numberEntry+(complete?'。继续输，或按回车确认。':'。接着输下一位。')
  }
  if((r?.step.cast||r?.step.board)&&r.show&&w.pending.length)return '跟着小鱼游，等它到位。'
  if(w.notice)return w.notice
  if(!r){
    if(w.landing)return goalTap(w)
    if(w.leg==='gift'&&w.pending.length===w.catchGoal-w.gathered)return '跟着小鱼一起游。'
    if(w.leg==='free')return w.started?'再点小鱼，或按住画面游动':'点一下小鱼，追上它！'
    if(w.level===5)return w.gathered?'再碰一次，白鲨尾边的星光':'点白鲨尾边的星光'
    return ['点箭头下面的大鱼','去追箭头下的金色鱼','点箭头下的珍珠','点箭头下的水母','点箭头下的旗鱼'][w.level]
  }
  if(r.card.term){
    const term=termCaption(w)
    if(term)return term
  }
  if(r.step.kind==='operation'&&!r.show)
    return w.last==='through'?(r.step.flow.divide?'鱼群分开了。':'鱼群合起来了。'):'用乘法还是除法？'
  if(w.last==='through'&&r.step.kind==='census')return r.step.groupBy==='key'?'再看同一批鱼，换个分法。':'两种分法，记好啦！'
  if(r.step.kind==='shell'&&w.pending.length){
    const loose=r.left.length-w.pending.length
    if(!loose)return '已经点齐，等我送完。'
    if(!r.show)return '还可以点 '+loose+' 次，慢慢分。'
  }
  if(r.show)return r.guidance
  if(r.step.kind==='census')return '每碰到一条，就记一格。'
  if(r.step.kind==='ripple')return '下一站　'+(r.step.from+r.taken.length*r.step.jump)+' ＋ '+r.step.jump+' ＝ ？'
  if(r.step.kind==='quota')return '去找刚好够的一群鱼'
  if(readFirst&&!r.taken.length&&r.step.kind==='path')return '可以先默读，想听就点小喇叭。'
  if(r.taken.length&&!r.done){
    if(r.step.reverse)return '点小旗旁的光圈，游回去。'
    if(r.step.kind==='spell')return '再碰带声调的韵母'
    if(r.step.kind==='ruler'&&r.step.draw)return '再碰另一端'
    if(r.step.kind==='digits')return '再找个位上的数字，相同的可以再点一次'
    if(r.step.kind==='word')return r.taken.includes(r.left[0])?'再碰一次这个字。':'接着找下一个字。'
    if(r.step.route)return '接下来去哪里？'
  }
  if(r.step.kind==='school'&&!r.step.sampleCount)return '找一找少一些的鱼群'
  return prompts[r.step.kind]||'点一下，游过去'
}
function meters(w){
  return range(w.total).map(i=>`<span class="${i<w.completed?'pearl-got':i===w.completed&&w.run?'pearl-now':''}"></span>`).join('')
}
function banner(w,showText){
  const s=w.currentStep
  if(w.currentCard?.term)return (w.last==='win'?icon('check')+' ':'')+bannerTerm(w,showText)
  if(w.last==='win'){
    const c=w.currentCard
    return icon('check')+' '+(c?.example?c.word+'　'+c.reading:c?.saying||'找到啦！')
  }
  if(!w.isLesson)return w.title
  const roll=w.currentCard.scheduled?'复习 · ':''
  return roll+w.title
}
function position(el,p,w){
  el.style.left=(p.x/w.width*100).toFixed(2)+'%'
  el.style.top=(p.y/w.height*100).toFixed(2)+'%'
}
const pulse=(node,arr,t=410)=>node?.animate?.(arr,{duration:t,easing:'ease-out'})

// The camera and the hit test use world coordinates. Only the position
// changes each frame. Each button remains the same node until the next leg.
export class DiveHUD{
  constructor(w,settings,touch,pad,reader){
    this.reader=reader
    this.el=document.getElementById('hud')
    this.touch=touch;this.pad=pad;this.prefs=settings;this.pops=[]
    this.el.classList.remove('critical','contract')
    this.el.removeAttribute('data-ending')
    this.el.innerHTML=`<div class="learn-water">
      <div class="voyage-mile"><div class="voyage-name"><b>${two(w.level+1)}</b>${w.cfg.name}</div><span class="pearl-path"></span><span class="tiny-counter"></span></div>
      <div class="lesson-voice">
        <div class="lesson-goal" aria-live="polite"><strong></strong><div class="lesson-cue"></div></div>
        ${cmd('repeat-voice','再听一次 V','audio','repeat-voice')}
      </div>
      <nav class="learn-tools">${cmd('pause','暂停 Esc','pause')}</nav>
      <div class="lesson-aids"></div>
      <nav class="order-deck" aria-label="先排第几位" hidden></nav>
      <div class="buoys"></div>
      <div class="hero-lamp">${icon('star')}<span>我</span></div>
      <div class="first-fish"><div></div>${icon('move')}</div>
      <div class="light-pops"></div>
      <button type="button" class="test-lamp" data-do="relight" hidden>${icon('bulb')}<span></span></button>
      <button type="button" hidden class="tell-story" data-do="tell">我来讲</button>
      <div class="fish-growth">${icon('fish')}<div><span></span><i><b></b></i></div></div>
      <div class="help-bar" role="status"><div></div><span></span></div>
      <div class="learn-actions">
        <button type="button" data-do="undo" class="undo" title="撤回刚才的一步 Backspace" hidden>${icon('back')}<span>撤回</span></button>
        <button type="button" data-do="help-edu" class="bulb" title="看提示 H">${icon('bulb')}<span>提示</span></button>
        <button type="button" data-do="linger" class="linger" title="留在这里 L" hidden></button>
        <button type="button" data-do="dash" class="swim-fast" title="冲刺 空格">${icon('dash')}<span>冲刺</span></button>
      </div>
    </div>`
    const $=q=>this.el.querySelector(q)
    this.root=$('.learn-water')
    this.path=$('.pearl-path')
    this.mileName=$('.voyage-name')
    this.seaName=this.mileName.innerHTML
    this.tiny=$('.tiny-counter')
    this.prompt=$('.lesson-voice')
    this.goal=$('.lesson-goal')
    this.title=$('.lesson-goal strong')
    this.clues=$('.lesson-cue')
    this.audio=$('.repeat-voice')
    this.actions=$('.learn-actions')
    this.buoys=$('.buoys')
    this.aid=$('.lesson-aids')
    this.deck=$('.order-deck')
    this.tryLight=$('.test-lamp')
    this.tell=$('.tell-story')
    this.growth=$('.fish-growth')
    this.xp=$('.fish-growth i b')
    this.lamp=$('.hero-lamp')
    this.first=$('.first-fish')
    this.over=$('.light-pops')
    this.note=$('.help-bar')
    this.tutorial=$('.help-bar span')
    this.undo=$('.undo');this.undoLabel=this.undo.querySelector('span')
    this.help=$('.bulb')
    this.linger=$('.linger')
    this.burst=$('.swim-fast')
    this.courier=new Courier(this)
    this.revision=-1;this.sequence=-1
    this.render(w)
  }
  dispose(){
    this.pops=[]
    this.el.innerHTML=''
  }
  event(e,w){
    this.courier.event(e,w)
    if(e.type==='mapPulse'&&this.prefs.motion){
      for(const t of this.nodes||[])if(!t.hidden)pulse(t,[{scale:1},{scale:1.13},{scale:.99},{scale:1.14},{scale:1}],840)
    }
    if(e.type!=='grow'&&e.type!=='eat'&&e.type!=='cargo')return
    const grow=e.type==='grow'
    if(grow&&(w.currentStep?.mail||w.currentStep?.fleet||w.currentStep?.cast||w.currentStep?.board)){
      this.grownAt=w.clock
      if(this.prefs.motion)pulse(this.growth,[{scale:1.09},{scale:1}])
      return
    }
    if(e.type==='eat'&&w.run&&this.popTime===w.clock)return
    const school=e.type==='eat'?w.lastSite?.flock?.length:0
    if(e.type==='cargo'&&w.currentStep?.kind==='shell')return
    const cargo=e.type==='cargo'?w.currentStep?.carry:0
    const el=document.createElement('b')
    el.className='flash-copy'+(grow?' grow':'')
    el.innerHTML=grow?'长大啦！':cargo?'送到 '+cargo+' 颗':e.type==='cargo'?icon('star')+' ＋1':
      school>1?'＋'+school+' 条':e.combo>1?'连吃 × '+e.combo:'＋1'
    this.over.appendChild(el)
    this.popTime=w.clock
    this.pops.push({el,x:e.x,y:e.y-(grow?70:22),start:w.clock,span:grow?1.27:.91})
    if(this.pops.length>7)this.pops.shift().el.remove()
    if(this.prefs.motion&&grow)pulse(this.growth,[{scale:1.2},{scale:1}])
  }
  layout(w){
    const s=w.currentStep
    const k=s?.kind||w.leg
    this.root.dataset.activity=k
    this.root.dataset.skill=w.currentCard?.skill||''
    this.root.dataset.mail=s?.mail?w.last==='win'?'posted':s.mail:''
    this.root.classList.toggle('is-term',!!w.currentCard?.term)
    this.root.classList.toggle('assembling',!!s?.recipes&&k!=='parcel')
    this.root.classList.toggle('explaining',!!s?.definition)
    this.root.classList.toggle('ref-book',!!s?.reference)
    if(w.sequence!==this.sequence){
      // Bursts above the fish belong to the preceding swim. A newly
      // actionable map, ruler or table always takes the clear foreground.
      if(s)for(const token of this.pops.splice(0))token.el.remove()
      this.buoys.innerHTML=w.sites.map(t=>`<button type="button" class="buoy buoy-${t.kind}${t.boss?' tail-star':''}" data-do="buoy:${t.i}" aria-label="${labelOf(t)}"></button>`).join('')
      this.nodes=[...this.buoys.children]
      this.sequence=w.sequence
      if(this.prefs.motion)pulse(this.prompt,[{opacity:.45,translate:'0 -5px'},{opacity:1,translate:'0 0'}],351)
    }
    const compact=this.root.clientHeight<=592&&this.root.clientWidth/this.root.clientHeight<.91
    const smallMap=!!(w.currentCard?.term&&compact)
    if(w.tightSea!==smallMap){
      w.tightSea=smallMap
      w.align(0)
    }
    this.path.innerHTML=meters(w)
    if(w.itinerary){
      this.mileName.innerHTML='<strong class="voyage-phase course-mile">'+w.itinerary.name+'</strong>'
    }else if(w.trip.spaced){
      const stop=w.cards.filter(c=>c.bridge).length
      const step=w.completed+(w.last==='win'?0:1)
      const next=w.cards.at(-1)
      const revisit=next.convoy?next.focus:next.title
      const caption=w.leg==='gift'||!stop?'':step<=stop?'热身 '+step+'/'+stop+'<span class="revisit-name">'+revisit+'</span>':'换题挑战'
      this.mileName.innerHTML=caption?'<strong class="voyage-phase">'+caption+'</strong>':this.seaName
    }
    this.tiny.textContent='任务 '+Math.min(w.total,w.completed+(w.last==='win'?0:1))+' / '+w.total
    const r=w.run
    const show=r?.show&&!((s.cast||s.mail||s.board)&&w.pending.length)?r.beacons().filter(id=>s.kind!=='shell'||w.availableAt(id)>0):[]
    this.showText=this.prefs.muted||!this.reader.audible
    this.title.innerHTML=banner(w,this.showText)
    const c=w.currentCard
    const answer=c?.term?termAnswer(w):c?.example?c.example.replace(c.word,'<mark>'+c.word+'</mark>'):w.summaryLine
    this.clues.innerHTML=w.last==='win'?answer:clue(w,this.showText)
    this.scriptParts=w.performance?this.clues.querySelectorAll('.play-line'):null
    this.prompt.classList.toggle('success',w.last==='win')
    this.prompt.classList.toggle('long-text',this.clues.textContent.length>=13)
    this.prompt.classList.toggle('text-mid',this.clues.textContent.length>=8)
    this.prompt.classList.toggle('multi',!!s?.slots&&w.last!=='win')
    this.audio.setAttribute('aria-label',w.repeatLines===w.lastCue?'再听一次':'再听一次题目和提示')
    this.audio.title=w.repeatLines===w.lastCue?'再听一次 V':'再听题目和提示 V'
    this.audio.disabled=!w.lastCue.length
    this.audio.hidden=!w.lastCue.length
    this.aid.innerHTML=learningAid(w)
    this.fleet=s?.fleet&&w.last==='win'?new FleetProof(w,this.aid):null
    this.root.classList.toggle('has-mat',!!this.aid.querySelector('.sea-aid'))
    this.netBefore=this.aid.querySelector('.origin-net')
    this.netAfter=this.aid.querySelector('.catch-net')
    // Remember the measured region of a diagram once per layout, not every
    // frame. A gold player marker looks exactly like another counting dot.
    const aid=this.aid.querySelector('.sea-aid,.array-mat,.to-share,.line-up,.reference-mat,.shoal-chart,.survey-log,.meter-road,.model-ruler')
    this.avoid=null
    if(s?.shop!=null){
      const box=this.root.getBoundingClientRect()
      if(box.height)w.shopHead=(this.prompt.getBoundingClientRect().bottom-box.top+4)/box.height
      w.align(0)
    }
    if(s?.board){
      const box=this.root.getBoundingClientRect()
      if(box.height)w.proofTop=(this.prompt.getBoundingClientRect().bottom-box.top+6)/box.height
      seatProof(w,this.buoys,this.nodes)
      w.align(0)
    }
    if(s?.cast&&!w.performance){
      const box=this.root.getBoundingClientRect()
      if(box.height)w.actorHeader=(this.prompt.getBoundingClientRect().bottom-box.top+5)/box.height
    }
    if(aid){
      const box=this.root.getBoundingClientRect()
      if(aid.classList.contains('sea-aid')){
        // Position between the measured multiline clue and the first row
        // of touch targets. Never reserve a fixed number of lines.
        const head=this.prompt.getBoundingClientRect().bottom-box.top
        const key=Math.max(44,Math.min(box.height*.086,box.width*.12,108))
        const bottom=box.height*.535-key*.5
        const available=bottom-head-2*clamp(box.height*.013,4,14)
        let height=aid.getBoundingClientRect().height
        if(height>available&&available>0){
          aid.classList.add('dense')
          height=aid.getBoundingClientRect().height
          if(height>available){
            const ratio=clamp(available/height,.68,1)
            aid.style.transform='translate(-50%,-50%) scale('+ratio+')'
          }
        }
        aid.style.top=(head+bottom)/2+'px'
      }
      const a=aid.getBoundingClientRect()
      const sx=w.width/box.width,sy=w.height/box.height
      const unit=parseFloat(getComputedStyle(this.root).fontSize)||18
      this.avoid={left:(a.left-box.left-unit*.85)*sx,right:(a.right-box.left+unit*.85)*sx,
        top:(a.top-box.top-unit*.13)*sy,bottom:(a.bottom-box.top+unit*1.68)*sy}
    }
    for(const t of w.sites){
      const el=this.nodes[t.i],ww=siteWidth(w,t)
      el.hidden=!!s?.mail&&w.last==='win'||t.hidden||t.gone||s?.board&&t.pick.kind==='seal'&&w.last==='win'||['lamp','fleet'].includes(t.kind)&&w.last==='win'||t.kind==='operation'&&w.last==='through'
      if(el.hidden)continue
      el.innerHTML=siteFace(w,t)
      if(s?.board)proofState(w,t,el)
      if(s?.cast){
        el.classList.toggle('has-role',r.taken.includes(t.i)||r.kept.includes(t.i))
        el.setAttribute('aria-label',t.pick.label+(s.ordering?'，'+r.card.theatre.who[t.pick.label]:''))
      }
      if(k==='seamap'){
        const entered=t.i===(r.taken.at(-1)??s.start)
        el.classList.toggle('aboard',entered)
        el.classList.toggle('reached',!entered&&(s.start===t.i||r.taken.includes(t.i)))
        el.setAttribute('aria-label',labelOf(t)+(entered?'，当前位置，重听线索':''))
      }
      el.classList.toggle('op-tile',t.pick.role==='op')
      el.classList.toggle('in-branch',!!s?.nested?.includes(t.i))
      if(!s?.board&&(r?.step.required.length>1||t.final)&&(w.queued.length||t.kind==='shell'&&w.target||s?.cast&&w.target)){
        const holes=r?.step.recipes?range(r.step.slots).filter(j=>r.kept[j]==null&&j>=r.taken.length):null
        const ranks=w.pending.flatMap((id,i)=>id===t.i?[holes?rankOf(s,holes[i])+1:i+1+(r?r.taken.length:w.gathered)]:[])
        if(ranks.length&&t.kind==='shell'){
          const n=ranks.length*s.carry
          el.insertAdjacentHTML('beforeend','<i class="delivery-waiting" aria-label="送来 '+n+' 颗">＋'+n+'</i>')
        }else if(ranks.length)el.insertAdjacentHTML('beforeend','<i class="target-order">'+ranks.join('·')+'</i>')
      }
      if(ww)el.style.width=ww+'%'
      else el.style.removeProperty('width')
      el.classList.toggle('beacon',show.includes(t.i))
      el.classList.toggle('locked',!!w.target&&t===w.target)
      el.classList.toggle('glanced',r?.wrong===t.i&&['try','guide'].includes(w.last))
      el.classList.toggle('filled',!!r&&!r.usable(t.i))
      el.classList.toggle('tape-mark',w.tapeMark===t.i)
      el.classList.toggle('endpoint',s?.kind==='ruler'&&(r.taken.includes(t.i)||!s.draw&&t.i===s.start))
      el.classList.toggle('label-long',(t.pick.label?.length||0)>3)
      el.disabled=!!r&&!r.usable(t.i)&&t.kind!=='shell'||!!w.wait||!!s?.mail&&w.pending.includes(t.i)
      if(t.kind==='quota'){
        const rows=Math.ceil(t.flock.length/3)
        const gap=rows>1?Math.abs(t.flock.at(-1).y-t.flock[0].y):0
        el.style.setProperty('--ring-h',Math.max(w.height*.084,gap+t.flock[0].len*.94)/w.height*100+'vh')
      }else if(t.flock.length>1)el.style.setProperty('--ring-h',((t.flock.length>3?115:79)/w.height*100)+'vh')
    }
    if(w.currentCard?.term&&['retrieve','phonics','path'].includes(k)){
      const box=this.root.getBoundingClientRect()
      // These labels live at the top of a 1.82-em fish button whose
      // physical origin is 71% of the way down its rectangle.
      const rise=this.nodes[0]?.offsetHeight*.71||0
      const gap=(this.prompt.getBoundingClientRect().bottom-box.top+rise+7)/box.height
      w.mailPitch=s?.mail==='format'&&box.height?(this.nodes[0].offsetHeight+4)/box.height:0
      w.faceFloor=s?.mail==='format'&&w.width/w.height>=1.2?0:box.height?Math.min(gap,.618):0
      w.align(0)
    }
    this.courier.layout(w)
    this.note.dataset.state=w.last
    const symbol=w.last==='win'?'check':w.last==='try'?'restart':w.last==='guide'?'bulb':'move'
    this.note.firstElementChild.innerHTML=icon(symbol)
    this.help.lastElementChild.textContent=r&&!r.show?'提示':'带我游'
    this.help.classList.toggle('guide-me',!!r?.show)
    const won=w.last==='win'
    this.root.classList.toggle('stage-end',!!(won&&s?.cast))
    this.help.disabled=!!w.wait
    this.undo.hidden=won||(!s?.recipes&&!s?.board&&w.tapeMark==null)||k==='parcel'
    const undoText=w.tapeMark==null?'撤回':'退出'
    if(this.undoLabel.textContent!==undoText){
      this.undoLabel.textContent=undoText
      this.undo.title=w.tapeMark==null?'撤回刚才的一步 Backspace':'退出试量，直接点终点'
      this.undo.setAttribute('aria-label',this.undo.title)
    }
    this.undo.disabled=!!w.wait||!canUndo(r)&&!w.pending.length&&!w.numberEntry&&w.tapeMark==null
    this.help.hidden=won
    this.burst.hidden=won||k==='proof'||k==='fleet'||k==='seamap'||k==='compass'||w.tapeMark!=null||!!s?.recipes&&k!=='parcel'
    const canTry=won&&w.lampChoice!=null
    const encore=!!(won&&s?.cast)
    const letter=!!(won&&s?.mail)
    this.tryLight.hidden=!canTry&&!encore&&!letter
    this.tell.hidden=!encore
    if(encore){
      this.tell.textContent=w.performance?.manual==null?'我来讲':w.performance.manual===2?'再讲一遍':'下一位'
      if(w.performance?.manual!=null)this.audio.title='听这一句'
    }
    const seats=s?.orderSlots?seatControls(w):''
    this.deck.hidden=!seats
    this.deck.innerHTML=seats
    this.growth.hidden=letter||canTry||encore||!!seats||!!s?.board
    if(encore||canTry){
      this.tryLight.dataset.do=encore?'encore':'relight'
      this.tryLight.classList.toggle('golden',encore||!w.lampChoice)
      this.tryLight.innerHTML=icon(encore?'restart':'bulb')+'<span>'+(encore?'再演一次':'')+'</span>'
    }
    if(letter){
      this.tryLight.dataset.do='next-letter'
      this.tryLight.innerHTML=icon('play')+'<span>读好了</span>'
      this.tryLight.classList.add('golden')
    }
    if(canTry){
      this.tryLight.classList.toggle('golden',!w.lampChoice)
      this.tryLight.lastElementChild.textContent=w.lampChoice?'试试蓝灯':'试试金灯'
    }
    this.linger.hidden=!won
    if(won){
      this.linger.innerHTML=icon(w.lingering?'play':'pause')+'<span>'+(w.lingering?'接着游':'再看一会儿')+'</span>'
      this.linger.setAttribute('aria-pressed',String(w.lingering))
      this.linger.title=w.lingering?'接着游 L':'再看一会儿 L'
    }
    this.revision=w.revision
    this.challenge=!!w.trip.challenge
  }
  render(w){
    const z=this.root
    if(w.revision!==this.revision||w.sequence!==this.sequence||w.currentStep?.phonetics&&this.showText!==(this.prefs.muted||!this.reader.audible))this.layout(w)
    for(const t of w.sites)if(!t.hidden&&!t.gone)position(this.nodes[t.i],t,w)
    this.courier.render(w)
    this.fleet?.render(w,this.prefs.motion)
    if(w.performance)spotlight(this,w)
    if(w.tide&&this.netBefore){
      const u=w.tide.fraction
      this.netBefore.style.opacity=clamp(1-3*u)
      this.netAfter.style.opacity=clamp(3*u-2)
    }
    const p=w.player
    const growing=w.clock-this.grownAt<1.35?'长大啦！':w.tier===3?'大鱼王':'成长 '+(w.tier+1)+' 级'
    if(this.growth.lastElementChild.firstElementChild.textContent!==growing)this.growth.lastElementChild.firstElementChild.textContent=growing
    this.xp.style.transform='scaleX('+clamp(w.progress)+')'
    this.growth.classList.toggle('bright',!!w.fever||w.tier===3)
    position(this.lamp,{x:clamp(p.x,.05*w.width,.95*w.width),y:p.y-p.visLen*.246},w)
    this.lamp.classList.toggle('intro',!w.started)
    const safe=this.avoid,pinY=p.y-p.visLen*.246
    const outsideDiagram=w.tide?pinY>w.height*.499||pinY<w.height*.232:
      !safe||pinY<safe.top||pinY>safe.bottom||p.x<safe.left||p.x>safe.right
    const closeToDigit=(w.currentStep?.kind==='digits'||w.currentStep?.recipes)&&w.sites.some(t=>
      !t.gone&&Math.abs(t.x-p.x)<w.width*.132&&t.y-pinY<w.height*.221&&pinY-t.y<w.height*.048)
    this.lamp.hidden=w.done||!!w.currentStep?.board||!!w.currentStep?.cast||!!w.currentStep?.fleet||w.last==='win'&&w.wait>.7||!outsideDiagram||closeToDigit
    this.first.hidden=w.started||w.isLesson||w.leg!=='free'
    if(!this.first.hidden)position(this.first,w.fish[0],w)
    const message=caption(w,!this.reader.audible&&!this.prefs.muted)
    const name=w.currentCard?.shop?shopCaption(message):message
    const silent=w.last==='win'||w.last==='finish'||w.leg==='free'&&w.started&&w.modeTime>6&&w.huntCount>1
    this.note.hidden=silent
    if(this.tutorial.textContent!==name)this.tutorial.textContent=name
    this.burst.classList.toggle('rest-mode',p.boost>.08)
    const muted=this.prefs.muted||this.reader.volume===0
    if(this.silent!==muted){
      this.silent=muted
      this.audio.innerHTML=icon(muted?'mute':'audio')
      this.audio.setAttribute('aria-label',muted?'声音已关，点这里可选择开启':'再听一次 V')
    }
    this.audio.classList.toggle('reading',this.reader.speaking)
    z.classList.toggle('happy',w.last==='win')
    z.classList.toggle('arrived',!!w.done)
    for(let i=this.pops.length-1;i>=0;i--){
      const pop=this.pops[i],t=(w.clock-pop.start)/pop.span
      if(t>=1){pop.el.remove();this.pops.splice(i,1);continue}
      const y=clamp(pop.y-(this.prefs.motion?67*t:26),w.height*.242,w.height*.788)
      position(pop.el,{x:clamp(pop.x,w.width*.111,w.width*.889),y},w)
      pop.el.style.opacity=clamp(3.5*(1-t))
    }
  }
}
