import {stations} from '../language.js'
import {lesson,stage} from '../cards.js'

// The recorded passage never names the solution separately before arrival.
// The line with a red herring remains on screen at the second/third stop.
export const letters=[
 ['先后','海草是最后一站。到它那里以前，先看贝壳，再找蓝鱼。','贝壳 蓝鱼 海草','水母','把最后一站留到末尾。'],
 ['先后','到水母那里以前，先经过珊瑚。看完水母，再去找金蝶鱼。','珊瑚 水母 金蝶鱼','海草','珊瑚要排在水母前面。'],
 ['先后','三个朋友排队。小红鱼在队尾。蓝鱼游在海葵鱼前面。请从队头开始点名。','蓝鱼 海葵鱼 小红鱼','金蝶鱼','先找游在海葵鱼前面的伙伴。'],
 ['先后','从海草出发。找贝壳前，记得先去珊瑚旁取信。','海草 珊瑚 贝壳','水母','先出发，再取信，最后找贝壳。'],
 ['先后','贝壳前面一站是水母，水母前面一站是蓝鱼。从第一站游起。','蓝鱼 水母 贝壳','珊瑚','谁排在水母前面？'],
 ['先后','最后和蓝鱼见面。第一站不是水母，而是珊瑚。水母在中间。','珊瑚 水母 蓝鱼','贝壳','看清楚，谁在中间？'],
 ['先后','看完金蝶鱼才看小红鱼。看金蝶鱼前，先去海草丛。','海草 金蝶鱼 小红鱼','海葵鱼','哪一站在金蝶鱼前面？'],
 ['先后','三个朋友排队。蓝鱼在最后，海葵鱼紧跟着小红鱼。从前往后找。','小红鱼 海葵鱼 蓝鱼','金蝶鱼','紧跟着，就是排在它的后面。'],
 ['判断','小鱼想先躲起来，再取珍珠。海草能藏身，珍珠藏在贝壳里。','海草 贝壳','水母 蓝鱼','藏好身体以后，再去取珍珠。'],
 ['判断','想点亮小灯，得先拿钥匙。水母守着灯，蓝鱼带着钥匙。','蓝鱼 水母','贝壳 海草','先找带钥匙的朋友。'],
 ['判断','信在珊瑚旁，地图在海草下。先拿地图，才能按图取信。','海草 珊瑚','金蝶鱼 水母','先拿到地图，才能按图找信。'],
 ['判断','小红鱼想找同伴。蓝鱼知道同伴在哪里。先去问路，再把消息告诉小红鱼。','蓝鱼 小红鱼','贝壳 海草','想一想，谁知道路？'],
 ['判断','碰到贝壳就摇铃，见到珊瑚就升旗。请先升旗，再摇铃。','珊瑚 贝壳','水母 蓝鱼','先做升旗的动作。'],
 ['判断','海草旁能休息，贝壳旁有食物。小鱼饿了，打算吃饱再睡觉。','贝壳 海草','水母 金蝶鱼','饿了先要找食物。'],
 ['判断','水母负责开门，海葵鱼负责送信。门开了，信才能送进去。先后找谁？','水母 海葵鱼','蓝鱼 珊瑚','门还没开，信能送进去吗？'],
 ['判断','红旗在蓝鱼手里，蓝旗在小红鱼手里。先拿蓝旗，再去拿红旗。','小红鱼 蓝鱼','海葵鱼 金蝶鱼','想一想，哪条鱼拿着蓝旗？'],
 ['推断','第一站像一把透明的小伞。下一站有两扇硬门，门里藏着珍珠。','水母 贝壳','海草 珊瑚','透明的小伞在水里一开一合。'],
 ['推断','先找穿着橙白条纹衣服的伙伴，再跟着它去找海底的绿叶。','海葵鱼 海草','小红鱼 珊瑚','先看鱼身上的条纹。'],
 ['推断','别去贝壳那里。先去海底的红扇子旁，再找像透明小伞的伙伴。','珊瑚 水母','贝壳 海草','红扇子长在海底。'],
 ['推断','先找金黄色、带黑斑的鱼，再去找和晴天的天空颜色相近的鱼。','金蝶鱼 蓝鱼','海葵鱼 小红鱼','先看金黄色，再看天空的颜色。'],
 ['推断','信落进两片硬壳之间。去拿信，再把它送到长长的绿叶丛里。','贝壳 海草','水母 珊瑚','哪里有两片硬壳？'],
 ['推断','先游到像小伞的朋友身边，再找小红鱼。不要碰海底的红扇子。','水母 小红鱼','贝壳 珊瑚','颜色相近，要找会游的红色小鱼。'],
 ['推断','先找海草。离开绿叶后去看红扇子，最后才找藏着珍珠的伙伴。','海草 珊瑚 贝壳','水母','海草是绿叶，红扇子是第二站。'],
 ['推断','贝壳是终点。先找到蓝鱼，经过一把会游的透明小伞，再去终点。','蓝鱼 水母 贝壳','海草','透明小伞排在终点前面。']
]
// Read for cause/meaning, then physically visit the source of evidence.
// Each clue supports a single contextual interpretation.
const causes=[
 ['海草旁的细沙被卷了起来，水变浑了。珊瑚旁却能看见水底。','浑','不清','很冷','很浅','海草','去找看不清水底的地方。','看不见水底，是因为水里有沙子。'],
 ['海草旁亮堂堂的。贝壳旁一片昏暗，连尾巴也看不清。','昏暗','光线很弱','声音很小','水很深','贝壳','哪里看不清自己的尾巴？','尾巴也看不清，说明光线很弱。'],
 ['水母把走丢的蓝鱼带了回来。大家看到蓝鱼，才松了口气。','松了口气','放心了','饿了','累了','水母','谁帮助了走丢的伙伴？','伙伴回来了，大家就不担心了。'],
 ['蓝鱼见路难走就回头了。金蝶鱼没有退却，继续在前面带路。','退却','往后退','游得快','停下等人','金蝶鱼','去找一直坚持带路的朋友。','它没有往后退，一直在带路。'],
 ['小虾看见天敌海葵鱼就躲进沙里。刚才蓝鱼来时，它可没躲。','天敌','会吃它的动物','一起玩的伙伴','指路的朋友','海葵鱼','小虾害怕谁？','小虾害怕被吃掉，所以躲起来。'],
 ['小红鱼离队了。蓝鱼去报信，水母陪着小红鱼，等到妈妈赶来。','陪着','在它身边','躲着它','向它问路','水母','谁留在小红鱼身边等妈妈？','一直在身边，直到它找到妈妈。'],
 ['蓝鱼为迷路的小红鱼指引了方向。水母轻声安慰小红鱼。','指引','告诉它怎么走','拦住去路','跟在后面','蓝鱼','谁给小红鱼指了路？','迷路的时候，有伙伴给它指路。'],
 ['小红鱼冲过海草，怕撞上前面的珊瑚，赶紧放慢了速度。','放慢','变得慢些','游得更快','转身离开','珊瑚','游到它想避开的地方。','它怕撞上东西，游得慢了一些。']
]
export const passageCount=letters.length+causes.length
function fromEvidence(g){
  const index=g.variant-letters.length
  const [text,word,meaning,no,also,name,ask,help]=causes[index]
  const first=stage('gate','这里的「'+word+'」是什么意思？',text,help,g.mix([meaning,no,also]),[meaning],{
    definition:true,response:'理解词义',voice:[text,'这个词是什么意思？'],retry:'再看看前后两句话。',helpVoice:[help],retryVoice:[text]})
  const choices=['贝壳','海草','珊瑚','水母','蓝鱼','海葵鱼','小红鱼','金蝶鱼'].filter(x=>x!==name)
  const often=choices.filter(x=>text.includes(x))
  const mix=g.mix([name,...[...often,...g.mix(choices.filter(x=>!often.includes(x)))].slice(0,g.hard?3:2)])
  const second=stage('path',ask,text,help,mix.map(label=>({label,art:stations[label]})),[name],{
    inference:true,response:'词义线索',voice:[ask],retry:'回到信里找线索。',helpVoice:[help,ask],retryVoice:[text,ask]})
  return lesson(g,'词义与依据',word+' · '+meaning+'　→　'+name,[first,second],{
    concept:3,instance:g.variant,why:help,successVoice:[help]})
}
export function passage(g){
  if(g.variant>=letters.length)return fromEvidence(g)
  const [type,text,path,other,tip]=letters[g.variant]
  const route=path.split(' '),spare=other.split(' ')
  const all=g.mix([...route,...spare.slice(0,g.hard?2:1)])
  const marks=all.map(label=>({label,art:stations[label]}))
  const question=stage('path','读信，按顺序游 '+route.length+' 站',text,tip,marks,route,{
    order:true,inference:true,route,response:'阅读'+type,voice:[text],helpVoice:[tip],
    retry:'先别急，看一看信里的线索。',retryVoice:['再听一遍。',text]})
  return lesson(g,'短文'+type,route.join(' → '),[question],{
    concept:Math.floor(g.variant/8),instance:g.variant,why:tip,successVoice:[tip]})
}

