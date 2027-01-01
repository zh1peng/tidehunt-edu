import {lesson,stage,range} from '../cards.js'
import {number,spoken,chant} from '../numbers.js'
import {convoy,convoyCount} from './convoy.js'
import {numberDive,writeMath} from './assembly.js'

const howMany=n=>n===2?'两':number(n)
const odd=(v,block)=>Math.floor(v/block)%2
const proof=(x,y)=>chant(x,y)+'。'
export const table=[
  [7,8],[9,6],[8,9],[6,7],[9,7],[8,6],[7,9],[8,7],[6,9],[9,8],[7,6],[6,8],
  [5,8],[7,4],[5,9],[8,3],[4,9],[7,5],[8,4],[4,7],[9,5],[3,8],[9,4],[5,7]
]
// A pure list of digits should never tell the player whether to multiply
// or divide. Close the symmetric table under exchanging the factors, then
// pair a multiplication problem with two division stories that have exactly
// the same three number tiles. The two-digit clue can be useful or not.
const storyFacts=[...table,[3,6],[6,3],[8,5],[4,8]]
function relatedFactor(a,b,delta){
  const list=storyFacts.filter(([n])=>n===a).map(([,value])=>value)
  return list[(list.indexOf(b)+delta+list.length)%list.length]
}
const moreFacts=[...table,[7,7],[8,8],[9,9],[6,6],[4,8],[3,9],[7,3],[8,2]]
const xSign='×',dSign='÷'
const actionOrder='先选数，再选运算符号，最后选另一个数。'
const countInstruction='点数字，拼出得数。'
function calculation(expr,product,unit,talk,extra={}){
  return numberDive('算一算，取数字',expr+' ＝ ？',product,unit,{
    voice:talk||[spoken(expr+'＝？')],help:'先想对应的乘法口诀。',helpVoice:['先想想乘法口诀。'],
    retry:'再用乘法口诀验一验。',...extra
  })
}
// Three unknown roles, two concrete contexts. Excluding identical factors
// lets a transfer trial distinguish 7 groups from 7 objects per group.
export function situation(g){
  if(g.variant>=storyFacts.length*6)return convoy(g,g.variant-storyFacts.length*6)
  const v=g.variant,family=Math.floor(v/6),form=v%3,box=odd(v,3)===1
  const [a,b]=storyFacts[family],n=a*b
  const together=form===0,per=form===1,k=per?a:b
  const spare=g.hard?(together?a*relatedFactor(a,b,1):relatedFactor(k,per?b:a,-1)):
    [3,4,5,6,7,8,9].filter(x=>x!==a&&x!==b)[(family+form)%5]
  const result=together?n:per?b:a,unit=together||per?(box?'颗':'条'):(box?'只':'群')
  const x=together?b:n,y=together?a:k
  const symbol=together?xSign:dSign
  const expr=x+' '+symbol+' '+y
  const answers=together?[[b,xSign,a],[a,xSign,b]]:[[n,dSign,k]]
  const extra=box?'旁边还有 '+spare+' 颗石子。':'另有 '+spare+' 条红鱼。'
  const question=box?(together?'珍珠一共有几颗？':per?'每只贝壳里有几颗珍珠？':'能装满几只贝壳？'):
    (together?'蓝鱼一共有几条？':per?'每群蓝鱼有几条？':'蓝鱼能分成几群？')
  const facts=box?(together?`${a} 只贝壳，每只 ${b} 颗珍珠。`:`${n} 颗珍珠，${per?'平均装进 '+a+' 只贝壳':'每只贝壳装 '+b+' 颗'}。`):
    (together?`${a} 群蓝鱼，每群 ${b} 条。`:`${n} 条蓝鱼，${per?'平均分成 '+a+' 群':'每群 '+b+' 条'}。`)
  const noise=box?'旁边还有'+howMany(spare)+'颗石子。':'另有'+howMany(spare)+'条红鱼。'
  const statements=box?(together?['有'+howMany(a)+'只贝壳。','每只贝壳里，有'+howMany(b)+'颗珍珠。']:
      ['有'+number(n)+'颗珍珠。',per?'平均装进'+howMany(a)+'只贝壳。':'每只贝壳装'+howMany(b)+'颗。']):
    (together?['有'+howMany(a)+'群蓝鱼。','每群有'+howMany(b)+'条鱼。']:
      ['有'+number(n)+'条蓝鱼。',per?'平均分成'+howMany(a)+'群。':'每群'+howMany(b)+'条。'])
  const noiseFirst=(v+family)%2===1
  const story=g.hard?(noiseFirst?extra+facts:facts+extra):facts
  const storyVoice=g.hard?(noiseFirst?[noise,...statements]:[...statements,noise]):statements
  const relation=together?'知道几份和每份数，求总数。':per?'知道总数和份数，求每份数。':'知道总数和每份数，求份数。'
  const eye=box?'只算珍珠，不算石子。':'只算蓝鱼，不算红鱼。'
  const first=writeMath(g,question,story,[x,y,spare],['＋','－',xSign,dSign],answers,{
    voice:[...storyVoice,question,actionOrder],help:relation,retry:relation,helpVoice:[relation],
    retryVoice:[...(g.hard?[eye]:[]),'再想想求的是什么。'],numericTip:g.hard?eye:'先找题目里用到的两个数。',
    context:{a,b,n,form,spare,box},model:{groups:a,size:b},response:'数量关系'
  })
  const second=calculation(expr,result,g.hard?'':unit,['算一算，取数字，拼出得数。'],{useExpression:0,factors:[a,b],response:'乘除计算',model:{groups:a,size:b}})
  const steps=[first,second]
  const meanings=box?['一共 '+result+' 颗','每只 '+result+' 颗',result+' 只贝壳']:
    ['一共 '+result+' 条','每群 '+result+' 条','分成 '+result+' 群']
  const explain=(box?['算出的是全部珍珠的颗数。','算出的是每只贝壳里有几颗珍珠。','算出的是装满了几只贝壳。']:
    ['算出的是所有蓝鱼的条数。','算出的是每群有几条蓝鱼。','算出的是一共分成几群。'])[form]
  if(g.hard){
    const actions=g.mix(meanings.map((label,i)=>({label,role:i,...(box?{art:'shell'}:{key:'tang',count:1})})))
    steps.push(stage('recipient','想一想，'+result+' 表示什么？',facts,explain,actions,[meanings[form]],{
      response:'解释结果',voice:['刚才算出来的数，表示什么？',...statements],helpVoice:[explain],retry:relation,
      retryVoice:['再听一遍。',question],model:{groups:a,size:b},box,answer:result,unitAfter:unit}))
  }
  return lesson(g,['求总数','求每份数','求份数'][form],expr+' ＝ '+result+' '+unit,steps,{
    concept:form,instance:family,context:+box,successVoice:[proof(a,b),explain],fact:[a,b],why:relation,meaning:meanings[form]
  })
}
export function irregular(g){
  const v=g.variant,a=3+(v%6),b=5+(Math.floor(v/6)+v*2)%5
  const c=2+((a+Math.floor(v/6))%(b-3)),lack=b-c
  const total=a*b+c,diagram=Array(a).fill(b).concat(c)
  const answers=[]
  for(const [m,y,sign,k] of [[b,a,'＋',c],[b,a+1,'－',lack]]){
    answers.push([m,'×',y,sign,k])
    if(m!==y)answers.push([y,'×',m,sign,k])
  }
  const extra=[a,b,c,a+1,lack]
  // Include at least four number tiles even when some factors coincide.
  for(let n=2;new Set(extra).size<4;n++)if(!extra.includes(n))extra.push(n)
  const cue=g.hard?'一共几条？最后一群少一些。':a+' 群各 '+b+' 条，另有 '+c+' 条。'
  const model={groups:a,size:b,tail:c}
  const first=writeMath(g,'按图中整群列式，先写乘法',cue,extra,['×','＋','－'],answers,{
    response:'乘加或乘减',model,visual:true,
    voice:['看鱼群，算一算一共有几条。','先写乘法，再加或减。'],
    help:'数好整群，再加上最后一小群。',helpVoice:['先数整群，再加上零头。'],
    retry:'先乘，再加上零头或减去空位。',numericTip:'整群有几群？最后一群少几条？',
    retryVoice:['加的是零头。减的是补上的数量。']
  })
  const direct=answers[0].join(' '),other=answers.find(x=>x[3]==='－').join(' ')
  const last=calculation(direct,total,'条',['用你刚才的算式，求一共多少条。',countInstruction],{
    visual:true,useExpression:0,model,help:'从乘积往后加，或往前减。',retry:'把几整群算好，再加或减。',
    helpVoice:['先算乘法，再加或减。'],response:'乘加乘减计算'
  })
  return lesson(g,'零头与空位',direct+' ＝ '+total,[first,last],{
    concept:0,instance:v,diagram,proof:[direct,other],answer:total,successVoice:['加上零头，或者补齐再减。两种方法一样多。'],
    why:'补上的 '+lack+' 条，最后要减掉。'
  })
}
export function gap(g){
  const v=g.variant,form=v%3,[a,b]=moreFacts[Math.floor(v/3)],n=a*b
  const expr=[a+' × □ ＝ '+n,n+' ÷ □ ＝ '+b,'□ ÷ '+a+' ＝ '+b][form]
  const solution=[a+' × '+b+' ＝ '+n,n+' ÷ '+a+' ＝ '+b,n+' ÷ '+a+' ＝ '+b][form]
  const ans=[b,a,n][form]
  const tip=['用积除以另一个乘数。','被除数除以商。','把除数和商相乘。'][form]
  const ask=['找出另一个乘数','找出除数','找出被除数'][form]
  const unit=numberDive(ask,expr,ans,'',{
    response:['找乘数','找除数','找被除数'][form],
    voice:[spoken(expr.replace('□','几'))+'？'],
    retry:'把取到的数放回方框验一验。',help:tip,helpVoice:[tip],model:{groups:a,size:b}
  })
  return lesson(g,ask,solution,[unit],{concept:form,instance:Math.floor(v/3),fact:[a,b],successVoice:[proof(a,b)]})
}
// Each side is [operand, operation, operand, optional signed offset].
export const pairs=[
  [[7,'×',8],[9,'×',6]],[[72,'÷',8],[72,'÷',9]],[[7,'×',7],[8,'×',6,1]],
  [[8,'×',8],[7,'×',9]],[[54,'÷',9],[54,'÷',6]],[[6,'×',9,2],[7,'×',8]],
  [[6,'×',8],[7,'×',7]],[[63,'÷',7],[56,'÷',7]],[[8,'×',7,-2],[6,'×',9]],
  [[9,'×',6],[8,'×',7]],[[42,'÷',6],[56,'÷',8]],[[7,'×',6,-3],[6,'×',7,-2]],
  [[6,'×',7],[8,'×',5,2]],[[64,'÷',8],[81,'÷',9]],[[8,'×',9,-5],[7,'×',9,4]],
  [[9,'×',4],[5,'×',7]],[[32,'÷',4],[48,'÷',8]],[[9,'×',8,-3],[8,'×',8,4]],
  [[9,'×',8],[8,'×',9]],[[45,'÷',5],[72,'÷',8]],[[6,'×',6,6],[7,'×',6]],
  [[7,'×',7],[9,'×',6]],[[36,'÷',6],[49,'÷',7]],[[9,'×',7,3],[8,'×',8,3]],
  [[9,'×',4],[6,'×',6]],[[56,'÷',7],[72,'÷',9]],[[7,'×',8,3],[9,'×',7,-4]],
  [[8,'×',3],[6,'×',4]],[[54,'÷',9],[42,'÷',7]],[[9,'×',8,-1],[7,'×',9,7]],
  [[5,'×',9],[6,'×',8]],[[48,'÷',6],[56,'÷',8]],[[6,'×',8,-2],[7,'×',6,4]],
  [[7,'×',5],[9,'×',4]],[[27,'÷',3],[56,'÷',8]],[[9,'×',4,2],[6,'×',7,-5]],
  [[6,'×',9],[8,'×',6]],[[63,'÷',9],[42,'÷',6]],[[5,'×',8,-3],[9,'×',4,1]],
  [[7,'×',9],[8,'×',8]],[[45,'÷',9],[35,'÷',7]],[[7,'×',8,-3],[6,'×',9,-2]],
  [[4,'×',8],[9,'×',3]],[[36,'÷',4],[48,'÷',6]],[[7,'×',7,5],[8,'×',7,-2]],
  [[8,'×',9],[9,'×',7]],[[35,'÷',5],[48,'÷',6]],[[4,'×',8,5],[7,'×',6,-4]]
]
export const arithmeticSizes={construct:storyFacts.length*6+convoyCount,pieces:30,missing:moreFacts.length*3,balance:pairs.length}
export function balance(g){
  const v=g.variant,[l,r]=pairs[v]
  const val=([a,op,b,k=0])=>(op==='×'?a*b:a/b)+k
  const expr=([a,op,b,k=0])=>a+op+b+(k?(k>0?'＋':'－')+Math.abs(k):'')
  const x=val(l),y=val(r),left=expr(l),right=expr(r)
  const symbol=x===y?'＝':x>y?'＞':'＜',side=(Math.floor(v/6)+v)%2===1
  const cue=g.mix(['＜','＝','＞'])
  const a=stage('gate','选一个符号，比大小',left+' ○ '+right,'先分别算出两边的得数。',cue,[symbol],{
    response:'比大小',voice:['左边是。',spoken(left)+'。','右边是。',spoken(right)+'。','比较两边，填上符号。'],helpVoice:['先算左边，再算右边。'],
    retry:'大口朝着大数，尖角朝着小数。'
  })
  const b=calculation(side?right:left,side?y:x,'',[side?'右边的得数是多少？':'左边的得数是多少？'],{
    response:'口算',help:'先算乘法或除法。',helpVoice:['先算乘法或除法。']
  })
  return lesson(g,'计算与比较',x+' '+symbol+' '+y,[a,b],{
    concept:v%3,instance:v,variantType:x===y,terms:[l,r],why:left+' '+symbol+' '+right,
    successVoice:[x===y?'两边正好一样大。':x>y?'左边大，右边小。':'左边小，右边大。']
  })
}

