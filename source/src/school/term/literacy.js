import {contextsFor,extended,returns} from './homonyms.js'
import {echo} from './echo.js'
import {alphabet} from '../lexicon.js'
import {manySounds} from '../language.js'
import {lesson} from '../cards.js'
import {assemble} from './assembly.js'

// A hand-authored confusion set for every sampled character, in unit order.
// Never use a homophone on a sound-only prompt with no context.
const confusions=[
 '退跟 柳近 用电 啄醉 归电 谷故 每梅 羊样 摘商 跑笨 气吃 族游 湿混 走起 筒馆 话舌 恢炭 坡被 戴带 直值 组祖 桂娃 庭廷 高璃',
 '凡风 弯变 池巷 吸河 碎羽 裙羊 对认 公柏 村衫 羊祥 探沉 鸟雁 李际 龟扫 鼓各 袋带 燕鹰 令寻 却省 很跟 风板 从众 重锤 同桐',
 '红江 烧绕 葫声 题堤 敬径 酒西 波破 壁白 迎抬 棵课 句包 巨跑 真诊 客该 岩沿 弯亦 流画 味喝 分粉 打朴 侯后 汤杨 群君 合举',
 '暴爆 市希 云会 摇谣 影京 距臣 沿研 深谈 鸟乌 引稳 勾钩 泼波 谈炎 喂未 技支 刻各 隐弓 溪极 撞壮 巨医 伸申 因焰 衣靠 尺近',
 '岩研 喝河 季示 台治 言写 古姑 对功 王汪 令凉 丁钉 圣快 漫忙 舌乱 换喊 夏重 雀即 衣衰 措借 开带 活语 户护 壶胡 寒塞 谁射',
 '数搂 淋监 屋捏 疑冰 故滴 至记 镜径 坡发 效鼓 尤友 视礼 列热 氏纸 驶台 中申 圆元 羊蓝 音童 令名 力梨 由抽 遍篇 油由 未珠',
 '丹船 约钩 宗路 仓草 芒忙 暗岩 岸音 夫先 中种 军混 临林 些紫 敬经 盏盒 色决 火天 放撒 思游 间问 志到 洒西 推准 浇绕 王汪',
 '到制 反饭 先替 徐余 拆近 飘票 爪瓜 原意 堆准 始史 竖紧 更梗 剩成 趣敢 爱授 兔数 察抹 壮状 率掉 鸣乌 旁榜 街按 秤你 皮破'
].flatMap(row=>row.split(' '))
const closeLetters=new Map(alphabet.map((a,i)=>[a.letter,confusions[i]]))
const byTone=new Map()
for(const item of alphabet){
  const list=byTone.get(item.py)||[]
  list.push(item);byTone.set(item.py,list)
}
export const sameSound=[...byTone.values()].filter(a=>a.length>1)
function fill(g,orders,spare,n){
  const kept=[...new Set(orders)]
  for(const c of spare)if(kept.length<n&&!kept.includes(c))kept.push(c)
  return g.mix(kept)
}
export function decodeWord(g){
  const id=g.variant%alphabet.length,context=+(g.variant>=alphabet.length)
  const a=alphabet[id],chars=[...a.word]
  const example=context?a.alternate:a.example
  const same=byTone.get(a.py).map(t=>t.letter)
  const pool=alphabet.filter(t=>t.unit===a.unit).map(t=>t.letter)
  const similar=chars.flatMap(c=>[...(closeLetters.get(c)||'')])
  const forbidden={布袋:'带',戴上:'带',兰花:'蓝',水汽:'气'}[a.word]||''
  const spare=[...same,...closeLetters.get(a.letter),...g.mix(similar),...g.mix(pool)].filter(c=>!forbidden.includes(c))
  const tiles=fill(g,chars,spare,g.hard?6:4)
  const question=example.replace(a.word,'□'.repeat(chars.length))
  const p=assemble('retrieve','听词语，把句子补好',question,'跟着拼音选字。'+a.reading,tiles,[chars],{
    response:'听词辨字',voice:['听词语，把句子补好。','='+a.word],helpVoice:['='+a.word,example],
    retry:'再听一次。注意每个字的偏旁。',retryVoice:['再听听这个词。','='+a.word],
    guide:'依次取字。遇到重复的字，再碰一次。',highlight:a.letter,phonetics:a.reading
  })
  return lesson(g,'第 '+a.unit+' 单元听词辨字',a.word,[p],{concept:id,context,instance:g.variant,entry:a.id,word:a.word,
    example,reading:a.reading,successVoice:['='+a.word,example]})
}
// Two fresh scenes per sound contrast. A transfer must change the words
// around a blank, not merely exchange the order of the same two sentences.
const secondScenes=[
 ['小海龟在水里游。','哥哥终于归来了。'],
 ['青蛙鼓起肚子。','山谷里有回声。'],
 ['袋子里放着什么？','他戴上了眼镜。'],
 ['一条小溪穿过草地。','树根能吸水。'],
 ['鱼群游进深海。','裙子被风吹起来了。'],
 ['这里四季都很暖和。','白帆消失在天际。'],
 ['麻雀在窗边唱歌。','小船迎着风，不肯退却。'],
 ['水壶里的水喝完了。','院子里种着葫芦。'],
 ['我用镜子照了照脸。','老师向国旗敬礼。','林间小径弯弯的。'],
 ['我们和小岛的距离很近。','巨浪把小船推远了。'],
 ['我忘不了那个时刻。','我们坐客船过河。'],
 ['我们一起研究鱼的花纹。','岸边的岩石很硬。','小树长在小河沿岸。'],
 ['弟弟学会了喂鱼。','雨后有泥土的气味。'],
 ['小鱼钻进沙里，像会隐身。','星星能指引方向。'],
 ['山坡上有几只羊。','别向别人泼水。'],
 ['看看树叶的形状。','球撞上了墙。'],
 ['春天来临，冰雪融化。','快回家，别淋雨。'],
 ['路边有个停车标志。','至少要带两瓶水。'],
 ['大家开始画画。','小船在水中行驶。'],
 ['我们沿着海岸走。','天色渐渐昏暗。']
]
// Use meaning before exposing a target character or complete word.
const byMeaning={
 龟:'背上有硬壳的动物。',归:'从外面回到家。',鼓:'这里说的是向外凸起来。',谷:'两座山之间的低地。',
 袋:'一种能装东西的软包。',戴:'把东西放在头上或脸上。',溪:'一条小小的河。',吸:'把水分收进去。',
 群:'许多小鱼聚在一起。',裙:'穿在身上的衣服。',季:'想想春夏秋冬。',际:'远处天和地相接的地方。',
 雀:'常在屋前找食的小鸟。',却:'向后退的意思。',壶:'用来装水的用具。',葫:'长在藤上的果实。',
 镜:'可以照出自己的样子。',敬:'向国旗表示尊重。',径:'一条小路。',距:'两处相隔有多远。',巨:'特别大的意思。',
 刻:'指某一个时候。',客:'这里指坐船出行的人。',研:'仔细观察，想弄明白。',岩:'又大又硬的石头。',沿:'靠近河边或海边的地方。',
 喂:'把食物给小鱼吃。',味:'用鼻子可以闻到。',隐:'把自己藏起来。',引:'为别人带路。',坡:'山上倾斜的地方。',
 泼:'用力把水往外洒。',状:'指东西的外形。',撞:'用力碰到一起。',临:'说的是夜晚或春天到了。',淋:'被雨水打湿了。',
 志:'告诉人们该怎么做的图案。',至:'最少，不能再少了。',始:'一件事刚刚发生。',驶:'车或船向前走。',
 岸:'海水和陆地相接的地方。',暗:'光线很弱，看不清楚。'
}
// Shape distractors are not restricted to the 192 album entries. These
// five have the same Mandarin syllable AND tone as their target. A wrong
// meaning here must never trigger the 'listen for this sound' response.
const matchingExtras={hú:'胡',wèi:'未',zhuàng:'壮',lín:'林',shǐ:'史'}
const originalPairs=sameSound.length*4
const applications=contextsFor(sameSound)
function pairFor(g){
  if(g.variant>=originalPairs){
    const pos=g.variant-originalPairs,more=pos>=applications.length
    const {group,n,i,j}=applications[pos%applications.length]
    const a=group[i],b=group[j]
    const [word,example,note]=extended[b.letter]
    return {n,scene:more?3:2,layout:i*group.length+j,
      left:{...a,example:more?returns[a.letter][0]:a.alternate,note:more&&a.letter==='敬'?byMeaning.敬:extended[a.letter][3]},
      right:{...b,word,example:more?returns[b.letter][1]:example,note,fresh:true}}
  }
  const n=Math.floor(g.variant/4),row=sameSound[n],index=g.variant%4
  const order=index%2?[1,0]:[0,1]
  if(index>1&&row.length>2)order[+!!(index%2)]=2
  const scene=index===1||index===2?1:0
  const [left,right]=order.map(i=>({...row[i],example:scene?secondScenes[n][i]:row[i].example}))
  return {n,scene,layout:index%2,left,right}
}
export function homophone(g){
  const {n,scene,layout,left:a,right:b}=pairFor(g)
  const row=sameSound[n]
  const chars=[a.letter,b.letter]
  const question=x=>x.example.replace(x.word,x.word.replace(x.letter,'□'))
  const cue=[question(a),question(b)].join(' ')
  const near=g.mix([...(closeLetters.get(a.letter)+closeLetters.get(b.letter))])
  const spare=[...row.map(x=>x.letter),...near,...g.mix([...'排根园琴雾海踪翅'])].filter(c=>!(n===2&&c==='带'))
  const tiles=fill(g,chars,spare,g.hard?5:3)
  const read=['='+a.word,b.fresh?b.word+'。':'='+b.word]
  const p=assemble('retrieve','两处都读 '+a.py,cue,'先想「'+a.word+'」，再想「'+b.word+'」。',tiles,[chars],{
    response:'同音辨义',clozeSound:a.py,sameSound:[...row.map(x=>x.letter),...(matchingExtras[a.py]||'')],meanings:[a.note||byMeaning[a.letter],b.note||byMeaning[b.letter]],voice:['两个空的读音一样。',a.example,b.example],helpVoice:read,
    retry:'两处都要读 '+a.py+'，再看词义。',retryVoice:['两个空都要读这个音。','@'+a.py,'再想想词语的意思。',a.example,b.example],
    guide:'按顺序取字，同一个字可以再用。'
  })
  return lesson(g,'同音辨字',a.word+'　·　'+b.word,[p],{concept:n,instance:scene,context:layout,entry:a.id,also:b.id,
    explain:cue.replace('□',a.letter).replace('□',b.letter),successVoice:read,why:a.py+' · '+a.letter+'、'+b.letter})
}

// Complete words instead of giving away either pronunciation. Each trial
// includes two readings and repeats one of them, so alternating is unsafe.
const alternates=[
  ['漂浮','漂','piāo','轻轻地浮在水上。'],['花真漂亮','漂','piào','说花儿很好看。'],
  ['步行','行','xíng','用脚走路。'],['银行','行','háng','存钱和取钱的地方。'],
  ['校长','长','zhǎng','学校的负责人。'],['长绳','长','cháng','一根很长的绳子。'],
  ['数星星','数','shǔ','一颗一颗地点。'],['人数','数','shù','一共有多少人。'],
  ['折扇','折','zhé','能合起来的扇子。'],['绳子折了','折','shé','绳子断了。'],
  ['把妹妹背起来','背','bēi','让妹妹趴在自己背上，带她走。'],['背书','背','bèi','合上书，凭记忆说出来。'],
  ['归还','还','huán','把借来的东西送回去。'],['还在','还','hái','依然在这里。'],
  ['欢乐','乐','lè','心里感到很开心。'],['乐器','乐','yuè','能演奏曲子的东西。'],
  ['空地','空','kòng','有一块没用上的地方。'],['空气','空','kōng','我们呼吸时离不开它。'],
  ['冲走','冲','chōng','水把树叶带走。'],['冲着大门','冲','chòng','正对着大门。']
]
export const inSpeech=manySounds.map(([word,c,py,other,note])=>[word,c,py,note]).concat(alternates)
const orders=[[0,2,1],[3,0,1],[2,3,0],[1,3,2],[2,1,3],[3,2,0],[1,0,2],[0,3,1]]
export function sayInOrder(g){
  const n=Math.floor(g.variant/orders.length),order=orders[g.variant%orders.length]
  const row=[inSpeech[2*n],inSpeech[2*n+1],inSpeech[20+2*n],inSpeech[21+2*n]]
  const words=order.map(i=>row[i])
  const expected=words.map(w=>w[2]),letter=row[0][1]
  const cue=words.map(w=>w[0]).join('　')
  const s=assemble('phonics','依次给「'+letter+'」选读音',cue,words.map(w=>w[2]).join(' → '),
    g.mix([row[0][2],row[1][2]]),[expected],{
      response:'词中定音',mark:letter,voice:['默读这三处。按顺序选出标记的字的读音。'],
      retry:'看看每处的意思。同一个音可以选几次。',retryVoice:['同一个音可以选好几次。先想每个词的意思。'],
      guide:'同一个读音可以多次选择。',helpVoice:words.map(w=>w[0]+'。'),notes:words.map(w=>w[3])
    })
  const annotated=words.map(([text,letter,py])=>({text,letter,py}))
  const extra=g.hard?echo(g,n,row):null
  return lesson(g,'多音字「'+letter+'」',extra?letter+' 读 '+extra.py+'　找齐了！':cue,extra?[s,extra.s]:[s],{concept:n,instance:g.variant,reading:expected.join(' '),
    annotated,successVoice:extra?extra.voice:words.map(w=>w[0]+'。'),
    ...(extra?{extraSounds:extra.samples,reviewValue:extra.target,chosenSounds:extra.matches,
      brief:cue+'。依次给「'+letter+'」注音。再圈出读 '+extra.py+' 的两处。　'+extra.s.picks.map(p=>p.label).join('　')}:{})})
}

// Six strands of collocation. Every short context is original.
export const contexts=[
 ['一□大雁，一□大山。','群座','朵匹棵','天上有许多大雁。山高高的。','一群大雁，一座大山。'],
 ['一□泪珠，一□浪花。','颗朵','座棵条','泪珠圆圆的，浪花像花朵。','一颗泪珠，一朵浪花。'],
 ['一□军舰，一□白马。','艘匹','座颗朵','军舰在海上开，白马在地上跑。','一艘军舰，一匹白马。'],
 ['一□帆船，一□海风。','艘阵','座粒朵','船在海面上，风一阵一阵地来。','一艘帆船，一阵海风。'],
 ['口□了，想□水。','渴喝','河何可','感觉嘴里干，是三点水旁。','口渴了，想喝水。'],
 ['天放□了。小鱼睁开眼□。','晴睛','清青情','先看日字旁，再看目字旁。','天放晴了。小鱼睁开眼睛。'],
 ['□水能流动，□山不会跑。','清青','晴情睛','三点水常和水有关。','清水能流动，青山不会跑。'],
 ['树□摇动，船□升起。','枝帆','支凡技','先找和树木有关的字。','树枝摇动，船帆升起。'],
 ['我把鱼竿拿□，安□地等着。','稳静','隐净争','手不能抖，周围没有声音。','我把鱼竿拿稳，安静地等着。'],
 ['水面很平□，岸上很干□。','静净','争清晴','先说没有波浪，再说没有脏东西。','水面很平静，岸上很干净。'],
 ['小鸟□开翅膀，向远处飞□。','展去','站区巨','先把翅膀打开，再飞向远方。','小鸟展开翅膀，向远处飞去。'],
 ['弟弟□起水桶，姐姐□开大门。','提推','题堤椎','提和推都是手的动作。','弟弟提起水桶，姐姐推开大门。'],
 ['把外衣□在身上，把帽子□在头上。','穿戴','待袋代','上衣穿在身上，帽子戴在头上。','把外衣穿在身上，把帽子戴在头上。'],
 ['拿起雨□，走进雨□。','伞中','散钟众','先拿一件遮雨的东西。','拿起雨伞，走进雨中。'],
 ['一□鱼竿，一□气球。','根个','跟张匹','鱼竿细长，气球圆圆的。','一根鱼竿，一个气球。'],
 ['□上船后，小船开始航□。','登行','灯型形','上船叫登船。小船在水里前进。','登上船后，小船开始航行。'],
 ['树叶随风□，小船顺水□。','飘漂','票标瓢','一个在风中，一个在水里。','树叶随风飘，小船顺水漂。'],
 ['□着画笔，□下海面。','拿画','划花化','先拿起画笔，再画一幅画。','拿着画笔，画下海面。'],
 ['把鱼□放好，再去□鱼。','钩钓','勾约沟','两个字都有金字旁。','把鱼钩放好，再去钓鱼。'],
 ['□旗升起，大家立正□礼。','国敬','围镜径','想想升旗时的动作。','国旗升起，大家立正敬礼。'],
 ['先把手洗干□，再坐下听故□。','净事','静争是','洗手是为了除去脏东西。','先把手洗干净，再坐下听故事。'],
 ['我□住绳子，船才没有□走。','抓漂','瓜飘爪','手要用力。船在水上。','我抓住绳子，船才没有漂走。'],
 ['天□了，我们□上雨衣。','阴穿','因音窗','乌云来了，可能会下雨。','天阴了，我们穿上雨衣。'],
 ['□起头，□天空中的星星。','抬数','台树合','一个动作是向上看，一个是计数。','抬起头，数天空中的星星。']
]
const further=[
 ['一□高山，一□海鸥。','座群','山和岛都可以用座，许多海鸥在一起。'],
 ['一□白云，一□珍珠。','朵颗','像花一样的云，像珠子一样圆。'],
 ['一□小马，一□大船。','匹艘','马用匹，船用艘。'],
 ['一□风吹来，一□船靠岸。','阵艘','风一阵一阵地吹，船一艘一艘地来。'],
 ['小羊想□水，它太□了。','喝渴','先是嘴巴的动作，再是缺水的感觉。'],
 ['睁开眼□一看，天□了。','睛晴','先看目字旁，再看日字旁。'],
 ['□草旁有一条□澈的小溪。','青清','草的颜色和水的样子不同。'],
 ['船上的白□被树□挡住了。','帆枝','白帆在船上，树枝长在树上。'],
 ['安□的夜里，小船停□了。','静稳','夜里没有声音，船停得不再摇晃。'],
 ['沙滩很干□，小岛很安□。','净静','一个是没有脏东西，一个是没有声音。'],
 ['蝴蝶飞□哪里了？快□开地图。','去展','先问去哪里，再把地图展开。'],
 ['双手□开门，□起一桶水。','推提','门向前动，水桶向上动。'],
 ['把帽子□在头上，把衬衫□在身上。','戴穿','头上戴，身上穿。'],
 ['雨□有一把红□。','中伞','先说在雨里，再说遮雨的东西。'],
 ['一□皮球，一□木棍。','个根','皮球圆圆的，木棍细又长。'],
 ['海上航□后，我们□上小岛。','行登','先在水面前进，再上岛。'],
 ['小船□在湖上，红旗□在风中。','漂飘','一个在水面，一个在风里。'],
 ['先□一幅画，再□给老师看。','画拿','用笔画好后，才能拿去给人看。'],
 ['爷爷要去□鱼，先找鱼□。','钓钩','前面是动作，后面是工具。'],
 ['向老师□礼，把□旗升起。','敬国','先做敬礼的动作，再升旗。'],
 ['故□讲完了，小手洗干□了。','事净','先讲故事，再洗手。'],
 ['木板□在水面，小猴□住了它。','漂抓','水面上的动作和手的动作不一样。'],
 ['我□好外衣，天忽然□了。','穿阴','先说身上的动作，再说天气。'],
 ['先□清楚，再□头回答。','数抬','一个动作是计数，一个是向上看。']
]
for(let i=0;i<further.length;i++){
  const [text,solution,help]=further[i]
  const filled=[...solution].reduce((s,c)=>s.replace('□',c),text)
  contexts.push([text,solution,contexts[i][2],help,filled])
}

// For repeated practice some scenes need the same character twice, and
// some require three actions. Reversing the previous two letters cannot
// solve the set. All dialogue and directions are original to this voyage.
const applied=[
 ['一□白鸽飞过一□桥，落在一□高塔上。','群座座','许多白鸽一起飞。桥和高塔都不会动。'],
 ['一□星，一□花，一□珍珠。','颗朵颗','中间是花。两头的东西看起来圆圆的。'],
 ['一□黑马，两□白马，一□渔船。','匹匹艘','先看岸上的马，再看水上的船。'],
 ['一□客船开来，响起一□掌声。','艘阵','前面是船，后面是传来的声音。'],
 ['我很□，□了水，就不□了。','渴喝渴','两头说缺水的感觉，中间是嘴巴的动作。'],
 ['雨过天□。小鹿睁开了眼□。','晴睛','先看天气，再看小鹿的眼睛。'],
 ['□澈的溪水绕过□山，流过□草地。','清青青','先说水很干净，再说山和草的颜色。'],
 ['风吹动了树□，也吹起了船□。','枝帆','一个长在树上，一个能借风的力量。'],
 ['风停了。船停□了，四周很安□。','稳静','小船不再摇晃，耳边没有声音。'],
 ['平□的湖边很安□，小路很干□。','静静净','前两处说平静和安静，最后一处说没有灰尘。'],
 ['我□开画纸，画下远□的小船。','展去','先把纸打开，再画下越走越远的小船。'],
 ['我□起水桶，□开小门。','提推','水桶向上，门向前。'],
 ['把大衣□在身上，把围巾□在脖子上。','穿戴','想一想，衣服和围巾分别用什么动作。'],
 ['雨□，一把花□向我移来。','中伞','先说周围在下雨，再找挡雨的东西。'],
 ['一□竹竿，一□皮球，一□木棒。','根个根','竹竿和木棒细长，皮球圆。'],
 ['旅客□上客船。客船在海上航□。','登行','先上船，再在海里前进。'],
 ['白云在空中□，树叶在水上□。','飘漂','先看天上，再看水面。'],
 ['我□出纸，□起笔，□了一条小鱼。','拿拿画','先把工具取来，最后在纸上画。'],
 ['我去□鱼，鱼□上挂着水草。','钓钩','第一个是活动，第二个是工具的名字。'],
 ['□旗升起时，哥哥和我一起□礼。','国敬','先想哪面旗升起，再想少先队员的动作。'],
 ['我听完故□，把书桌擦干□。','事净','耳朵听故事，双手擦桌子。'],
 ['我□住了小船，它才没有顺水□走。','抓漂','第一空表示用力抓，第二空和水有关。'],
 ['天空□沉沉的。弟弟□上外套。','阴穿','看一看天色，再看衣服的动作。'],
 ['先□头看灯，再□清有几盏。','抬数','灯在上面，要知道有几盏还得计数。']
]
const contrastScenes=[
 ['岸边有一□石塔，远处有一□石桥。','座座','这两处都是建筑物。'],
 ['一□白云，一□野花。','朵朵','云和花都可以用同一个量词。'],
 ['岸上有一□马。水里有一□船，船上还有两□马。','匹艘匹','马在岸上或船上，都用同一个量词。'],
 ['一□海风吹来，带来一□歌声。','阵阵','风和歌声都是一阵一阵的。'],
 ['妹妹口□了，先□牛奶，又□了水。','渴喝喝','先说缺水的感觉，再看两个动作。'],
 ['早晨天放□了，中午还是□天。','晴晴','两处都在说有太阳的天气。'],
 ['河水很□，一点也不浑，能看□河底。','清清','前面说水不浑，后面说看得明白。'],
 ['桃树□上有嫩芽。小鸟站在树□上。','枝枝','两处都是树木的一部分。'],
 ['先把梯子放□，再□稳地站好。','稳稳','梯子不能晃，人也不能晃。'],
 ['夜深了。风平浪□，四周很安□。','静静','风浪停了，声音也小了。'],
 ['小鸟□开双翅，向小岛飞□。蝴蝶也跟了过□。','展去去','先张开翅膀，再向远处飞。'],
 ['□起一桶水，□开门，把水□进屋。','提推提','用手把水桶提起来，门要向前推。'],
 ['妹妹□着帽子，还□着围巾。','戴戴','两件东西都戴在身上。'],
 ['雨□，妈妈撑着花□，我撑着红□。','中伞伞','在雨里，两个人各有一件挡雨的东西。'],
 ['一□小树枝，一□长绳子。','根根','两样东西都长长的。'],
 ['上午□上小岛，下午□上山顶。','登登','两次都是走到高处，或者从船上到岸上。'],
 ['叶子□在水面，纸船也□在水面。','漂漂','留意两个动作都在水面上。'],
 ['我用彩笔先□一片海，再□一条船。','画画','两次都用彩笔在纸上作画。'],
 ['鱼□挂在树上。我取下鱼□。','钩钩','两处都是钓鱼用的工具。'],
 ['升□旗，行队礼。向□旗□礼。','国国敬','前两处是同一面旗，最后是动作。'],
 ['我听完故□，收好故□书，把桌子擦干□。','事事净','先听故事，再收书，最后擦桌子。'],
 ['木板顺水□来，我□住木板，弟弟□住我的手。','漂抓抓','一块木板浮在水上，两个人都用手抓紧。'],
 ['上午是□天，下午天还□着。','阴阴','两处都在说没有阳光的天气。'],
 ['妹妹□起头。我也□起了头。','抬抬','两个人都想看看天上的东西。']
]
for(const [i,row] of [...applied,...contrastScenes].entries()){
  const [text,solution,help]=row
  const filled=[...solution].reduce((s,c)=>s.replace('□',c),text)
  const prior=contexts[i%24]
  const pool=[...new Set(prior[1]+prior[2])].filter(l=>!solution.includes(l)).join('')
  contexts.push([text,solution,pool,help,filled])
}

export function pairFit(g){
  const [text,solution,extra,help,filled]=contexts[g.variant]
  const tiles=fill(g,[...solution],[...extra],g.hard?5:4)
  const s=assemble('retrieve',solution.length===3?'补好三个空':'补好两个空',text,help,tiles,[[...solution]],{
    response:'词语搭配',voice:[solution.length===3?'按顺序补好三个空。同一个字可以再用。':'读一读，按顺序补好两个空。'],helpVoice:[help],retry:'放回句子里，读一遍。意思通顺吗？',
    retryVoice:['放回句子里，读一遍。意思通顺吗？'],guide:'按顺序选字，同一个字可以再用。'
  })
  return lesson(g,'语境搭配 · '+[...contexts[g.variant%24][1]].join('、'),filled,[s],{concept:g.variant%24,
    instance:g.variant,successVoice:[filled]})
}
export const literacySizes={soundcase:originalPairs+2*applications.length,polycase:10*orders.length,recover:alphabet.length*2,wordfit:contexts.length}
