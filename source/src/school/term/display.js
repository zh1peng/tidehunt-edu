import {paper,mailCue,mailGuide} from './stationery.js'
import {proofGuide} from './strand.js'
import {nextPlace} from './show.js'
import {linesOfShow,scriptLine,stageHeading} from './playbill.js'
import {manifest} from './cargo.js'
import {range} from '../cards.js'
import {picture} from '../../assets.js'

const repeat=(size,f)=>range(size).map(f).join('')
const line=(body,cls)=>`<div class="sea-aid ${cls}">${body}</div>`
const art=key=>`<img src="${picture(key)}" alt="" draggable="false">`
const tile=(stage,id)=>stage.picks[id]?.label||''
const fill=(txt,answers)=>{
  let i=0
  return txt.replaceAll('□',()=>{const a=answers[i++];return a?'<mark>'+a+'</mark>':'□'})
}

export const clueWords=txt=>txt.replace(/小红鱼|蓝鱼|珍珠|贝壳|原来|现在|每只|平均|送出|送走|收到|拿走|平分|还剩|[1-9]颗|[1-9]只/g,s=>'<span class="whole">'+s+'</span>')
export function bannerTerm(w,showText){
  const r=w.run,s=r.step,c=r.card
  const n=c.steps.length
  if(c.mail&&w.last==='win')return c.mail.to+'收到啦'
  if(s.mail==='format')return '<i class="lap-number">4 / 4</i> '+s.cue
  if(w.performance?.manual!=null)return '说说谁在做什么'
  if(w.last==='win')return c.extraSounds?'读一读，都是 '+s.cue.split(' ').at(-1):c.annotated?'再读一读':c.example?c.word+'　'+c.reading:c.proof?'两种算法都可以':c.focus
  const first=c.scheduled&&!r.part?'换题 · ':''
  const prefix=n>1?`<i class="lap-number">${r.part+1} / ${n}</i> `:''
  if(s.cast)return prefix+first+stageHeading(w)
  if(s.echo&&r.taken.length)return prefix+'还差一条读这个音的鱼'
  if(s.phonetics&&showText)return prefix+first+'看拼音，补好句子'
  if(s.pilot)return `<i class="lap-number">${r.taken.length+1} / ${s.legs.length}</i> ${first}${w.title}`
  if(s.atlas&&r.taken.length)return r.segment.title
  return prefix+first+w.title
}
export function assemblies(w,showText){
  if(w.currentStep.mail)return mailCue(w)
  const r=w.run,s=r.step,filled=range(s.slots).map(i=>tile(s,r.taken[i]??r.kept[i])),trail=w.pending
  if(s.cast)return scriptLine(w)
  let cue=s.cue
  if(s.teams)cue=`<span class="fleet-orders">${s.teams.map(t=>
    `<span class="team-row team-${t.side}${r.trial||r.show?t.side===s.chosen?' current':' aside':''}"><b>${t.name}</b><span>${t.fields[0]}</span><span>${t.fields[1]}</span></span>`).join('')}</span>`
  if(s.shop!=null)cue=clueWords(cue)
  if(s.mark)cue=cue.replaceAll(s.mark,'<mark>'+s.mark+'</mark>')
  if(s.phonetics&&(showText||r.show))cue=' <em class="cloze-pronunciation">'+s.phonetics+'</em> '+cue
  if(s.signal||s.kind==='retrieve'||s.kind==='phonics'&&!s.mark)cue=fill(cue,filled)
  if(r.card.skill==='soundcase')cue=cue.split(/(?<=[。？！]) /).map(line=>'<span class="cloze-half">'+line+'</span>').join(' ')
  let j=0
  const labels=repeat(s.slots,i=>{
    const a=filled[i],b=a?'':tile(s,trail[j++]),next=!a&&!b&&j===trail.length+1
    const slot=s.slotsText?`<small>${s.slotsText[i]}</small>`:''
    return `${slot}<b class="${a?r.kept[i]!=null?'filled kept':'filled':b?'coming':next?'now':''}">${a||b||''}</b>`
  })
  const place=s.kind==='phonics'?'longer':''
  const end=s.unitAfter?'<small>'+s.unitAfter+'</small>':''
  const guess=r.trial&&!r.kept.length&&!r.show&&!trail.length?' <em class="last-trial">刚才 '+r.trial.map((i,j)=>(s.paired?s.slotsText[j]:'')+tile(s,i)).join(s.kind==='numeral'&&!s.paired?'':' ')+'</em>':''
  return `<span class="term-ask">${cue}</span><span class="assembly"><span class="clue-slots ${place}">${labels}${end}</span>${guess}</span>`
}

function ruler(scale,completed){
  if(scale.metre){
    return line(`<b>0</b><span><i style="width:${scale.metre}%">${scale.metre}</i><em>？</em></span><b>1 米</b>`,'one-metre')
  }
  const {max,form,left,right}=scale
  const a=form===2&&!completed?right:left,b=form===1&&!completed?left:right
  const x=n=>100*n/max
  return line(`<div class="tickbed">
    ${repeat(max+1,i=>`<i class="${i===a||i===b?'lit':''}" style="left:${x(i)}%"><b>${i}</b></i>`)}
    <span class="sea-measure" style="left:${x(a)}%;width:${x(b-a)}%"></span>
    ${a===b?`<span class="sea-direction" style="left:${x(a)}%">${form===1?'→':'←'}</span>`:''}
    </div><small>厘米</small>`,'field-ruler')
}
function lights({key,i,fish,lamps},ready){
  const vessel=()=>`<span class="keeper">${art(key)}<span aria-label="${lamps} 盏灯">${repeat(lamps,j=>'<i></i>')}</span></span>`
  return line('<span class="keeper-key"><b>鱼</b><b>灯</b></span>'+repeat(fish,vessel),'lamp-line '+(i?'for-gold':'for-blue')+(ready?' testing':''))
}
function ropeScale(s){
  const x=n=>100*(n-1)/11
  const ropes=s.bars.map(([l,r],i)=>{
    const a=s.compare?1:l,b=s.compare?1+r-l:r
    return `<span class="rope row-${i} ${s.measuring!=null&&s.measuring!==i?'resting':''}" aria-label="${i?'下':'上'}绳，从 ${a} 到 ${b}" style="left:${x(a)}%;width:${x(b)-x(a)}%"></span>`
  }).join('')
  return line(`<div class="rope-frame">
    ${repeat(12,i=>`<i style="left:${x(i+1)}%"><b>${i+1}</b></i>`)}
    ${ropes}</div><small>厘米</small>`,'rope-scale')
}
function stream(model,complement=false){
  const counts=Array(model.groups).fill(model.size)
  if(model.tail!=null)counts.push(model.tail)
  const layout=repeat(counts.length,i=>`<span class="count-cluster" aria-label="${counts[i]} 个">${repeat(counts[i],()=>'<i></i>')}${complement&&i===counts.length-1?repeat(model.size-counts[i],()=>'<i class="missing-dot"></i>'):''}</span>`)
  return line(layout,'cluster-mat')
}
function matrix({a,b,holes,index,hiddenAxis},done){
  const isHole=(i,j)=>holes.findIndex(([r,c])=>i===r&&j===c)
  const cell=(i,j)=>{
    if(i===-1&&j===-1)return '<span class="mat-sign">×</span>'
    if(i===-1||j===-1){
      const blank=i===-1&&j===1&&hiddenAxis==='top'||j===-1&&i===1&&hiddenAxis==='side'
      return '<span class="mat-index">'+(blank&&(!done||index+1<holes.length)?'·':i===-1?b+j-1:a+i-1)+'</span>'
    }
    const t=isHole(i,j)
    const mask=t>index||t===index&&!done
    const value=mask?t===index?'？':'□':(a+i-1)*(b+j-1)
    return `<span class="${!done&&t===index?'mat-current':t>=0&&!mask?'mat-filled':''}">${value}</span>`
  }
  return line(repeat(4,i=>repeat(4,j=>cell(i-1,j-1))),'sea-matrix')
}
function counts(rows){
  return line(rows.map(({label,key,n})=>`<span>${art(key)}<b>${label}</b><span>${repeat(9,i=>`<i class="${i<n?'has':''}"></i>`)}</span></span>`).join(''),'sea-counts')
}
function shopScaffold({k,a,b,subject,other}){
  const little=(name,n)=>`<span><small>${name}</small><b>${n}</b></span>`
  if(k<=1){
    return counts([{label:subject,key:subject==='蓝鱼'?'tang':'anthias',n:a},
      {label:other,key:other==='蓝鱼'?'tang':'anthias',n:b}])
  }
  if(k===4||k===5){
    // Same-length bars line up. The extra section is on the longer
    // *subject*, even when that fish was not mentioned first.
    const common=k===4?a:a-b
    return line([other,subject].map((who,i)=>{
      const high=i===Number(k===4)
      return `<span style="grid-template-columns:5.6em minmax(0,${common}fr) minmax(0,${b}fr)"><b>${who} ${i?'？':a+'颗'}</b><i></i>${high?'<em aria-label="多 '+b+' 颗"><small>多'+b+'<span>颗</span></small></em>':''}</span>`
    }).join(''),'relative-aid')
  }
  if(k>=6&&k<=8){
    return line(little('共几颗',k===6?'？':a)+'<i></i>'+little('放几只',k===8?'？':b)+'<i></i>'+little('每只几颗',k===7?'？':k===6?a:b),'three-clues')
  }
  const back=k<4
  const change=({2:'送走',3:'收到',9:'收到',10:'送走',11:'添上',12:'拿走'})[k]
  const label=k>=11?'每只原有':'原来'
  return line(little(label,back?'？':a+' 颗')+`<em>${change} ${b} 颗</em>`+little('现在',back?a+' 颗':'？'),'three-clues go')
}
export function showAid(w){
  const r=w.run,s=r.step,after=r.done||!r.left.length
  if(s.clueModel&&(r.show||!w.trip.challenge))return shopScaffold(s.clueModel)
  if(s.lampChart)return lights(s.lampChart,after)
  if(s.manifest)return manifest(r)
  if(s.kind==='recipient'||s.teams)return ''
  if(r.done&&!s.scale&&!s.matrix&&!s.dataRows&&!s.subgroup)return ''
  if(s.bars&&r.card.skill==='spans')return ropeScale(s)
  if(s.scale)return ruler(s.scale,after)
  if(s.wordIndex)return line(s.wordIndex.map(a=>`<div><b>${a.letter}</b><i></i><span>${a.page}</span></div>`).join(''),'pocket-index')
  if(s.dataRows)return counts(s.dataRows)
  if(s.matrix)return matrix(s.matrix,after)
  if(s.subgroup)return line(s.subgroup.map(f=>`<span class="${f.heading===1?'toward-right':'toward-left'}">${art(f.key)}<b>${f.heading===1?'→':'←'}</b></span>`).join(''),'reef-subgroup')
  if(s.model&&(s.visual||s.model.tail||r.show||!w.trip.challenge&&r.card.skill!=='missing'))return stream(s.model,r.expressions[0]?.[3]==='－')
  if(s.addends&&(r.show||!w.trip.challenge))return counts(s.addends.map((n,i)=>({n,label:i?'第二份':'第一份',key:i?'clown':'tang'})))
  return ''
}
// Only after final contact do we attach the new length to the short end.
// Showing the repair inside the explanation leaves the measuring scale
// in place, including on a phone turned sideways.
function repairEnds(card){
  const lengths=card.bars.map(([l,r])=>r-l)
  const total=Math.max(...lengths)
  const same=lengths[0]===lengths[1]
  if(same)lengths.push(0)
  const rows=lengths.map((n,i)=>{
    const prefix=100*n/total
    return `<span class="mended-row mended-${i}"><small>${['上','下','新'][i]}</small>
      <i><b style="width:${prefix}%"></b>${n<total?`<u style="width:${100-prefix}%"></u>`:''}</i></span>`
  }).join('')
  return `<span class="mended" aria-label="每根都是 ${total} 厘米">${rows}</span>`
}
function ribbon(w){
  const c=w.currentCard
  return w.run.expressions[0]?w.run.expressions[0].join(' ')+' ＝ '+c.convoy.result+'（'+w.currentStep.unitAfter+'）':c.solution
}
export function termAnswer(w){
  const c=w.currentCard
  if(c.mail)return paper(c.mail)
  if(c.shop)return `<span class="fleet-operation">${w.summaryLine||c.solution}</span><br><span class="fleet-proof">${c.explain}</span>`
  if(c.theatre)return linesOfShow(w)
  if(c.skill==='pilot')return c.solution.split(' → ').map((s,i)=>'<span class="pilot-word">'+(i?' → ':'')+s+'</span>').join(' ')
  if(c.convoy)return `<span class="fleet-operation">${ribbon(w)}</span><br><span class="fleet-proof">${c.meaning}</span>`
  if(c.retell)return w.summaryLine||c.solution
  if(c.skill==='spans')return `<span>${c.explain}</span>${repairEnds(c)}`
  if(c.extraSounds)return c.extraSounds.filter(a=>c.chosenSounds.includes(a.text)).map(({text,letter,py})=>text.replace(letter,`<ruby>${letter}<rt>${py}</rt></ruby>`)).join('　')
  if(c.annotated)return c.annotated.map(({text,letter,py})=>text.replace(letter,`<ruby>${letter}<rt>${py}</rt></ruby>`)).join('　')
  if(c.proof)return c.proof.map(i=>`<span>${i} ＝ ${c.answer}</span>`).join('　')
  if(c.skill==='lanterns'&&c.lines)return c.lines.map(x=>'<span class="bill-item">'+x+'</span>').join('　')
  if(c.explain)return c.explain
  if(c.example)return c.example.replace(c.word,'<mark>'+c.word+'</mark>')
  return w.summaryLine
}
export function termCaption(w){
  if(w.currentStep?.mail)return mailGuide(w)
  const r=w.run,s=r.step
  if(w.last==='through'){
    if(s.cast)return '道具送齐了，该排出场顺序了！'
    if(s.signal)return '标点放好了！再按信里的话去找。'
    if(s.post)return '送到了！把刚才的事说一遍。'
    if(s.byFormula)return '找对问题了，再算一算。'
    if(r.card.skill==='turnabout'&&r.part===1)return '条件没变，换个问题试一试。'
    if(s.lanternStart)return '鱼群到了，算一算它们要带多少珍珠。'
    if(s.lampChart)return s.lampChart.label+'点好了！'
    if(s.paired)return '把绳子的一端对齐，再比长度。'
    if(s.compare)return '接下来，游出这段长度。'
    if(s.manifest==='teams')return '珍珠分好了，每队一样多。'
    if(s.manifest==='lift')return '只带走这一队的珍珠。'
    if(s.nested)return '看看同一类里，另一边有几条。'
    if(s.kind==='census')return '接下来，只看刚才这一类。'
    if(s.kind==='formula')return '式子拼好了，再算一算。'
    if(s.reference)return '找到部首啦！'
    if(s.radCount)return '找到目录了，再数剩下的笔画。'
    if(s.wordIndex)return '翻到正文，读读这个词。'
    return '找到了。再往前游！'
  }
  if(s.board)return proofGuide(w)
  if(r.show)return r.guidance
  if(s.cast){
    if(w.pending.length===r.left.length)return '都点好了，等我游过去。'
    if(w.byKey&&w.handOff)return '按空格确认 · '+w.handOff.pick.label
    if(!s.ordering)return '每条鱼拿一件，点鱼或拖过去。'
    const slot=nextPlace(w)
    if(s.orderSlots&&r.taken.length===0&&!r.kept.length&&slot===0&&!w.pending.length)return '按顺序点鱼。也能先点第几位。'
    return slot===1?'点第二位上场的伙伴。':slot===2?'点最后上场的伙伴。':s.orderSlots?'点第一位上场的伙伴。':'先上场的先点。'
  }
  if(s.byFormula)return s.guide
  if(s.lanternStart)return '找一群数量正好的小鱼。'
  if(s.kind==='lamp')return s.guide
  if(s.kind==='parcel'||s.repair)return s.guide
  if(s.fleet)return !w.trip.challenge||r.show||r.wrong>=0?'点一队鱼，让它们带上珍珠。':'数鱼和珍珠，选对的一队。'
  if(s.kind==='recipient')return s.box?'把得数送到意思对的贝壳。':'点合适的鱼，送回得数。'
  if(r.segment)return r.segment.guide
  if(s.recipes){
    const i=s.slots-r.left.length+w.pending.length
    if(i===s.slots)return '跟着小鱼，一起游。'
    if(s.signal)return r.kept.length?'保留填对的，再补一补。':i?'按顺序找下一处的标点。':s.guide
    if(s.retell)return i?'选四块，同一块只用一次。':s.guide
    if(s.paired){
      const j=r.taken.length+w.pending.length
      return r.kept.length?'留下量对的，再量'+(r.kept[0]!=null?'下绳。':'上绳。'):j?'取下绳的长度。':'两个格子各填一个数。'
    }
    if(s.exchange&&r.kept.length)return '两个数都留下，只换运算符号。'
    if(r.kept.length)return '对的已经留下，补好空格就行。'
    if(s.shop!=null)return i===1?'接着选运算符号。':i===2?'接着取另一个数。':'先选数。两个数各用一次。'
    if(s.kind==='formula')return i?i%2?'接着选运算符号。':'接着取一个数。':'先点数字，再点运算符号。'
    if(s.kind==='numeral'&&s.model?.tail&&r.expressions[0]?.[3]==='－')return '先补齐，再减去虚线里的空位。'
    if(s.kind==='numeral')return s.slots===1?'点数字，追上小鱼。':i?'再取个位上的数字。':'先点十位，再点个位。'
    return i?'再取一个，同一个可以再点。':s.guide
  }
  if(s.post)return r.taken.length?'取到'+s.post.gift+'了，谁来收呢？':'先游到送'+s.post.gift+'的伙伴那里。'
  if(s.echo)return r.taken.length?'还差一条，接着找。':'听读音，找两条鱼。顺序都可以。'
  if(s.kind==='path')return r.taken.length?'下一站在哪儿？':'照着信里的线索游。'
  if(s.nested)return '只找刚才选的那种鱼。'
  return ''
}

