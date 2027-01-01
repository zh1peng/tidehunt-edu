import {lesson,stage} from '../cards.js'
import {number} from '../numbers.js'
import {numberDive} from './assembly.js'

// Both plans supply the exact same number of lights. The price is per
// *carrier*, and the number of lights that one fish tends changes. Mixed
// plans are excluded. Costs use only the one-through-nine multiplication
// table. The unit cost alone never suffices to pick a plan.
export const expeditions=[
  // lamps, lamps per carrier for the group plan, single price, group price
  [6,2,3,5],[6,2,3,7],[6,2,3,6],
  [8,2,4,9],[8,2,4,8],[8,2,4,6],
  [4,2,2,4],[4,2,2,3],[4,2,2,6],
  [8,2,3,5],[8,2,3,8],[8,2,3,6],
  [9,3,2,8],[9,3,2,6],[9,3,2,5],
  [6,3,3,9],[6,3,3,7],[6,3,2,7],
  [6,3,2,4],[6,3,2,8],[6,3,2,6],
  [9,3,3,9],[9,3,3,8],[9,3,2,7],
  [9,3,1,3],[9,3,2,4],[9,3,3,7],[9,3,2,9],[9,3,4,8],
  [6,3,1,3],[6,3,2,5],[6,3,2,3],[6,3,3,8],[6,3,1,4],
  [3,3,2,6],[3,3,3,9],[3,3,3,5],[3,3,2,7],[3,3,2,9],
  [8,2,2,4],[8,2,2,5],[8,2,4,7],[4,2,4,8],[4,2,3,6],
  [4,2,3,7],[4,2,4,5],[6,2,4,9],[6,2,4,5]
]
const counter=n=>n===2?'两':number(n)
const labels=['蓝灯','金灯','一样多']
const fleet=['tang','butterfly']
const carrierTip='把灯的总数，除以每条鱼负责的盏数。'
const costTip='鱼的条数，乘每条鱼带的珍珠数。'
const differenceTip='把两种办法用的珍珠数相减。一样多就取零。'
const compareTip='要点亮同样多的灯，比两边用的珍珠总数。'
const instruction='只选一种办法，点亮所有灯。'
const activity='找一群数量正好的小鱼。'
export const lanternCount=expeditions.length*2

export function lanterns(g){
  const j=Math.floor(g.variant/2),batch=g.variant%2,single=1-batch
  const [n,k,u,v]=expeditions[j]
  const carriers=n/k
  const costs=batch?[n*u,carriers*v]:[carriers*v,n*u]
  const delta=Math.abs(costs[0]-costs[1])
  const choose=costs[0]===costs[1]?2:costs[0]<costs[1]?0:1
  const decision=choose===2?'两种办法一样多。':labels[choose]+'用的珍珠少。'
  const plans=[0,1].map(i=>({n,i,label:labels[i],key:fleet[i],cost:costs[i],
    price:i===batch?v:u,lamps:i===batch?k:1,fish:i===batch?carriers:n}))
  const walk=plans[batch]
  const question='让几条鱼来点'+walk.label+'？'
  const fact='共 '+n+' 盏，每条鱼负责 '+k+' 盏。'
  const other=g.take([...new Set([k,n,carriers-1,carriers+1])].filter(x=>x>0&&x!==carriers),g.hard?2:1)
  const schools=g.mix([carriers,...other]).map(q=>({label:String(q),count:q,key:walk.key,
    why:q*k<n?'这群鱼照看不了所有的灯。':q*k>n?'这群鱼太多，算出的灯会超过总数。':''}))
  const open=stage('quota',question,fact,carrierTip,schools,[String(carriers)],{
    response:'确定鱼群大小',answer:carriers,lanternStart:walk,
    voice:[instruction,'一共有'+counter(n)+'盏灯。','每条鱼负责'+counter(k)+'盏灯。',question,activity],
    helpVoice:[carrierTip],retryVoice:['每条鱼负责'+counter(k)+'盏灯。','算算看，刚好能点完吗？']
  })
  const cost=p=>{
    const ask=p.label+'一共用几颗珍珠？'
    const desc=p.fish+' 条鱼，每条带 '+p.price+' 颗。'
    const cue=p.lamps>=2?desc:'1 条鱼点 1 盏。'+desc
    const sounded=p.i===batch?['刚才选了'+counter(carriers)+'条鱼。']:['换一种办法。','一条鱼点一盏灯。','这次用'+counter(n)+'条鱼。']
    return numberDive(ask,cue,p.cost,'颗',{
      response:p.i===batch?'一鱼多灯的总数':'一鱼一灯的总数',
      lampChart:p,voice:[...sounded,'每条鱼带'+counter(p.price)+'颗珍珠。',ask],
      retry:'看清有几条鱼，每条鱼带几颗。',retryVoice:[costTip],help:costTip,helpVoice:[costTip]
    })
  }
  const both='蓝灯 '+costs[0]+' 颗，金灯 '+costs[1]+' 颗。'
  const tell=['蓝灯要用'+counter(costs[0])+'颗珍珠。','金灯要用'+counter(costs[1])+'颗珍珠。']
  const difference=numberDive('两种办法相差几颗？',both,delta,'颗',{
    response:'比较总用量',voice:[...tell,'两种办法相差几颗？'],help:differenceTip,helpVoice:[differenceTip],
    retry: '找两个总数的差。一样多就取 0。',retryVoice:[differenceTip]
  })
  const ports=g.mix(labels.map((label,type)=>({label,type,why:choose===2?'两边用的珍珠一样多。':
    type===2?'再看一看，两个总数相同吗？':'看看哪一种用的珍珠少。'})))
  const port=stage('lamp','点亮 '+n+' 盏灯，哪种更省？',both,compareTip,ports,[labels[choose]],{
    response:'同任务比方案',answer:choose,lightCount:n,plans,voice:['点亮'+counter(n)+'盏灯。','选哪种办法，更省珍珠？',...tell],
    helpVoice:[compareTip],retryVoice:[compareTip],guide:'如果用得一样多，点双灯。'
  })
  const solve=plans.map(p=>p.label+' '+p.fish+'×'+p.price+'＝'+p.cost)
  const result=choose===2?'一样多，两种都可以。':labels[choose]+'少用 '+delta+' 颗。'
  const line=solve.join('　')+'。'+result
  return lesson(g,'点亮 '+n+' 盏灯',line,[open,cost(walk),cost(plans[single]),...(g.hard?[difference]:[]),port],{
    concept:k-2+(delta===0?2:0),instance:[n,k,u,v].join('.'),context:batch,plans,lines:[...solve,result],decision:choose,answer:delta,
    reviewValue:delta||costs[0],compareAgain:[carriers,walk.cost,plans[single].cost,...(delta?[choose]:[])],solution:line,explain:line,why:compareTip,successVoice:[decision,'海灯亮起来啦！'],
    brief:'点亮 '+n+' 盏灯，只选一种办法。'+plans.map(p=>p.label+'每条鱼负责 '+p.lamps+' 盏，带 '+p.price+' 颗珍珠。').join('')+'哪种更省？'
  })
}

