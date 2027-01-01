import {postGoals} from './note.js'
import {shopGoals} from './workshop.js'
import {endCard,endSizes} from './catalogue.js'
import {env} from '../cards.js'
import {isEnd,endSubject,termKeys} from './description.js'

// One row per narrowly defined concept. No free text, dates, scores,
// names, elapsed time, microphone data or records of each individual tap.
const tags={
  note:postGoals,workshop:shopGoals,
  construct:['求总数','求每份数','求份数'],choice:['不同的两份相加','相同的几份相乘'],
  split:['分队后再均分','分队后再装贝壳'],neighbours:['乘法表横行','乘法表竖列'],
  within:['在一类里再分'],units:['同一长度的两个单位','长短估计','同单位计算'],
  pieces:['整群和零头'],missing:['找乘数','找除数','找被除数'],
  balance:['乘积比较','商的比较','先乘再加减'],
  broken:['非零刻度量长度','反推右端','反推左端','凑足一米'],atlas:['换参照辨方向'],
  pilot:['南北同向','南北反向','东西同向','东西反向'],
  turnabout:['两次乘法求总数','加法换乘法','两次除法求袋数','减法换除法','乘法换加法','除法换减法'],
  lanterns:['每条鱼负责两盏','每条鱼负责三盏','比较总数 · 每鱼两盏','比较总数 · 每鱼三盏'],
  spans:['向右补齐两根绳','向左补齐两根绳','比长短再量 · 向右','比长短再量 · 向左'],
  shoaldata:['读表求差','按类别求和','读表补差'],
  register:['左右结构查字','上部查字','全包围查字','下部查字'],
  signal:['问话和说明','发问和惊叹','称呼后的停顿','三处标点'],
  timing:['以前和以后','等到……才……','中间和两头'],
  theatre:['我、你和它','东西到了谁手里','从线索猜道具'],
  post:['我和你','我和另一位伙伴','你和另一位伙伴','多个人物的动作'],
  passage:['先后次序','推断因果','外形与指代','词义和证据']
}
const cache=new Map()
export function family(skill){
  if(!isEnd(skill))return []
  if(!cache.has(skill)){
    cache.set(skill,Array.from({length:endSizes[skill]},(_,v)=>{
      const c=endCard(env(skill,v,true,0))
      const label=c.mail?['辨人物','改时间','换地点','换物品'][c.concept]+' · '+(c.mail.calendar==='start'?'准备':'见面'):c.convoy?'运珠 · '+tags.construct[c.concept]:skill==='recover'?'听词辨字 · '+c.word:tags[skill]?.[c.concept]||(skill==='soundcase'?'同音字 '+c.steps[0].ask.split(' ').at(-1):c.focus)
      // The same number family or the same pair of sentences in reversed
      // order is a contrast example, never evidence of a new transfer.
      const sample=skill==='within'?c.values.slice(0,2).join('.'):c.annotated?[...c.annotated].map(row=>row.text).sort().join(''):
        c.fact?[...c.fact].sort((a,b)=>a-b).join('.'):(c.skill==='choice'?[...c.values].sort((a,b)=>a-b).join('.'):c.instance)
      // Retain the type of answer, not the individual gestures of the child.
      // This makes successive questions differ even when their text differs
      // but the final digit or second operation would be identical.
      const last=c.steps.at(-1)
      const result=c.reviewValue??last.answer??last.required.map(i=>last.picks[i].label).join('|')
      const totals=skill==='within'?c.values[0]:undefined
      const trail=skill==='split'?c.values[0]/c.values[1]+'÷'+c.values[2]:null
      const glyphs=skill==='soundcase'?last.required.map(i=>last.picks[i].label):undefined
      const roles=c.steps[0].legs?.map(leg=>leg.response)
      const clue=c.steps[0].legs?.find(leg=>leg.role==='who')
      const twoWays=clue?(clue.d%2?clue.start%3===1:Math.floor(clue.start/3)===1):undefined
      const postal=c.mail?[c.mail.from,c.mail.to,c.mail.date,c.mail.period,...c.mail.requested]:null
      return {id:c.id,postal,calendar:c.mail?.calendar,story:c.mail?.base,glyphs,timeTerms:c.timeTerms,roles,twoWays,compareOperands:c.compareOperands,orderRow:c.convoy?c.steps[0].teams.findIndex(t=>t.side===c.context):undefined,coreSet:c.convoy?c.steps[0].teams.every(t=>t.groups>=6&&t.each>=6):undefined,smallTeam:skill==='split'?c.values[1]<c.values[2]:undefined,v,skill,label,goal:c.goal,instance:c.instance,concept:c.concept,sample,context:c.context,result,totals,trail,variantType:c.variantType,compareAgain:c.compareAgain,
        factors:c.fact||(c.skill==='choice'?c.values:undefined),unit:c.entry==null?0:1+Math.floor(c.entry/24)}
    }))
  }
  return cache.get(skill)
}
export function details(key){
  if(typeof key!=='string'||!(/^[a-z]+-(0|[1-9]\d{0,2})$/).test(key))return null
  const [skill,v]=key.split('-')
  return family(skill)[+v]||null
}
export function goalOf(key){return details(key)?.goal}
export function labelOfGoal(goal){
  return family(goal?.split('-')[0]).find(x=>x.goal===goal)?.label||''
}

const labels=['第一空','第二空']
// Fixed exercise IDs and positions only. Store neither typed input nor
// guesses. One pending example per actual glyph, at most three for jìng
// and yán. A second mistake on a new glyph must not discard the first one.
function point(ref){
  if(!Array.isArray(ref)||ref.length!==2||!Number.isInteger(ref[1]))return null
  return details(ref[0])?.glyphs?.[ref[1]]
}
function targets(item,fields){
  const requested=labels.filter(tag=>fields?.includes(tag))
  return item.glyphs.flatMap((x,i)=>!requested.length||requested.includes(labels[i])?[[item.id,i]]:[])
}
function unique(refs){
  const used=new Set()
  return refs.filter(ref=>{
    const letter=point(ref)
    if(!letter||used.has(letter))return false
    used.add(letter);return true
  })
}
function restoreWords(clean,open,old,row){
  const item=details(open)
  if(!item?.glyphs)return
  // An invalid slot must not silently clear its letter while the other
  // half of the pair is well formed. Recover only from exercises which
  // exist in the local record with the appropriate result and goal.
  const restore=(raw,short)=>{
    const refs=[]
    for(const ref of Array.isArray(raw)?raw.slice(0,3):[]){
      if(!Array.isArray(ref)||goalOf(ref[0])!==item.goal)continue
      const id=ref[0],seen=clean.items[id]
      if(!seen||!(short?seen.retry+seen.guide:seen.own))continue
      if(point(ref))refs.push([id,ref[1]])
      else refs.push(...targets(details(id),short&&id===open?row.fields:null))
    }
    return refs
  }
  const refs=restore(old.words,!!row.anchor)
  // The position numbers in fields refer to the original missed sentence.
  // They must never be applied to a different, later sentence.
  const missing=!refs.some(x=>x[0]===open)
  const explicit=row.anchor&&row.fields.some(x=>labels.includes(x))
  const backup=missing||explicit?targets(item,row.anchor?row.fields:null):[]
  row.words=unique([...refs,...backup])
  if(row.anchor&&Array.isArray(old.firstChecks)){
    const held=unique(restore(old.firstChecks,false).filter(v=>!row.words.some(ref=>point(ref)===point(v))))
    if(held.length)row.firstChecks=held
  }
}
export const practiceWords=row=>row?.words?.map(point).filter(Boolean)||[]
function remaining(row,item){
  // Only remove characters that really occurred in a new sentence. The
  // planner also verifies this before it schedules a new attempt.
  const pending=row.words.filter(ref=>details(ref[0]).sample===item.sample||
    !item.glyphs.includes(point(ref)))
  // In a three-character group no two-gap sentence can check all
  // the letters at once. During the first pass, hold a valid reference
  // for each cleared letter, so the longer check can reach all of them.
  if(row.anchor){
    const checked=practiceWords(row).filter(x=>!pending.some(ref=>point(ref)===x))
    row.firstChecks=unique([...targets(item).filter(ref=>checked.includes(point(ref))),...(row.firstChecks||[])])
  }
  if(pending.length){row.words=pending;return pending[0][0]}
  if(row.anchor){
    row.words=row.firstChecks
    delete row.firstChecks
  }
  return ''
}

const feedbackLabels=new Set(['称呼和署名','称呼','署名','提取留言要点','约定时间','见面地点','携带物品','改约线索','写条时间','写条日期','写条时段','留言条格式','找错部分','第一空','第二空','取数','选运算','解释结果','被除数','数量关系','列式','单位','理解','数位','计算','乘除计算','进位加法','表内乘法',
  '乘加或乘减','乘加乘减计算','第一步列式','第二步列式','取一队的数量','第一步计算','第二步计算','同列规律','同行规律','按种类分','在一类里再分',
  '子类计数','长度单位','找乘数','找除数','找被除数','比大小','口算','读尺量长度','找右端','找左端','凑足一米','相对方向','按图辨方向','按题意编队','选错鱼队','沿格移动','调换参照物','比较反方向','比较同方向',
  '读图比较','按类别求和','读图补差','听词辨字','同音辨义','词中定音','句中定音','词语搭配','找部首','数余笔','数部首笔画','查检字表','理解词义',
  '看式找问题','换问计算','原式计算','换问列式',
  '确定鱼群大小','一鱼多灯的总数','一鱼一灯的总数','比较总用量','同任务比方案',
  '读两段长度','上下绳顺序','量下绳','量上绳','求长度差','向左量一段','向右量一段',
  '以前','以后','辨别早晚','谁在等谁','推断顺序','分清说听','分清收送','推断道具','出场先后','连词成句','按语气加标点','按句意寻路',
  '阅读先后','阅读判断','阅读推断','阅读词义','词义线索','选择单位'])
const keepLabels=fields=>Array.isArray(fields)?[...new Set(fields.filter(x=>feedbackLabels.has(x)))].slice(0,8):[]
const byRoute={
  atlas:['调换参照物','按图辨方向'],
  pilot:['调换参照物','按图辨方向','比较同方向','比较反方向'],
  construct:['选错鱼队','按题意编队','被除数','取数','选运算','乘除计算']
}
function routesToCheck(item,fields){
  return (byRoute[item.skill]||[]).filter(k=>fields?.includes(k)&&(
    item.skill==='atlas'||item.roles?.includes(k)||item.skill==='construct'&&
      (item.variantType==='convoy'||!['选错鱼队','按题意编队'].includes(k))))
}
const seed=x=>Number.isInteger(x)&&x>=0&&x<=0xffffffff?x:undefined
const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(999999,x):0
export function rebuildGoals(clean,raw){
  const rows=clean.goals={}
  // Read only goals with a matching, valid local exercise. An imported
  // string cannot become inline text or an action in the parent view.
  for(const [id,item] of Object.entries(clean.items)){
    const goal=goalOf(id)
    if(!goal)continue
    const row=rows[goal]??={own:0,retry:0,guide:0,when:0,checks:0}
    for(const s of ['own','retry','guide'])row[s]+=item[s]
    if(!row.latest||row.when<=item.when)Object.assign(row,{when:item.when,latest:id,last:item.last})
  }
  for(const [key,row] of Object.entries(rows)){
    const old=raw?.[key]||{}
    row.checks=Math.min(count(old.checks),row.own)
    row.delayed=Math.min(count(old.delayed),row.checks)
    row.hardOwn=Math.min(count(old.hardOwn),row.own)
    const anchor=old.anchor
    if(goalOf(anchor)===key&&clean.items[anchor]&&row.retry+row.guide){
      row.anchor=anchor;row.since=Math.min(row.when,count(old.since))
    }else if(row.last!=='own'){
      row.anchor=row.latest;row.since=row.when
    }
    if(!row.anchor&&goalOf(old.again)===key&&clean.items[old.again]?.own&&row.checks>row.delayed){
      row.again=old.again;row.after=Math.min(row.when,count(old.after))
    }
    if(row.anchor){
      const item=clean.items[row.anchor]
      row.originalHard=typeof old.originalHard==='boolean'?old.originalHard:item.challenge
      const layout=seed(old.originalSeed)??item.seed
      if(layout!=null)row.originalSeed=layout
    }
    const open=row.anchor||row.again
    row.strict=!!open&&(old.strict===true||old.strict==null&&clean.items[open]?.challenge===true)
    row.fields=keepLabels(old.fields)
    if(open&&row.fields.includes('选运算')){
      const flagged=details(old.pairFrom)
      const item=flagged?.compareOperands&&flagged.goal===key&&clean.items[flagged.id]
      if(item&&(item.retry||item.guide))row.pairFrom=flagged.id
    }
    if(row.anchor&&row.fields.includes('选错鱼队')){
      const other=details(old.teamFrom)
      const played=other?.variantType==='convoy'&&other.goal===key&&clean.items[other.id]
      if(played&&(played.retry||played.guide))row.teamFrom=other.id
    }
    if(open)restoreWords(clean,open,old,row)
  }
}
// Keep the question layout that actually gave trouble. Completing the same
// ID later, even at a different level, updates the per-ID totals separately.
export function recallRecord(d,id){
  const item=d.items[id]
  const row=d.goals?.[goalOf(id)]
  return row?.anchor===id?{...item,seed:row.originalSeed,challenge:row.originalHard}:item
}
export function noteTerm(d,id,result,fields,exact=false){
  const item=details(id)
  if(!item)return
  const row=d.goals[item.goal]??={own:0,retry:0,guide:0,checks:0,delayed:0,strict:false,hardOwn:0,fields:[]}
  const hard=!!d.items[id].challenge
  row[result]++
  if(result==='own'&&hard)row.hardOwn++
  row.last=result;row.when=d.total;row.latest=id
  if(result!=='own'){
    if(item.glyphs){
      const fresh=targets(item,fields)
      const waiting=row.again?row.words:row.firstChecks
      const open=row.anchor?row.words||[]:[]
      row.words=unique(row.anchor&&row.originalHard&&!hard?[...open,...fresh]:[...fresh,...open])
      const held=waiting?.filter(ref=>!row.words.some(x=>point(x)===point(ref)))
      if(held?.length)row.firstChecks=held
      else delete row.firstChecks
    }
    // A new miss following a successful check starts a new suggestion.
    // Preserve the count of past checks and delayed recall expectations,
    // but never report a previously solved step as another recent error.
    if(!row.anchor&&row.again&&!item.glyphs){
      delete row.pairFrom
      delete row.teamFrom
    }
    // Also retain errors from the recent, still-open task. One atlas
    // route can ask for both direct and reversed references. A correctly
    // answered direct step on its own does not discharge an inversion.
    const required=routesToCheck(item,[...(row.anchor?row.fields:[]),...keepLabels(fields)])
    const links=(item.skill==='theatre'||item.skill==='workshop'||item.postal)&&row.anchor?row.fields:[]
    const words=item.timeTerms?[...item.timeTerms,...(row.anchor?row.fields.filter(t=>t==='以前'||t==='以后'):[])]:[]
    const combined=keepLabels([...required,...keepLabels(fields),...links,...words])
    // A second slip on the same concept may involve a totally different
    // kind of number. Do not lose the specific one-digit misconception
    // when refreshing the example shown to the family.
    if(item.compareOperands&&fields?.includes('选运算')&&!(row.strict&&!hard))row.pairFrom=id
    // If an easier retry follows a flagged hard task, retain the hard
    // example, and restart the interval from this new point in practice.
    if(row.anchor&&row.originalHard&&!hard){
      if(item.skill==='theatre'||item.skill==='workshop'||item.postal||item.timeTerms)row.fields=combined
      if(item.skill==='atlas'&&required.length)row.fields=keepLabels([...required,...row.fields])
      row.since=d.total
      return
    }
    row.strict=row.strict||hard
    delete row.again;delete row.after
    // Keep the small-number example as the diagnostic reference.
    // A recent large-number mistake remains in the journal and the
    // associated feedback is exercised on the next full three-part card.
    if(item.variantType==='convoy'&&fields?.includes('选错鱼队'))row.teamFrom=id
    const origin=row.pairFrom||id
    const replay=d.items[origin]
    if(row.anchor!==origin||origin===id){
      row.originalHard=replay.challenge
      delete row.originalSeed
      if(replay.seed!=null)row.originalSeed=replay.seed
    }
    row.anchor=origin;row.since=d.total
    row.fields=combined
  }else if(!exact&&!(row.strict&&!hard)&&row.anchor&&d.total-row.since>firstGap&&transfer(row.anchor,item,row)){
    if(item.glyphs){
      const pending=remaining(row,item)
      if(pending){
        row.anchor=pending;row.since=d.total
        const rec=d.items[pending]
        row.originalHard=rec.challenge
        if(rec.seed==null)delete row.originalSeed
        else row.originalSeed=rec.seed
        row.fields=['同音辨义',...row.words.filter(ref=>ref[0]===pending).map(ref=>labels[ref[1]])]
        return
      }
    }
    // A correct exact replay, a new layout of the very same problem or an
    // immediate assisted retry never clears a flagged concept.
    row.checks++
    row.again=id;row.after=d.total;row.strict=hard
    delete row.teamFrom
    delete row.anchor
    delete row.since;delete row.originalHard;delete row.originalSeed
  }else if(!exact&&!(row.strict&&!hard)&&row.again&&d.total-row.after>longGap&&transfer(row.again,item,row)){
    if(item.glyphs){
      const pending=remaining(row,item)
      if(pending){row.again=pending;row.after=d.total;return}
    }
    delete row.words
    row.delayed++;row.strict=false
    delete row.pairFrom
    delete row.again;delete row.after
  }else if(row.anchor||row.again){
    // An immediate rehearsal is valuable practice, but it is another
    // exposure to the same concept, not time spent doing something else.
    // Restart from this exposure. Preserve the hard example and its notes.
    if(row.anchor)row.since=d.total
    else row.after=d.total
  }
}
export const firstGap=3,longGap=12
// For numeric answers, a transfer trial must require a new result too.
// Swapping the two fish or changing a story without doing new arithmetic
// is useful practice, but does not verify the specific mistake.
export function transfer(from,item,row){
  const old=details(from)
  if(!old||!item||item.goal!==old.goal||item.sample===old.sample)return false
  if(old.glyphs){
    const required=row?.words?.filter(ref=>ref[0]===from).map(point)||[]
    if(required.length)return required.every(x=>item.glyphs.includes(x))
    return old.glyphs.some(x=>item.glyphs.includes(x))
  }
  if(old.skill==='workshop'){
    const k=old.concept
    // After lighting the right number of the wrong things, keep two
    // tempting regions of the same size in the next independent check.
    // 4÷2, 9÷3 both have as many rows as pearls on each row.
    if((k===7||k===8)&&row?.fields?.includes('单位')&&![4,5].includes(item.instance))return false
    if([1,3,5,10,12].includes(k)&&row?.fields?.includes('找错部分')&&![2,3,5].includes(item.instance))return false
    // Only two unequal one-digit operand pairs give equal group size
    // and group count. Reversing the wording twice in that case would
    // force the original item. In the delayed check allow the other
    // wording as well, so the planner can prefer a never-seen item.
    const twoSquares=row?.again===from&&(k===7||k===8)&&row.fields.includes('单位')
    if(!twoSquares&&(row?.fields||[]).some(x=>x==='单位'||x==='找错部分')&&item.context===old.context)return false
  }
  if(old.postal){
    // Same source of difficulty, but the two actors, writing day and
    // changed detail cannot be solved by copying the previous order.
    if(!item.postal||[0,1,2].some(i=>old.postal[i]===item.postal[i]))return false
    if(old.concept&&old.postal[3+old.concept]===item.postal[3+old.concept])return false
    if(old.postal.slice(4).join()===item.postal.slice(4).join())return false
    if(row?.fields?.some(k=>k.startsWith('写条'))&&
       (old.calendar==='start')!==(item.calendar==='start'))return false
    if(row?.fields?.includes('写条日期')&&item.calendar==='same')return false
    const target=['写条时段','约定时间','见面地点','携带物品']
    if(target.some((k,j)=>row?.fields?.includes(k)&&old.postal[j+3]===item.postal[j+3]))return false
  }
  if(old.timeTerms){
    const words=[...old.timeTerms,...(row?.fields||[]).filter(s=>s==='以前'||s==='以后')]
    if(!words.every(s=>item.timeTerms?.includes(s)))return false
  }
  if(old.roles){
    // A correct direct leg alone cannot clear a flagged inversion.
    const skills=routesToCheck(old,row?.fields)
    if(skills.some(x=>!item.roles.includes(x)))return false
    // A reversal at one end of a row can be solved just by detecting
    // the axis. A valid retest must also make the sign necessary.
    if(old.skill==='pilot'&&skills.includes('调换参照物')&&!item.twoWays)return false
  }
  // A tied comparison is its own case. To verify it, use a new common
  // quantity instead of trying to change a zero difference. The extra
  // components keep both calculations in a two-step problem fresh.
  if(old.variantType!==item.variantType)return false
  const team=row?.anchor&&details(row.teamFrom)||old
  if(old.variantType==='convoy'&&row?.fields?.includes('选错鱼队')&&team.context===item.context)return false
  // A child who multiplied two one-digit quantities in a sharing
  // problem has not yet shown they can choose the operation when a
  // two-digit total is absent. Change the fact, retain the difficulty.
  const original=details(row?.pairFrom)
  if(row?.fields?.includes('选运算')&&(original||old.compareOperands)){
    if(!item.compareOperands)return false
    // Only two unequal pairs have a one-digit total (2×3, 2×4).
    // Compare successive checks, not all three against one another.
    if(row.anchor&&original&&!old.compareOperands&&original.sample===item.sample)return false
  }
  if(old.compareAgain?.some((value,i)=>value===item.compareAgain?.[i]))return false
  return typeof old.result!=='number'||old.result!==item.result
}
// The result page uses ephemeral annotations on this voyage only.
export function checkedLetters(before,row){
  if(row?.last!=='own'||!(row.anchor&&before?.anchor||row.again&&before?.again))return []
  const left=practiceWords(row)
  return left.length?practiceWords(before).filter(x=>!left.includes(x)):[]
}
export function stopStatus(before,row){
  if(!row)return ''
  if(checkedLetters(before,row).length)return 'partial'
  if(row.anchor)return 'pending'
  if(row.delayed>(before?.delayed||0))return 'delayed'
  if(row.checks>(before?.checks||0))return 'checked'
  return ''
}
export const needsReview=(d,row)=>!!row.anchor&&d.total-row.since>=firstGap
export function later(d,track='mix',dueOnly=true){
  return Object.entries(d.goals||{}).filter(([goal,r])=>r.again&&(!dueOnly||d.total-r.after>=longGap)&&
    (track==='mix'||endSubject(goal.split('-')[0])===track))
    .sort(([,a],[,b])=>a.after-b.after)
    .map(([goal,row])=>({goal,row,skill:goal.split('-')[0],label:labelOfGoal(goal)}))
}
export function needs(d,track='mix',dueOnly=false){
  return Object.entries(d.goals||{}).filter(([goal,r])=>r.anchor&&(!dueOnly||needsReview(d,r))&&
    (track==='mix'||endSubject(goal.split('-')[0])===track))
    .sort(([,a],[,b])=>a.since-b.since||b.guide-a.guide)
    .map(([goal,row])=>({goal,row,skill:goal.split('-')[0],label:labelOfGoal(goal)}))
}
export function summary(d,track='mix'){
  const rows=Object.fromEntries(termKeys(track).map(k=>[k,{own:0,retry:0,guide:0,checks:0,delayed:0,hardOwn:0,when:0,count:0,weak:[]}]))
  for(const [goal,r] of Object.entries(d.goals||{})){
    const row=rows[goal.split('-')[0]]
    if(!row)continue
    for(const key of ['own','retry','guide','checks','delayed','hardOwn'])row[key]+=r[key]||0
    row.count+=r.own+r.retry+r.guide
    if(r.anchor)row.weak.push({goal,...r,label:labelOfGoal(goal)})
    if(r.when>row.when){row.when=r.when;row.latest=r.latest;row.last=r.last}
  }
  return rows
}

