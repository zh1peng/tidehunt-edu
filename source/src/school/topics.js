// Curriculum scope is intentionally separate from the progression and from
// the click/swim controls. See research/教材与课标.md for sources and limits.
import {isEnd,endSubject,termName,termPort} from './term/description.js'
export const tracks={mix:'混合',cn:'语文',math:'数学'}
export const levels=['一起游','自己试']
export const fields={
  sound:['拼音接力','声母和韵母','一年级复习','先找声母，再找带声调的韵母，拼出一个音节。'],
  tones:['声调浪花','声调与辨音','一年级复习','看声调的方向，听清相近的音节。'],
  glyph:['认字追鱼','看音识字','一至八单元','借拼音找字，再听它组成的词。'],
  words:['词语搭档','组词积累','一至八单元','听读音，看拼音，按顺序把字找齐。'],
  root:['偏旁家族','偏旁和字义','二、三、八单元','同一个偏旁可能提示相近的意思。'],
  lookup:['查字小港','部首查字','第二单元','先找部首，再数除去部首还剩几画。'],
  meaning:['说得贴切','语境辨词与量词','二、四、五单元','根据图画或上下文找合适的词。'],
  poly:['变音小船','多音字','随文识字','同一个字，放在不同词里，读音可能变化。'],
  read:['海底来信','读句取信息','一、三、六、八单元','看懂小小的留言，按线索找到目标。'],
  infer:['深海侦探','简单推断与想象','四、五、七单元','留下有用的线索，想一想接下来会怎样。'],
  classify:['鱼群归队','按标准分类','单元一','看清共同点，让同一类鱼聚在一起。'],
  resurvey:['换个分法','同一群鱼分两次','单元一、六','按种类分一次。再看鱼头的方向，分一分，记一记。'],
  chart:['海湾调查','整理、读图、比较','单元一、六','分一分，数一数，读懂小图表。'],
  groups:['成群出发','相同加数与乘法','单元二','找出每群一样多的鱼，再数总数。'],
  times:['乘法水道','1～6 的表内乘法','单元二','每群一样多，游过的光圈把数量依次加起来。'],
  patch:['最后一群','乘加与乘减','单元二','先把整群算在一起，再看多几条或少几条。'],
  share:['送珍珠','平均分与每份数','单元三','把珍珠分给几只贝壳，每只要一样多。'],
  packs:['装满贝壳','按每份数求份数','单元三','每只装同样多的珍珠，看看能装满几只。'],
  divide:['回流航线','1～6 的表内除法','单元三','按算式把鱼分成同样多的几群，再去找其中一群。'],
  compass:['海上向导','东南西北与路线','校园小导游','看图上的北，按顺序游到指定方向。'],
  returning:['回望来路','位置和相反方向','校园小导游','从地标出发，游到另一处。站在那里，看看来的地方在哪边。'],
  measure:['游动的尺','读尺与量长度','单元四','先找起点，再看终点，数它们之间的格子。'],
  length:['大小世界','厘米和米','单元四','选合适的长度单位，体会一米和一百厘米一样长。'],
  line:['拉直渔线','线段与端点','单元四','找两个端点，把它们用一条直线连起来。'],
  body:['身体小尺','估测与参照','身体上的尺子','用题中给出的一拃或一步作参照来估计。'],
  facts:['深海口诀','7～9 的表内乘除','单元五','用七、八、九的乘法口诀求积或商。'],
  operation:['合流与分流','选择乘法或除法','单元二、三、六','先判断是求总数、每份数，还是份数。游进水道，看看鱼群怎么变。'],
  related:['回声之门','乘除关系和应用','单元五、六','把一组数放回不同情境，检查乘和除的关系。']
}
export const topics=Object.keys(fields)
export const isMath=key=>isEnd(key)?endSubject(key)==='math':topics.indexOf(key)>=topics.indexOf('classify')
export const subjectOf=key=>isMath(key)?'math':'cn'
export const inTrack=(key,track)=>track==='mix'||track===subjectOf(key)
export const topicName=k=>isEnd(k)?termName(k):fields[k][0]
export const routes=[
  {name:'初遇小鱼',treasure:'晴海贝',animal:'grouper',story:'吃小鱼，长大后追上巨石斑。',cn:'glyph sound words read root',math:'classify groups chart times resurvey'},
  {name:'顺流回家',treasure:'翡翠叶',animal:'mahi',story:'跟上两条金色的鱼，穿过海草林。',cn:'root words lookup glyph meaning',math:'groups resurvey times patch chart'},
  {name:'沉船寻宝',treasure:'月光珠',animal:'shell',story:'找回沉船旁的两颗珍珠。',cn:'glyph meaning tones read words',math:'share packs divide operation related'},
  {name:'点亮水母',treasure:'星光伞',animal:'jelly',story:'在幽谷里，点亮两只水母的灯。',cn:'read glyph infer root poly',math:'compass measure length line returning'},
  {name:'穿过暖流',treasure:'熔金鳍',animal:'marlin',story:'穿过暖流，赶上两条旗鱼。',cn:'poly lookup words meaning infer',math:'body measure facts patch related'},
  {name:'白鲨的礼物',treasure:'深蓝之星',animal:'shark',story:'跟着白鲨，点亮尾巴旁的两颗星。',cn:'tones read infer poly glyph',math:'facts related divide chart operation'}
].map((r,i)=>({...r,index:i,cn:r.cn.split(' '),math:r.math.split(' ')}))

// Mixed voyages alternate halves. Each repeat exposes the other subject's
// omitted stops. All areas and focused reviews can also be opened directly.
export function pathFor({level,track,pass=0,focus=''}) {
  const r=routes[level]
  if(focus&&fields[focus])return Array(4).fill(focus)
  return track==='mix'?r.cn.map((c,i)=>(i+pass+level)%2?r.math[i]:c):r[track].slice()
}
export function homePort(key){
  if(isEnd(key))return termPort(key)
  return Math.max(0,routes.findIndex(r=>r[subjectOf(key)].includes(key)))
}
export function unitFor(level,series=0){
  const shelf=[[1],[2],[3,4],[4,5],[6,7],[7,8]][level]
  return shelf[series%shelf.length]
}
