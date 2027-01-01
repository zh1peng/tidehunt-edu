import {lesson,stage,range} from '../cards.js'
import {directions,number} from '../numbers.js'
import {numberDive} from './assembly.js'

export const fieldSizes={broken:48,atlas:96,shoaldata:36}
const positions=[[3,7],[4,8],[2,8],[1,6],[4,5],[2,9],[3,6],[5,7],[2,5],[5,6],[1,8],[3,9]]
const fragments=[35,68,47,28,46,57,38,18,73,64,87,29]
export function broken(g){
  const v=g.variant,form=v%4,j=Math.floor(v/4)
  const [left,len]=positions[j],right=left+len
  const lengthAsk='这段线长多少厘米？'
  const mark=['读尺量长度','找右端','找左端','凑足一米'][form]
  const k=fragments[j]
  const ask=[lengthAsk,'右端在刻度几？','左端在刻度几？','还差多少厘米够 1 米？'][form]
  const cue=['看看两端的刻度。','从金点向右量 '+len+' 厘米','从金点向左量 '+len+' 厘米','一条绳子长 '+k+' 厘米'][form]
  const ans=[len,right,left,100-k][form]
  const tip=['右端刻度减去左端刻度。','左端的刻度，加上线段的长度。','右端的刻度，减去线段的长度。','一米，等于一百厘米。'][form]
  const message=['终点的数不是长度，要数小格。','向右走，刻度会变大。','向左走，刻度会变小。','要用同一个长度单位。'][form]
  const spoken=[
    ['看两端的刻度。',lengthAsk],
    ['从金点向右量'+number(len)+'厘米。',ask],
    ['从金点向左量'+number(len)+'厘米。',ask],
    ['一条绳子长'+number(k)+'厘米。','还差多少厘米够一米？']
  ][form]
  const unit=form===0||form===3?'厘米':''
  const formula=[right+' － '+left,left+' ＋ '+len,right+' － '+len,'100 － '+k][form]
  const s=numberDive(ask,cue,ans,unit,{response:mark,help:tip,retry:message,voice:spoken,helpVoice:[tip],
    retryVoice:[message],scale:form===3?{metre:k}:{left,right,form,max:12}})
  return lesson(g,mark,formula+' ＝ '+ans+(unit?' '+unit:''),[s],{concept:form,instance:j,why:tip,
    successVoice:[tip],bounds:{left,right,len,k}})
}
const markers=[
  [['贝壳','shell'],['海草','weed'],['珊瑚','fan']],
  [['海草','weed'],['珊瑚','fan'],['水母','jelly']],
  [['珊瑚','fan'],['水母','jelly'],['贝壳','shell']]
]
const bearing=i=>directions[i].name
const relative=(left,right,i)=>left+'在'+right+'的'+bearing(i)+'边。'
// IDs 0..23 keep their original routes. For each pair of direction
// words, all four combinations of subject and reference are now possible.
// The printed order is varied, too. Knowing just "west, north" is insufficient.
export function atlas(g){
  const v=g.variant,u=Math.floor(v%24/8),k=v%8,pattern=Math.floor(v/24)
  const [home,middle,far]=markers[u]
  const first=k%4,second=(first+(k<4?1:3))%4
  const x=(first+(pattern&1?2:0))%4,y=(second+(pattern&2?2:0))%4
  const from=far[0],via=middle[0],to=home[0]
  const out=pattern&1?relative(to,via,first):relative(via,to,first)
  const there=pattern&2?relative(via,from,second):relative(from,via,second)
  const back1=(y+2)%4,back2=(x+2)%4
  const way='从'+from+'出发，经过'+via+'，到'+to+'。'
  const phrases=pattern&&(u+k+pattern)%2?[there,out]:[out,there]
  const legs=[[from,via,there,back1,pattern&2],[via,to,out,back2,pattern&1]].map(([a,b,line,d,straight],i)=>{
    const tip=straight?'从后面说的地方出发，方向不变。':'从前面说的地方出发，方向要反过来。'
    const help='从'+a+'向'+bearing(d)+'，到'+b+'。'
    return {a,b,line,d,straight:!!straight,help,
      title:'从'+a+'到'+b,
      response:straight?'按图辨方向':'调换参照物',
      guide:'从'+a+'出发，游到'+b+'。',
      retry:'从'+a+'出发。'+(straight?'按这句说的方向游。':'要把这句的方向反过来。'),
      voice:i?['到了'+a+'。',line,'现在去找'+b+'。']:g.hard?[...phrases,way]:[line,way],
      helpVoice:[line,tip,'向'+bearing(d)+'。'],
      retryVoice:[line,tip]}
  })
  const s=stage('compass',from+' → '+via+' → '+to,phrases.join(''),legs[0].help,
    directions.map(d=>({label:d.name,...d})),[back1,back2],{
      order:true,reuse:true,response:'相对方向',atlas:{home,middle,far,x,y,pattern},legs,
      voice:legs[0].voice,nextVoice:legs[1].voice,
      helpVoice:legs[0].helpVoice,retryVoice:legs[0].retryVoice
    })
  const path=bearing(back1)+' → '+bearing(back2)
  return lesson(g,'换个地方看方向',from+'出发，向'+bearing(back1)+'，再向'+bearing(back2),[s],{
    concept:0,instance:x+(y===(x+1)%4?0:4),context:pattern,why:path,
    parentAnswer:legs.map(q=>q.help).join(''),
    successVoice:['向'+bearing(back1)+'。','向'+bearing(back2)+'。']
  })
}
const schools=[['金蝶鱼','butterfly'],['蓝鱼','tang'],['小红鱼','anthias']]
const counts=[[3,7,5],[8,3,6],[6,4,9],[7,5,8],[2,8,6],[7,4,3],[4,2,8],[9,7,3],[5,8,6],[6,9,2],[4,8,9],[7,3,9]]
export function figures(g){
  const j=Math.floor(g.variant/3),k=g.variant%3
  const rows=counts[j].map((n,i)=>({label:schools[i][0],key:schools[i][1],n}))
  const a=rows[(j+k)%3],b=rows[(j+k+1)%3]
  const [high,low]=a.n>b.n?[a,b]:[b,a]
  const question=[
    high.label+'比'+low.label+'多几条？',
    a.label+'和'+b.label+'一共有几条？',
    high.label+'游走几条，就和'+low.label+'一样多？'
  ][k]
  const relation=['比一比两行相差几格。','只把问到的两行合起来。','大的数减去小的数。'][k]
  const ans=k===1?a.n+b.n:high.n-low.n
  const note=k===1?a.n+' ＋ '+b.n:high.n+' － '+low.n
  const s=numberDive('看图，每格代表一条鱼',question,ans,'条',{
    response:['读图比较','按类别求和','读图补差'][k],dataRows:g.mix(rows),pair:[a.key,b.key],
    voice:['一格代表一条鱼。',question],help:relation,helpVoice:[relation],retry:'先找题目里的两种鱼，再数格子。',
    retryVoice:['先找题目里的两种鱼，再数格子。']
  })
  return lesson(g,'用图表解决问题',note+' ＝ '+ans+' 条',[s],{
    concept:k,instance:j,successVoice:[relation],why:relation,readings:[a.n,b.n]
  })
}
