import {lesson,stage,range} from '../cards.js'
import {number} from '../numbers.js'
import {numberDive,assemble} from './assembly.js'

// [top first graduation, top length, bottom first graduation, bottom length]
// The larger right endpoint often belongs to the shorter rope. Both ropes
// share a *broken* scale. Pairs with equal length start at different marks.
export const ropes=[
  [1,6,6,4],[5,3,1,6],[3,5,6,2],[7,2,2,5],
  [6,4,2,7],[2,7,7,3],[2,6,5,6],[5,4,1,4],
  [2,4,1,7],[7,2,2,6],[1,5,4,4],[5,5,1,7],
  [4,7,2,3],[1,7,6,2],[6,3,1,7],[3,4,6,5],
  [3,3,7,3],[6,5,1,5],[1,7,3,6],[6,4,1,5],
  [3,2,5,6],[8,3,1,6],[1,6,8,2],[4,4,7,2],
  // Leave fresh tied lengths and shifted origins for later review.
  [3,1,8,1],[2,2,7,2],[6,5,3,5],[7,4,3,4],
  [5,3,1,3],[8,1,2,1],[4,2,1,2],[5,6,2,6],
  [1,4,6,4],[2,3,8,3],[3,2,6,2],[1,1,5,1]
]
const unit=n=>n===2?'两':number(n)
const measure='用右端的刻度，减去左端的刻度。'
const again='右端的刻度是几？左端呢？'
const focus='上绳和下绳各长几厘米？'
const phrase='先取上绳的长度，再取下绳的长度。'
const diffTip='长的减去短的。一样长，就填零。'
const hints=['上绳的两头在哪里？','下绳的两头在哪里？']
export const spanCount=ropes.length*2
export function spans(g){
  const v=g.variant,j=Math.floor(v/2)
  const [la,a,lb,b]=ropes[j],ra=la+a,rb=lb+b
  const difference=Math.abs(a-b),west=!!(v%2)
  const bars=[[la,ra],[lb,rb]]
  const steps=[]
  if(g.hard){
    // Two separate single-digit lengths. No early verdict, and a child who
    // got one rope right can keep it without measuring it a second time.
    steps.push(assemble('numeral',focus,'先上，后下',measure,range(10),[[a,b]],{
      bars,paired:true,flip:'两段长度都对了。先填上绳，再填下绳。',restore:true,slotsText:['上','下'],unitAfter:'厘米',
      voice:[focus,phrase],helpVoice:[measure],retryVoice:[again],retry:again,
      notes:hints,response:'读两段长度',guide:'先量上绳，再量下绳。'
    }))
  }else{
    for(const i of [0,1]){
      const which=i?'下绳':'上绳',ask=which+'长几厘米？'
      steps.push(numberDive(ask,'右端刻度减去左端刻度。',i?b:a,'厘米',{
        voice:[ask,measure],helpVoice:[measure],retryVoice:[hints[i]],help:measure,
        bars,measuring:i,response:i?'量下绳':'量上绳',retry:hints[i]
      }))
    }
  }
  const text='上绳 '+a+' 厘米，下绳 '+b+' 厘米。'
  const differenceAsk='两根绳相差几厘米？'
  steps.push(numberDive(differenceAsk,text,difference,'厘米',{
    voice:['上面的绳子长'+unit(a)+'厘米。','下面的绳子长'+unit(b)+'厘米。',differenceAsk],
    help:diffTip,helpVoice:[diffTip],retryVoice:[diffTip],retry:'比的是长度，不是末端的刻度。',
    bars,compare:true,response:'求长度差'
  }))
  // The child now swims an actual interval on a fresh, offset scale.
  // A tie calls for copying a whole rope, never a zero-length segment.
  const len=difference||a,max=7,margin=1+((j*17+2)%(max-len))
  const start=west?max-margin:margin,end=start+(west?-len:len)
  const direction=west?'左':'右'
  const prompt=difference?(a>b?'把下绳补到一样长':'把上绳补到一样长'):'一样长，再量一根同样的绳'
  const draw='从刻度 '+start+' 向'+direction+'量 '+len+' 厘米。'
  const explain=(west?'向左数，刻度变小。':'向右数，刻度变大。')
  steps.push(stage('ruler',prompt,draw,explain,range(max+1).map(String),[end],{
    max,start,len,end,west,repair:true,answer:end,
    response:'向'+direction+'量一段',voice:[prompt+'。','从刻度'+number(start)+'，向'+direction+'量'+unit(len)+'厘米。'],
    helpVoice:[explain],retryVoice:['数一数中间有几个空格。',explain],retry:explain,
    guide:'点终点，或点小旗慢慢量。'
  }))
  const detail='上 '+a+' 厘米，下 '+b+' 厘米'+(difference?'，差 '+difference+' 厘米':'，一样长')
  return lesson(g,west?'向左量绳':'向右量绳',detail+'。从 '+start+' 到 '+end+'。',steps,{
    concept:+west+(difference?0:2),instance:[a,b].sort().join('.'),bars,answer:difference,reviewValue:difference||a,compareAgain:[a,b,end],
    why:measure,successVoice:[difference?'补好啦！现在两根绳一样长。':'量好啦！三根绳一样长。'],
    brief:'上绳从刻度 '+la+' 到 '+ra+'，下绳从刻度 '+lb+' 到 '+rb+'。各长几厘米？相差多少？'+draw,
    explain:detail+'。从 '+start+' 到 '+end+'。'
  })
}

