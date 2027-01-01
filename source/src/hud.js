import {icon,cmd} from './icons.js'
import {picture} from './assets.js'
import {bankArrow,dial,strikeClock,horizon,jewel,gildedStar,gaugeFrame,heroCrest,instrument} from './insignia.js'
import {audioCmd} from './menus.js'
import {metals} from './trials.js'
import {opponentAt,splitLabel} from './pace.js'
import {medal,tones} from './medallion.js'
import {clamp,fishes,num,two,time} from './catalog.js'
import {migrationProgress,mutations,trophySize} from './evolution.js'
import {boostTime,comboLimit,bodyPoint,jawRadius,biteRadius,ventRadius,lungeSpeed,lungeDuration} from './hunt.js'
import {Pinboard,leader} from './pinboard.js'
import {Popups} from './popups.js'
import {goalLine,preyLesson,harvestStage} from './objectives.js'
import {HudSpace,playerPennant,laneCutout,liftThermal,startSlot} from './hud-space.js'
const $=id=>document.getElementById(id)
const text=(el,t)=>{if(el.textContent!==t)el.textContent=t}
function show(el,visible){if(el.hidden===visible)el.hidden=!visible}
const hints=[
  ['靠近小鱼自动捕食，避开红色标记','长到第 4 阶，反吃巨石斑'],
  ['追逐随洋流而来的金色目标','顺流游动可以加速'],
  ['在海床寻找贝壳','贝壳张开时，靠近收集珍珠'],
  ['蓝色水母可以采集，粉色水母会放电','触碰蓝色伞盖，采集荧光'],
  ['先在热泉同侧捕食，避开红色预警','长到第 4 阶，反吃旗鱼'],
  ['吃小鱼长到第 4 阶','避开大白鲨，准备迎战首领']
]
const signal={
  bounty:jewel('catch')+dial,seek:jewel('echo'),quarry:jewel('catch'),
  warn:jewel('alert'),attack:jewel('alert')+dial,bank:jewel('alert')+bankArrow,
  goal:jewel('catch'),gold:jewel('flash'),heal:jewel('lotus'),rare:jewel('pearl')
}
const writePos=(el,x,y)=>{el.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0) translate(-50%,-50%)'}
export class Hud{
  constructor(world,prefs,touch,pad=false){
    this.el=$('hud')
    this.el.removeAttribute('data-ending')
    this.el.classList.toggle('contract',!!world.trial)
    this.prefs=prefs;this.touch=touch;this.pad=pad
    // Snapshot the opponent at entry. A new record or an update from another
    // tab never moves the goal posts during a swim.
    const prior=world.trial&&prefs.trials?.[world.level]
    this.record=prior?.best||0
    this.splits=prior?.pace?.slice()
    this.el.classList.toggle('reduced',!prefs.motion)
    this.el.innerHTML=`
      <div class="topShade"></div>
      <div class="tideEdge"></div>
      <div class="warnings"></div>
      <div class="markers"></div>
      <div class="floating"></div>
      <div class="swimmer">${jewel('crest')}</div>
      <div class="leftHUD">
        <div class="hp"></div>
        <div class="score"><b>0</b><span>${world.trial?world.trial.cfg.unit:'得分'}</span></div>
        <div class="streak" hidden><div><b></b><span>连猎</span><em></em></div><div class="chain-track"><i></i></div></div>
      </div>
      <div class="mission">
        <div class="mission-label">${horizon}<div class="region"></div>${horizon}</div>
        <div class="bossLife" hidden><i></i><i></i><i></i></div>
        <div class="objective"></div>
        <div class="hunger" ${world.endless?'':'hidden'}><i></i></div>
      </div>
      <nav class="tools" aria-label="实战控制">
        <div class="timepiece">
          <span class="elapsed">${icon('time')}<time></time></span>
          ${this.record?'<small class="pace"><span></span><b></b></small>':world.endless||world.trial?'':'<small>'+gildedStar(true)+' <span>'+time(world.limit)+'</span></small>'}
        </div>
        <div class="shortcuts">${audioCmd(prefs)}${cmd('pause','暂停 (Esc)','pause')}</div>
      </nav>
      <div class="growth">
        <div class="genes" hidden></div>
        <div class="insignia">${gaugeFrame}<div class="gauge">${heroCrest}</div></div>
        <div class="energy">
          <div class="size"><b></b><span>成长</span><em></em></div>
          <div class="track"><i></i><div class="fins"></div></div>
          <div class="rage"><span>狂潮</span><div class="bars">${'<i></i>'.repeat(10)}</div></div>
        </div>
      </div>
      <div class="tip" hidden></div>
      <div class="dashSlot">
        <button data-do="dash" aria-label="冲刺" class="boost">
          ${instrument}${jewel('comet')}<b></b>
        </button>
        <small>${touch?'冲刺':pad?'A · 冲刺':'空格 · 冲刺'}</small>
      </div>
      ${world.trial?'<div class="prestart">'+instrument+'<b></b></div>':''}
      <div class="ann" hidden></div>
      <div class="stick" hidden><i></i></div>
    `
    const q=s=>this.el.querySelector(s)
    for(const [k,v] of Object.entries({hp:'.hp',pts:'.score b',watch:'.timepiece time',chrono:'.timepiece',mult:'.streak em',crest:'.insignia',edge:'.tideEdge',mission:'.mission',region:'.region',goal:'.objective',hunger:'.hunger i',boss:'.bossLife',streak:'.streak',comb:'.streak b',comboBar:'.streak i',markers:'.markers',floats:'.floating',player:'.swimmer',warnings:'.warnings',tier:'.size b',size:'.size span',xp:'.size em',track:'.track i',rage:'.rage',power:'.rage span',dash:'.boost',timer:'.boost b',ann:'.ann',tip:'.tip',stick:'.stick'}))this[k]=q(v)
    this.pace=q('.pace')
    this.genes=q('.genes')
    this.start=q('.prestart')
    this.gauge=q('.gauge')
    this.bars=Array.from(q('.bars').children)
    this.fill=q('.charge')
    this.title=''
    this.annTime=0
    this.pins=[];this.lines=[]
    this.space=new HudSpace(this.el)
    this.board=new Pinboard()
    this.popups=new Popups(this.floats,prefs);this.until=0;this.last=0;this.priority=0
    this.render(world)
  }
  dispose(){this.space.dispose();this.popups.clear()}
  notify(world,label,sub='',tone='',life=1.43,priority=1){
    if(this.until>world.clock+.33&&priority<this.priority)return
    this.ann.className='ann '+tone
    const crest=tone==='finisher'?'<div class="flourish">'+horizon+gildedStar()+horizon+'</div>':''
    const banner=['fire','up','hurt','relic','boss'].includes(tone)
    const head=banner?horizon+'<strong>'+label+'</strong>'+horizon:'<strong>'+label+'</strong>'
    this.ann.innerHTML='<div>'+crest+'<div class="banner">'+head+'</div>'+(sub?'<small>'+sub+'</small>':'')+'</div>'
    this.annTime=world.clock
    this.ann.hidden=false;this.until=world.clock+life;this.priority=priority
    this.ann.getAnimations().forEach(a=>a.cancel())
    if(this.prefs.motion)this.ann.firstElementChild.animate([{opacity:0,scale:'.83'},{opacity:1,scale:'1.08',offset:.15},{opacity:1,scale:'1',offset:.32},{opacity:1,scale:'1'}],{duration:490})
  }
  event(e,w){
    if(w.trial){
      if(e.type==='eat'&&!e.heal)return
      if(e.type==='counter'||e.type==='boss'||e.type==='special')return
      if(e.type==='crossing'){
        this.notify(w,'穿越成功','2.5 秒内取走紫珠','relic',.89,3)
        return
      }
      if(e.type==='cargo'||e.type==='scoreTrial'){
        if(e.type==='scoreTrial'&&this.ann.classList.contains('relic')&&(w.level===2||w.level===4))this.until=w.clock
        this.popups.push(e,w,this.until>w.clock,this.space.zones(w))
        if(e.rank)this.notify(w,metals[e.rank]+'达成',e.rank===3?'继续刷新纪录':'继续冲击'+metals[e.rank+1],'up',1.1,5)
        else if(e.type==='cargo'&&e.n===3)this.notify(w,'珍珠满载','游到上方金环交货','relic',1.1,3)
        return
      }
      if(e.type==='drop'){this.lostCargo=e.count;return}
      if(e.type==='end'){
        this.el.dataset.ending=e.won?'victory':'defeat'
        this.notify(w,w.trial.complete?'九轮结束':w.player.hp?'时间到':'生命耗尽',w.trial.points+' '+w.trial.cfg.unit+'　·　'+metals[w.trial.rank],'up',1.4,10)
        return
      }
      if(e.type==='evade'){this.notify(w,'完美闪避','冲刺快速恢复','up',.89,3);return}
      if(e.type==='fever'){this.notify(w,'狂潮爆发','自动吸引附近猎物','fire',.96,1);return}
    }
    if(e.type==='special'&&e.rare&&this.ann.classList.contains('relic')){
      if(harvestStage(w)==='done')this.until=w.clock
      else if(w.level===3&&w.special===4&&this.until>w.clock){
        const hint=this.ann.querySelector('small')
        if(hint)hint.textContent='还差一只，寻找另一只发光水母'
      }
    }
    if(e.type==='eat'||e.type==='special'||e.type==='counter'||e.type==='heal'){
      this.popups.push(e,w,this.until>w.clock,this.space.zones(w))
    }
    if(e.type==='seed'&&w.ventCount<=2)this.notify(w,'横向冲刺穿过热泉','顺路吃紫珠鱼，饱食度 +'+e.food+'%','relic',1.34,3)
    if(e.type==='supply')this.popups.push(e,w,this.until>w.clock,this.space.zones(w))
    if(e.type==='proc'){
      if(e.id!=='mend')this.popups.push(e,w,this.until>w.clock,this.space.zones(w))
      this.triggered??={}
      this.triggered[e.id]=w.clock+.72
    }
    if(e.type==='adapt'&&e.id){
      const m=mutations[e.id]
      this.notify(w,m.name+'　已激活',w.waveClock<.2?'第 '+w.wave+' 波　·　迁徙 +2,200':'继续捕食，长到 4 阶','up',1.52,5)
    }
    if(e.type==='grow'){
      if(this.prefs.motion)this.crest.animate([{scale:1},{scale:1.22,offset:.37},{scale:1}],{duration:450,easing:'ease-out'})
      if(w.boss)return
      const prey=preyLesson(w,e.tier)
      const finish=e.tier===3
      const show=prey.length&&!(w.endless&&finish)
      const message=finish&&(w.level===0||w.level===4)?'现在可以反吃':'现在可以捕食'
      const image=k=>'<span class="unlocked-prey"><img src="'+picture(k)+'" alt="">'+fishes[k].name+'</span>'
      const line=show?'<span class="can-eat"><span>'+message+'</span><span>可吃</span></span>'+prey.map(image).join(''):w.endless&&finish?'吃掉 3 条大型鱼，或吃满迁徙条':'继续捕食，完成海域目标'
      this.notify(w,'成长至 '+(e.tier+1)+' 阶',line,'up',1.74,3)
    }
    if(e.type==='hit'){
      if(this.prefs.motion)this.hp.animate([{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(4px)'},{transform:'translateX(-1px)'},{transform:'translateX(0)'}],{duration:290})
      this.notify(w,e.shield?'护盾抵挡':e.cause+'　−1',e.shield?'':this.lostCargo?'掉落 '+this.lostCargo+' 颗珍珠':'短暂无敌，冲刺已恢复',e.shield?'block':'hurt',1.07,6)
      this.lostCargo=0
    }
    if(e.type==='evade')this.notify(w,'完美闪避　+500','冲刺快速恢复','up',.91,4)
    if(e.type==='crossing')this.notify(w,'穿越热泉　+350','冲刺快速恢复','fire',.94,4)
    if(e.type==='returning')this.notify(w,'小心折返','再躲一次就能反击！','hurt',1.03,5)
    if(e.type==='fever')this.notify(w,'狂潮爆发','吸引猎物　·　双倍得分','fire',1.31,1)
    if(e.type==='awaken')this.notify(w,e.key==='shell'?'黑珍珠现身':'水母群苏醒',e.key==='shell'?'趁第一次开贝，拿下紫色黑珍珠':'趁伞盖变蓝，触碰两只不同的水母','relic',2.07,4)
    if(e.type==='special'&&e.bonus)this.notify(w,'首开黑珍珠','抢先采集　+'+num(e.bonus)+' 额外分','relic',1.48,4)
    if(e.type==='wave'){
      this.popups.clear()
      this.notify(w,'第 '+e.wave+' 波',w.cfg.name+'　·　迁徙 +2,200'+(e.restored?'　·　生命 +1':''),'up',1.94,4)
    }
    if(e.type==='boss')this.notify(w,'白鲨之王','躲开冲锋，再咬它的尾部','boss',2.08,5)
    if(e.type==='counter'&&e.hp)this.notify(w,'反击成功','还需 '+e.hp+' 次反击','fire',1.3,3)
    if(e.type==='end')this.el.dataset.ending=e.won?'victory':'defeat'
    if(e.type==='end'&&e.won)this.notify(w,['反吃巨石斑','金鳍尽收','珍珠满载','点亮幽谷','猎获旗鱼','白鲨之王已击败'][w.level],w.cfg.name+'　·　狩猎成功','finisher',w.level===5?2.42:1.86,9)
  }
  mark(kind,x,y,html,progress=1){
    const i=this.pinIndex++,a=this.pins[i]??=document.createElement('div')
    if(!a.parentNode)this.markers.append(a)
    if(a.className!==kind){a.className=kind;a.innerHTML=html}
    a.hidden=false
    if(a.hasAttribute('data-led'))delete a.dataset.led
    if(progress<1||a.hasCounter){
      a.style.setProperty('--remain',((1-clamp(progress))*100).toFixed(2))
      a.hasCounter=progress<1
    }
    writePos(a,x,y)
    return a
  }
  line(x,y,angle,length,size,kind,pad=0,armed=0,hot=false){
    const i=this.lineIndex++,a=this.lines[i]??=document.createElement('div')
    if(!a.parentNode){
      this.warnings.append(a)
      a.innerHTML='<i></i><span><b></b><em></em></span>'
    }
    const cls=kind+(hot?' exposed':'')
    const cutout=laneCutout(this.viewWorld,this.pixels,x,y,angle,length,size)
    if(a.cutout!==cutout){a.cutout=cutout;a.lastElementChild.style.maskImage=cutout||'none'}
    if(a.className!==cls)a.className=cls
    a.hidden=false
    a.style.cssText='width:'+Math.round(length)+'px;height:'+Math.round(size)+'px;--pad:'+pad.toFixed(1)+'px;--edge:'+(clamp(14/Math.max(.04,armed),9,74)).toFixed(1)+'px;--ready:'+clamp(armed).toFixed(3)+';transform:translate3d('+Math.round(x)+'px,'+Math.round(y-size*.5)+'px,0) rotate('+angle+'rad)'
  }
  threat(f,w,scale){
    const boss=!!f.boss,angle=Math.atan2(f.aimY,f.aimX)
    const start=bodyPoint(f,.355)
    const charging=f.mode==='charge'
    const left=charging?Math.max(0,f.wait-.026):lungeDuration(f)-.035
    const remaining=boss?Math.abs((f.stop-start.x)/f.aimX)+f.len*.355:lungeSpeed(f,w)*left
    if(remaining<5)return
    const danger=biteRadius(w.player,f),core=jawRadius(f)
    const onPath=v=>{
      const x=v.x-start.x,y=v.y-start.y
      const along=x*f.aimX+y*f.aimY
      return along>=-danger&&along<remaining+danger&&Math.abs(x*f.aimY-y*f.aimX)<danger
    }
    const risk=onPath(w.player)||onPath(bodyPoint(w.player,.23))
    this.line(start.x*scale,start.y*scale,angle,remaining*scale,Math.max(7,core*2*scale),
      (boss?'aim lane':'aim')+(charging?' passing':''),Math.max(1,(danger-core)*scale),
      charging?1:1-f.wait/f.warningTime,risk)
  }
  abilities(w){
    const e=w.evo
    if(!e.active.length)return
    if(this.revision!==e.draws){
      this.genes.hidden=false
      this.revision=e.draws
      this.genes.innerHTML=e.active.map(id=>{
        const m=mutations[id]
        return '<span aria-label="'+m.name+'" style="--gem:'+m.hue+'"><i>'+jewel(m.sig)+
          '<svg class="gene-gauge" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14.1" pathLength="100"/></svg></i><b></b></span>'
      }).join('')
    }
    const now=w.waveClock
    for(let i=0;i<e.active.length;i++){
      const id=e.active[i],node=this.genes.children[i]
      const label=id==='mend'?(e.mended?'已用':e.mature>=6?'✓':e.mature+'/6')
        :id==='school'&&now>=e.schoolReady?e.tiny+'/6'
        :id==='counter'&&now<e.expiry?Math.ceil(e.expiry-now)+'s':id==='surge'&&now<e.double?'×1':''
      const on=id==='seek'?e.seek:id==='prize'?e.target:id==='mend'?e.mature>=6&&!e.mended:
        id==='surge'?e.charged||e.jet:id==='counter'?now<e.expiry:id==='frenzy'?e.nextFever||e.extended&&w.fever:
        id==='school'?now>=e.schoolReady:id==='stride'&&now>=e.lancer
      const left=id==='seek'?(e.seekReady-now)/12:id==='school'?(e.schoolReady-now)/14:id==='prize'&&!e.target?(e.bounty-now)/11:
        id==='counter'?(e.revenge-now)/6:id==='stride'?(e.lancer-now)/4:id==='surge'?(e.dashReady-now)/5:0
      const progress=left>0?1-left:id==='mend'&&!e.mended?e.mature/6:id==='school'?e.tiny/6:
        id==='surge'&&!e.jet?e.wake:id==='prize'&&e.target?(e.targetUntil-now)/5:1
      const q=Math.round(100*clamp(progress))
      if(q!==node.fillValue){
        node.fillValue=q
        node.firstElementChild.lastElementChild.style.strokeDashoffset=100-q
      }
      node.classList.toggle('resting',left>0||id==='mend'&&e.mended)
      text(node.lastElementChild,label)
      node.classList.toggle('ready',!!on)
      node.classList.toggle('ignite',this.triggered?.[id]>w.clock)
    }
    this.dash.classList.toggle('loaded',e.charged)
  }
  render(w){
    const p=w.player,width=innerWidth,height=innerHeight,scale=width/w.width
    if(!this.el.isConnected||this.el.hidden)return
    const mode=w.boss?.mode
    const health=p.hp+p.shield*10
    if(health!==this.lastHealth){
      this.hp.innerHTML=Array.from({length:w.maxHp},(_,i)=>jewel(i<p.hp?'life':'hollow')).join('')+(p.shield?jewel('aegis','protected'):'')
      this.hp.setAttribute('aria-label','生命 '+p.hp+' / '+w.maxHp+(p.shield?'，护盾已就绪':''))
      this.el.classList.toggle('critical',p.hp===1&&!p.shield)
      this.lastHealth=health
    }
    const tr=w.trial
    if(tr){
      const wait=Math.ceil((w.ready||0)/.75-1e-7)
      show(this.start,wait>0)
      if(wait>0){
        const phase=clamp(w.ready/.75-wait+1)
        text(this.start.lastElementChild,wait+'')
        this.start.querySelector('.charge').style.strokeDashoffset=100-100*phase
        if(this.prefs.motion)this.start.lastElementChild.style.scale=(1+.17*phase**7).toFixed(3)
      }
      if(this.rank!==tr.rank){
        this.rank=tr.rank
        this.gauge.innerHTML=medal(w.level,tr.rank,'floor-medal')
        this.el.style.setProperty('--alloy',tones[tr.rank])
      }
    }
    text(this.pts,num(tr?tr.points:w.score))
    if(this.pace&&tr){
      const previous=this.splits?opponentAt(this.splits,w.clock):null
      if(previous!==this.previous||tr.points!==this.paceScore){
        this.previous=previous;this.paceScore=tr.points
        const [key,label,amount]=splitLabel(this.record,previous,tr.points)
        this.pace.dataset.lead=key
        text(this.pace.firstElementChild,label)
        text(this.pace.lastElementChild,amount>999?'999+':String(amount))
        this.pace.setAttribute('aria-label',(previous!==null?'与个人最佳同一时刻比较，':'')+label+' '+amount+' '+tr.cfg.unit)
      }
    }
    if(this.watch){
      text(this.watch,time(tr?Math.ceil(tr.remaining(w)-1e-7):w.clock))
      this.chrono.classList.toggle('urgent',!!tr&&tr.remaining(w)<10.01)
      this.chrono.classList.toggle('late',!w.endless&&w.clock>w.limit+1e-7)
      this.chrono.classList.toggle('close-run',!w.endless&&w.limit-w.clock<=8&&w.clock<=w.limit)
    }
    const title=tr?tr.cfg.name:w.boss?'白鲨之王':w.cfg.name
    const label=tr?'试炼':w.boss?'首领':w.endless?'第 '+w.wave+' 波':two(w.level+1)
    if(this.title!==title+label){
      this.title=title+label
      this.mission.classList.toggle('is-wave',w.endless)
      this.region.innerHTML='<b>'+label+'</b><span>'+title+'</span>'
      this.el.style.setProperty('--habitat',w.cfg.color)
    }
    const job=tr?tr.goal(w):w.endless?'饱食度 '+Math.ceil(w.hunger)+'%':goalLine(w)
    if(job!==this.job){
      this.job=job
      this.goal.classList.toggle('dual',job.includes('　·　'))
      const goal=job.replace(/(金色弱点|反吃巨石斑|黑珍珠|星辉|荧光|红色水道|两次|\d+\s*\/\s*\d+|[34] 阶|\d+%)/g,'<b>$1</b>')
      this.goal.innerHTML=goal.split('　·　').map(s=>'<span>'+s+'</span>').join('<i>　·　</i>')
    }
    this.mission.classList.toggle('king',!!w.boss&&!tr)
    this.mission.classList.toggle('target-lock',mode==='charge'||mode==='windup')
    this.mission.classList.toggle('target-weak',mode==='weak')
    if(w.endless){
      this.hunger.style.width=w.hunger+'%'
      this.hunger.classList.toggle('urgent',w.hunger<25)
    }
    show(this.boss,!!w.boss&&!tr)
    if(w.boss)for(let i=0;i<3;i++)this.boss.children[i].classList.toggle('full',w.boss.hp>i)
    show(this.streak,w.combo>=2)
    if(w.combo>=2){
      const value=Math.min(w.combo-1,9)*.22*(w.skin===3?1.25:1)
      if(w.combo!==this.lastChain){
        text(this.comb,'×'+w.combo)
        text(this.mult,tr?'':'+'+Math.round(value*100)+'%')
        this.streak.classList.toggle('fire',w.combo>=10)
        this.streak.classList.toggle('prime',w.combo>=25)
        this.lastChain=w.combo
      }
      this.streak.classList.toggle('draining',w.chain<.58)
      this.comboBar.style.transform='scaleX('+clamp(w.chain/(w.chainMax||comboLimit(w.skin)))+')'
    }
    const surge=w.fever>0
    this.rage.classList.toggle('full',surge)
    text(this.power,surge?tr?'吸食':'狂潮 ×2':'狂潮')
    const v=surge?w.fever/(w.evo?.feverLimit||(w.skin===0?5.5:3.5))*10:w.rush
    for(let i=0;i<10;i++)this.bars[i].classList.toggle('on',v>i)
    text(this.tier,tr?tr.rank===3?'金牌达成':metals[tr.rank+1]:(w.tier+1)+' 阶')
    text(this.size,tr?tr.rank===3?'':'目标':w.tier===3?(w.endless?'迁徙':'巅峰'):'成长')
    if(this.previousTier!==w.tier){
      this.el.dataset.tier=w.tier
      this.previousTier=w.tier
    }
    const extra=w.tier===3
    const fraction=tr?tr.progress:w.endless&&extra?migrationProgress(w):w.progress
    if(w.evo)this.abilities(w)
    text(this.xp,tr?(tr.rank===3?num(tr.points)+' '+tr.cfg.unit:tr.points+' / '+tr.next):w.endless&&extra?(w.evo.trophies<3?'大鱼 '+w.evo.trophies+' / 3':'迁徙 '+Math.max(.1,5-(w.waveClock-w.evo.peak)).toFixed(1)+'s'):extra?'最大体型':w.growthXp+' / '+w.growthTarget)
    this.track.style.transform='scaleX('+clamp(fraction)+')'
    const angle=clamp(p.boost/boostTime(w.skin))
    if(this.angle!==angle){
      this.fill.style.strokeDashoffset=(angle*100).toFixed(2)
      if(angle===0&&this.angle>0&&this.prefs.motion)this.dash.animate([{scale:1},{scale:1.083,offset:.4},{scale:1}],{duration:245})
      this.angle=angle
    }
    this.dash.classList.toggle('waiting',p.boost>.03)
    text(this.timer,p.boost>.03?Math.max(.1,p.boost).toFixed(1):'')
    const visualTime=w.clock+(w.outro||0)
    const on=visualTime<this.until
    show(this.ann,on)
    this.mission.classList.toggle('introducing',on&&mode==='approach'&&this.ann.classList.contains('boss'))
    if(on)this.ann.style.opacity=clamp((this.until-visualTime)/.25)
    const beginner=w.level===0&&!w.endless&&!tr
    const ventLesson=w.level===4&&w.hazards.some(a=>a.t<a.until-.22&&!a.rewarded)&&w.ventCount<=(w.crossings?1:2)
    const turnLesson=tr&&tr.level===1&&tr.index>=3&&tr.index<7&&tr.index%3===0&&!w.ready
    const postTrial=!!tr&&(w.level===4&&tr.points>0&&tr.points<=2&&w.clock-tr.lastHit<2.46||w.level===3&&tr.index<4&&!tr.target.focus)
    const welcome=w.waveClock<5.4&&!(tr&&w.level===4&&w.ventCount)
    const visible=turnLesson||postTrial||ventLesson||welcome||beginner&&w.waveClock<8&&!w.dashes
    show(this.tip,visible&&!on)
    if(visible){
      const tip=turnLesson?(tr.target.dir<0?'换向了，先绕到亮环右边':'换向了，先绕到亮环左边'):postTrial?(w.level===4?'取珠后先游离中线，躲开追兵':'先游到三角下方，准备下一拍'):tr?(ventLesson?(w.hazards[0].erupt?'横向冲刺，穿过热泉':'留在一侧，等热泉喷发'):tr.cfg.lesson):ventLesson?(w.hazards[0].erupt?'横向冲刺穿过去，换边追鱼':'留在同侧，等热泉喷发再冲刺'):w.endless?(w.wave===1?'保持饱食度，升三阶选择能力':['追逐鱼群，保持饱食度','追上金色目标，恢复冲刺','开贝取珠也能补充饱食度','蓝色水母提供额外补给','喷发时，紫珠鱼提供额外补给','远离白鲨，追逐金枪鱼群'][w.level]):beginner?
        w.clock<3.25?(this.touch?'滑动屏幕游动':this.pad?'推动左摇杆游动':'移动鼠标或按方向键游动')+'，靠近小鱼自动捕食':
        (this.touch?'点右下角冲刺':this.pad?'按 A 或 RT 冲刺':'单击或按空格冲刺')+'，避开红色标记':hints[w.level][w.waveClock<2.7?0:1]
      text(this.tip,tip)
    }
    this.pinIndex=0;this.lineIndex=0
    this.viewWorld=w;this.pixels=scale
    this.space.place(w)
    if(!this.stick.hidden){
      const x=parseFloat(this.stick.style.left),y=parseFloat(this.stick.style.top)
      const near=(a,rad=87)=>Math.hypot(a.x*scale-x,a.y*scale-y)<rad
      const cover=near(p,88+p.len*scale*.16)||w.hazards.some(a=>near(a))||tr?.target&&near(tr.target)
      this.stick.classList.toggle('transparent',!!cover)
    }
    if(tr&&w.ready&&(width!==this.startW||height!==this.startH)){
      this.startW=width;this.startH=height
      const size=height<=475?clamp(height*.121,34,55):Math.round(clamp(Math.min(height*.139,width*.225),65,172))
      this.start.style.setProperty('--span',size+'px')
      const slot=startSlot(w,width,height,size,this.space.box,this.space.focus(w))
      writePos(this.start,slot.x,slot.y)
    }
    const pennant=playerPennant(p,scale)
    writePos(this.player,pennant.x,pennant.y)
    this.board.begin(w,scale,this.space,pennant)
    for(const f of w.fish){
      const high=f.len>p.len,danger=high&&this.prefs.marks
      const x=f.x*scale
      const firing=f.mode==='windup',charge=f.mode==='charge'
      if((firing||charge)&&high)this.threat(f,w,scale)
      if(x<8||x>width-8||f.gone)continue
      const bounty=w.evo?.target===f,seek=w.evo?.seek===f
      const quarry=tr?tr.marked.has(f.id):w.endless&&w.tier===3&&!high&&f.len>=trophySize
      if(!firing&&!danger&&!f.heal&&(!f.gold||tr)&&!f.supply&&!bounty&&!seek&&!quarry&&(!f.mark||high||w.endless||tr))continue
      const pin=this.board.position(f,firing||charge)
      const {x:aboveX,y:aboveY}=pin
      if(firing)this.mark('warn attack',aboveX,aboveY,signal.attack,f.wait/f.warningTime)
      else if(danger){
        const bending=f.mark&&(f.edgeIn>.171||f.bankDelay>0)
        if(bending){
          const dir=f.bankDelay>0?-f.dir:f.dir
          this.mark('warn bank '+(dir>0?'toRight':'toLeft'),aboveX,aboveY,signal.bank)
        }else this.mark('warn'+(charge?' launch':''),aboveX,aboveY,signal.warn)
      }else if(f.supply)this.mark('special rare',aboveX,aboveY,signal.rare)
      else if(bounty)this.mark('prize-marker',aboveX,aboveY,signal.bounty,(w.evo.targetUntil-w.waveClock)/5)
      else if(seek)this.mark('seek-marker',aboveX,aboveY,signal.seek)
      else if(quarry)this.mark('special prey',aboveX,aboveY,tr?signal.goal:signal.quarry)
      else if(f.heal)this.mark('healing',aboveX,aboveY,signal.heal)
      else if(f.gold&&!tr)this.mark('special goldFish',aboveX,aboveY,signal.gold)
      else if(f.mark&&!high)this.mark('special prey',aboveX,aboveY,signal.goal)
      leader(this.pins[this.pinIndex-1],pin)
    }
    for(const a of w.hazards){
      if(a.type==='vent'){
        if(!a.erupt)this.line(a.x*scale,height,-Math.PI/2,height,76*scale,'aim vent',
          (ventRadius(p)-38)*scale,a.t/a.warn,Math.abs(a.x-p.x)<ventRadius(p))
        const baseY=liftThermal(a.x*scale,(a.y-61)*scale,clamp(width*.0172,19,34)*.82,this.space.box)
        if(!a.erupt)this.mark('warn attack thermal',a.x*scale,baseY,signal.attack,1-a.t/a.warn)
        else if(a.t<a.until-.22)this.mark('warn launch thermal',a.x*scale,baseY,signal.warn)
      }else if(a.available&&!(tr&&a.type==='jelly')){
        const x=a.x*scale
        let y=(a.y-42)*scale-7
        if(!this.stick.hidden&&a.type==='shell'){
          const dx=x-parseFloat(this.stick.style.left),cy=parseFloat(this.stick.style.top)
          if(Math.abs(dx)<69&&Math.abs(y-cy)<71)y=Math.min(y,cy-68)
        }
        this.mark(a.rare?'special rare':'special',x,y,a.rare?signal.rare:signal.goal)
      }else if(a.sting)this.mark('warn',a.x*scale,(a.y-37)*scale-6,signal.warn)
    }
    if(w.boss){
      const b=w.boss
      if(mode==='windup'||mode==='charge')this.threat(b,w,scale)
      if(mode==='windup'){
        const px=(b.dir>0?.125:.875)*width
        this.mark('warn attack dangerKing',px,b.y*scale+(px-b.x*scale)*b.aimY/b.aimX,signal.attack,b.wait/b.warningTime)
      }else if(mode==='weak'){
        const t=bodyPoint(b,-.315)
        const weak=this.mark('weak'+(b.wait<.82?' expiring':''),t.x*scale,t.y*scale,strikeClock,b.wait/b.weakPeriod)
        weak.style.setProperty('--ring',clamp(78*scale,48,164).toFixed(1)+'px')
      }
    }
    for(let i=this.pinIndex;i<this.pins.length;i++)this.pins[i].hidden=true
    for(let i=this.lineIndex;i<this.lines.length;i++)this.lines[i].hidden=true
    this.popups.render(w,this.popups.active.length?this.space.zones(w):null)
  }
}
