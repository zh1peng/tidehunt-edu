import {lesson,stage} from '../cards.js'
import {number,spoken} from '../numbers.js'
import {writeMath,numberDive} from './assembly.js'

// Two questions about one unchanged situation. Begin with a naked equation,
// deliver it to the problem that it models, then respond to a different
// question from the same crew. Every story has three different results.
export const manifests=[
  [8,7,5],[7,8,6],[9,6,4],[6,9,7],[8,9,6],[9,7,5],
  [7,6,3],[6,8,5],[7,9,4],[9,8,4],[8,6,3],[6,7,4]
]
const turns=[[0,1],[2,0],[1,2],[0,2],[2,1],[1,0]]
const counter=n=>n===2?'两':number(n)
const explain='这道算式，能解决哪个问题？'
const change='条件没变，换个问题试一试。'
const prompts=['先看算式里的两个数，各指什么。','题目这次问什么？先找要用的两个数。','看看刚才的算式，再算一次。']
const signs={
  '×':'两个数选对了。每艘的盏数都一样，想想有几个这样的数。',
  '＋':'两个数选对了。这次要把一艘船上的两种灯合起来。',
  '÷':'两个数选对了。每袋装的颗数相同，想想能装满几袋。',
  '－':'两个数选对了。求相差多少，想想多出来的那一部分。'
}
export const reverseTip='两个数都要用。想想先写哪个，再看看符号。'
export const signTips=[...Object.values(signs),reverseTip]
const solve=['算一算，取数字，拼出得数。']
export const relayCount=manifests.length*turns.length*2

function relation(label,unit,x,op,y,help){
  const commutes=op==='＋'||op==='×'
  const recipes=[[x,op,y]]
  if(commutes)recipes.push([y,op,x])
  const value=op==='×'?x*y:op==='÷'?x/y:op==='＋'?x+y:x-y
  return {label,ask:label+'？',unit,x,op,y,value,help,recipes,expression:[x,op,y].join(' ')}
}
const oral={
  蓝灯共几盏:'一共有几盏蓝灯？',金灯共几盏:'一共有几盏金灯？',每船共几盏:'每艘船上一共有几盏灯？',
  白珠装几袋:'这些白珠能装几袋？',金珠装几袋:'这些金珠能装几袋？',相差几颗:'两种珍珠的数量相差多少？'
}
function crew(n,a,b){
  return {text:n+' 艘船，每艘有蓝灯 '+a+' 盏、金灯 '+b+' 盏。',
    voice:['有'+counter(n)+'艘船。','每艘船有蓝灯'+counter(a)+'盏，金灯'+counter(b)+'盏。'],
    values:[n,a,b],
    options:[
      relation('蓝灯共几盏','盏',a,'×',n,'蓝灯每船有几盏？再想想一共有几艘船。'),
      relation('金灯共几盏','盏',b,'×',n,'金灯每船有几盏？再想想一共有几艘船。'),
      relation('每船共几盏','盏',a,'＋',b,'一艘船上，两种灯的数量要相加。')
    ]}
}
function bags(n,a,b){
  const u=a*n,v=b*n
  return {text:'白珠 '+u+' 颗，金珠 '+v+' 颗。分开装，每袋 '+n+' 颗。',
    voice:['有'+number(u)+'颗白色珍珠，还有'+number(v)+'颗金色珍珠。','两种珍珠分开装，每袋装'+counter(n)+'颗。'],
    values:[u,v,n],options:[
      relation('白珠装几袋','袋',u,'÷',n,'白珠总数，除以每袋的颗数。'),
      relation('金珠装几袋','袋',v,'÷',n,'金珠总数，除以每袋的颗数。'),
      relation('相差几颗','颗',Math.max(u,v),'－',Math.min(u,v),'看两种珍珠相差多少。用大的数减去小的数。')
    ]}
}
export function turnabout(g){
  const group=Math.floor(g.variant/turns.length),bag=group%2===1
  const i=Math.floor(group/2),[n,more,less]=manifests[i]
  // Neither colour always wins. Keep the order of the non-commutative
  // comparison correct even when the larger quantity is mentioned last.
  const invert=[1,2,4,7,8,11].includes(i)
  const [a,b]=invert?[less,more]:[more,less]
  const {text,voice,values,options}=bag?bags(n,a,b):crew(n,a,b)
  if(!bag)for(const [j,q] of options.entries())if((j+i)%2)q.expression=[q.y,q.op,q.x].join(' ')
  const [first,second]=turns[g.variant%turns.length]
  const old=options[first],next=options[second]
  const cues=g.mix(options.map((o,type)=>{
    const why=type===2?(bag?'求相差几颗，要比较两种珍珠的总数。':'每船多少，只看一艘船。'):
      bag?(first===2?'装几袋要用到每袋的颗数。式子里有它吗？':'先分清是哪一种珍珠，再看每袋装几颗。'):
      first===2?'求一种灯的总数，要用到船的艘数。':'每艘船上，哪种灯的数量用在了算式里？'
    return {type,label:o.label,...(bag?{art:'shell'}:{}),why,recap:why}
  }))
  const guide='点这道算式能解决的问题。'
  const ask=stage(bag?'recipient':'lamp',old.expression+' 能求什么？',text,old.help,cues,[old.label],{
    voice:[...voice,spoken(old.expression)+'。',explain],byFormula:true,box:bag,guide,response:'看式找问题',
    retryVoice:[prompts[0]],helpVoice:[old.help]
  })
  const calculate=(x,at)=>numberDive(x.ask,x.expression+' ＝ ？',x.value,x.unit,{
    response:at?'换问计算':'原式计算',help:prompts[2],helpVoice:[prompts[2]],retry:prompts[2],
    voice:[oral[x.label],...solve],...(at?{useExpression:2}:{})
  })
  const symbol=g.hard?['＋','－','×','÷']:bag?['－','÷']:['＋','×']
  const compare=bag?
    second===2?'现在比两种珍珠的总数。还用得上每袋几颗吗？':
      '先分清白珠和金珠。现在问哪一种？每袋的颗数变了吗？':
    second===2?'这次只问一艘船。要合起来的是哪两种灯？':
      '这次问哪种灯？每艘有几盏？一共几艘船？'
  const changeTask=writeMath(g,next.ask,text,values,symbol,next.recipes,{
    exchange:{other:options.filter(o=>o!==next).flatMap(o=>o.recipes),op:next.op,compare,reason:signs[next.op],reverseTip},
    response:'换问列式',voice:[change,...voice,oral[next.label]],help:next.help,helpVoice:[next.help],
    retry:prompts[1],retryVoice:[prompts[1]],numericTip:'还是刚才的条件。这次要用哪两个数？'
  })
  const wording=q=>q.label.replace('几',String(q.value))
  const result=wording(old)+'，'+wording(next)+'。'
  const solution=[old,next].map(q=>q.expression+' ＝ '+q.value+'（'+q.unit+'）').join('　')
  return lesson(g,'换个问题',solution,[ask,calculate(old,0),changeTask,calculate(next,1)],{
    concept:second===2?4+Number(bag):(bag?2:0)+(first===2?1:0),instance:group,context:second,
    compareAgain:[old.value],
    first,second,values,options,bag,explain:result,answer:next.value,
    brief:text+'　'+old.expression+' 能解决什么问题？再算一算，'+next.ask,
    parentAnswer:[old,next].map(q=>q.ask+' '+q.expression+' ＝ '+q.value+'（'+q.unit+'）').join('　'),
    why:next.help,successVoice:[next.help]
  })
}

