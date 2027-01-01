import {lesson,stage} from '../cards.js'
import {numberDive} from './assembly.js'
// An original miniature reference book. The page belongs to this game.
// Every distractor in a lookup belongs to the SAME index and residual count.
// Group entries are [character, remainder, reading, example word, explanation].
const shelves=[
 ['氵',4,[
   ['沟','勾','gōu','山沟','山间低处'],['沙','少','shā','沙子','细小石粒'],['沐','木','mù','沐浴','洗澡']]],
 ['氵',6,[
   ['洋','羊','yáng','海洋','大片海水'],['浇','尧','jiāo','浇花','给花洒水'],['浑','军','hún','浑水','有泥沙的水']]],
 ['木',4,[
   ['松','公','sōng','松开','不再抓紧'],['枫','风','fēng','枫叶','枫树的叶'],['板','反','bǎn','木板','扁平木片'],['枝','支','zhī','树枝','树干上的枝条']]],
 ['扌',5,[
   ['抬','台','tái','抬头','仰起头'],['拍','白','pāi','拍手','两手相击'],['拉','立','lā','拉近','拉到跟前']]],
 ['艹',4,[
   ['花','化','huā','花费时间','用掉时间'],['芬','分','fēn','芬芳','香气好闻'],['芽','牙','yá','发芽','长出嫩芽']]],
 ['艹',5,[
   ['苗','田','miáo','树苗','幼小的树'],['苦','古','kǔ','辛苦','费力劳累'],['英','央','yīng','英勇','非常勇敢']]],
 ['囗',4,[
   ['园','元','yuán','果园','种果树的地'],['围','韦','wéi','围住','从四周挡住'],['困','木','kùn','困了','想睡觉']]],
 ['心',4,[
   ['忽','勿','hū','忽然','突然'],['态','太','tài','态度','对事的看法和表现'],['忠','中','zhōng','忠心','一心一意为人做事']]]
]
const partVoice={氵:'三点水',木:'木字旁',扌:'提手旁',艹:'草字头',囗:'大口框',心:'心字底'}
const pageSequence='板芬枫沟花忽浑浇苦困拉苗沐拍沙松抬态围芽洋英园枝忠'
export const library=shelves.flatMap(([rad,strokes,group],shelf)=>group.map(([letter,rest,py,word,meaning])=>{
  const page=pageSequence.indexOf(letter)+11
  if(page===10)throw Error('No page for '+letter)
  return {letter,rest,py,word,meaning,rad,strokes,page,shelf}
}))
const choices=['氵','木','扌','艹','囗','心','日','土','亻','口','忄']
const countRadical={氵:3,木:4,扌:3,艹:3,囗:3,心:4}
const differentShape={氵:'冫',木:'禾',扌:'木',艹:'竹',囗:'口',心:'忄'}
export function register(g){
  const v=g.variant,item=library[v],{rad,strokes,page,word,rest,meaning,letter,py,shelf}=item
  const pool=library.filter(x=>x.shelf===shelf)
  const icon=differentShape[rad]
  const extras=g.take(choices.filter(x=>x!==rad&&x!==icon),g.hard?3:2)
  const name=partVoice[rad],lookup='小字典 · 查「'+letter+'」'
  const a=stage('gate','先查部首目录',lookup,'找'+name+'「'+rad+'」。',g.mix([rad,icon,...extras]),[rad],{
    response:'找部首',reference:true,voice:['查海底小字典，先找到这个字的部首。'],helpVoice:['找'+name+'。'],
    retry:'看看这个字的左边、上面、外面或下面。',retryVoice:['想一想，部首在哪里？']})
  const radCount=countRadical[rad]
  const directory=stage('gate','部首「'+rad+'」本身有几画？','部首目录 · '+name,'只数部首。'+name+'有 '+radCount+' 画。',g.mix(['2 画','3 画','4 画','5 画']),[radCount+' 画'],{
    response:'数部首笔画',voice:['这个部首本身有几画？'],helpVoice:['先数部首，别把其他部分算进去。'],retry:'这一步只数部首本身。',radCount})
  const b=numberDive('去掉部首，还剩几画？','「'+letter+'」 去掉 「'+rad+'」',strokes,'画',{
    voice:['去掉部首，还剩几画？'],helpVoice:['去掉部首，只数剩下的笔画。'],
    help:'只数「'+rest+'」，共 '+strokes+' 画。',retry:'部首的笔画不算进去。',response:'数余笔'})
  const c=numberDive('看检字表，去第几页？','找「'+letter+'」 · '+rad+'部 · 部外 '+strokes+' 画',page,'页',{
    wordIndex:pool,voice:['在检字表里找到这个字，再取它的页码。'],helpVoice:['找到这个字，看旁边的页码。'],
    help:'「'+letter+'」旁写着 '+page+'。',retry:'看页码，不是看笔画数。',response:'查检字表'})
  const meaningHint=word+'，意思是'+meaning+'。'
  const d=stage('gate','「'+word+'」是什么意思？','海底小字典 · 第 '+page+' 页　'+letter+' '+py,meaningHint,
    g.mix(pool.map(a=>a.meaning)),[meaning],{
      definition:true,response:'理解词义',voice:[word+'。','这个词是什么意思？'],helpVoice:[meaningHint],
      retry:'放在词语里，想一想它的意思。',retryVoice:['放在词语里，想一想它的意思。']})
  return lesson(g,'部首查字法',letter+' '+py+'　'+word+' · '+meaning,[a,directory,b,c,d],{
    concept:['氵','木','扌'].includes(rad)?0:rad==='艹'?1:rad==='囗'?2:3,
    instance:v,entryRef:item,why:name+'，再查 '+strokes+' 画。',successVoice:[meaningHint]})
}

