import {lesson,stage,range} from '../cards.js'
import {chant,number} from '../numbers.js'
import {assemble,numberDive,writeMath} from './assembly.js'
import {table} from './arithmetic.js'

const counter=n=>n===2?'两':number(n)
const signs=['＋','－','×','÷']
const calculate=['算一算，取数字，拼出得数。']
const traceEquation=(g,ask,cue,values,op,answer,opts)=>{
  const [a,b,c]=values,reverse=op==='＋'||op==='×'
  const main=[a,op,b]
  const equations=[main,...(reverse?[[b,op,a]]:[])]
  const stage=writeMath(g,ask,cue,g.hard&&c?[a,b,c]:[a,b],signs,equations,opts)
  const base=main.join(' ')
  const count=numberDive('算一算，取数字',base+' ＝ ？',answer,opts.unit,{
    response:opts.calc,voice:calculate,help:opts.calcHelp,retry:opts.calcHelp,helpVoice:[opts.calcHelp],useExpression:0})
  return {parts:[stage,count],base}
}

// Compare two additive sets with an array of equal-size sets. Holding
// the nouns and the numerals constant makes keyword matching unreliable.
export function choice(g){
  const v=g.variant,row=Math.floor(v/4),form=v%4
  const [a,b]=table[row],add=form%2===0,shell=form>=2
  // Pick a rank first, then the distractor. Drawing uniformly by value
  // would put it below both 7–9 factors on almost every hard exercise.
  const values=range(8,2).filter(n=>n!==a&&n!==b)
  const [small,big]=[a,b].sort((x,y)=>x-y)
  const places=[values.filter(n=>n<small),values.filter(n=>n>small&&n<big),values.filter(n=>n>big)].filter(x=>x.length)
  const pool=places.flatMap(bucket=>Array(bucket[0]<small?1:3).fill(bucket))
  const extra=g.item(g.item(pool))
  const few=counter(a),many=counter(b)
  const ask=shell?'珍珠一共有几颗？':'蓝鱼一共有几条？'
  const lines=shell?(add?['白贝壳里有'+a+'颗珍珠。','黄贝壳里有'+b+'颗珍珠。']:['有'+a+'只贝壳。','每只贝壳里有'+b+'颗珍珠。']):
    (add?['左边有'+a+'条蓝鱼。','右边有'+b+'条蓝鱼。']:['蓝鱼分成'+a+'群。','每群有'+b+'条蓝鱼。'])
  const voice=shell?(add?['白贝壳里有'+few+'颗珍珠。','黄贝壳里有'+many+'颗珍珠。']:['有'+few+'只贝壳。','每只贝壳里，有'+many+'颗珍珠。']):
    (add?['左边有'+few+'条蓝鱼。','右边有'+many+'条蓝鱼。']:['蓝鱼分成'+few+'群。','每群有'+many+'条蓝鱼。'])
  if(g.hard){
    // The word 每 is sometimes true of both unequal parts. Conversely,
    // equal groups can be described without it. For paired stories keep
    // its presence constant, preventing a keyword from choosing the sign.
    const each=(row+Number(shell))%2===0
    if(add&&each){
      const lead=shell?'每只贝壳里都有珍珠。':'每边都有蓝鱼。'
      const one=shell?'白壳里有':'左边有',two=shell?'黄壳里有':'右边有',end=shell?'颗。':'条。'
      lines.splice(0,2,lead,one+a+end,two+b+end)
      voice.splice(0,2,lead,one+few+end,two+many+end)
    }
    if(!add&&!each){
      const intro=shell?'一只贝壳装':'一群有',object=shell?'颗珍珠。':'条蓝鱼。'
      const tail=shell?'这样的贝壳有':'这样的蓝鱼有',end=shell?'只。':'群。'
      lines.splice(0,2,intro+b+object,tail+a+end)
      voice.splice(0,2,intro+many+object,tail+few+end)
    }
    const at=g.item(lines.length===3?[0,3]:[0,1,2])
    lines.splice(at,0,shell?'旁边还有'+extra+'颗石子。':'另有'+extra+'条红鱼。')
    voice.splice(at,0,shell?'旁边还有'+counter(extra)+'颗石子。':'另有'+counter(extra)+'条红鱼。')
  }
  const facts=lines.join('')
  const how=add?'两处各有多少，合起来用加法。':'每份一样多，用每份数乘份数。'
  const tip=add?'从较大的数接着往上数。':'先想想乘法口诀。'
  const unit=shell?'颗':'条',ans=add?a+b:a*b,op=add?'＋':'×'
  const {parts,base}=traceEquation(g,ask,facts,add?[a,b,extra]:[b,a,extra],op,ans,{
    unit,calc:add?'进位加法':'表内乘法',response:'选运算',calcHelp:tip,
    voice:[...voice,ask,'先选数，再选运算符号，最后选另一个数。'],help:how,helpVoice:[how],
    retry:'题目给了两份的数量，还是每份和份数？',retryVoice:['看看是两部分合起来，还是每份都一样多。',...voice],
    numericTip:g.hard?(shell?'石子不用算，只取和珍珠有关的数。':'红鱼不用算，只取和蓝鱼有关的数。'):'只取题目里用到的两个数。',addends:add?[a,b]:undefined,model:add?undefined:{groups:a,size:b}
  })
  return lesson(g,add?'两份合起来':'相同几份合起来',base+' ＝ '+ans+' '+unit,parts,{
    concept:+!add,spare:g.hard?extra:null,instance:row,context:+shell,why:how,values:[a,b],answer:ans,successVoice:[how]})
}

// Both divisions use a single known table fact. No division with a
// remainder, no long expression or precedence outside this semester.
const splits=[[6,8,2],[7,9,3],[8,6,2],[9,8,4],[6,9,3],[8,8,2],[7,6,3],[5,8,4],[9,6,2],[8,9,3],[6,6,3],[7,8,4],[5,6,2],[9,9,3],[8,6,3],[5,9,3],
  // The same three numbers have two roles. 24÷3 then 8÷4, or
  // 24÷4 then 6÷3. Rank alone cannot identify the number of teams.
  [2,6,3],[3,4,2],[2,9,3],[3,6,2],[2,8,4],[4,4,2],[3,8,4],[4,6,3],
  // One per fish or a single full shell are legitimate exact divisions.
  [3,5,5],[4,6,6],[5,8,8],[6,9,9]
]
// In the most demanding set, read the roles. Either the number of
// teams, the total or the second condition may be stated first.
function splitStart(n,form,style,all){
  const [teams,each,k]=splits[n],amount=teams*each
  const a=counter(amount),t=counter(teams),q=counter(k)
  const first=teams+' 队鱼平分 '+amount+' 颗珍珠。'
  const next=form?'每只贝壳装 '+k+' 颗。':'每队有 '+k+' 条鱼。'
  const then=form?'每只贝壳装'+q+'颗珍珠。':'每队有'+q+'条鱼。'
  if(style===1)return [first+next,[t+'队鱼平分'+a+'颗珍珠。',then]]
  const given=form?'每 '+k+' 颗装一只贝壳。':'每队有 '+k+' 条鱼。'
  const lead=form?'每'+q+'颗珍珠装一只贝壳。':then
  if(style===2)return [given+amount+' 颗珍珠平分给 '+teams+' 队。',[lead,all[0]]]
  return [given+first,[lead,t+'队鱼平分'+a+'颗珍珠。']]
}
export const splitPrompts=splits.flatMap((row,n)=>[0,1].flatMap(form=>
  [1,2].flatMap(style=>splitStart(n,form,style,[])[1].filter(Boolean))))

export function twoSteps(g){
  const v=g.variant,n=Math.floor(v/2),form=v%2,[teams,each,k]=splits[n]
  const amount=teams*each,total=counter(amount),group=counter(teams),size=counter(k),cut=each/k
  const ask1='先分给每队，每队几颗？'
  const ask2=form?'每队能装几只贝壳？':'每条鱼分到几颗？'
  const clue=amount+' 颗珍珠平均分给 '+teams+' 队。'
  const after=form?'每队每 '+k+' 颗装一只贝壳。':'每队有 '+k+' 条鱼，队里再平均分。'
  const all=[total+'颗珍珠，平均分给'+group+'队。',form?'每队每'+size+'颗装一只贝壳。':'每队有'+size+'条鱼，队里再平均分。']
  const hint='先用全部珍珠的数量除以队数。'
  const distinguish=form?'先看有几队。每只装几颗，是下一步才用的。':'先看有几队。每队几条鱼，是下一步才用的。'
  const help=form?'用一队的珍珠数，除以每只里装的颗数。':'用一队的珍珠数，除以这一队的鱼数。'
  const parcels={teams,each,k,form,cut,amount}
  const style=g.hard?(g.seed+n*3+form)%4:0
  const [written,oral]=style?splitStart(n,form,style,all):[clue+(g.hard?after:''),g.hard?all:[all[0]]]
  const op='÷',s1=writeMath(g,ask1,written,g.hard?[amount,teams,k]:[amount,teams],signs,[[amount,op,teams]],{
    parcels,style,manifest:'whole',distinguish,response:'第一步列式',voice:[...oral,ask1],retry:'先想一队分到多少。',retryVoice:[hint],
    numericTip:'第一步只用总数和队数。',help:hint,helpVoice:[hint]})
  const s2=numberDive('每队有几颗？',amount+' ÷ '+teams+' ＝ ？',each,'颗',{
    parcels,manifest:'teams',help:'找一找，队数乘几等于总数。',helpVoice:['先想想乘法口诀。'],voice:['每队有几颗？'],
    retry:'用得数乘队数，看看是不是总数。',response:'第一步计算'})
  const captains=range(teams).map(i=>({label:String(i+1),key:['clown','butterfly','tang'][i%3]}))
  const pickTeam=assemble('parcel','选一队，带走这一队的珍珠','每队都是 '+each+' 颗。','任意一队都行。',
    captains,captains.map(c=>[c.label]),{
      parcels,manifest:'lift',voice:['每队的珍珠一样多。','挑一队，带上它的珍珠。'],helpVoice:['点一下，选一队就好。'],
      guide:'点任意一队，带上珍珠。',response:'取一队'})
  const s3=writeMath(g,ask2,form?'这一队每 '+k+' 颗装一只贝壳。':'这一队有 '+k+' 条鱼，队里再平均分。',g.hard?[amount,each,teams,k]:[each,k],signs,[[each,op,k]],{
    parcels,manifest:'part',response:'第二步列式',voice:['现在，每队有'+counter(each)+'颗珍珠。',all[1],ask2],
    numericTip:'只用一队的珍珠数，先放它。',retry:help,help,helpVoice:[help],retryVoice:['现在只分这一队。数一数盘里的珍珠。',help]})
  const unit=form?'只':'颗'
  const s4=numberDive(ask2,each+' ÷ '+k+' ＝ ？',cut,unit,{
    parcels,manifest:'share',help:'把得数乘回去，看看对不对。',helpVoice:['先想想乘法口诀。'],voice:[ask2],
    retry:'算好后，再乘回去验一验。',response:'第二步计算'})
  const proof=[amount+'÷'+teams+'＝'+each+'颗',each+'÷'+k+'＝'+cut+unit]
  return lesson(g,form?'分队再装进贝壳':'分队再分给小鱼',proof.join('　'),[s1,s2,pickTeam,s3,s4],{
    concept:form,instance:n,compareAgain:[each,amount],values:[amount,teams,k],answer:cut,why:'第二次分的，是一队的 '+each+' 颗。',successVoice:['先分到每一队，再在队里分。']})
}

const centres=[[7,7],[8,6],[6,7],[8,8],[7,8],[8,5],[6,8],[7,6],[5,7],[8,7],[7,5],[6,6]]
export function neighbours(g){
  const v=g.variant,n=Math.floor(v/2),which=v%2,[a,b]=centres[n],horizontal=!which
  const delta=n%2?-1:1
  const holes=[[1,1],horizontal?[1,1+delta]:[1+delta,1]]
  const x=horizontal?a:a+delta,y=horizontal?b+delta:b
  const answers=[a*b,x*y]
  const shape=horizontal?'横着':'竖着'
  const hint=horizontal?'横着看，向右走一格，就加上行首的数。':'竖着看，向下走一格，就加上列头的数。'
  const back=horizontal?'横着看，向左走一格，就减去行首的数。':'竖着看，向上走一格，就减去列头的数。'
  const clue=i=>i&&delta<0?back:hint
  const cue=['找到乘法表中间的空格。',shape+'看，补出另一格。']
  const parts=answers.map((ans,i)=>numberDive('补好乘法表',cue[i],ans,'',{
    matrix:{a,b,holes,index:i,hiddenAxis:g.hard?horizontal?'top':'side':'',horizontal},
    voice:['看看乘法表。',cue[i]],response:horizontal?'同行规律':'同列规律',
    help:clue(i),helpVoice:[clue(i)],retry:'相邻两格的得数相差几？',retryVoice:[clue(i)]}))
  const why=shape+'相邻两格相差 '+(horizontal?a:b)+'。'
  return lesson(g,'乘法表的'+(horizontal?'行':'列'),a+'×'+b+'＝'+answers[0]+'　'+x+'×'+y+'＝'+answers[1],parts,{
    concept:which,instance:n,variantType:delta,compareAgain:[a*b],values:[a,b,x,y],why,successVoice:[chant(a,b)+'。',chant(x,y)+'。']})
}

// Describe only features visible on these four particular fish. The round
// spot next to the butterflyfish's tail is especially easy to mistake.
const distinguishing={
  butterfly:'圆斑靠近尾巴。找黑竖纹旁的尖嘴。',
  clown:'看看头上，眼睛在第一条白纹前面。',
  tang:'找一找，靠近尖嘴的黑色眼睛。',
  anthias:'分叉的是鱼尾，另一头才是嘴。'
}
const kinds=[['tang','clown','蓝鱼'],['butterfly','anthias','金蝶鱼'],['clown','tang','海葵鱼'],['anthias','butterfly','小红鱼']]
export function within(g){
  const v=g.variant,n=Math.floor(v/2),[a,b,name]=kinds[n%4],dir=v%2?1:-1,face=dir===1?'右':'左'
  const na=3+n%3,nb=6-na,num=1+Math.floor(n/3)%(na-1)
  const group=g.mix(Array.from({length:6},(_,i)=>({key:i<na?a:b,heading:(i<na?i<num:i===na)?dir:-dir,count:1,label:''})))
  const indexes=f=>group.flatMap((a,i)=>f(a)?[i]:[])
  const parent=indexes(x=>x.key===a),subset=indexes(x=>x.key===a&&x.heading===dir)
  const school=stage('census','先按种类分','找出所有'+name,'先不管方向，只看花纹和颜色。',group,parent,{
    groupBy:'key',topic:a,sample:a,kindName:name,counts:[na,nb],total:6,response:'按种类分',
    voice:['先按种类分。','找出和样图一样的鱼。'],helpVoice:['看看颜色和花纹。'],retry:'只找和样图一样的鱼。'})
  const command='只在'+name+'里，找出头朝'+face+'的。'
  const tip='要同时看种类和鱼头的方向。',observe=distinguishing[a]
  const way=stage('census','在刚选的一类里再分',command,tip,
    group.map(f=>({...f,why:f.key!==a?'它不在刚才选的那一类里。':f.heading!==dir?observe:''})),subset,{
      groupBy:'heading',observe,topic:dir,sample:a,kindName:name,nested:parent,counts:[num,na-num],total:na,response:'在一类里再分',
      voice:[command],helpVoice:[tip,'只找头朝'+face+'的鱼。'],retryVoice:[tip]})
  const opposite=dir===1?'左':'右',next='头朝'+opposite+'的'+name+'有几条？'
  const rows=group.filter(f=>f.key===a).map(f=>({...f}))
  const ask=numberDive('只看'+name,next,na-num,'条',{
    response:'子类计数',subgroup:rows,voice:[next],help:'从刚才这一类里减去头朝'+face+'的。',
    helpVoice:['同一种鱼分成两边，想想另一边有几条。'],retry:'注意，这次问另一边。'})
  const answer=name+'朝'+face+' '+num+' 条，朝'+opposite+' '+(na-num)+' 条。'+num+'＋'+(na-num)+'＝'+na+'（条）'
  return lesson(g,'分类后再分类',answer,[school,way,ask],{
    concept:0,instance:v,values:[na,num,dir],why:'先按种类分，再按方向分。',successVoice:['先按种类分，再在一类里按方向分。']})
}

const longObjects=[['一条小海豚',1,45],['小船上的长桨',1,38],['一根钓鱼竿',2,35],['一块冲浪板',1,95],['一条小船',3,60],['一条跳绳',2,18],['一张小床',1,90],['木屋的门',2,12]]
const shortObjects=[['贝壳',9],['海星',14],['小鱼',16],['铅笔',17],['小虾',6],['橡皮',4],['树叶',7],['画笔',18]]
export function units(g){
  const v=g.variant,n=Math.floor(v/3),form=v%3,[thing,a,b]=longObjects[n],[small,c]=shortObjects[n]
  const measure=n===7?'高':'长'
  const start=b<=c?b+40:b
  const text=thing+measure+'约 '+a+' □ '+b+' □。'
  const invert=n%2===1,inMetres=[1,4,6].includes(n)
  const short=small+'长约 '+c+' □',long=thing+measure+'约 '+a+' □'
  const together=(invert?[long,short]:[short,long]).join('，')+'。'
  const ropeUnit=inMetres?'米':'厘米'
  const cue=form===0?text:form===1?together:'一根绳子长 '+start+' □，剪掉 '+c+' □，还剩 '+(start-c)+' '+ropeUnit+'。'
  const answer=form===2?[ropeUnit,ropeUnit]:form===0||invert?['米','厘米']:['厘米','米']
  const why=form===0?'先说有几米，再说多出几厘米。':form===1?'想一想，一米和一厘米各有多长。':'同一根绳子，先看最后的单位。'
  const filled=cue.replace('□',answer[0]).replace('□',answer[1])
  const task=assemble('phonics','按顺序装上长度单位',cue,why,g.mix(['米','厘米']),[answer],{
    response:'长度单位',voice:['想想实际有多长，给两个空选单位。'],helpVoice:[why],retry:why,guide:'同一个单位可以取两次。'})
  return lesson(g,'长度单位',filled,[task],{concept:form,instance:n,why,successVoice:[why]})
}
export const relationSizes={choice:table.length*4,split:splits.length*2,neighbours:centres.length*2,within:32,units:longObjects.length*3}

