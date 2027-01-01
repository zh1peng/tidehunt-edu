import {lesson,stage,choose} from './cards.js'

// Two complete partitions of the same inhabitants. A resident keeps its ID,
// species, position and facing across the two passes. No fish are eaten in
// this survey. The second criterion is independent of species or colour.
const stocks=[
  ['clown','tang','海葵鱼'],['butterfly','anthias','金蝶鱼'],
  ['tang','butterfly','蓝鱼'],['anthias','clown','小红鱼']
]
const asWord=n=>'零一两三四五六'[n]
// Even when a sample contains just two colours, sorting by direction
// should visibly change the partition, not just the labels over each row.
const amounts=[[2,2,1],[2,3,4],[3,2,1],[3,2,4],[3,3,2],[3,1,2]]

export function censusRow(s){
  const {groupBy,topic,picks,counts}=s
  const partition=hit=>picks.filter((f,i)=>(!s.nested||s.nested.includes(i))&&(f[groupBy]===topic)===hit)
  return {types:[partition(true),partition(false)],groups:counts,heading:groupBy==='heading'}
}

export function resurvey(g){
  const v=g.variant
  const [a,b,name]=stocks[v%4]
  const [na,nb,forward]=amounts[Math.floor(v/2)]
  const count=na+nb,dir=v%2?1:-1,face=dir===1?'右':'左'
  const first=Math.min(na-1,forward-1)
  const raw=Array.from({length:count},(_,n)=>{
    const match=n<na
    const points=match?n<first:n-na<forward-first
    return {key:match?a:b,heading:points?dir:-dir,count:1,label:''}
  })
  const school=g.mix(raw).map((x,i)=>({...x,index:i}))
  const byType=school.flatMap((f,i)=>f.key===a?[i]:[])
  const byWay=school.flatMap((f,i)=>f.heading===dir?[i]:[])
  const sort=stage('census','按种类分','找出所有'+name,'只看样子，先不管朝哪边。',school,byType,{
    groupBy:'key',topic:a,sample:a,kindName:name,counts:[na,nb],total:count,
    voice:['先按种类分。','找出和样图一样的鱼。'],
    helpVoice:['看看颜色和花纹。'],retry:'朝向可以不同，看颜色和花纹。'})
  const way=stage('census','同一群鱼，换个分法','找鱼头朝'+face+'的','这次看鱼头，朝'+face+'的都找出来。',school,byWay,{
    groupBy:'heading',topic:dir,kindName:name,counts:[forward,count-forward],total:count,
    voice:['这次看鱼头的方向。','把头朝'+face+'的鱼找出来。'],
    helpVoice:['鱼的种类可以不同。','只找头朝'+face+'的鱼。'],retry:'这条鱼头朝'+(dir===1?'左':'右')+'，再看看鱼头。'})
  const rows=[sort,way].map(s=>censusRow(s))
  const compare=g.hard
  const answer=compare?Math.abs(count-2*forward):count
  const summary=compare?'两边相差 '+answer+' 条':'还是 '+count+' 条鱼'
  const firstGap=Math.abs(na-nb),other=count-forward
  // Plausible miscounts only. A difference cannot exceed the population.
  // A total distractor counts one row incorrectly or omits one category.
  const alternatives=compare?[firstGap,Math.max(forward,other),Math.min(forward,other),count]:
    [na,nb,forward,other,count-1,count+1]
  const q=choose(g,compare?'看第二行，左右相差几条？':'换了分法，一共有几条？',
    compare?'比一比':'数一数',compare?'比第二行的两组。':'两行是同一批鱼，只数一行。',answer,
    alternatives,{kind:'gate',rows,unit:'条',answer,compare,
      voice:compare?['看第二行。','朝左和朝右的鱼，相差几条？']:['分法变了，这群鱼一共有几条？'],
      helpVoice:compare?['只看第二行。比一比两边的数量。']:['两行是同一群鱼，数一行就好。']})
  const proof=na+' ＋ '+nb+' ＝ '+forward+' ＋ '+(count-forward)+' ＝ '+count
  return lesson(g,'同一批鱼，分两次',compare?summary+'，一共 '+count+' 条':proof,[sort,way,q],{
    proof,successVoice:[...(compare?[answer?'两边相差'+asWord(answer)+'条鱼。':'两边一样多。']:[]),'分法不同，还是'+asWord(count)+'条鱼。']})
}
