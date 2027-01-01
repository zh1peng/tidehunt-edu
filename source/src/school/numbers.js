import {lesson,stage,choose,range} from './cards.js'
import {resurvey} from './survey.js'

// Each variant is a stable, replayable family. The tide changes spatial
// layout and distractors, never the child's original quantities or goal.
export const mathSizes={
  classify:12,resurvey:12,chart:12,groups:10,times:36,patch:12,share:8,packs:8,divide:36,
  compass:12,returning:12,measure:12,length:12,line:6,body:8,facts:90,related:18,operation:24
}
const cn=['零','一','二','三','四','五','六','七','八','九']
export function number(n){
  if(n===100)return '一百'
  if(n<10)return cn[n]
  return (n>=20?cn[Math.floor(n/10)]:'')+'十'+(n%10?cn[n%10]:'')
}
export function spoken(s){
  return String(s).replace(/\d+/g,n=>number(+n)).replaceAll('×','乘').replaceAll('÷','除以')
    .replaceAll('＋','加').replaceAll('－','减').replaceAll('＝','等于').replaceAll('？','几？')
}
const animalNames={butterfly:'金蝶鱼',clown:'海葵鱼',tang:'蓝鱼',anthias:'小红鱼',fusilier:'黄尾鱼',sprat:'银色小鱼'}
const groupsOf=[
  ['butterfly','clown','tang'],['clown','butterfly','sprat'],
  ['tang','clown','butterfly'],['anthias','sprat','tang']
]
const many=n=>n===2?'两':number(n)
const full=(a,b)=>a+' × '+b
// The 45 conventional facts are computed, never copied from an exercise bank.
export function chant(a,b){
  const q=a*b
  return number(Math.min(a,b))+number(Math.max(a,b))+(q<10?'得':q===10?'一':'')+number(q)
}
function jingle(a,b){
  const saying=chant(a,b)
  return {saying,successVoice:[saying+'。']}
}
const near=(v,other=2,extra=[])=>[...extra,v+1,v-1,v+other,v-other,v+2,v-2].filter(x=>x>=1&&x<=81)
const npc=(key,count=1,label='')=>({key,count,label})
const picture=(n,size=1)=>Array(n).fill(size)
const sum=(a,b)=>picture(a,b).join('＋')

// In a two-digit result the diver actually builds the number, in order.
// Repeated digits such as 11, 22 and 44 are collected from one reusable reef.
export function resultGate(g,expr,n,help,opt={}){
  const value=String(n)
  const voice=opt.voice||[spoken(expr+'＝？')]
  const cue=expr+' ＝'
  const extra={answer:n,voice,expr,helpVoice:opt.helpVoice||[],...opt}
  if(g.hard&&value.length>1){
    const digits=[...new Set([...value])]
    const pool=g.mix(digits.concat(g.take(range(10).map(String).filter(x=>!digits.includes(x)),2)))
    return stage('digits','按顺序，拼出得数',cue,help,pool,[...value],{order:true,slots:2,retry:'先十位，再个位。',...extra,voice:[...voice,'先十位，再个位。']})
  }
  return choose(g,opt.ask||'穿过得数的光圈',cue+' ？',help,value,near(n,opt.skip||2,opt.others||[]),{kind:'gate',...extra})
}

function classify(g){
  const v=g.variant
  // Six visually distinct silhouettes, two different amounts each.
  const silver=['sprat','butterfly','clown'],yellow=['fusilier','tang','anthias']
  const types=[4,9].includes(v)?silver:[7,10].includes(v)?yellow:groupsOf[v%4]
  const key=types[0],name=animalNames[key]
  const count=2+(v%3===2||v===9||v===10?1:0)
  const other=g.hard?types.slice(1):[types[1]]
  const all=g.mix([...Array(count).fill(key),...other]).map(x=>npc(x,1,''))
  const goals=all.flatMap(({key:k},i)=>k===key?[i]:[])
  const cue='只找'+name
  const one=stage('sort','跟着样子找同伴',cue,'看看样图，找花纹一样的鱼。',all,goals,
    {sample:key,voice:['找出和样图一样的鱼。'],helpVoice:['看看颜色和花纹。'],countText:'找到'})
  const two=choose(g,'这一类有几条？',name,'数一数亮着的鱼。',count,[1,2,3,4],
    {kind:'gate',lineup:{key,count},voice:['刚才找到了几条鱼？'],helpVoice:['数一数亮着的鱼。'],answer:count})
  return lesson(g,'找出同类',name+'有 '+count+' 条',[one,two],{sample:key,successVoice:['这一类有'+many(count)+'条鱼。']})
}

function survey(g){
  const v=g.variant,high=v%2===0
  const keys=groupsOf[Math.floor(v/2)%4]
  // The comparison survives replay. Shuffle positions only, never the figures
  // that were actually compared in the child's journal.
  const digits=[ [1,3],[2,3],[2,4],[1,4],[3,4],[1,2] ][Math.floor(v/2)]
  const counts=g.hard?[ [1,2,4],[1,2,3],[2,3,4] ][Math.floor(v/2)%3]:digits
  const schools=g.mix(counts.map((n,i)=>npc(keys[(i+v)%3],n)))
  const n=high?counts.at(-1):counts[0]
  const compare=g.hard&&v%4<2?counts[1]:high?counts[0]:counts.at(-1)
  const idx=schools.findIndex(a=>a.count===n)
  const other=schools.findIndex(a=>a.count===compare)
  const cue=high?'哪群最多？':'哪群最少？'
  const bars=schools.map(({key,count})=>({key,count}))
  const a=stage('survey','看图，跟上鱼群',cue,'一格代表一条鱼。',schools,[idx],
    {bars,helpVoice:['一格代表一条鱼。'],voice:[high?'跟上鱼最多的那一群。':'跟上鱼最少的那一群。']})
  const diff=Math.abs(n-compare)
  const b=choose(g,'两群相差几条？','比一比','两个队排整齐，再数多出来的。',diff,[1,2,3,4],{
    kind:'gate',bars:[bars[idx],bars[other]],compare:true,answer:diff,voice:['两群鱼排整齐，相差几条？'],helpVoice:['先排整齐，再数多出来的鱼。']})
  return lesson(g,'读图比较','两群相差 '+diff+' 条',[a,b],{successVoice:['两群相差'+many(diff)+'条。']})
}

function school(g){
  const v=g.variant,amount=v<6?2+v%3:5+Math.floor((v-6)/2),count=v<6?(v<3?2:3):2+v%2
  const rest=amount===2?3:amount-1
  const all=g.mix([...picture(count,amount),rest]).map(n=>npc('butterfly',n))
  const matches=all.flatMap((n,i)=>n.count===amount?[i]:[])
  const a=stage('school','每群一样多','找每群 '+amount+' 条的鱼','把一群一群的鱼分开数。',all,matches,{
    voice:['带走每群有'+many(amount)+'条鱼的鱼群。'],countText:'鱼群',sampleCount:amount,helpVoice:['看一群，数一群。每群要一样多。']})
  const expr=full(count,amount)
  const b=resultGate(g,expr,count*amount,sum(count,amount)+' ＝ '+count*amount,{
    units:picture(count,amount),arrayFish:'butterfly',ask:'一共有几条？',voice:[many(count)+'群鱼，每群'+many(amount)+'条。','一共有几条？'],
    helpVoice:['看看每群有几条。再把每群的数量加起来。'],others:[amount+count,amount*(count-1)]})
  return lesson(g,'相等的 '+count+' 群',sum(count,amount)+' ＝ '+expr+' ＝ '+count*amount,[a,b],jingle(count,amount))
}

const small=range(6,1).flatMap(a=>range(6,1).map(b=>[a,b]))
const large=range(9,1).flatMap(a=>range(9,1).map(b=>[a,b])).filter(([a,b])=>a>=7||b>=7)
export const products={small,large}
// A short section of the multiples path. Each lit school contributes
// exactly b more. Earlier groups form the starting quantity, so the last
// two jumps remain playable even when the product is 81.
function jumps(g,a,b,expr,opt){
  const from=(a-2)*b,next=from+b,total=next+b
  const spare=[total-1,next+1,total+1,next-1,Math.min(81,total+b)]
    .filter(n=>n>0&&n!==total&&n!==next&&n<=81&&n!==from)
  const picks=g.mix([next,total,g.item(spare)]).map(String)
  const q=stage('ripple','每次加 '+b+'，连游两站',expr+' ＝ ？',
    '从 '+from+' 开始，每次加 '+b+'。',picks,[String(next),String(total)],{
      ...opt,order:true,from,jump:b,answer:total,expr,
      voice:['从'+number(from)+'开始。','每次加'+number(b)+'，连游两站。'],
      nextVoice:['再加'+number(b)+'，游到下一站。'],
      helpVoice:['每亮一群，就多'+many(b)+'条鱼。']})
  q.picks.forEach(p=>{p.n=+p.label})
  return q
}
// Select a school that could actually be one of the equal shares.
// Sizes stay countable even on the small screens used by early readers.
function quota(g,a,b,expr,opt){
  const n=a*b
  const values=near(b).filter(x=>x<=9&&x!==b)
  const wanted=npc('butterfly',b,String(b))
  const q=choose(g,'平均分成 '+a+' 群，每群几条？',expr+' ＝ ？',
    '每群一样多，数一数其中一群。',wanted,
    values.map(k=>npc('butterfly',k,String(k))),{
      ...opt,kind:'quota',answer:b,expr,pools:a,whole:n,
      voice:[spoken(expr+'＝？'),'选一群，看看每群有几条鱼。'],
      helpVoice:['每群一样多，数一数其中的一群。']
    })
  for(const v of q.picks){
    const q=v.count*a
    v.why=full(a,v.count)+' ＝ '+q+'，'+(q<n?'还差 '+(n-q)+' 条。':'多了 '+(q-n)+' 条。')
    if(q===n)delete v.why
  }
  return q
}
function facts(g){
  const v=g.variant,advanced=g.skill==='facts',division=g.skill==='divide'||(advanced&&v%2===1)
  const [a,b]=advanced?large[Math.floor(v/2)]:small[v]
  const total=a*b,expr=division?total+' ÷ '+a:full(a,b),n=division?b:total
  const help=division?full(a,'□')+' ＝ '+total:sum(a,b)
  const proof=full(a,b)+' ＝ '+total
  const options={units:picture(a,b),helpVoice:[division?'平均分成几份？看看每份有几个。':'每组一样多。把每组的数量加起来。'],skip:division?2:b,others:division?[a,b+1]:[a+b,total-b],factors:[a,b]}
  const step=division?quota(g,a,b,expr,options):!g.hard&&a>=2?jumps(g,a,b,expr,options):resultGate(g,expr,n,help,options)
  const water=division?'平均分成 '+a+' 份':a+' 组，每组 '+b+' 个'
  return lesson(g,water,division?expr+' ＝ '+n:proof,[step],{pair:[a,b],division,...jingle(a,b)})
}

function patch(g){
  const v=g.variant,size=2+v%3,minus=v%2===1
  const count=v<6?2:3
  const rest=minus?size-1:1
  // A short last group can be read as a surplus or as a missing item.
  const pattern=minus?[...picture(count-1,size),rest]:[...picture(count,size),rest]
  const expr=full(count,size)+(minus?' － 1':' ＋ 1')
  const n=pattern.reduce((a,b)=>a+b,0)
  const key='fusilier'
  const picks=g.mix(pattern).map(k=>npc(key,k))
  const a=stage('school','先找到特别的一群','哪群少一些？','看看哪群少于 '+size+' 条。',picks,[picks.findIndex(o=>o.count===rest)],
     {voice:['找一找，哪一群的鱼少一些？'],helpVoice:['看看哪一群，缺了小伙伴。']})
  const text=minus?'看成 '+count+' 整群，再去掉 1 条。':'先数 '+count+' 整群，再加上 1 条。'
  const b=resultGate(g,expr,n,text,{units:pattern,arrayFish:key,helpVoice:[minus?'补成整群，再减一。':'先算整群，再加一。'],others:[size*count,size*count+(minus?1:-1)]})
  return lesson(g,'整群和零头',expr+' ＝ '+n,[a,b],{successVoice:['一共有'+number(n)+'条鱼。']})
}

const pearling=[[2,2],[3,2],[2,3],[3,3],[4,2],[2,4],[3,4],[4,3]]
function distribute(g){
  const [houses,per]=pearling[g.variant]
  const groups=g.skill==='packs',total=houses*per
  const ask=groups?'每只装 '+per+' 颗':'平均分给 '+houses+' 只贝壳'
  const cue=total+' 颗珍珠'
  const text=groups?'每袋装好 '+per+' 颗，送给空贝壳。':'每次送一颗，每只要一样多。'
  const voice=groups?number(total)+'颗珍珠，每只贝壳装'+many(per)+'颗。':
    '有'+number(total)+'颗珍珠，平均分给'+many(houses)+'只贝壳。'
  const quota=groups?1:per
  const a=stage('shell',ask,cue,text,range(houses).map(i=>({label:'',n:i})),range(houses).flatMap(i=>picture(quota,i)),{
    voice:[voice],helpVoice:[groups?'把整袋珍珠送给空贝壳。':'每次送一颗。每只贝壳里，要一样多。'],carry:groups?per:1,per,houses,total,groups,retry:'这只够了，看看别的贝壳。'})
  const n=groups?houses:per,div=groups?per:houses
  const expr=total+' ÷ '+div
  const b=resultGate(g,expr,n,groups?'数装满的贝壳。':'只数一只贝壳里的珍珠。',{
    ask:groups?'装满了几只？':'每只分几颗？',units:picture(houses,per),voice:[groups?'这些珍珠能装满几只贝壳？':'每只贝壳分几颗？'],helpVoice:[groups?'数一数装满的贝壳。':'只数一只贝壳里的珍珠。'],others:[total,div]})
  return lesson(g,groups?'每份一样多':'平均分珍珠',expr+' ＝ '+n+(groups?' 只':' 颗'),[a,b],{successVoice:[groups?'装满了'+many(houses)+'只贝壳。':'每只贝壳分到'+many(per)+'颗。']})
}

export const directions=[
  {name:'北',dx:0,dy:-1},{name:'东',dx:1,dy:0},{name:'南',dx:0,dy:1},{name:'西',dx:-1,dy:0}
]
const tours=['北东南','西北东','南西北','东南西','北西南','西南东','南东北','东北西','东北南西','南西东北','西北东南','北东西南']
function guide(g){
  const path=!g.hard&&g.variant>=8?[...['东西','南北','西东','北南'][g.variant-8]]:[...tours[g.variant]].slice(0,g.hard?4:2)
  const cue=path.join(' → ')
  const a=stage('compass','从小旗出发',cue,'上北，下南，左西，右东。',directions.map(d=>({label:d.name,...d})),path,{
    order:true,reuse:true,voice:['看好北边，从小旗出发。',...path.map(d=>'向'+d+'。')],helpVoice:['上北，下南，左西，右东。']})
  return lesson(g,'看图辨方向','走过了 '+cue,[a],{successVoice:path.map(d=>'向'+d+'。')})
}

// Switch the reference point without rotating the map. Always four
// cardinal neighbours. The return is a second physical move, never a quiz.
const waypoints=[
  ['贝壳','海草','shell','weed'],['水母','珊瑚','jelly','fan'],['珊瑚','贝壳','fan','shell']
]
function returning(g){
  const [home,place,anchor,far]=waypoints[Math.floor(g.variant/4)]
  const outward=g.variant%4,back=(outward+2)%4
  const from=directions[outward].name,to=directions[back].name
  const fact=place+'在'+home+'的'+from+'边'
  const ask=home+'在'+place+'的哪边'
  const answer=home+'在'+place+'的'+to+'边'
  const p=stage('compass','从'+home+'去'+place,fact,'看看北在哪边。从小旗向'+from+'游。',
    directions.map(d=>({label:d.name,...d})),[outward,back],{
      order:true,reuse:true,reverse:{home,place,anchor,far,ask,outward},
      voice:[fact+'。','去找'+place+'。'],nextVoice:['现在换个位置。',ask+'？'],
      helpVoice:['上北，下南，左西，右东。','向'+from+'。']})
  return lesson(g,'交换位置，方向相反',answer,[p],{successVoice:[answer+'。',from+'和'+to+'，方向相反。']})
}
function measure(g){
  const start=g.variant<4?0:1+(g.variant%3),len=g.variant<4?[2,1,4,3][g.variant]:2+Math.floor(g.variant/3)
  const end=start+len,max=Math.max(6,end+1)
  const help='从 '+start+' 开始，往右数 '+len+' 个小格。'
  const a=stage('ruler','游到终点','从 '+start+' 出发，向右游 '+len+' 厘米',help,range(max+1).map(String),[end],{
    start,len,end,max,voice:['从刻度'+number(start)+'出发，向右游'+many(len)+'厘米。'],helpVoice:['相邻两个数之间，是一厘米。数格子，不数刻度线。']})
  const b=choose(g,'这段有多长？','看两头的刻度','用右边的数减左边的数。',len,[end,len+1,len-1,1],{
    kind:'gate',tape:{start,end,max},unit:'厘米',answer:len,voice:['这两个点之间，有几厘米？'],helpVoice:['用右边的数，减去左边的数。']})
  return lesson(g,'数刻度间的格子',end+' － '+start+' ＝ '+len+' 厘米',[a,b],{successVoice:['这段长'+many(len)+'厘米。']})
}

const scaleExamples=[
  ['橡皮长约 4','厘米','小橡皮可以放在手心。'],['一条小船长约 5','米','一条船能坐下好几个人。'],
  ['铅笔长约 16','厘米','铅笔能装进笔袋。'],['教室长约 8','米','教室能摆下很多张课桌。'],
  ['新蜡笔长约 9','厘米','蜡笔可以拿在手里。'],['游泳池长 25','米','游泳池比教室还长。'],
  ['课本宽约 18','厘米','比一拃长一点。'],['球门高约 2','米','小朋友能从门下走过。']
]
function length(g){
  const v=g.variant
  if(v<scaleExamples.length){
    const [cue,answer,help]=scaleExamples[v]
    const a=choose(g,'选合适的单位',cue+' …',help,answer,['厘米','米'],{
      kind:'gate',voice:[cue.replace(/\d+/g,n=>number(+n)).replaceAll(' ','')+'，用什么单位合适？'],helpVoice:[help],unitChoice:answer})
    return lesson(g,'比较长短',cue+' '+answer,[a],{successVoice:[cue.replace(/\d+/g,n=>+n===2?'两':number(+n)).replaceAll(' ','')+answer+'。']})
  }
  // Each piece can be used again. All choices are multiples of the smallest
  // available piece so every legal prefix has at least one way to finish.
  const baseCm=[25,20,g.hard?10:25,10][v-8]
  const lengths=(g.hard?[[25,50,75],[20,40,60,80],[10,40,70],[10,20,30,60]]:
    [[25,50],[20,40],[25,75],[10,30,40]])[v-8]
  const tiles=g.mix(lengths).map(cm=>({cm,label:String(cm)}))
  const a=stage('metre','接成 1 米','选一段，能重复用','一米等于一百厘米。',tiles,
    Array(100/baseCm).fill(tiles.findIndex(x=>x.cm===baseCm)),
    {reuse:true,baseCm,cap:100,unit:'厘米',voice:['把这些小段接起来，凑成一米。','同一段可以用好几次。'],helpVoice:['一米，等于一百厘米。']})
  return lesson(g,'长度换算','1 米 ＝ 100 厘米',[a],{successVoice:['一米，等于一百厘米。']})
}

function segment(g){
  const start=1+Math.floor(g.variant/3),len=2+(g.variant%3)
  const paths=g.mix(['直','弯','折'].slice(0,g.hard?3:2)).map(shape=>({label:'',shape}))
  const a=stage('line','从一个点到另一个点','哪一条是线段？','直直的，有两个端点。',paths,[paths.findIndex(x=>x.shape==='直')],{
    voice:['找一条线段。'],helpVoice:['线段是直的，有两个端点。']})
  const end=start+len,max=7
  const b=stage('ruler','画出线段','连起刻度 '+start+' 和 '+end,'两个端点，先碰哪一个都可以。',range(max+1).map(String),[start,end],
    {order:false,start,len,end,max,draw:true,voice:['把刻度'+number(start)+'和刻度'+number(end)+'连起来。'],helpVoice:['找到两个端点，把它们连起来。']})
  return lesson(g,'找端点',end+' － '+start+' ＝ '+len+' 厘米',[a,b],{successVoice:['这段长'+many(len)+'厘米。']})
}

const estimates=[
  ['一拃',12,2],['一步',50,2],['一拃',10,4],['一步',40,2],
  ['一拃',15,3],['一步',30,3],['一拃',14,2],['一步',45,2]
]
function body(g){
  const [what,k,n]=estimates[g.variant]
  const unit=what.slice(1),t=k*n
  const cue=what+'约 '+k+' 厘米'
  const opt={kind:'gate',estimate:{what,k,n},unit:'厘米',answer:t,voice:['小雨的'+what+'，大约是'+number(k)+'厘米。',many(n)+unit+'，大约是几厘米？'],helpVoice:['把这几段的长度加起来。']}
  const a=choose(g,n+unit+'约有多长？',cue,sum(n,k)+'，大约是 '+t+' 厘米。',t,[k,t-k,t+k,k+n],opt)
  return lesson(g,'用身体作参照',n+unit+'约 '+t+' 厘米',[a],{successVoice:['大约是'+number(t)+'厘米。']})
}

// [original schools, fish in each, new school size]. Each regrouping
// genuinely changes the array and stays inside the multiplication table.
export const fleets=[
  [2,3,2],[2,4,2],[2,6,4],[3,2,3],[3,4,2],[4,3,6],
  [2,7,2],[2,8,4],[3,9,3],[3,7,3],[3,8,4],[4,9,6],
  [4,7,4],[4,8,4],[2,9,3],[4,6,8],[3,6,9],[2,8,2]
]
function relate(g){
  const [groups,base,take]=fleets[g.variant]
  const q=base*groups
  const a=resultGate(g,full(groups,base),q,sum(groups,base),{
    units:picture(groups,base),arrayFish:'clown',helpVoice:['看看每群有几条。再把每群的数量加起来。'],ask:groups+' 群，每群 '+base+' 条',voice:[many(groups)+'群鱼，每群'+many(base)+'条。','一共有几条？']})
  const b=resultGate(g,q+' ÷ '+take,q/take,'用乘法想一想。'+full(take,'□')+' ＝ '+q,{
    ask:'改成每群 '+take+' 条，能分几群？',units:picture(q/take,take),arrayFish:'clown',helpVoice:['总数不变，看看能排成几群。'],voice:['现在，每群'+many(take)+'条。','能分成几群？']})
  return lesson(g,'鱼群重新编队',full(groups,base)+' ＝ '+q+'，'+q+' ÷ '+take+' ＝ '+q/take,[a,b],{successVoice:['可以分成'+many(q/take)+'群。']})
}

// The child selects an operation before seeing an equation. Joining and
// sharing use precisely the same families of 4–12 real moving individuals.
export const currents=[[2,2],[2,3],[3,2],[4,2],[2,4],[3,3],[3,4],[4,3]]
function operation(g){
  const variant=Math.floor(g.variant/3),form=g.variant%3
  const [groups,size]=currents[variant],n=groups*size
  const divide=form>0,whole=form===0,each=form===1
  const ask=whole?'一共有几条？':each?'每群有几条？':'能分成几群？'
  const cue=whole?groups+' 群，每群 '+size+' 条':n+' 条，'+(each?'平均分成 '+groups+' 群':'每群 '+size+' 条')
  const speech=whole?many(groups)+'群鱼，每群'+many(size)+'条。':
    number(n)+'条鱼，'+(each?'平均分成'+many(groups)+'群。':'每群'+many(size)+'条。')
  const flow={fish:['clown','butterfly','anthias','tang'][variant%4],groups,size,divide,form}
  const action=whole?'×':'÷'
  const model=whole?'每群一样多，求总数。':each?'分成 '+groups+' 群，求每群几条。':'每群 '+size+' 条，求能分几群。'
  const explanation=whole?'把几群鱼合起来。':each?'平均分成'+many(groups)+'群，看看每群有几条。':'每群'+many(size)+'条，数一数能分几群。'
  const first=stage('operation',ask,cue,whole?explanation:model,g.mix(['×','÷']),[action],{
    flow,voice:[speech,ask],helpVoice:[explanation],retry:model})
  const answer=whole?n:each?size:groups
  const expr=whole?full(groups,size):n+' ÷ '+(each?groups:size)
  const unit=whole||each?'条':'群'
  const solution=expr+' ＝ '+answer+' '+unit
  const done=whole?'一共'+number(answer)+'条鱼。':each?'每群有'+many(size)+'条鱼。':'分成了'+many(groups)+'群。'
  const last=resultGate(g,expr,answer,whole?'把几群鱼的数量加起来。':each?'只数一群里的鱼。':'数一数有几群。',{
    flow,ask,others:[groups+size,whole?n-size:n,whole?groups:each?groups:size],helpVoice:[whole?'看看一共有几条鱼。':each?'数一数其中的一群。':'数一数有几群。']})
  return lesson(g,model,solution,[first,last],{successVoice:[done]})
}

const builders={classify,operation,resurvey,chart:survey,groups:school,times:facts,patch,share:distribute,packs:distribute,
  divide:facts,compass:guide,returning,measure,length,line:segment,body,facts,related:relate}
export const makeNumbers=g=>builders[g.skill](g)
