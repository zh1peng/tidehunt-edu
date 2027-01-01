import {stage,lesson} from '../cards.js'
import {stations} from '../language.js'
import {assemble} from './assembly.js'

// The words admit more than one intonation. The sender specifies one
// reading; which part was asked about and which was reported changes the
// actual next destination. There is no "preferred punctuation" without a
// communicative intention, and no imitation of an excerpt or test.
const facts=[
  ['蓝鱼拿着灯','小红鱼拿着灯','蓝鱼','小红鱼'],
  ['海草旁有钥匙','珊瑚旁有钥匙','海草','珊瑚'],
  ['金蝶鱼知道路','海葵鱼知道路','金蝶鱼','海葵鱼'],
  ['贝壳里有信','海草旁有信','贝壳','海草'],
  ['小红鱼来过了','海葵鱼来过了','小红鱼','海葵鱼'],
  ['蓝鱼在等我','水母在等我','蓝鱼','水母'],
  ['珊瑚旁有船','海草旁有船','珊瑚','海草'],
  ['水母能带路','金蝶鱼能带路','水母','金蝶鱼']
]
const surprise=[
  ['珊瑚发光了','海草发光了','珊瑚','海草'],
  ['蓝鱼会写字','海葵鱼会写字','蓝鱼','海葵鱼'],
  ['贝壳在唱歌','水母在唱歌','贝壳','水母'],
  ['小红鱼飞起来了','蓝鱼飞起来了','小红鱼','蓝鱼'],
  ['金蝶鱼赢了','小红鱼赢了','金蝶鱼','小红鱼'],
  ['海草开花了','珊瑚开花了','海草','珊瑚'],
  ['水母会跳舞','蓝鱼会跳舞','水母','蓝鱼'],
  ['金蝶鱼带回了宝石','海葵鱼带回了宝石','金蝶鱼','海葵鱼']
]
// One utterance, first addressing a companion by name. Explicitly
// request one sentence with a short pause, not two separate sentences.
const calls=[
 ['蓝鱼','能带我去找水母吗','？','水母',0],
 ['海葵鱼','我刚从海草旁回来','。','海草',1],
 ['小红鱼','你看那边的珊瑚多美呀','！','珊瑚',0],
 ['金蝶鱼','你从贝壳那里来吗','？','贝壳',1],
 ['水母','我想去看看蓝鱼','。','蓝鱼',0],
 ['蓝鱼','你捧来的贝壳真大呀','！','贝壳',1],
 ['小红鱼','请问海草在哪里','？','海草',0],
 ['金蝶鱼','我把灯放在珊瑚旁了','。','珊瑚',1],
 ['海葵鱼','水母的舞跳得多好呀','！','水母',0],
 ['水母','你看见小红鱼了吗','？','小红鱼',1],
 ['蓝鱼','贝壳里有一颗珍珠','。','贝壳',0],
 ['小红鱼','你种的海草长得真高呀','！','海草',1]
]
const longer=[
 ['蓝鱼','这盏灯是你的吗','？','真漂亮','！','蓝鱼'],
 ['金蝶鱼','你的尾巴真美呀','！','我能画下来吗','？','金蝶鱼'],
 ['海葵鱼','我找到信了','。','你想看看吗','？','海葵鱼'],
 ['水母','你在等我吗','？','我来接你了','。','水母'],
 ['蓝鱼','今天的海水真清呀','！','你看到海草了吗','？','海草'],
 ['金蝶鱼','你喜欢珊瑚吗','？','它真美呀','！','珊瑚'],
 ['小红鱼','你听见水母的歌了吗','？','我听见了','。','水母'],
 ['海葵鱼','我收到了蓝鱼的信','。','你收到了吗','？','蓝鱼']
]
const moods={'？':'发问','。':'平静说明','！':'表示惊叹'}
const meanings={
  '？':'想知道答案，用问号。','。':'平静地说一件事，句末用句号。',
  '！':'这里要读出惊叹的语气，用感叹号。','，':'一句话还没说完，称呼后面短暂停顿。'
}
const signs=['，','。','？','！']
const pairInstructions=['先平静说明，再发问','先发问，再平静说明','先表示惊叹，再发问','先发问，再表示惊叹']
const targets=['去找问句里提到的伙伴或景物。','去找陈述句里提到的伙伴或景物。','去找感叹句里提到的伙伴或景物。']
const stationKeys=Object.keys(stations)
const spoken=t=>t
const early='先读一遍，按要求补上标点。'
const retry='看看要求，读出说话的语气。'
const divider='只写一句话。称呼后停一下。'
export const signalCount=(facts.length+surprise.length)*2+calls.length+longer.length
function message(v){
  if(v<32){
    const j=Math.floor(v/2),index=j%8,gasp=j>=8
    const [a,b,x,y]=(gasp?surprise:facts)[index]
    const question=v%2?0:1
    const answer=gasp?'！':'。'
    const pauses=question===0?['？',answer]:[answer,'？']
    const mood=pairInstructions[2*Number(gasp)+v%2]
    const seek=([1,3,4,6].includes(index))?0:gasp?2:1
    const who=seek===0?question:1-question
    const at=[x,y][who]
    const ask=targets[seek]
    return {parts:[a,b],mood,lead:[mood+'。'],pauses,goal:gasp?1:0,sample:index,ask,route:[at],choices:[x,y]}
  }
  if(v<44){
    const [name,phrase,end,where,rev]=calls[v-32]
    const mood='一句话，先称呼，再'+moods[end]
    const route=rev?[where,name]:[name,where]
    const ask=rev?'先找后面提到的，再找开头叫的伙伴。':'先找开头叫的伙伴，再找后面提到的。'
    return {parts:[name,phrase],mood,lead:[divider,'接着'+moods[end]+'。'],pauses:['，',end],goal:2,sample:v,ask,route,choices:[name,where]}
  }
  const [name,a,one,b,two,at]=longer[v-44]
  const moodsAfter='先'+moods[one]+'，再'+moods[two]
  const ask=at===name?'开头在叫谁？':v===48?targets[0]:'去找话里另外提到的伙伴或景物。'
  return {parts:[name,a,b],mood:'称呼后稍停。'+moodsAfter,lead:['称呼后面稍微停一下。',moodsAfter+'。'],
    pauses:['，',one,two],goal:3,sample:v,ask,route:[at],choices:stationKeys.filter(s=>(name+a+b).includes(s))}
}
export function signal(g){
  const m=message(g.variant)
  const {parts,mood,pauses,ask,route,choices}=m
  const complete=parts.map((p,i)=>p+pauses[i]).join('')
  const write=pauses.map((sign,i)=>g.hard||pauses.length===2||i?'□':sign)
  const cue=parts.map((p,i)=>p+write[i]).join('')
  const needed=pauses.filter((_,i)=>write[i]==='□')
  const signsInPlay=g.hard?signs:signs.filter(t=>t!=='，'||needed.includes('，'))
  const guide='依次穿过标点光圈。'
  const notes=needed.map(x=>meanings[x])
  // The first pairs would be ambiguous without the requested intonation.
  // For a letter with question particles, let the reader locate each
  // clause. State the intended kinds of speech, never their order.
  let task=mood,intro=m.lead
  if(g.hard&&m.goal===3){
    task=pauses.includes('！')?'信里有问话，也有赞叹':'信里有问话，也有平静的说明'
    intro=[m.lead[0],task+'。','哪一句在问？请自己找一找。']
    task='称呼后稍停。'+task.replace('信里有','有').replace('，也有','和')
  }
  if(g.hard&&m.goal===2){
    task=pauses[1]==='。'?'用一句话平静地告诉伙伴':'给这一句话补两个标点'
    intro=[task+'。']
  }
  const start=assemble('gate',task,cue,notes[0],g.mix(signsInPlay),[needed],{
    signal:true,restore:true,notes,guide,response:'按语气加标点',voice:[early,...intro],
    helpVoice:notes,retryVoice:[retry,...m.lead],retry:task===mood?retry:mood+'。'
  })
  const places=g.mix([...choices,...g.mix(stationKeys.filter(s=>!choices.includes(s))).slice(0,(g.hard?4:3)-choices.length)])
  const marks=places.map(label=>({label,art:stations[label]}))
  const look=m.goal<=1?'问号前面是问句。再看另一句的标点。':'开头叫的是谁？再往后读。'
  const s=stage('path',ask.replace('。',''),complete,look,marks,route,{
    order:true,inference:true,route,response:'按句意寻路',
    voice:[spoken(complete),ask],helpVoice:[look,ask],retryVoice:[look],retry:look
  })
  return lesson(g,'标点传音',complete,[start,s],{
    concept:m.goal,instance:m.sample,reviewValue:pauses.join(''),
    pauses,parts,explain:complete,why:look,successVoice:[spoken(complete)],
    brief:task+'。'+cue+'　'+ask,parentAnswer:complete+'　'+route.join(' → ')
  })
}
