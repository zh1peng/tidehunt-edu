import {validSplits} from './pace.js'
// All lengths are in world units (ten units ≈ one centimetre).
export const clamp = (v, lo=0, hi=1) => Math.min(hi, Math.max(lo,v))
export const mix = (a,b,t) => a+(b-a)*t
export const damp = (a,b,k,dt) => mix(a,b,1-Math.exp(-k*dt))
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
export const TAU = Math.PI*2
export const num = n => Math.round(n).toLocaleString('en-US')
export const two = n => String(n).padStart(2,'0')
export const time = n => two(Math.floor((n+1e-7)/60))+':'+two(Math.floor((n+1e-7)%60))
export function preciseTime(n){
  const ticks=Math.ceil((n-1e-7)*10)
  return time(ticks/10)+'.'+(ticks%10)
}
export const rnd = seed => {
  let x = seed >>> 0
  return () => {
    x += 0x6D2B79F5
    let t = x
    t = Math.imul(t ^ t>>>15,t|1)
    t ^= t + Math.imul(t ^ t>>>7,t|61)
    return ((t ^ t>>>14)>>>0)/4294967296
  }
}
export const fishes = {
  sunfin:{ name:'星斑鳃鲈', en:'Coral trout', len:94, speed:0, xp:0, height:.255, note:'橙红色的背上布满蓝斑。短距离爆发时，张开的下颌能把猎物和海水一起吸入。' },
  sprat:{ name:'银鳀', en:'Anchovy', len:48, speed:70, xp:2, height:.162, note:'鳞片像镜子一样闪动。跟着它们的队形横穿鱼群，最容易积攒连猎。' },
  anthias:{ name:'紫霞花鮨', en:'Lyretail anthias', len:63, speed:90, xp:3, height:.197, note:'偏爱结队游弋，受到惊吓会迅速散开。先绕到队首，再回身冲刺。' },
  butterfly:{ name:'金蝶鱼', en:'Butterflyfish', len:75, speed:62, xp:4, height:.397, note:'尾柄旁的黑色眼斑会误导天敌。身体扁而高，转身灵活。' },
  tang:{ name:'粉蓝刺尾鱼', en:'Powder blue tang', len:116, speed:84, xp:6, height:.31, note:'明黄背鳍和蓝色体侧极易辨认。第一次长大后就能反过来捕食它。' },
  clown:{ name:'海葵鱼', en:'Anemonefish', len:70, speed:83, xp:4, height:.25, note:'白色条带在阴影中依然很醒目。它会突然折返，好好把握冲刺时机。' },
  lantern:{ name:'蓝点灯笼鱼', en:'Lanternfish', len:57, speed:102, xp:3, height:.17, note:'身体上排着一列小小的发光器。追着蓝色光点，就能在深处找到它。' },
  mahi:{ name:'鲯鳅', en:'Mahi-mahi', len:122, speed:125, xp:7, height:.17, note:'金绿色的体色会随着光线变化。它爱在激流里加速，可以在前方截击。' },
  tuna:{ name:'蓝鳍金枪鱼', en:'Bluefin tuna', len:163, speed:117, xp:10, height:.215, note:'月牙形的尾鳍带来强劲推力。侧身绕开攻击，等第二次长大后再追它。' },
  cuda:{ name:'大魣', en:'Great barracuda', len:168, speed:130, xp:11, height:.121, note:'善于蓄势突袭。看见红色的冲锋预警，横向切出它的进攻路线。' },
  grouper:{ name:'巨石斑', en:'Giant grouper', len:211, speed:85, xp:17, height:.237, note:'珊瑚礁边的大口伏击者。长到最后一档，它的地盘就归你了。' },
  marlin:{ name:'旗鱼', en:'Sailfish', len:218, speed:145, xp:18, height:.138, note:'背上张着一面高帆。习惯从远处穿越整片海域，小心那根长吻。' },
  shark:{ name:'大白鲨', en:'Great white shark', len:306, speed:95, xp:45, height:.157, note:'普通白鲨始终比你大，别靠近它的嘴。只有白鲨之王冲锋扑空后，尾部才会露出金色弱点。' },
}
Object.assign(fishes,{
  fusilier:{name:'黄尾梅鲷',en:'Yellowtail fusilier',len:58,speed:94,xp:3,height:.183,note:'金色的细线从眼睛一直延伸到尾部。它们成群离开珊瑚时，是连猎的好机会。'},
  emperor:{name:'皇帝神仙鱼',en:'Emperor angelfish',len:111,speed:79,xp:6,height:.324,note:'蓝黄条纹在礁石间显得格外醒目。第一次长大后就可以把它列入食谱。'},
  parrot:{name:'鹦嘴鱼',en:'Parrotfish',len:127,speed:88,xp:7,height:.29,note:'长着鸟喙似的牙齿，身披蓝绿相间的鳞片。它喜欢在海林与礁石间游动。'},
  lion:{name:'狮子鱼',en:'Lionfish',len:158,speed:61,xp:9,height:.38,note:'宽大的胸鳍像一对扇子。狮子鱼游得慢，却能突然加速扑向近处的猎物。'},
  hatchet:{name:'银斧鱼',en:'Hatchetfish',len:62,speed:82,xp:3,height:.327,note:'薄而高的身体像一把银色的小斧。游动时会突然变换水层，胸腹的光点能帮你追踪它。'},
  angler:{name:'深海鮟鱇',en:'Anglerfish',len:204,speed:66,xp:15,height:.314,note:'黑暗中摇晃的光点是它的诱饵。躲开第一次伏击，等长到第四阶再回来。'},
  viper:{name:'蝰鱼',en:'Viperfish',len:157,speed:137,xp:10,height:.154,note:'细长的牙齿突出嘴外。它游得很快，尤其要注意它蓄势后的直线冲锋。'},
  mackerel:{name:'青花鱼',en:'Mackerel',len:108,speed:122,xp:6,height:.205,note:'背部的波纹在阳光下忽隐忽现。预判它的方向，在水道前方等待。'}
})
export const fishKeys=Object.keys(fishes)
export const playerLengths=[94,138,186,244]
export const reefs = [
  {id:'shoals',name:'珊瑚浅滩', en:'Coral shallows', depth:6, color:'#5cf1e2', water:'#0a7597', song:'reef', goals:[50,141,317],
   info:'吃小鱼长大，最后反吃巨石斑', secondary:'完成 24 连猎', test:s=>s.bestCombo>=24, target:44,
   food:['sprat','sprat','anthias','butterfly','fusilier','tang','emperor'], danger:['tuna','grouper','lion'], count:20},
  {id:'kelp',name:'翡翠海林', en:'Emerald forest', depth:18, color:'#bdf7a1',water:'#006e69',song:'reef',goals:[56,167,358],
   info:'借助洋流，追上 6 条金鳍鱼并长到最大',secondary:'受伤不超过 1 次', test:s=>s.hits<=1,target:44,
   food:['sprat','clown','butterfly','fusilier','mahi','parrot','mackerel'],danger:['cuda','grouper','tuna'],count:21},
  {id:'wreck',name:'沉船湾',en:'Wreck bay',depth:32,color:'#fac983',water:'#12528a',song:'trench',goals:[61,183,415],
   info:'收集 3 颗珍珠，3 阶后找到黑珍珠，长到最大',secondary:'首次开贝取黑珠，受伤至多 1 次',test:s=>!!s.firstPearl&&s.hits<=1,target:62,
   food:['fusilier','anthias','clown','sprat','mahi','emperor','parrot'],danger:['lion','cuda','tuna','grouper','shark'],count:22},
  {id:'bloom',name:'荧潮幽谷',en:'Jellyfish bloom',depth:85,color:'#a6b3ff',water:'#23357c',song:'trench',goals:[56,174,394],
   info:'采集 3 次荧光，3 阶后追上两只星辉水母，长到最大',secondary:'全程不被水母电伤',test:s=>!s.shocks,target:62,
   food:['lantern','hatchet','anthias','hatchet','tang','mackerel'],danger:['viper','angler','tuna','shark'],count:22},
  {id:'vents',name:'熔火裂谷',en:'Ember rift',depth:156,color:'#ffad76',water:'#34426b',song:'hunt',goals:[59,177,375],
   info:'躲避喷口喷发，反吃 3 条旗鱼并长到最大',secondary:'不受喷伤或穿越 2 次',test:s=>!s.scalds||s.crossings>=2,target:73,
   food:['sprat','lantern','hatchet','clown','mahi','mackerel'],danger:['viper','angler','marlin','shark'],count:24},
  {id:'blue',name:'深蓝之眼',en:'Eye of the deep',depth:42,color:'#65e1ff',water:'#044079',song:'hunt',goals:[64,187,406],
   info:'长到最大，迎战白鲨之王',secondary:'决战中不受伤',test:s=>!s.bossHits,target:96,
   food:['sprat','lantern','fusilier','butterfly','anthias','mahi','tang','mackerel'],danger:['marlin','grouper','tuna','cuda','shark'],count:24}
]
// Across the tall, narrow swim area a trip from the upper school to the
// seafloor takes longer. Lock the medal time once on entry, even on rotation.
export const fieldHeight=(width,height)=>clamp(830*height/Math.max(1,width),720,1460)
export function trialLimit(level,height=720){
  const extra=[6,6,12,12,15,13][level]
  return reefs[level].target+Math.round(extra*clamp((height-820)/640))
}
export const skins=[
  {name:'绯阳',en:'Sundrop',stars:0,color:'#ff9951',power:'烈潮',desc:'狂潮延长 2 秒，吸食更多猎物'},
  {name:'冰川',en:'Glacier',stars:2,color:'#81efff',power:'凝盾',desc:'每次长大时获得一层抵挡伤害的护盾'},
  {name:'琥珀',en:'Amber',stars:6,color:'#ffdf78',power:'闪击',desc:'冲刺恢复加快 30%，冲刺捕食额外加分'},
  {name:'夜虹',en:'Aurora',stars:12,color:'#ed8dff',power:'回响',desc:'连猎窗口延长 1 秒，连猎加成提高 25%'}
]
export const grades={calm:'悠游',normal:'标准',wild:'狂海'}
const seaLogs=()=>Object.fromEntries(Object.keys(grades).map(g=>[g,{high:0,wave:0}]))
export function fileVoyage(p,w){
  const old=p.voyages[w.difficulty]
  old.high=Math.max(old.high,w.score)
  old.wave=Math.max(old.wave,w.wave)
  p.endless=Math.max(p.endless,old.high)
}
export const defaults = () => ({
  music:58,sound:78,ambient:78,muted:false,quality:'auto',motion:true,marks:true,mouse:1,skin:0,difficulty:'normal',
  medals:reefs.map(()=>[false,false,false]), high:reefs.map(()=>0), fast:reefs.map(()=>null),
  career:{dodge:0,plumes:0,first:false,photo:0,seen:0,pin:-1},
  trials:reefs.map(()=>({best:0,runs:0})),endless:0,voyages:seaLogs(),bestChain:0,found:['sunfin'],eaten:{},tutorial:false,last:0
})
export const getStars = profile=>profile.medals.flat().filter(Boolean).length
export const unlocked = p=>Math.min(reefs.length-1,p.medals.findIndex(a=>!a[0])<0?reefs.length-1:p.medals.findIndex(a=>!a[0]))
export const SAVE='tidehunt.school.game.v1'
// Each field can recover on its own if an older profile lacks a setting or
// part of the record was truncated. Only typed, known data enters the UI.
export function readProfile(data){
  const base=defaults()
  if(!data||typeof data!=='object'||Array.isArray(data))return base
  const count=n=>Number.isSafeInteger(n)&&n>0?Math.min(n,999999999):0
  for(const name of ['muted','motion','marks','tutorial']){
    if(typeof data[name]==='boolean')base[name]=data[name]
  }
  if(['normal','wild','calm'].includes(data.difficulty))base.difficulty=data.difficulty
  if(['low','auto','high'].includes(data.quality))base.quality=data.quality
  for(const name of ['sound','music','ambient']){
    if(Number.isFinite(data[name]))base[name]=Math.round(clamp(data[name],0,100))
  }
  if(!Number.isFinite(data.ambient))base.ambient=base.sound
  if(Number.isFinite(data.mouse))base.mouse=clamp(data.mouse,.6,1.55)
  for(const i of reefs.keys()){
    const row=data.medals?.[i]
    if(Array.isArray(row))base.medals[i]=[0,1,2].map(n=>row[n]===true||row[n]===1)
    base.high[i]=count(data.high?.[i])
    base.trials[i]={best:count(data.trials?.[i]?.best),runs:count(data.trials?.[i]?.runs)}
    const times=data.trials?.[i]?.pace
    if(validSplits(times,base.trials[i].best,i))base.trials[i].pace=times.slice()
    const best=data.fast?.[i]
    if(Number.isFinite(best)&&best>0&&best<86400)base.fast[i]=best
  }
  const career=data.career
  if(career&&typeof career==='object'&&!Array.isArray(career)){
    base.career.dodge=count(career.dodge)
    base.career.plumes=count(career.plumes)
    base.career.first=career.first===true
    for(const [key,cap] of [['photo',63],['seen',4095],['pin',11]]){
      const v=career[key]
      if(Number.isInteger(v)&&v>=0&&v<=cap)base.career[key]=v
    }
  }
  // Every ember in trial five requires one independent active crossing.
  // Before the cabinet existed this is the provable lower bound in a save.
  base.career.plumes=Math.max(base.career.plumes,base.trials[4].best)
  base.endless=count(data.endless)
  for(const [key,log] of Object.entries(base.voyages)){
    const old=data.voyages?.[key]
    log.wave=count(old?.wave)
    log.high=count(old?.high)
    base.endless=Math.max(base.endless,log.high)
  }
  base.bestChain=count(data.bestChain)
  if(Array.isArray(data.found))base.found=[...new Set(['sunfin',...data.found.filter(key=>fishKeys.includes(key))])]
  for(const key of fishKeys){
    const n=count(data.eaten?.[key])
    if(n)base.eaten[key]=n
  }
  base.last=Math.min(unlocked(base),count(data.last))
  if(Number.isInteger(data.skin)&&skins[data.skin]?.stars<=getStars(base))base.skin=data.skin
  return base
}
export function loadProfile(){
  try{return readProfile(JSON.parse(localStorage.getItem(SAVE)))}catch{return defaults()}
}
export function saveProfile(p){
  try{localStorage.setItem(SAVE,JSON.stringify(p));return true}catch{return false}
}
