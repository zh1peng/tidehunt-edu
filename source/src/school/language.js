import {alphabet} from './lexicon.js'
import {lesson,choose,stage} from './cards.js'

// Introductory initials + finals from year 1. Exclude whole-syllable reading
// items from splitting. Initial voice cues are the classroom 呼读音.
export const syllables=[
 ['h','ǎi','海'],['f','ān','帆'],['l','ǚ','旅'],['sh','ēn','深'],['b','ō','波'],['d','ī','滴'],
 ['ch','ōng','冲'],['k','ǒu','口'],['g','ǔ','鼓'],['m','àn','慢'],['sh','ān','山'],['q','í','旗'],
 ['z','ǒu','走'],['zh','ū','珠'],['p','ō','坡'],['l','ín','林'],['x','ī','溪'],['t','án','潭'],
 ['n','í','泥'],['r','è','热'],['s','ōng','松'],['c','ǎo','草'],['ch','á','茶'],['j','ìn','近']
]
const soundGroups=[
 ['mā','má','mǎ','mà','妈麻马骂'],
 ['bā','bá','bǎ','bà','八拔把爸'],
 ['shī','shí','shǐ','shì','狮石使市'],
 ['tāng','táng','tǎng','tàng','汤糖躺烫'],
 ['yī','yí','yǐ','yì','衣姨椅意'],
 ['yú','yǔ','yù','yū','鱼雨玉淤']
]
const waves=['一声','二声','三声','四声']
const accent=/[āēīōūǖ]|[áéíóúǘ]|[ǎěǐǒǔǚ]|[àèìòùǜ]/
export const toneIndex=py=>['āēīōūǖ','áéíóúǘ','ǎěǐǒǔǚ','àèìòùǜ'].findIndex(s=>s.includes(py.match(accent)?.[0]||'!'))
export const toneOfVariant=v=>toneIndex(soundGroups[Math.floor(v/4)][v%4])
const rootFamilies=[
 ['氵','和水有关','海洋湾溪滴泳江河','大海里有水，小溪里也有水。'],
 ['木','和树木有关','松杉枫树枝板林柏','树枝和木板都和树木有关。'],
 ['扌','手的动作','提抬折推抓拍拾拉','用手推，也能用手拉。'],
 ['口','嘴的动作','吹吃喝唱叫喊吐咬','开口唱，用嘴吹。'],
 ['忄','心情感受','怕慌惊情惜忧恨恼','害怕和吃惊都是心里的感受。'],
 ['艹','和植物有关','草花苗荷芦葫芽茶','小草和荷花都是植物。']
]
export const radicalRows=[
 ['洋','氵','羊',6,'海洋'],['松','木','公',4,'松树'],['抬','扌','台',5,'抬头'],
 ['铜','钅','同',6,'铜铃'],['枫','木','风',4,'枫叶'],['沟','氵','勾',4,'山沟'],
 ['板','木','反',4,'木板'],['拍','扌','白',5,'拍手'],['枝','木','支',4,'树枝'],
 ['坡','土','皮',5,'山坡'],['泡','氵','包',5,'水泡'],['浇','氵','尧',6,'浇水'],
 ['泼','氵','发',5,'泼水'],['浑','氵','军',6,'浑水'],['晒','日','西',6,'晒太阳'],
 ['惊','忄','京',8,'吃惊']
]
// The full phrase is a unique answer in its context. The sound is played
// only after the child has had a chance to choose the reading.
export const manySounds=[
 ['漂流','漂','piāo','piào','木片跟着水移动。'],['漂亮','漂','piào','piāo','说海星很好看。'],
 ['行驶','行','xíng','háng','小船向前开。'],['一行字','行','háng','xíng','字排成一排。'],
 ['长大','长','zhǎng','cháng','小鱼的身体变大。'],['长短','长','cháng','zhǎng','比较两根线。'],
 ['数一数','数','shǔ','shù','一条、两条，接着数。'],['数字','数','shù','shǔ','写在尺子上的数字。'],
 ['折纸','折','zhé','shé','把纸对折。'],['树枝折了','折','shé','zhé','树枝断了。'],
 ['背上书包','背','bēi','bèi','把书包背起来。'],['后背','背','bèi','bēi','身体后面的部分。'],
 ['还书','还','huán','hái','把书送回去。'],['还有','还','hái','huán','一部分留下来了。'],
 ['快乐','乐','lè','yuè','开心地游动。'],['音乐','乐','yuè','lè','听见了好听的曲子。'],
 ['空闲','空','kòng','kōng','有时间休息。'],['天空','空','kōng','kòng','抬头能看见云。'],
 ['冲浪','冲','chōng','chòng','顺着浪往前滑。'],['冲着我笑','冲','chòng','chōng','朝着我。']
]
export const fillRows=[
 ['一□小船','条','匹','朵','船在水面行驶。','一条小船'],
 ['一□鱼','群','座','片','许多鱼一起游。','一群鱼'],
 ['一□珍珠','颗','张','条','小小的，圆圆的。','一颗珍珠'],
 ['一□小岛','座','位','棵','和高山用一样的量词。','一座小岛'],
 ['一□浪花','朵','根','条','浪花像盛开的花。','一朵浪花'],
 ['一□海草','棵','匹','座','想想小树用的量词。','一棵海草'],
 ['小鱼□出水面。','跳','喝','挂','小鱼往上一跃。','小鱼跳出水面。'],
 ['礁石挡住路，快□开！','绕','唱','喝','从旁边过去。','礁石挡住路，快绕开！'],
 ['想喝水，口□了。','渴','喝','河','感觉嘴里很干。','想喝水，口渴了。'],
 ['小□流入大海。','河','何','荷','和水有关，有三点水。','小河流入大海。'],
 ['雨停了，天□了。','晴','睛','情','太阳出来了。','雨停了，天晴了。'],
 ['海龟睁开眼□。','睛','晴','请','看看哪一个带目字旁。','海龟睁开眼睛。'],
 ['太阳下山，天变□了。','暗','亮','高','光慢慢少了。','太阳下山，天变暗了。'],
 ['小船离岸越来越□。','远','冷','甜','小船正驶向大海深处。','小船离岸越来越远。'],
 ['水很□，能看见水底。','清','青','晴','水里没有泥沙。','水很清，能看见水底。'],
 ['海风轻轻地□。','吹','捉','推','树叶在风中摇动。','海风轻轻地吹。']
]

export const stations={贝壳:'shell',水母:'jelly',海草:'weed',珊瑚:'fan',金蝶鱼:'butterfly',海葵鱼:'clown',蓝鱼:'tang',小红鱼:'anthias'}
const object=name=>({label:name,art:stations[name]})
// Navigation clues are entirely original. Some express order in reverse so
// simply swimming to nouns from left to right is not always sufficient.
export const readings=[
 ['先看贝壳，再找水母。','贝壳 水母','海草','先做前面说的事。'],
 ['跟上金蝶鱼，再去珊瑚旁。','金蝶鱼 珊瑚','海草','先找金蝶鱼。'],
 ['先穿过海草，再去找蓝鱼。','海草 蓝鱼','水母','先经过海草。'],
 ['小红鱼在前，海葵鱼在后。','小红鱼 海葵鱼','金蝶鱼','按从前往后的顺序。'],
 ['去找水母前，先摸摸珊瑚。','珊瑚 水母','贝壳','注意“先”字的位置。'],
 ['看过蓝鱼以后，再去海草丛。','蓝鱼 海草','小红鱼','先看过什么？'],
 ['别去海草丛，跟着蓝鱼找贝壳。','蓝鱼 贝壳','海草','海草丛不用去。'],
 ['先看小红鱼，最后去找金蝶鱼。','小红鱼 金蝶鱼','海葵鱼','最后才找金蝶鱼。'],
 ['要到贝壳旁，得先经过海草。','海草 贝壳','珊瑚','先经过海草，才能到贝壳旁。'],
 ['先找海葵鱼，再去看水母。','海葵鱼 水母','蓝鱼','谁是第一站？'],
 ['从珊瑚出发，经过蓝鱼，去找贝壳。','珊瑚 蓝鱼 贝壳','','从珊瑚开始。'],
 ['找到海草，去看水母，最后去珊瑚旁。','海草 水母 珊瑚','','一小段一小段地读。']
]
const clues=[
 ['小鱼怕被发现，想躲进长长的绿叶里。','海草','贝壳','水母','找绿色的叶子。'],
 ['她有两扇硬硬的门，能把珍珠藏在里面。','贝壳','海草','小红鱼','谁能合拢硬壳？'],
 ['水里有把透明小伞，伞下拖着长长的线。','水母','珊瑚','海草','找像伞一样的伙伴。'],
 ['小鱼听说，金色的伙伴背上有一块黑斑。','金蝶鱼','蓝鱼','小红鱼','看看金黄色的身体。'],
 ['它不会游，像海底展开的一把红扇子。','珊瑚','小红鱼','海草','要找红色的扇形。'],
 ['橙色的小鱼穿着白条纹的衣服。它是谁？','海葵鱼','金蝶鱼','蓝鱼','白色的条纹很显眼。'],
 ['蓝鱼留了一封信，说它就在绿叶丛里等我。','海草','贝壳','珊瑚','信里说的绿叶在哪里？'],
 ['海水一上一下，透明的小伞也一开一合。','水母','金蝶鱼','贝壳','看看谁有透明的身体。'],
 ['珍珠滚进两片硬壳里，小鱼想把它找回来。','贝壳','珊瑚','海草','去哪里找珍珠？'],
 ['它的身体像晴天的海，尾巴边上还有一点黄。','蓝鱼','小红鱼','海葵鱼','先看蓝色的身体。']
]
const alike={海:'每梅',睛:'晴情',晴:'睛清',洋:'样羊',帆:'凡风',松:'公林',枝:'技支',颗:'课棵',板:'饭反',渴:'喝河',沟:'勾钩',迎:'近运',嘴:'唱叫',岛:'鸟乌',溪:'河浪',汽:'气吃',铜:'同桐',群:'羊样',湾:'弯变',慢:'漫忙',临:'归监',岸:'岩崖',舟:'丹船',层:'云会',影:'景彩',钟:'中种'}
const homographs=new Set([...manySounds.map(a=>a[1]),...'奔杉提冲瀑枯泼尽弄称空散兴乘着为便大藏把得分转角处正看种省重好发和调给曲扁漂折背还数行系朝干当将间藏号冲只卡落乐还似地']
)
export const cnSizes={glyph:alphabet.length,words:alphabet.length,sound:syllables.length,tones:soundGroups.length*4,root:18,
  lookup:radicalRows.length,meaning:fillRows.length,poly:manySounds.length,read:readings.length,infer:clues.length}
const byLetter=new Map(alphabet.map(x=>[x.letter,x]))
const keyOf=c=>byLetter.get(c)?.py
// Keep distractors to the same unit where possible. Any two targets that can
// have the requested reading are filtered out (including optional polyphony).
function glyph(g){
  const a=alphabet[g.variant]
  const safe=b=>b!==a.letter&&!homographs.has(b)&&keyOf(b)!==a.py&&keyOf(b)
  const pool=alphabet.filter(x=>x.unit===a.unit).map(x=>x.letter).filter(safe)
  const familiar=[...(alike[a.letter]||'')].filter(safe)
  const near=g.mix(familiar).slice(0,g.hard?1:0)
  const spare=g.take(pool.filter(b=>!near.includes(b)),g.size-1-near.length)
  const choices=g.mix([a.letter,...near,...spare]).map(label=>{
    const b=byLetter.get(label)
    return {label,reading:b.py,word:b.word,why:label+' 读 '+b.py+'，再找 '+a.py+'。'}
  })
  const q=stage('glyph','听一听，找汉字',a.py,'找「'+a.word+'」的「'+a.letter+'」。',choices,[a.letter],
    {voice:['找一找。','@'+a.py],helpVoice:['='+a.word,'@'+a.py],glyph:a.letter})
  return lesson(g,'拼音 '+a.py,a.letter+' · '+a.word,[q],{entry:a.id,word:a.word,reading:a.py,successVoice:['@'+a.py,'='+a.word]})
}
function words(g){
  const a=alphabet[g.variant],letters=[...a.word],unit=new Set(letters)
  const pool=alphabet.filter(b=>!unit.has(b.letter)&&!a.reading.split(' ').includes(b.py)&&!homographs.has(b.letter))
  const n=Math.max(0,Math.min(4-unit.size,g.hard?2:1))
  const list=g.mix([...unit,...g.take(pool,n).map(x=>x.letter)])
  const q=stage('word','按顺序，找齐这个词',a.reading,'按顺序找「'+a.word+'」。',list,letters,
    {order:true,slots:letters.length,voice:['听词语，按顺序找字。','='+a.word],helpVoice:['='+a.word],retry:'接着找下一个字。'})
  return lesson(g,'听音组词',a.word,[q],{entry:a.id,word:a.word,reading:a.reading,example:a.example,successVoice:['='+a.word,a.example]})
}
function sound(g){
  const [head,end,letter]=syllables[g.variant],sy=head+end
  const closeness={sh:'s',s:'sh',z:'zh',zh:'z',c:'ch',ch:'c',h:'f',f:'h',n:'l',l:'n',g:'k',b:'p',t:'d',k:'g',p:'b',x:'q',m:'n',d:'t',q:'x',r:'l',j:'q'}
  const finals=['ā','ī','ǔ','ǚ','ǎi','ǎo','àn','ōng','ín','ēn','ān','è','ēng']
  const parts=[head,end]
  const pool=g.mix([...parts,closeness[head],...g.take(finals.filter(x=>x!==end),g.hard?1:0)])
  const q=stage('spell','先声母，再韵母',letter+'　'+sy,'先找 '+head+'，再找 '+end+'。',pool,parts,
    {order:true,slots:2,voice:['先找声母，再找韵母。','@'+sy],helpVoice:['@'+head,'@'+end,'@'+sy],
      retry:'看音节的开头和后半段。'})
  return lesson(g,'拼音复习',head+' ＋ '+end+' → '+sy,[q],{successVoice:['@'+head,'@'+end,'@'+sy]})
}
function tones(g){
  const row=soundGroups[Math.floor(g.variant/4)]
  const i=g.variant%4,sy=row[i],letter=row[4][i],tone=toneIndex(sy),name=waves[tone]
  const help=['高高平平','从低往高','先降再升','从高往下'][tone]
  const q=choose(g,'听声调，跟上浪花',letter+' · '+name,help+'，读 '+sy+'。',sy,row.slice(0,4),{
    kind:'tone',voice:['听一听，找出这个音。','@'+sy],helpVoice:[name+'。','@'+sy],tone})
  return lesson(g,'声调复习',letter+'　'+sy+' · '+name,[q],{successVoice:['@'+sy]})
}
const radicalNames={氵:'三点水',木:'木字旁',扌:'提手旁',口:'口字旁',忄:'竖心旁',艹:'草字头',钅:'金字旁',土:'提土旁',日:'日字旁'}
function root(g){
  const [rad,meaning,chars,why]=rootFamilies[g.variant%rootFamilies.length]
  const other=g.mix(rootFamilies.filter(row=>row[0]!==rad)).slice(0,g.hard?2:1)
  const offset=Math.floor(g.variant/rootFamilies.length)
  const goals=[chars[offset],chars[[5,3,7][offset]]]
  const all=g.mix([...goals,...other.map(a=>g.item([...a[2]]))])
  const q=stage('root','找出两个同家族的字',rad+'  ·  '+meaning,why,all,goals,
    {rad,voice:['找出两个有相同偏旁的字。'],helpVoice:[why],countText:'同伴'})
  return lesson(g,'偏旁 '+rad,goals.join('、')+' 都有 '+rad,[q],{rad,successVoice:['这两个字，都有'+radicalNames[rad]+'。']})
}
function lookup(g){
  const [c,rad,rest,strokes,word]=radicalRows[g.variant]
  const a=choose(g,'先找部首',c+'　'+word,'看看左边的「'+rad+'」。',rad,['木','氵','土','口','扌','钅','日','忄'],
    {kind:'gate',voice:['先找到这个字的部首。'],helpVoice:['看看字的左边。']})
  const b=choose(g,'去掉部首，还剩几画？',c+' → '+rad+' ＋ '+rest,'只数「'+rest+'」，有 '+strokes+' 画。',strokes,[3,4,5,6,7,8,9],{
    kind:'gate',voice:['去掉部首，还剩几画？'],helpVoice:['去掉部首，只数剩下的笔画。'],unit:'画',answer:strokes})
  return lesson(g,'模拟查字',c+' 查 '+rad+'，再查 '+strokes+' 画',[a,b],{rad,successVoice:['去掉'+radicalNames[rad]+'，还剩'+'零一二三四五六七八九'[strokes]+'画。']})
}
function poly(g){
  const [word,c,py,other,note]=manySounds[g.variant]
  const a=choose(g,'这个字怎么读？',word,note,py,[other],{kind:'tone',mark:c,voice:['想一想，在这个词里，标出的字怎么读？'],helpVoice:[note],phonetic:true})
  return lesson(g,'读准多音字',word+' · '+py,[a],{word,reading:py,successVoice:['@'+py,word+'。']})
}
function meaning(g){
  const [s,c,a,b,help,done]=fillRows[g.variant]
  const voice=g.variant<6?'给'+s.slice(2)+'找个合适的量词。':[
    '小鱼是怎么冲出水面的？','礁石挡住了路，怎么走呢？','想喝水了。该用哪个字？',
    '什么流入了大海？','雨停了，天气怎么样了？','眼睛的第二个字是哪一个？',
    '太阳下山，天怎么样了？','船向海里开。想想看，离岸是近，还是远？','能看见水底。用哪个字形容这里的水？',
    '海风在轻轻地做什么？'
  ][g.variant-6]
  const q=choose(g,'找合适的字',s,help,c,[a,b],{kind:'fish',voice:[voice],helpVoice:[help],sentence:done})
  return lesson(g,'读懂词句',done,[q],{successVoice:[/[。！]/.test(done)?done:done+'。']})
}
function read(g){
  const [text,path,other,note]=readings[g.variant]
  const seq=path.split(' ')
  const options=g.mix([...seq,...(other&&g.hard?[other]:[])]).map(object)
  const q=stage('path','照着信里的路线游',text,note,options,seq,{order:true,route:seq,voice:[text],helpVoice:[note],retry:'看看“先”和“再”，按信里的顺序游。'})
  return lesson(g,'读短句，找路线',seq.join(' → '),[q],{successVoice:[seq.join('，')+'。']})
}
function inference(g){
  const [text,answer,b,c,why]=clues[g.variant]
  const ask=['小鱼躲在哪里？','什么能藏珍珠？','这把小伞是什么？','要找哪种鱼？','红扇子是什么？','要找哪种鱼？','蓝鱼在哪里等我？','小伞是什么？','去哪里找珍珠？','要找哪种鱼？'][g.variant]
  const q=choose(g,ask,text,why,object(answer),[object(b),object(c)],{
    kind:'path',voice:[text,ask],helpVoice:[why],inference:true})
  return lesson(g,'从线索想一想',answer+' · '+why,[q],{successVoice:[answer+'。',why]})
}
const generators={glyph,words,sound,tones,root,lookup,poly,meaning,read,infer:inference}
export const makeLanguage=g=>generators[g.skill](g)
