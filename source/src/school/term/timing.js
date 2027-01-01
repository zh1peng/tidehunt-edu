import {lesson} from '../cards.js'
import {stations} from '../language.js'
import {assemble} from './assembly.js'
import {sortBack,verbs,retelling,names} from './theatre.js'

// Each trio performs exactly once. These scripts are independent of the
// prop-delivery dialogues. An answer is not a copy of the order in which
// actions are first named. The independent tests read the Chinese again.
const prompts=[
 [ // Before and after
  ['灯旗鼓','点灯以后，旗子举了起来。举旗是在鼓响以前。'],
  ['鼓灯旗','鼓声最早。举旗以前，灯就已经亮了。'],
  ['旗鼓灯','敲鼓以前要先举旗。鼓响以后才能点灯。'],
  ['灯鼓旗','敲鼓在举旗以前。灯亮以后，第一下鼓声才响。'],
  ['旗灯鼓','鼓声最后响起。举旗以后，舞台上的灯亮了。'],
  ['鼓旗灯','点灯在举旗以后。举旗又在敲鼓以后。'],
  ['铃球旗','举旗以前，球已经拍过了。拍球以前先摇铃。'],
  ['旗铃球','拍球最晚。旗子举起来以后，伙伴才摇铃。'],
  ['球旗铃','举旗以后才摇铃。拍球在举旗以前。'],
  ['球铃旗','铃响以前，大家看到球跳了起来。铃响以后才举旗。'],
  ['铃旗球','摇铃以后还有两个节目。拍球以前要先举旗。'],
  ['旗球铃','举旗以后，球跳了起来。球落下以后，铃才响。']
 ],[ // The waiting actor follows the signal, not the word “等”.
  ['鼓旗灯','鼓声一响就举旗。要等旗子举起来，灯才亮。'],
  ['灯鼓旗','灯最早亮。举旗的伙伴要等鼓声响了才上场。'],
  ['鼓灯旗','灯要等鼓声响了才亮。看到灯亮了，伙伴才举旗。'],
  ['旗灯鼓','灯一亮就敲鼓。要等旗子举起来，灯才亮。'],
  ['灯旗鼓','鼓声一响，整场演出就结束了。等灯亮了才举旗。'],
  ['旗鼓灯','点灯要等鼓响。敲鼓的伙伴要等旗子举起来才上场。'],
  ['球铃旗','等球跳起来才能摇铃。铃声响过才举旗。'],
  ['旗球铃','举旗的伙伴最先上场。铃声要等球落下才响。'],
  ['旗铃球','铃声要等旗子举起来才响。听见铃声，就开始拍球。'],
  ['铃旗球','旗子一举起来就拍球。举旗的伙伴要等铃声响了才上场。'],
  ['铃球旗','最后一个才举旗。要等铃声响了才能拍球。'],
  ['球旗铃','摇铃要等旗子举起来。等球落下，才能举旗。']
 ],[ // A fixed middle or a less direct clue about the two endpoints.
  ['灯鼓旗','灯最早点亮。敲鼓的伙伴第二个上场。'],
  ['鼓旗灯','鼓声比灯光早。举旗的伙伴是第二位。'],
  ['鼓灯旗','点灯排在中间。敲鼓比举旗早。'],
  ['旗鼓灯','敲鼓排在中间。点灯的伙伴比举旗的伙伴晚。'],
  ['灯旗鼓','敲鼓在最后。举旗的伙伴在三位中排第二。'],
  ['旗灯鼓','敲鼓比点灯晚。点灯是第二个节目。'],
  ['旗球铃','举旗的伙伴先上台。拍球的伙伴排在中间。'],
  ['铃球旗','铃声比举旗早。球在第二个节目里跳起来。'],
  ['旗铃球','摇铃的伙伴是第二个。举旗比拍球早。'],
  ['球旗铃','举旗的伙伴排在中间。铃声比拍球晚。'],
  ['球铃旗','举旗在最后。摇铃的伙伴在三位中排第二。'],
  ['铃旗球','拍球比举旗晚。举旗的伙伴在第二位。']
 ]
]

const places=['谁第一个上场？','谁第二个上场？','谁最后上场？']
const begin='每条鱼上场就表演一次。能按顺序点鱼，也能先选第几位。'
const explain=[
 '举旗以前，就是比举旗早。举旗以后，就是比举旗晚。',
 '谁要等？等到什么，才能上场？',
 '先找你最确定的一位。再看另外两位，谁更早？'
]
const retry=[
 '再看以前和以后。哪些事已经发生了？',
 '先找到信号。谁听到或看到它，才能上场？',
 '想想谁在中间，谁在两头。'
]
const castKeys=[
 '013','231','302','120','312','203','023','321','132','031','012','213',
 '310','301','132','021','120','230','103','210','013','231','203','312',
 '123','320','102','031','210','301','302','230','021','032','103','201'
]
export const timingCount=prompts.flat().length
const titles=['以前和以后','等到……才……','中间和两头']
const roles=['辨别早晚','谁在等谁','推断顺序']
export function timing(g){
  const v=g.variant,concept=Math.floor(v/12),context=Math.floor(v/6)%2
  const [program,clue]=prompts[concept][v%12]
  const props=context?['铃','球','旗']:['灯','旗','鼓']
  const order=[...program],cast=[...castKeys[v]].map(i=>names[i])
  const role=Object.fromEntries(props.map((prop,i)=>[prop,cast[i]]))
  const who=Object.fromEntries(props.map(p=>[role[p],p]))
  const scene=order.map(p=>role[p]+verbs[p])
  const actors=g.mix(names.filter(n=>cast.includes(n))).map(label=>({label,art:stations[label]}))
  const [a,b,c]=order.map(p=>verbs[p])
  // Retain the tested relation even when support is on. Each scaffold
  // makes one fact explicit. It may begin at the end of the performance.
  const simpler=[
    [
      a+'以后，才'+b+'。'+b+'以后，再'+c+'。',
      a+'最先。'+c+'以前先'+b+'。',
      b+'以前先'+a+'。'+b+'以后再'+c+'。',
      b+'以后才'+c+'。在'+b+'以前先'+a+'。',
      '最后'+c+'。'+a+'以后，再'+b+'。',
      c+'在'+b+'以后。要先'+a+'。',
      c+'以前先'+b+'。'+b+'以前先'+a+'。',
      a+'以后还有两位。'+c+'以前要先'+b+'。',
      a+'以后才'+b+'。'+c+'以前先'+b+'。'
    ][[8,1,2,3,4,5,6,4,3,2,7,0][v%12]],
    [
      '先'+a+'，再'+b+'。等到'+b+'以后，才能'+c+'。',
      a+'最先。'+c+'要等'+b+'以后才开始。',
      b+'要等'+a+'以后才开始。最后'+c+'。',
      b+'以后再'+c+'。等到'+a+'以后，才能'+b+'。',
      '最后'+c+'。等'+a+'以后，才能'+b+'。',
      c+'要等'+b+'以后才能开始。先'+a+'。'
    ][v%6],
    [
      '先'+a+'。'+b+'排在中间，最后'+c+'。',
      '先'+a+'，最后'+c+'。'+b+'排在中间。',
      b+'在中间。先'+a+'，最后'+c+'。',
      b+'在中间，'+c+'在最后。先'+a+'。',
      '最后'+c+'。先'+a+'，'+b+'排在中间。',
      c+'在最后。'+b+'在中间。先'+a+'。'
    ][v%6]
  ]
  const text=g.hard?clue:simpler[concept]
  const intro=explain[concept],hint=g.hard?retry[concept]:intro
  const lines=scene.map(x=>x+'。')
  const stage=assemble('cast','谁先上场',text,intro,actors,[order.map(p=>role[p])],{
    response:roles[concept],cast:true,ordering:true,restore:true,
    voice:[text,begin],helpVoice:[intro],retry:hint,retryVoice:[hint],
    orderSlots:[0,1,2],questions:places,
    castLines:lines,retelling,keptTips:sortBack,extraSpeech:[retelling,...sortBack,...places]
  })
  const solution=scene.join('，')+'。'
  return lesson(g,'谁先上场',solution,[stage],{
    concept,context,instance:v,conceptName:titles[concept],
    reviewValue:names.indexOf(role[order[0]])*16+names.indexOf(role[order[1]])*4+names.indexOf(role[order[2]]),
    timeTerms:concept===0?['以前','以后'].filter(w=>text.includes(w)):undefined,
    compareAgain:[clue,program,order.map(p=>role[p]).join('')],
    theatre:{role,who,props,order,pack:props,scene,cast},
    brief:'每条鱼上场就表演一次。'+cast.map(n=>n+'负责'+verbs[who[n]]).join('，')+'。'+text+' 请按出场顺序排一排。',
    parentAnswer:solution+'  '+intro,explain:solution,successVoice:lines
  })
}

