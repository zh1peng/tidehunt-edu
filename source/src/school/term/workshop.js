import {lesson,stage} from '../cards.js'
import {number} from '../numbers.js'
import {writeMath,numberDive} from './assembly.js'

// All non-trivial divisible pairs of unequal one-digit quantities.
// Each supports all four operations. The last pair has two identical
// numerical answers, so a correct count alone cannot disambiguate it.
export const pairs=[[8,2],[6,2],[6,3],[8,4],[9,3],[4,2]]
export const shopGoals=[
  '两份合起来','相差多少','送出前有多少','收到前有多少',
  '从少的推多的','从多的推少的','相同几份共多少','平分后每份多少','按每份求份数',
  '收到后有多少','送出后有多少','每只都添上','每只都拿走'
]
export const shopSize=pairs.length*shopGoals.length*2
export const shopID=(pair,form,story)=>'workshop-'+((pair*shopGoals.length+form)*2+story)
const signs=['＋','－','×','÷']
const read=s=>s.replace(/(\d+)(?=颗|只)/g,(_,n)=>+n===2?'两':number(+n))
const rules=[
 '要把两份合起来。两份的颗数都要算。',
 '一颗对一颗，排成两行。再数多出来的珍珠。',
 '送走之前，留下的和送走的都在。',
 '原来的珍珠里，没有新收到的那一份。',
 '知道少的那份有几颗。求多的那份，还要加上相差的颗数。',
 '知道多的那份有几颗。求少的那份，要去掉多出来的。',
 '每只装得一样多。看看这样的珍珠有几份。',
 '每只分得一样多。算一算，每只贝壳里有几颗？',
 '每只装几颗已经知道了。要看这些珍珠能装满几只。',
 '把原来的和收到的放在一起。',
 '从原来的颗数里，去掉送出的。',
 '只看一只贝壳，原来的和添上的都要算。',
 '只看一只贝壳，拿走的已经不在了。'
]
const check=[
 '合起来，把两份都点亮。','只点亮多出来的那一段。',
 '原来还有后来送走的，找全两段。','原来没有新收到的，只点原来那一段。',
 '多的那份要算上相差的，点亮两段。','只看少的那份，别算多出来的。',
 '要找所有珍珠，每一串都要亮。','找一只里有几颗，点亮任意一串珍珠。',
 '求的是几只，点亮贝壳，不要点珠串。','收到以后，两段都在。','送出以后，只点留下的那一段。',
 '看一只贝壳，添上以后，两段都在。','看一只贝壳，只点留下的那一段。'
]
export const shopVoice=[
 ...rules,...check,
 '这回用的，还是这两个数。看看问的是什么。',
 '选一个数，再点符号，最后点另一个数。',
 '两种数量都要用。想一想它们是什么关系。',
 '这道题，要把两个数都用上。',
 '想一想，谁多谁少？用哪个数减哪个数？',
 '要分的是全部的珍珠。先写总数。',
 '看看答案表示哪一部分。点亮它，再点送出。',
 '点珠串选珍珠，点贝壳选贝壳。选好点送出。',
 '点亮这道题求的那一部分。再点一次可以取消。',
 '先点亮你想送的，再点送出。',
 '数目一样，表示的东西可不同。',
 '要找珍珠。再点贝壳，关掉它。','要找贝壳。再点珠串，关掉它。','只看一只就够了。',
 '你找到的数量对了。再看图里哪一部分才是要找的。',
 '都选好了吗？点送出。','点一下亮着的这处，取消选择。',
 '这样加也能算对。试试两个数各用一次。','题里的两个数，各用一次。'
]
const formOp=['＋','－','＋','－','＋','－','×','÷','÷','＋','－','＋','－']
export const signFor=concept=>formOp[concept]
const question=(index,a,b,alt)=>{
  const f=alt?'小红鱼':'蓝鱼',p=alt?'蓝鱼':'小红鱼'
  const stock=f+'有'+a+'颗珍珠。'
  const double=alt?[p+'有'+b+'颗珍珠。',f+'有'+a+'颗。']:[stock,p+'有'+b+'颗。']
  const how=f+'有几颗？',both='一共有几颗？',earlier='原来有几颗？'
  const later='现在有几颗？',each='每只贝壳里有几颗？'
  const now='现在有'+a+'颗。'
  const before='原来有'+a+'颗珍珠。'
  const box='每只贝壳原有'+a+'颗珍珠。'
  const supply='有'+a+'颗珍珠。'
  const q=(lines,ask,words)=>({lines,ask,words,subject:f,other:p})
  switch(index){
   case 0:return q(double,both,[f,p])
   case 1:return q(double,alt?p+'还差几颗就和'+f+'一样多？':f+'比'+p+'多几颗？',[f,p])
   case 2:return q(alt?['送出了'+b+'颗珍珠。','还剩'+a+'颗。']:[supply.replace('有','还剩'),'刚送走了'+b+'颗。'],earlier,['还剩','送走'])
   case 3:return q(alt?['收到了'+b+'颗珍珠。',now]:['现在有'+a+'颗珍珠。','刚收到了'+b+'颗。'],earlier,['原有','收到'])
   case 4:return q(alt?[p+'有'+a+'颗珍珠。',f+'比它多'+b+'颗。']:[p+'有'+a+'颗珍珠，比'+f+'少'+b+'颗。'],how,['同样多','多出'])
   case 5:return q(alt?[p+'有'+a+'颗珍珠。',f+'比它少'+b+'颗。']:[p+'有'+a+'颗珍珠，比'+f+'多'+b+'颗。'],how,['同样多','多出'])
   case 6:return q(alt?['一只贝壳装'+a+'颗珍珠。','有'+b+'只这样的贝壳。']:['有'+b+'只贝壳。','每只装'+a+'颗珍珠。'],both)
   case 7:return q(alt?['有'+b+'只贝壳。','把'+a+'颗珍珠平均放进去。']:[supply,'平均放进'+b+'只贝壳里。'],each)
   case 8:return q(alt?['每只贝壳装'+b+'颗珍珠。','要装完'+a+'颗。']:[supply,'每只贝壳装'+b+'颗。'],'要用几只贝壳？')
   case 9:return q(alt?['刚收到了'+b+'颗珍珠。','原来有'+a+'颗。']:[before,'又收到了'+b+'颗。'],later,['原有','收到'])
   case 10:return q(alt?['刚送走了'+b+'颗珍珠。','原来有'+a+'颗。']:[before,'送出了'+b+'颗。'],later,['还剩','送走'])
   case 11:return q(alt?['每只贝壳都添了'+b+'颗珍珠。','原来每只装了'+a+'颗。']:[box,'每只又添了'+b+'颗。'],each,['原有','添上'])
   case 12:return q(alt?['从每只贝壳里拿走了'+b+'颗珍珠。','原来每只装了'+a+'颗。']:[box,'从每只里拿走'+b+'颗。'],each,['还剩','拿走'])
  }
}


// The colour and the shape of every selectable part are consistent
// across all orders. A drawing can contain another region of exactly
// the right size. Match the highlighted set, never just the sum.
export function diagram(a,b,k,story){
  const model=[],correct=[]
  const add=(row,kind,count,name,col=0)=>{
    const id=model.length
    model.push({row,kind,count,name,col,...(kind==='clam'?{art:'shell'}:{}),
      label:(row+1)+'排·'+(col===1?'右段':col===-1?'左段':kind==='clam'?'贝壳':'珍珠')})
    return id
  }
  let rows
  if(k===0||k===1){
    rows=2
    const A=story.other==='蓝鱼'?1:0
    const same=add(A,'pearl',b,story.subject,-1)
    const difference=add(A,'pearl',a-b,story.subject,1)
    const other=add(1-A,'pearl',b,story.other)
    correct.push(k===0?[same,difference,other]:[difference])
  }else if(k>=6&&k<=8){
    rows=k===8?a/b:b
    const size=k===6?a:k===7?a/b:b
    const shells=[],strands=[]
    for(let i=0;i<rows;i++){
      shells.push(add(i,'clam',1,''))
      strands.push(add(i,'pearl',size,''))
    }
    if(k===7)correct.push(...strands.map(x=>[x]))
    else correct.push(k===6?strands:shells)
  }else{
    rows=2
    const remove=formOp[k]==='－'
    const [n,m]=story.words
    const j=Number(story.subject==='小红鱼')
    const x=add(j,'pearl',remove?a-b:a,n)
    const y=add(1-j,'pearl',b,m)
    correct.push(remove?[x]:[x,y])
  }
  return {picks:model,regions:correct,rows,total:a,groups:k>=6&&k<=8,parts:k<2}
}
export function workshop(g){
  const i=g.variant,v=Math.floor(i/2),alt=i%2,k=v%shopGoals.length,h=Math.floor(v/shopGoals.length)
  const [a,b]=pairs[h],op=formOp[k],unit=k===8?'只':'颗'
  const value=op==='＋'?a+b:op==='－'?a-b:op==='×'?a*b:a/b
  const story=question(k,a,b,alt)
  const {lines,ask}=story
  const conditions=lines.join(''),questionAudio=lines.map(read).concat(ask)
  const rule=rules[k],action=check[k]
  const reverseTip=op==='－'?'想一想，谁多谁少？用哪个数减哪个数？':'要分的是全部的珍珠。先写总数。'
  const commutative=op==='＋'||op==='×'
  const answers=[[a,op,b]]
  if(commutative)answers.push([b,op,a])
  const expr=answers[0].join(' ')
  const first=writeMath(g,ask,conditions,[a,b],signs,answers,{
    voice:[...questionAudio,...(g.hard?[]:['选一个数，再点符号，最后点另一个数。']),'题里的两个数，各用一次。'],
    help:rule,helpVoice:[rule],response:'数量关系',retry:rule,retryVoice:[rule],
    numericTip:'这道题，要把两个数都用上。',
    exchange:{op,reason:rule,compare:rule,other:[],reverseTip},shop:k,
    clueModel:{k,a,b,subject:story.subject,other:story.other}
  })
  const calc='算一算，取数字，拼出得数。'
  const tip=(op==='×'||op==='÷')?'先想想乘法口诀。':'想一想，再算一次。'
  const second=numberDive('拼好得数',expr+' ＝ ？',value,'',{
    response:'计算',voice:[calc],retry:tip,help:tip,helpVoice:[tip],useExpression:0
  })
  const {picks,...board}=diagram(a,b,k,story)
  const send=picks.length
  const help=board.groups?'点珠串选珍珠，点贝壳选贝壳。选好点送出。':'看看答案表示哪一部分。点亮它，再点送出。'
  const seek=k===4||k===5?'点亮'+story.subject+'的 '+value+' 颗':'点亮算出的 '+value
  const third=stage('proof',seek,conditions+ask,action,[...picks,{kind:'seal',label:'送出'}],
    [...board.regions[0],send],{
      response:'解释结果',board:{...board,send},answer:value,unitAfter:unit,
      voice:[...questionAudio,help],guide:'点亮图里的答案，再点送出。',
      helpVoice:[action],retry:rule,retryVoice:[rule],reuse:true,order:true
    })
  // The swim is over. Read a declarative answer with the correct
  // measure word. Never replay the prompt on a successful delivery.
  const answerLine=k===8?'要用'+value+'只贝壳。':
    k===7||k===11||k===12?'每只贝壳里有'+value+'颗珍珠。':
    k===4||k===5?story.subject+'有'+value+'颗珍珠。':
    k===1?'两条鱼相差'+value+'颗珍珠。':
    (k===2||k===3?'原来有':k===9||k===10?'现在有':'一共有')+value+'颗珍珠。'
  const eq=expr+' ＝ '+value+' '+unit
  const summary=k===6?b+' 只，每只 '+a+' 颗':
    k===7?b+' 只，每只 '+value+' 颗':
    k===8?value+' 只，每只 '+b+' 颗':
    (['一共','相差','原来','原来',story.subject,story.subject,'','','','现在','现在','每只','每只'][k])+' '+value+' 颗'
  return lesson(g,shopGoals[k],eq,[first,second,third],{
    concept:k,instance:h,context:alt,values:[a,b],reviewValue:value,explain:summary,why:rule,shop:true,
    brief:conditions+' '+ask,parentAnswer:eq+'。'+summary+'。'+rule,
    successVoice:[read(answerLine)]
  })
}


// The spoken explanations stay complete. The one-line direction on
// the smallest phone must not cover the controls while it is read.
const onScreen=[
 '把两份合起来。','对齐，看看多出来多少。','送走的放回去。','去掉刚收到的。','知道少的，求多的。','知道多的，求少的。',
 '每只一样多，求全部。','平分后，一只里有几颗？','每只装满，能装几只？','原来的和收到的合起来。','去掉送走的。','只看一只，添上了。','只看一只，拿走了。'
]
const highlight=[
 '点亮两份的所有珍珠。','只点亮多的那一段。','留下和送走的都算。','只点原来那一段。','同样多和多出的都算。','不要点多出来的。',
 '点亮每一串。','只点亮一串。','只点贝壳，不点珠串。','把两段都点亮。','只点留下的。','把两段都点亮。','只点留下的。'
]
const smallDirections=new Map([
 ...rules.map((x,i)=>[x,onScreen[i]]),...check.map((x,i)=>[x,highlight[i]]),
 ['要找珍珠。再点贝壳，关掉它。','要珍珠，再点贝壳关灯。'],
 ['要找贝壳。再点珠串，关掉它。','要贝壳，再点珠串关灯。'],
 ['先想好得数，再从左往右点。','想好再从左往右点。'],
 ['这样加也能算对。试试两个数各用一次。','加得对！再各用一次。'],
 ['你找到的数量对了。再看图里哪一部分才是要找的。','数量对了，再看哪一段。'],
 ['先点亮你想送的，再点送出。','点亮答案，再点送出。'],
 ['这道题，要把两个数都用上。','两个数都要用上。'],
 ['想一想，谁多谁少？用哪个数减哪个数？','想想谁多，谁少。'],
 ['要分的是全部的珍珠。先写总数。','先放珍珠的总数。'],
 ['跟着小鱼游，等它到位。','等小鱼游过去。'],
 ['两个数都留下，只换运算符号。','留下两个数，只换符号。'],
 ['点一下亮着的这处，取消选择。','点亮着的这处，取消。'],
 ['点亮答案。点亮的地方能取消。','点亮答案，再点可取消。'],
 ['这一步要选运算符号。','这一步选符号。']
])
export function shopCaption(line){
  return smallDirections.get(line)||line
}

