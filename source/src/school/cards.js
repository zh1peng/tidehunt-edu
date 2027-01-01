import {stepLight,undoLight,lightHint,lightRetry} from './term/proof.js'
import {feedbackFor,reachAssembly,optionsAfter,trimWrongPrefix,undo} from './term/response.js'
import {rnd} from '../catalog.js'
import {subjectOf,topicName} from './topics.js'

export const range=(n,from=0)=>Array.from({length:n},(_,i)=>from+i)
export function shuffle(list,rand){
  const a=[...list]
  for(let i=a.length-1;i>0;i--){
    const pick=Math.floor(rand()*(i+1))
    ;[a[i],a[pick]]=[a[pick],a[i]]
  }
  return a
}
export function env(skill,variant,hard,seed){
  const rand=rnd(seed),size=hard?3:2
  return {skill,variant,hard,seed,rand,size,
    mix:items=>shuffle(items,rand),
    take:(items,n=size)=>shuffle(items,rand).slice(0,n),
    item:items=>items[Math.floor(rand()*items.length)]
  }
}
export function lesson(g,focus,solution,steps,extra={}){
  return {skill:g.skill,variant:g.variant,id:g.skill+'-'+g.variant,track:subjectOf(g.skill),
    title:topicName(g.skill),focus,solution,steps,...extra}
}
export function stage(kind,ask,cue,help,options,goals,extra={}){
  const picks=options.map((s,i)=>typeof s==='object'?{...s,id:i}:{label:String(s),id:i})
  const required=goals.map(v=>typeof v==='number'?v:picks.findIndex(t=>t.label===v))
  if(!required.length||!required.every(i=>i>=0&&i<picks.length))throw Error('Unreachable stop at '+ask+' '+cue)
  return {kind,ask,cue,help,picks,required,...extra}
}
// Only single-answer stages use choose(). Multiple matching schools, ordered
// word paths, ruler endpoints and equal shares have explicit quotas instead.
export function choose(g,ask,cue,help,answer,others,extra={}){
  const key=s=>String(typeof s==='object'?s.label:s)
  const seen=new Set([key(answer)])
  const spare=others.filter(item=>{
    if(seen.has(key(item)))return false
    seen.add(key(item))
    return true
  })
  if(!spare.length)throw Error('Missing alternatives at '+ask+' '+cue)
  const picks=g.mix([answer,...g.take(spare,g.size-1)])
  return stage(extra.kind||'fish',ask,cue,help,picks,[key(answer)],extra)
}
export const single=(answer,choices)=>choices.map(n=>n!==answer?n:null).filter(n=>n!==null)

// A task commits to history only after its final stop. An incorrect course
// keeps all prior progress. Reading time never affects the outcome.
export class Run {
  constructor(card){
    this.card=card
    this.part=0
    this.actions=[]
    this.expressions=[];this.supported=new Set();this.trial=null
    this.misses=0
    this.helped=false
    this.done=false
    this.begin()
  }
  begin(){
    this.step=this.card.steps[this.part]
    this.trial=null
    this.left=this.step.required.slice()
    this.taken=[];this.kept=[];this.changes=null
    this.wrong=-1
    this.last=null
    this.show=false
    this.slips=0
  }
  get centimetres(){return this.step.cap?this.step.cap-this.left.length*this.step.baseCm:0}
  possible(){
    if(this.done||!this.left.length)return []
    if(this.step.recipes)return [...new Set(optionsAfter(this.step,this.taken).map(route=>route[this.taken.length]))]
    if(this.step.cap)return this.step.picks.filter(p=>p.cm+this.centimetres<=this.step.cap)
      .sort((a,b)=>b.cm-a.cm).map(p=>p.id)
    return this.step.order?[this.left[0]]:[...new Set(this.left)]
  }
  beacons(){
    const choices=this.possible()
    return this.step.cap||this.step.recipes||this.step.board?choices.slice(0,1):choices
  }
  outsideLeg(i){
    if(!this.step.pilot||!this.segment)return false
    const j=this.segment.start
    const distance=Math.abs(Math.floor(i/3)-Math.floor(j/3))+Math.abs(i%3-j%3)
    return distance!==1
  }
  get segment(){return this.step.legs?.[this.taken.length]}
  get guidance(){
    const s=this.step
    if(!this.left.length)return s.success||''
    if(this.segment)return this.segment.help
    if(s.board)return lightHint(this)
    if(s.cast)return s.castLines[this.taken.length]
    if(s.recipes)return this.taken.length?'接着取「'+s.picks[this.left[0]].label+'」。':s.help
    if(s.cap)return this.centimetres?'还差 '+(s.cap-this.centimetres)+' 厘米，接着选。':s.help
    if(s.kind==='ripple')return (s.from+s.jump*this.taken.length)+' ＋ '+s.jump+' ＝ '+s.picks[this.left[0]].label+'，游过去。'
    if(!this.taken.length)return s.help
    const next=s.picks[this.left[0]].label
    switch(s.kind){
      case 'path':return s.echo?'接着找「'+next+'」。':'接着去找'+next+'。'
      case 'word':return '下一个字是「'+next+'」。'
      case 'spell':return '再找韵母 '+next+'。'
      case 'digits':return '个位上是 '+next+'。'
      case 'compass':return '从小旗这里，向'+next+'游。'
      case 'ruler':return '再碰刻度 '+next+'。'
      case 'metre':return s.help
      case 'root':return '再找一个带「'+s.rad+'」的字。'
      case 'shell':return s.groups?'去找空贝壳。':'每只要一样多，看看还差哪只。'
      case 'school':return s.sampleCount?'再找每群有 '+s.sampleCount+' 条的鱼。':s.help
      case 'sort':return '再找一条和样图一样的鱼。'
      default:return s.help
    }
  }
  get guideVoice(){
    const s=this.step,first=!this.taken.length
    if(this.segment)return this.segment.helpVoice
    if(s.board&&this.left.length)return [lightHint(this)]
    if(s.cast&&this.left.length)return [...s.helpVoice,s.castLines[this.taken.length]]
    if(s.secondVoice&&this.taken[0]===s.recipes?.[1]?.[0])return s.secondVoice
    if(s.echo&&!first)return [s.picks[this.left[0]].label+'。']
    if(first&&s.helpVoice?.length)return s.helpVoice
    if(s.kind==='compass')return ['向'+s.picks[this.left[0]].label+'。']
    if(s.kind==='spell'&&!first)return ['再找韵母。',...s.helpVoice.slice(1)]
    if(s.kind==='digits'&&!first)return ['再找个位。']
    if(s.kind==='path'&&!first)return ['看看下一站在哪里。']
    if(s.helpVoice?.length)return s.helpVoice
    return ['跟着发光的圈。']
  }
  retryVoice(i){
    const s=this.step
    if(this.outsideLeg(i))return ['只找紧挨着的一站。']
    if(this.segment)return this.segment.retryVoice
    if(s.board)return lightRetry(this)
    if(s.cast&&this.trial)return [feedbackFor(s,this.trial).text]
    if(s.mail&&this.trial)return [feedbackFor(s,this.trial).text]
    if(s.paired&&this.trial&&feedbackFor(s,this.trial).flipped)return [s.flip]
    if(s.echo&&this.taken.length)return s.nextVoice
    if(s.picks[i]?.recap)return [s.picks[i].recap]
    if((s.exchange||s.distinguish)&&this.trial){
      const event=feedbackFor(s,this.trial)
      if(event.changedQuestion||event.teamSize)return [event.text]
    }
    if(s.kind==='formula'&&s.model?.tail&&this.trial&&feedbackFor(s,this.trial).matchTotal){
      return ['总数对了。看看图里，一整群有几条？']
    }
    if(s.meanings&&this.trial){
      const slot=this.trial.findIndex((x,j)=>x!==s.required[j])
      if(slot>=0&&s.sameSound.includes(s.picks[this.trial[slot]].label)){
        return [slot?'想想第二句。':'想想第一句。',s.meanings[slot],s.voice[slot+1]]
      }
    }
    if(s.observe&&s.picks[i]?.key===s.sample&&s.picks[i].heading!==s.topic)return [s.observe]
    if(s.retryVoice)return s.retryVoice
    if(s.recipes)return s.helpVoice
    if(s.kind==='glyph')return ['@'+s.picks[i].reading,'这次要找。',...s.voice.slice(-1)]
    if(s.kind==='tone'&&!s.phonetic)return ['听听这两个音。','@'+s.picks[i].label,...s.voice.slice(-1)]
    if(s.kind==='word')return this.taken.length&&this.taken.at(-1)===this.left[0]?['这个字还要再碰一次。',...s.voice.slice(-1)]:['再听听这个词。',...s.voice.slice(-1)]
    if(s.flow&&s.kind!=='digits')return s.helpVoice
    if(s.kind==='ripple')return this.taken.length?s.nextVoice:[s.voice.at(-1)]
    if(s.kind==='quota')return ['想一想，这么多群，合起来有几条？']
    if(s.kind==='digits')return [this.taken.length?'再找个位。':'注意十位和个位。']
    if(s.kind==='spell')return [this.taken.length?'再找韵母。':'先找声母。',...s.voice.slice(-1)]
    if(s.reverse&&this.taken.length)return ['再听一遍。',...s.nextVoice]
    if(s.kind==='path'||s.kind==='compass')return ['再听一遍。',...s.voice]
    return ['没关系，再找一找。']
  }
  feedback(i){
    const s=this.step,p=s.picks[i],n=this.taken.length
    if(this.outsideLeg(i))return '横着或竖着，只走一格。'
    if(this.segment)return this.segment.retry
    if(p.why)return p.why
    switch(s.kind){
      case 'ripple':return '从 '+(s.from+s.jump*n)+' 开始，再加 '+s.jump+'。'
      case 'path':return s.inference&&s.retry?s.retry:n?'看看接下来去哪里。':'看看先去哪里。'
      case 'word':return n&&this.taken.at(-1)===this.left[0]?'这个字还要再碰一次。':n?'再听词语，找后面的字。':'再听词语，先找开头的字。'
      case 'digits':return n?'再找个位上的数字。':'先找十位上的数字。'
      case 'spell':return n?'再找韵母，看看音节的后半段。':'先找声母，看看音节的开头。'
      case 'tone':return s.phonetic?'结合词语的意思，再读一读。':'听听声调的高低。'
      case 'metre':return this.centimetres+' ＋ '+p.cm+' 超过了 100，换短一点的。'
      case 'compass':return s.reverse&&n?'往回游，方向要反过来。':'先找北，再看下一步。'
      case 'school':return '这群有 '+p.count+' 条，再数一数。'
      case 'ruler':return s.repair?s.retry:s.draw?'看看要连的两个数。':'从小旗开始，向右数格子。'
      case 'gate':return s.retry|| (s.flow?s.help:s.tape?'看两端，中间有几个大格？':s.units?'看看每组，再算一算。':'慢慢想，再试一次。')
      default:return s.retry||'再看一看，慢慢试。'
    }
  }
  incorrect(label){
    this.misses++;this.slips++
    this.supported.add(label||this.segment?.response||this.step.response||'理解')
  }
  undo(){return this.step.board?undoLight(this):undo(this)}
  hint(){
    if(this.step.recipes)trimWrongPrefix(this)
    this.supported.add(this.segment?.response||this.step.response||'理解')
    this.helped=true
    this.show=true
    return this.possible()
  }
  count(i){return this.taken.filter(x=>x===i).length}
  usable(i){
    if((this.step.cast||this.step.mail)&&(this.taken.includes(i)||this.kept.includes(i)))return false
    return !this.done&&!!this.step.picks[i]&&(!this.taken.includes(i)||this.left.includes(i)||!!this.step.reuse)
  }
  reach(i){
    if(!this.usable(i))return null
    const s=this.step
    if(s.board)return stepLight(this,i)
    if(s.recipes)return reachAssembly(this,i)
    if(!this.possible().includes(i)){
      this.wrong=i
      this.incorrect(this.outsideLeg(i)?'沿格移动':undefined)
      if(this.slips>=(this.card.term?3:2))this.hint()
      return {ok:false,detail:this.feedback(i)}
    }
    if(s.cap)this.left.splice(0,s.picks[i].cm/s.baseCm)
    else this.left.splice(this.left.indexOf(i),1)
    this.actions.push(i)
    this.taken.push(i)
    this.last=i
    this.wrong=-1
    this.slips=0
    const complete=this.left.length===0
    if(s.legs&&!complete)this.show=false
    if(complete&&this.part+1===this.card.steps.length)this.done=true
    return {ok:true,complete,done:this.done,detail:complete?s.success:s.picks[i].note}
  }
  next(){
    if(this.done||this.left.length)return false
    this.part++
    this.begin()
    return true
  }
  get outcome(){return !this.done?null:this.helped?'guide':this.misses?'retry':'own'}
}
