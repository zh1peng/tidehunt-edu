import {reefs} from '../catalog.js'
import {routes} from './topics.js'

// Each memento represents a real voyage, irrespective of the amount of
// support used. These unscored questions are conversations, not voice input.
export const keepsakes=[
 ['朝霞粉',[1,.46,.34],
   '“海”和“洋”都有三点水。还能想到别的字吗？',
   '比如江河的“江”，小溪的“溪”。'],
 ['海草绿',[.17,1,.53],
   '一片叶子，一片云。你还能说出一片什么呢？',
   '比如一片草地，一片大海。'],
 ['月光银',[.91,.99,1],
   '把六颗珍珠平均分给两只贝壳。每只分几颗？',
   '每只三颗。三颗加三颗，一共六颗。'],
 ['水母紫',[.86,.42,1],
   '向北游一格，再向南游一格。现在在哪里？',
   '又回到了起点。北和南的方向相反。'],
 ['暖流金',[1,.67,.12],
   '你的一拃有多长？和家人一起量一量吧。',
   '把手张开，量一量大拇指尖到中指尖的距离。'],
 ['星海蓝',[.19,.73,1],
   '一颗星星有五个尖。三颗这样的星星有几个尖？',
   '三个五相加，等于十五。']
].map(([color,tint,ask,talk],index)=>({color,tint,ask,talk,index}))
export function earned(data,i){
  return data.collection?.includes(i)||Object.values(data.visits).some(v=>v[i]>0)
}

export const modeVoice={
  cn:['语文。','听拼音，找汉字。'],
  math:['数学。','跟着鱼群，数一数。'],
  mix:['混合。','语文和数学，一起玩。']
}
export const gemStatus=(data,i)=>earned(data,i)?(data.charm===i?'wear':'stored'):'locked'
export const storyVoice=i=>[reefs[i].name+'。',routes[i].story]
export function gemVoice(i,status){
  const name=routes[i].treasure+'。'
  const color=keepsakes[i].color
  if(status==='locked')return [name,'去'+reefs[i].name+'探险，就能找到它。']
  if(status==='wear')return [name,'游起来，身后会有'+color+'的泡泡。']
  return [name,'带上它，就能吹出'+color+'的泡泡。']
}

