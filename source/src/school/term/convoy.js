import {lesson,stage} from '../cards.js'
import {number,chant} from '../numbers.js'
import {numberDive,writeMath} from './assembly.js'

// Some orders share a factor or a total. Others have four distinct
// quantities, including the same small values in different operations.
// The two assignments swap colours, so even the question, the full set of
// tokens and their operator choices together do not identify the answer.
const routes=[
  [[3,8],[4,6]],[[3,6],[2,9]],[[2,6],[3,4]],
  [[4,6],[4,8]],[[6,7],[6,9]],[[7,8],[7,9]],
  [[9,6],[9,7]],[[8,6],[8,9]],[[7,6],[7,8]],
  [[6,8],[6,9]],[[8,7],[8,9]],[[9,7],[9,8]],
  [[3,7],[3,9]],[[4,7],[4,9]],[[5,6],[5,8]],
  [[6,4],[6,7]],[[7,4],[7,9]],[[8,3],[8,6]],
  [[9,4],[9,6]],[[6,5],[6,8]],[[7,3],[7,5]],
  [[8,4],[8,7]],[[9,5],[9,8]],[[5,7],[5,9]],
  [[6,8],[9,7]],[[8,6],[7,9]],[[6,9],[7,8]],
  [[9,6],[8,7]],[[6,7],[8,9]],[[7,6],[9,8]],
  [[9,7],[8,6]],[[7,9],[6,8]],[[6,9],[8,7]],
  [[9,6],[7,8]],[[7,6],[8,9]],[[6,7],[9,8]],
  // In the last four routes the displayed pairs (2,6) and (2,8)
  // or (3,6) and (2,8) can express multiplication OR division.
  [[2,3],[2,4]],[[3,2],[2,4]],[[2,6],[2,8]],[[3,6],[2,8]]
]
export const convoyCount=routes.length*12
const products=[12,14,15,16,18,20,21,24,25,27,28,30,32,35,36,40,42,45,48,49,54,56,63,64,72,81]
function numberTray(g,rows){
  // Draw only from printed operands. The former "all factors + products"
  // tray exposed both unseen answers to a simple ranking strategy.
  const inputs=[...new Set(rows.flatMap(row=>row.answers[0].filter(Number.isInteger)))]
  const exclude=new Set(inputs)
  for(const a of inputs)for(const b of inputs)if(a!==b){
    exclude.add(a*b)
    if(!(a%b))exclude.add(a/b)
  }
  const small=g.mix([2,3,4,5,6,7,8,9].filter(n=>!exclude.has(n)))
  const large=g.mix(products.filter(n=>!exclude.has(n)))
  const extra=g.mix([small[0],large[0]].filter(Boolean))
  return [...inputs,...extra,...large.slice(1)].slice(0,5).sort((a,b)=>a-b)
}
const count=n=>n===2?'两':number(n)
const teams=['蓝队','红队'],species=['tang','anthias']
const rules=[
 '知道几份和每份数，求总数。',
 '知道总数和份数，求每份数。',
 '知道总数和每份数，求份数。'
]
const classify=[
 '这是全队运的珍珠总数。',
 '算的是每条鱼运几颗珍珠。',
 '算的是要多少条鱼来运。'
]
const order='先选数，再选运算符号，最后选另一个数。'
const repeat='看清问题，按要求给小鱼装珍珠。'
const retry='鱼的条数和每条的颗数调换了。'
const swapped='鱼的条数，和每条鱼运的颗数，调换了。'
const grouping='先看有几条鱼，再看每条运几颗。'
const reverseTip='要分的是珍珠。先放珍珠的总数。'
const ask=[
 ['蓝队一共运几颗珍珠？','红队一共运几颗珍珠？'],
 ['蓝队每条鱼运几颗？','红队每条鱼运几颗？'],
 ['蓝队一共要几条鱼？','红队一共要几条鱼？']
]
const otherFirst=['你算的是红队，题目问的是蓝队。','你算的是蓝队，题目问的是红队。']
const wrongRow=['题目问蓝队，看看蓝队的两个数。','题目问红队，看看红队的两个数。']
// For one pair of factors, the two division problems have exactly the
// same formula. The 3-D fish and the pearl harnesses must be different.
function entry(pair,side,form,invert){
  const [a,b]=pair,n=a*b
  const team=teams[side]
  const groups=form===2?b:a,each=form===2?a:b
  const first=[groups+' 条鱼',count(groups)+'条鱼']
  const total=['共 '+n+' 颗',count(n)+'颗珍珠']
  const per=['每条 '+each+' 颗','每条运'+count(each)+'颗']
  const countFish='有'+first[1]+'。'
  let fields,script
  if(form===0){
    fields=[first[0],per[0]]
    script=[countFish,per[1]+'。']
  }else if(form===1){
    fields=[first[0]+'平分',n+' 颗']
    script=['有'+first[1]+'。','把'+total[1]+'平均分给它们。']
  }else{
    fields=[total[0],per[0]]
    script=['要运'+total[1]+'。',per[1]+'。']
  }
  // Keep the attachment of 平分 to both numbers clear in both orders.
  if(invert){
    if(form===1){
      fields=[total[0],first[0]+'平分']
      script=['要运'+total[1]+'。','平均分给'+first[1]+'。']
    }else{fields.reverse();script.reverse()}
  }
  const condition=fields.join(form===1&&!invert?' ':'，')+'。'
  return {name:team,side,groups,each,total:n,fields,condition,
    facts:team+'　'+condition,script:[team+'。',...script],
    numbers:[a,b,n],result:form===0?n:b,
    answers:form===0?[[a,'×',b],[b,'×',a]]:[[n,'÷',a]]}
}
const sample=(row,swap=false)=>{
  const count=swap?row.each:row.groups,batch=swap?row.groups:row.each
  return {label:count+' 条鱼，每条 '+batch+' 颗',count,batch,
    key:species[row.side],...(swap?{why:retry,recap:swapped}:{})}
}

export function convoy(g,v){
  const ix=Math.floor(v/12),flip=Math.floor(v/6)%2,target=Math.floor(v/3)%2
  // The last four routes pair 2 & 8 (or 2 & 6, 3 & 6). Preserve the
  // *presented order* across a change of meaning. For a division by
  // load the total is the first field, so invert in the other direction.
  const form=v%3,route=routes[ix],paired=ix>=36&&(ix<38?form!==0:form===0)
  const inverted=paired?!!(ix%2) !== (form===2):!!((ix+form)%2)
  const both=route.map((pair,i)=>entry(pair,i^flip,form,inverted))
  const rows=(paired?!!(ix%2):((ix+form)%3===1))?both.slice().reverse():both
  const goal=both.find(x=>x.side===target),other=both.find(x=>x.side!==target)
  const {groups,each,result,answers}=goal
  const factors=goal.numbers.slice(0,2)
  const model={groups,size:each}
  const unit=form===2?'条':'颗'
  const op=form===0?'×':'÷'
  const expr=answers[0].join(' ')
  const title=ask[form][target],rule=rules[form],explanation=classify[form]
  const phrases=g.hard?rows:[goal]
  const tray=numberTray(g,phrases)
  const choices=g.hard?tray:[answers[0][0],answers[0][2],g.item(tray.filter(n=>!answers[0].includes(n)))]
  const cue=phrases.map(row=>row.facts).join(' ')
  const exchange={op,reason:rule,compare:otherFirst[target],other:g.hard?other.answers:[],reverseTip}
  const first=writeMath(g,title,cue,choices,g.hard?['＋','－','×','÷']:['×','÷'],answers,{
    help:rule,helpVoice:[wrongRow[target],rule],
    retry:rule,retryVoice:[wrongRow[target],rule],numericTip:wrongRow[target],
    voice:[...phrases.flatMap(row=>row.script),title,...(!g.hard?[order]:[])],
    exchange,model,response:'数量关系',teams:phrases,chosen:target,
    extraSpeech:[rule,reverseTip]
  })
  const second=numberDive('算一算，取数字',expr+' ＝ ？',result,g.hard?'':unit,{
    voice:['算一算，取数字，拼出得数。'],response:'乘除计算',model,factors,useExpression:0,
    help:'先想对应的乘法口诀。',helpVoice:['先想想乘法口诀。'],
    retry:'再用乘法口诀验一验。'})
  const pick=sample(goal)
  const show=goal.script.slice(1)
  const prompt=g.hard&&form?goal.name+'　算出的 '+result+' 表示什么？':goal.name+'怎么运？'
  const third=stage('fleet',prompt,goal.condition,grouping,
    g.mix([pick,sample(goal,true)]),[pick.label],{
      response:'按题意编队',fleet:goal,voice:[g.hard&&form?'刚才算出来的数，表示什么？':repeat,...goal.script],helpVoice:[explanation,grouping],
      retry,retryVoice:[swapped,...show],answer:result,unitAfter:unit})
  const explanationLine=goal.groups+' 条鱼，每条 '+goal.each+' 颗，共 '+goal.total+' 颗'
  return lesson(g,['求总数','求每份数','求份数'][form],expr+' ＝ '+result+' '+unit,[first,second,third],{
    concept:form,instance:ix,context:target,variantType:'convoy',fact:factors,
    compareOperands:paired,
    convoy:goal,meaning:explanationLine,why:rule,reviewValue:result,
    parentAnswer:goal.name+'　'+expr+' ＝ '+result+' '+unit+'。'+explanationLine+'。',
    brief:cue+' '+title+' 请再说一说要几条鱼，每条运几颗。',
    successVoice:[chant(...factors)+'。',explanation]
  })
}

