import {stage,lesson} from '../cards.js'
import {stations} from '../language.js'
import {assemble} from './assembly.js'

// Each script has a speaker A, listener B and sometimes a third fish C.
// Store the two roles separately. A complete retelling may start with
// either the sender or the recipient. Speaker and subject can differ.
const names=['蓝鱼','小红鱼','海葵鱼','金蝶鱼']
const stories=[
 ['A对B说：“我把信送给了你。”','A','B','信'],
 ['A对B说：“我收到了你送的灯。”','B','A','灯'],
 ['A对B说：“谢谢你送我的信！”','B','A','信'],
 ['A对B说：“你手里的灯是我送给你的。”','A','B','灯'],
 ['A问B：“你收到我送的画了吗？”B点点头。','A','B','画'],
 ['A对B说：“你送我的球真好看！”','B','A','球'],
 ['A对B说：“我把你送我的画挂起来了。”','B','A','画'],
 ['A对B说：“我送你的球在这里。”','A','B','球'],

 ['A对B说：“C把信送给了我。”','C','A','信'],
 ['A对B说：“我给C送了一盏灯。”','A','C','灯'],
 ['A对B说：“我把信送给了C。”','A','C','信'],
 ['A对B说：“我收到了C送的灯。”','C','A','灯'],
 ['A对B说：“我把C送我的画收好了。”','C','A','画'],
 ['A对B说：“球是我送给C的。”','A','C','球'],
 ['A对B说：“C很喜欢我送给它的画。”','A','C','画'],
 ['A对B说：“我很喜欢C送给我的球。”','C','A','球'],

 ['A对B说：“你把信送给了C。”','B','C','信'],
 ['A对B说：“C送你的灯亮了。”','C','B','灯'],
 ['A对B说：“你收到了C送的信。”','C','B','信'],
 ['A对B说：“你送给C的灯真亮！”','B','C','灯'],
 ['A对B说：“C很喜欢你送给它的画。”','B','C','画'],
 ['A对B说：“球是C送给你的。”','C','B','球'],
 ['A对B说：“你把C送你的画挂得真高！”','C','B','画'],
 ['A对B说：“你给C送了个球。”','B','C','球'],

 ['A看见B从C那里接过了信。','C','B','信'],
 ['B经过A身边，把灯送给了C。','B','C','灯'],
 ['C等在桥边。B把信送给了A。','B','A','信'],
 ['A收到了B送的灯。C帮忙点亮了它。','B','A','灯'],
 ['B帮A挂好了C送给A的画。','C','A','画'],
 ['送球的是C，接球的是B。A在拍手。','C','B','球'],
 ['A送给C的画，B也很喜欢。','A','C','画'],
 ['B接住了A送给它的球，C在一旁拍手。','A','B','球']
]
const tips=[
 '谁在说话，谁就是“我”。听它说话的就是“你”。',
 '先看谁在说话。“我”就是开口说话的伙伴。',
 '先看看谁在听。话里的“你”就是它。',
 '留意是谁把东西交出去，谁把东西接过来。'
]
const guides=['先找送东西的伙伴。再去找收到东西的伙伴。']
const sequences=[
 [0,1,2,3],[1,3,0,2],[2,0,3,1],[3,2,1,0],
 [2,1,3,0],[0,3,2,1],[3,0,1,2],[1,2,0,3]
]
export const postCount=stories.length
export function post(g){
  const v=g.variant,concept=Math.floor(v/8)
  const [model,from,to,gift]=stories[v]
  const cast=sequences[v%8].map(i=>names[(i+concept)%4])
  const entity=k=>cast[k.charCodeAt(0)-65]
  const story=model.replace(/[ABC]/g,entity)
  const a=entity(from),b=entity(to)
  const verb='把'+gift,suffix='送的'+gift
  const direct=[a,verb,'送给',b],reverse=[b,'接过',a,suffix]
  const solution=direct.join('')+'。',alternate=reverse.join('')+'。'
  const tip=tips[concept],challenge=g.hard
  const choices=g.mix(challenge?names:cast.slice(0,3))
  const marks=choices.map(label=>({label,art:stations[label]}))
  const route=[a,b]
  const s=stage('path','先找送'+gift+'的，再找收'+gift+'的',story,tip,marks,route,{
    order:true,route,inference:true,response:concept===3?'分清收送':'分清说听',
    post:{gift,from:a,to:b},voice:[story.replace('：“','，').replaceAll(/[“”]/g,''),guides[0]],retry:tip,retryVoice:[tip.replaceAll(/[“”]/g,'')],helpVoice:[tip.replaceAll(/[“”]/g,''),guides[0]]
  })
  const guide=challenge?'可以从送的说起，也可以从收的说起。':'先说是谁送的。'
  const answer=challenge?[direct,reverse]:[direct]
  const blocks=g.mix(challenge?[...direct,'接过',suffix]:[...direct,cast.find(c=>c!==a&&c!==b)])
  const pieces=blocks.map(label=>stations[label]?{label,art:stations[label]}:{label})
  const next=assemble('retrieve','用四块词，拼成一句话',story,guide,pieces,answer,{
    retell:{a,b},response:'连词成句',voice:['把刚才的事说清楚。用四块词，拼成一句话。',guide],
    helpVoice:[guide,solution],secondVoice:challenge?[guide,alternate]:null,retry:'把话读通顺，再看谁送给了谁。',retryVoice:['把话读通顺，再看谁送给了谁。'],guide
  })
  return lesson(g,'谁送给了谁',solution,[s,next],{
    concept,instance:v,context:gift,post:{gift,story,from:a,to:b,listener:cast[1],speaker:cast[0]},
    reviewValue:names.indexOf(a)*4+names.indexOf(b),retell:answer.map(parts=>parts.join('')+'。'),
    brief:story+'　'+s.ask+'。再用四块词说清楚。　'+blocks.join('　'),
    parentAnswer:a+' → '+b+'。'+solution+(challenge?' 也可说　'+alternate:''),
    explain:solution,successVoice:[solution]
  })
}
