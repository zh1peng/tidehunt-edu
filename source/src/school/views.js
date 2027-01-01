import {recallRecord,needs} from './term/profile.js'
import {twinStops,mirror} from './term/mirror.js'
import {courseJournal} from './term/itinerary.js'
import {homeActions,recordForTerm,endSelection,detailSelection,reflection,termNext,chartSelection} from './term/views.js'
import {cmd,icon,gold,link} from '../icons.js'
import {audioCmd,screenCmd} from '../menus.js'
import {keepsakes,earned,gemStatus,gemVoice} from './keepsakes.js'
import {src,picture,seaPic} from '../assets.js'
import {reefs,two,num} from '../catalog.js'
import {tracks,levels,fields,routes,topics,subjectOf,topicName} from './topics.js'
import {totals} from './ledger.js'
import {alphabet} from './lexicon.js'
import {reviewItems,makeCard} from './program.js'

const btn=(action,html,cls='',extra='')=>`<button type="button" data-do="${action}" class="${cls}" ${extra}>${html}</button>`
const pressed=b=>`aria-pressed="${!!b}"`
const art=k=>`<img src="${picture(k)}" alt="" draggable="false">`
const cover=id=>`style="--postcard:url('${seaPic(reefs[id].id)}');--lagoon:${reefs[id].color}"`
const audioTools=p=>`<nav class="tools">${audioCmd(p)}${screenCmd()}${cmd('settings','设置','gear')}</nav>`
const classTabs=(d,forPage=false)=>`<div class="subject-tabs" aria-label="选择学科">
  ${['cn','math','mix'].map(t=>btn('track-edu:'+t,`<i></i>${tracks[t]}`,'',pressed(d.track===t))).join('')}</div>`
const difficulty=d=>`<div class="subject-tabs difficulty" aria-label="选择难度">${levels.map((name,i)=>btn('pace:'+i,`<i></i>${name}`,'',pressed(!!i===d.challenge))).join('')}</div>`
const ruby=(word,traditional=false)=>word.reading.split(' ').map((p,i)=>`<ruby${traditional&&word.letter===word.word[i]?' class="studied"':''}>${word.word[i]}<rt>${p}</rt></ruby>`).join('')
const seenBadge=()=>`<span class="stamp-lit">${icon('star')}</span>`
const jewel=i=>`<img src="${src('treasures/'+i+'.webp')}" alt="${routes[i].treasure}" class="keepsake-art" draggable="false">`
const back=cmd('close','返回','back','round sea-back')
const titleLine=(en,cn)=>`<header class="exp-caption">${back}<div><small>${en}</small><h2>${cn}</h2></div></header>`
const voiceSwitch=d=>btn('speak-edu',icon(d.speak?'audio':'mute')+(d.speak?'领读开':'领读关'),'say-toggle',pressed(d.speak)+' aria-label="'+(d.speak?'关闭自动领读':'开启自动领读')+'"')
const section=(id,body)=>`<section class="learning-page ${id}" data-view="${id}"><div class="learning-wrap">${body}</div></section>`
const seal=`<svg class="tide-mark" width="48" height="48" viewBox="0 0 64 64" fill="none" aria-hidden="true">
  <path d="M31.5 4.3A27.7 27.7 0 1 0 32.5 4.3M31 10l2-6.5 1.4 6.1M6 32h4m44 0h4M32 54v4" stroke="currentColor" stroke-width="1.5"/>
  <path d="M14 35c13 2 20-6 27-19 3 16-4 22-14 23 7-.4 13 2 17 6-12-3-20-1-30-10Z" fill="currentColor"/>
  <path d="M12 41c11 3 26 10 40-4" stroke="currentColor" stroke-width="1.6"/>
  <path d="m22 15 1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z" fill="currentColor"/></svg>`

export const drillPage=(d,k,unit)=>detailSelection(d,k,unit,{section,titleLine,voiceSwitch})
export const termPage=d=>endSelection(d,{section,titleLine,classTabs,voiceSwitch})
export const comparePage=(book,d)=>mirror(book,{section,titleLine,voiceSwitch},d)
export const coursesPage=d=>chartSelection(d,{section,titleLine,classTabs,voiceSwitch})
export function schoolHome(p,ledger){
  const d=ledger.value
  const due=reviewItems(d,{dueOnly:true,track:d.track}).length
  return `<section id="home" class="education">
    <div class="chart-brand">${seal}<div>TIDEHUNT<small>二年级 · 上册</small></div></div>
    ${audioTools(p)}
    <div class="mainBlock">
      <h1><span>潮猎</span></h1>
      <div class="latin"><i></i><strong>学海奇航</strong><i></i></div>
      ${classTabs(d)}
      ${homeActions(d)}
    </div>
    <nav class="bottomNav">
      ${link('chart','航海图','map')}
      ${link('lab','练习与复习'+(due?' <b class="pin-glow"></b>':''),'compass')}
      ${link('album','字词图鉴','book')}
      ${link('how','怎么玩','question')}
    </nav>
    <div class="landing-extra">
      ${link('classic','自由狩猎','fish')}
      ${link('parents','家长记录','log')}
    </div>
  </section>`
}
export const toLearning=()=>btn('school',icon('back')+' 学海奇航','classic-back')
export function mapPage(data,selected){
  const r=routes[selected]
  return section('learn-chart',`<div class="ed-top">${titleLine('SEA ATLAS','航海图')}<aside class="charts-right">
      ${btn('treasures',jewel(data.charm>=0?data.charm:0)+'<b>宝藏</b><small>'+data.collection.length+' / 6</small>','trophy-aisle')}
      ${voiceSwitch(data)}</aside></div>
    <div class="chart-options">${classTabs(data)}${difficulty(data)}</div>
    <div class="islands">${routes.map((q,i)=>{
      const completed=data.visits[data.track][i]>0
      return `<button data-do="island:${i}" ${cover(i)} ${pressed(i===selected)} aria-label="${reefs[i].name}${completed?'，已完成':''}">
        <div class="sea-frame"><div class="sea-id">${two(i+1)}</div>${completed?seenBadge():''}
          <div class="sea-hero">${art(q.animal)}</div>
          <strong>${reefs[i].name}</strong><small>${q.name}</small></div></button>`
    }).join('')}</div>
    <div class="go-row"><div><h3>${r.name}${btn('story-voice',icon('audio'),'short-read','aria-label="听听这片海的任务"')}</h3><p>${r.story}</p>
    <small>${data.challenge?'线索更丰富，自己试一试。':'选项少一点，慢慢找。'} 随时可以点灯求助。</small></div>
    ${gold('sail:'+selected,'出发','play','passage')}</div>`)
}

const totalsOf=x=>x.own+x.retry+x.guide
export function practice(data,tab,unit){
  const stats=totals(data)
  const counts=reviewItems(data,{track:tab})
  const due=reviewItems(data,{track:tab,dueOnly:true})
  const weak=needs(data,tab).length
  const plan=topics.filter(k=>subjectOf(k)===tab)
  return section('study-lab',`<div class="ed-top">${titleLine('PRACTICE COVE','练习与复习')}${difficulty(data)}</div>
    <div class="lab-sub">
      <div class="subject-tabs">${['cn','math'].map(k=>btn('labtab:'+k,tracks[k],'',pressed(k===tab))).join('')}</div>
      ${counts.length?btn('review:'+tab,icon('restart')+(due.length?'复习旧线索':'再练一次')+' '+icon('arrow'),'review-call'):'<small>完成日常探险后可复习。</small>'}
    </div>
    <div class="shelf-scroll" tabindex="0" aria-label="专项练习">
      ${btn('term:'+tab,icon('target')+'<span>期末复习</span><b>'+(weak?'再练 '+weak+' 项':'选考点')+'</b>'+icon('arrow'),'term-bridge')}
      ${tab==='cn'?`<div class="unit-strip"><span>认字和组词</span>
        ${Array.from({length:9},(_,i)=>btn('grade:'+i,i?i:'全部','',pressed(i===unit)+' aria-label="'+(i?'单元 '+i:'全部单元')+'"')).join('')}
      </div>`:''}
      <div class="exercise-rows">${plan.map((key,i)=>{
        const [name,sub,group]=fields[key],a=stats.stats[key]
        const port=routes.findIndex(r=>r[tab].includes(key))
        return btn('focus:'+key,
          `<div class="lab-fig" ${cover(port)}>${art(['clown','butterfly','fusilier','anthias','tang','lantern','parrot','mahi','sprat','mackerel','emperor','hatchet','marlin','grouper','tuna'][i%15])}</div>
           <div><strong>${name}</strong><small>${sub} · ${group}</small></div>
           <span>${totalsOf(a)?icon('star'):icon('arrow')}</span>`,'lab-tile')
      }).join('')}</div>
    </div>
    <footer class="ed-note">${icon('fish')} 点一个玩法就出发，有 4 个小任务。${tab==='cn'?'拼音复习来自一年级。':''}</footer>`)
}
export function albumView(data,id){
  const a=alphabet[id]
  const row=alphabet.filter(x=>x.unit===a.unit)
  const example=a.example.replace(a.word,'<mark>'+a.word+'</mark>')
  return section('word-album',`<div class="ed-top">${titleLine('WORD COLLECTION','字词图鉴')}
    <div class="collect-score">${icon('star')} 已遇见 ${data.seen.length} / ${alphabet.length}</div></div>
    <div class="letter-split">
      <div class="letter-index">
        <div class="unit-strip"><span>单元</span>${Array.from({length:8},(_,i)=>btn('unit:'+(i+1),i+1,'',pressed(i===a.unit-1))).join('')}</div>
        <div class="letter-grid">${row.map(x=>btn('letter:'+x.id,x.letter+(data.seen.includes(x.id)?'<i></i>':''),'',pressed(x.id===id))).join('')}</div>
        <small>点一个字，听听它的读音。</small>
      </div>
      <div class="letter-display" data-letters="${a.word.length}">
        <div class="letter-paper"><small>第 ${a.unit} 单元 ・ ${a.chapter}</small>
          <div class="letter-sound">${a.py}</div>
          ${btn('say-char:'+id,'<b>'+a.letter+'</b>'+icon('audio'),'writing-paper','aria-label="听 '+a.letter+' 的读音"')}
          ${btn('say-word:'+id,ruby(a,true)+icon('audio'),'word-reader','aria-label="听词语 '+a.word+'"')}
        </div>
        ${btn('say-example:'+id,'<span>'+example+'</span>'+icon('audio'),'example-reader','aria-label="听例句 '+a.example+'"')}
        ${gold('one:'+id,'去找这个字','fish','small')}
      </div>
    </div>`)
}
export function parents(ledger,tab,confirm=false){
  const d=ledger.value,{stats,sum,review}=totals(d)
  const cols=['独立一次完成','重试后完成','借助提示完成']
  const rows=topics.filter(k=>subjectOf(k)===tab)
  return section('parents-page',`<div class="ed-top">${titleLine('LOCAL JOURNAL','家长记录')}
    <span class="local-chip">${icon(ledger.local?'shield':'alert')}${ledger.local?'仅存本机':'当前页面暂存'}</span></div>
    ${confirm?`<article class="reset-paper">
      ${icon('restart')}<h3>清空学习记录？</h3>
      <p>探险进度、已遇见的字和本页记录都会清除。自由狩猎档案和《潮猎》原版不受影响。</p>
      <aside>${gold('parents','保留记录','back','small')}${link('erase:yes','确认清空','restart')}</aside>
    </article>`:`<div class="learning-roll" tabindex="0">
    <p class="ed-lede">本机累计的练习反馈。多人共用时会合计，不能据此判断掌握程度。</p>
    <div class="count-bay">${['own','retry','guide'].map((s,i)=>`<div><strong>${num(sum[s])}</strong><span>${cols[i]}</span></div>`).join('')}</div>
    <p>按完整任务计一次。第一次完成且没有用提示，记作独立完成。走错后自己找对，记作重试。点灯或出现答案指引，记作借助提示。听题不扣分。</p>
    ${courseJournal(d)}
    <div class="record-tabs"><div class="subject-tabs">
      ${['cn','math'].map(k=>btn('parenttab:'+k,tracks[k],'',pressed(k===tab))).join('')}</div>
      ${btn('album','查看选字 '+icon('arrow'),'review-call')}
    </div>
    ${recordForTerm(d,tab)}
    <div class="parent-table">
      <header><strong>练习内容</strong><b>独立</b><b>重试</b><b>提示</b><b>再练</b></header>
      ${rows.map(key=>{
        const [child,desc]=fields[key],s=stats[key]
        return `<div><span>${desc} <small>${child}</small></span><b>${s.own||'·'}</b><b>${s.retry||'·'}</b><b>${s.guide||'·'}</b>
          ${btn('focus:'+key,icon('play'),'try-again','aria-label="练习 '+desc+'"')}</div>`
      }).join('')}
    </div>
    <h3>日常复习安排</h3>
    <p>重试或借助提示后，再做 3 个任务就可以复习。连续独立完成后，间隔逐步增至 7、12、20 和 28 个任务。普通航程会在匹配的环节安排至多 1 个专门复习。题目用尽时会轮换旧题。也可随时点选重练。</p>
    ${review.length?`<p>可以回顾的内容包括 ${[...new Set(review.map(id=>topicName(id.split('-')[0])))].slice(0,4).join('、')}。</p>${btn('review:mix',icon('restart')+' 复习旧线索','review-call')}`:''}
    <h3>最近的练习</h3>
    ${!d.latest.length?'<p>完成第一个任务后，这里会展示练习内容。</p>':`<div class="recents">${d.latest.map(k=>{
      const item=recallRecord(d,k)
      const c=makeCard(k,item.challenge,item.seed)
      return btn('recall:'+k,'<small>'+c.title+'</small><span>'+(d.items[k].seed==null?'再试一次':c.solution)+'</span>'+icon('arrow'),'recent-item')
    }).join('')}</div>`}
    <h3>范围与隐私</h3>
    <p>六三学制统编语文、人教数学二年级上册修订教材。拼音为一年级复习。图鉴精选 192 字，配有原创例句。拼读时声母使用较短的呼读音。测量用模拟尺，实际长度须用真尺核对。此处无法评估书写、口语和发音。建议每次玩一两关，和孩子聊聊解法。</p>
    <p>无需账号或网络，不调用麦克风。语音是预先合成的普通话。只在此浏览器记录练习项目、次数、题面参数、复习顺序及游戏进度。更改文件位置、清除浏览器数据、使用隐私窗口都可能使记录不可用。</p>
    <footer>${voiceSwitch(d)}${link('erase','清空学习记录','restart')}</footer>
    </div>`}`)
}
export function howPage(d){
  return section('how-page',`<div class="ed-top">${titleLine('FIRST DIVE','怎么玩')}${voiceSwitch(d)}</div>
  <div class="how-scroll">
    <div class="lesson-scenes">
      <article><div class="lesson-art lesson-fish">${art('sunfin')}<span>${art('butterfly')}</span>${icon('move')}</div>
        <strong>点小鱼，追上它</strong><p>你是带星星的大鱼。按住画面也能带着它游。</p>
        ${btn('howread:0',icon('audio')+' 听一听','listen-mini')}</article>
      <article><div class="lesson-art lesson-clue"><b>hǎi</b><div><small>岸</small><small>海</small></div>${icon('move')}</div>
        <strong>看线索，选路线</strong><p>点汉字、鱼群或光圈。选错没关系，可以再试。</p>
        ${btn('howread:1',icon('audio')+' 听一听','listen-mini')}</article>
      <article><div class="lesson-art lesson-guide">${icon('audio')}${icon('bulb')}${icon('move')}</div>
        <strong>听一听，点亮灯</strong><p>喇叭能再读一遍。点灯看提示，再点就带你游。</p>
        ${btn('howread:2',icon('audio')+' 听一听','listen-mini')}</article>
    </div>
    <div class="how-finals">
      <article>
        <div class="example-route"><span>海</span>${icon('arrow')}<span>洋</span></div>
        <div><strong>先听再拼，顺着读</strong><p>按顺序点字。选错了点「撤回」。亮着的字可以留下。</p></div>
        ${btn('howread:3',icon('audio')+' 听一听','listen-mini')}
      </article>
      <article>
        <div class="example-route"><span>3</span><i>×</i><span>6</span><i>＝</i><span>1</span><span>8</span></div>
        <div><strong>先列式，再取数字</strong><p>3 群鱼，每群 6 条。点 3、×、6。算出 18，先点 1，再点 8。</p></div>
        ${btn('howread:4',icon('audio')+' 听一听','listen-mini')}
      </article>
    </div>
    <div class="go-row"><p>方向键或 WASD 游动，空格冲刺，H 提示，V 重听，Esc 暂停。数字键能输入数。点亮珍珠时，用方向键选，按回车确定。</p>
      ${link('sail','日常探险','fish')}${gold('term-sail','期末闯关','play','passage')}</div>
  </div>`)
}
export const howSounds=[
 ['看，头上有星星的鱼，就是你。','点一下小鱼，大鱼就会游过去。','按住画面，带着大鱼游。'],
 ['先看上面的线索，再去找小鱼。','没关系，再找一找。'],
 ['想再听一遍，就点小喇叭。','点亮小灯，看看怎么走。','再点一次，我带你游。'],
 ['听完词语，再按顺序点汉字。','=海洋','选错了，点撤回。','做错时，亮着的字可以留下。'],
 ['有三群鱼，每群有六条。','先点数字三，再点乘号，最后点六。','得数是十八。先点一，再点八。','慢慢想，想好了再游。']
]
export function resting(w,d,p){
  return `<section class="learning-pause">
    <div class="rest-box">
      <small>${w.itinerary?.name||reefs[w.level].name}　·　${tracks[w.trip.track]}</small>
      <h2>歇一歇</h2><p>${w.completed} / ${w.total} 个小任务</p>
      ${gold('resume','接着游','play','passage')}
      <div>${link('retry','重新开始','restart')}${link('home','回首页','home')}</div>
      <nav>${voiceSwitch(d)}${audioCmd(p)}${cmd('settings','设置','gear')}${screenCmd()}</nav>
    </div>
  </section>`
}
export function endDive(w,d){
  const r=w.mission,normal=!w.trip.focus&&!w.trip.review
  const ending=w.level===5&&normal
  const award=r.treasure
  const matched=w.trip.term&&twinStops(w.turns).length
  return `<section class="dive-result" ${cover(w.level)}>
    <div class="edu-keepsake">
      <div class="souvenir">${btn('treasures:'+w.level,jewel(w.level),'new-gift','aria-label="看看宝藏 '+award+'"')}</div>
      <div class="medal-banner">${w.itinerary?.name||reefs[w.level].name}　·　${tracks[w.trip.track]}</div>
      <h2>${ending?'深蓝之星到手！':'找到'+award+'！'}</h2>
      ${w.trip.term?reflection(w,d):`<p>完成 <b>${w.completed}</b> 个任务　吃到 <b>${w.meals}</b> 条鱼</p>`}
      <div class="shell-row">${routes.map((x,i)=>`<span title="${x.treasure}" class="${earned(d,i)?'kept':''} ${i===w.level?'now':''}">${jewel(i)}</span>`).join('')}
        ${matched?btn('mirror','比一比'+icon('arrow'),'show-jewels look-both'):btn('treasures:'+w.level,'看宝藏'+icon('arrow'),'show-jewels')}</div>
      <div class="next-voyage">
        ${w.trip.term?termNext(w,d):`${gold('after',normal&&!ending?'下一片海':'回航海图',normal&&!ending?'play':'map','passage')}
        <div>${link('home','休息一下','home')}${link('retry',w.trip.review?'再复习':'再玩一次','restart')}</div>`}
      </div>
    </div>
  </section>`
}

export function cabinetPage(d,i,show){
  const item=keepsakes[i],r=routes[i]
  const found=earned(d,i),worn=i===d.charm
  const ct=gemVoice(i,gemStatus(d,i))[1]
  return section('treasure-gallery',`<div class="ed-top">${titleLine('SEA TREASURES','海底宝藏')}
    <span class="collect-score">${icon('star')} 已收集 ${d.collection.length} / 6</span></div>
    <div class="jewel-scroll">
      <article class="gem-panel" ${cover(i)}>
        <div class="gem-lit">${jewel(i)}</div>
        <div class="relic-book">
          <small>${two(i+1)}　·　${reefs[i].name}</small>
          <h3>${r.treasure}${btn('gem-voice',icon('audio'),'short-read','aria-label="听宝藏介绍"')}</h3>
          <p class="dye">${ct}</p>
          <div class="case-line">
            <div><small>和家人说一说</small>${btn('show-story',show?'再看问题':'看看例子','story-compare')}</div>
            <div aria-live="polite"><p>${show?item.talk:item.ask}</p>${cmd('chat-clue','听一听','audio','repeat-voice')}</div>
          </div>
          <div class="wear-gem">
          ${found?btn('equip-gem',icon(worn?'check':'star')+(worn?'放回宝箱':'带上它'),'wear-toggle',pressed(worn)):''}
          ${gold('sail:'+i,found?'去探险':'去找它','play','passage')}</div>
        </div>
      </article>
      <div class="relic-row">${routes.map((q,k)=>{
        const ok=earned(d,k)
        return btn('gem:'+k,jewel(k)+`<span>${q.treasure}</span>`+(d.charm===k?icon('check'):ok?'':icon('lock')),
          ok?'lit':'unlit',pressed(k===i)+' aria-label="'+q.treasure+(d.charm===k?'，正在带着':ok?'，已收集':'，尚未找到')+'"')
      }).join('')}</div>
    </div>`)
}
