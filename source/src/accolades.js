import {getStars,fishKeys,reefs,unlocked} from './catalog.js'
import {rankFor} from './trials.js'

// Persist only the maxima that were not already available in old saves.
// Re-reading a run after a pause, a photo or a page restore is idempotent.
export function fileSkill(p,w){
  const c=p.career
  c.dodge=Math.max(c.dodge,w.evades||0)
  c.plumes=Math.max(c.plumes,w.crossings||0)
  if(w.firstPearl&&w.level===2&&!w.trial&&!w.endless)c.first=true
}
export function filePhoto(p,level){
  if(!Number.isInteger(level)||level<0||level>=reefs.length)return false
  const prior=p.career.photo
  p.career.photo|=1<<level
  return prior!==p.career.photo
}
export const plaques=[
  ['珊瑚新秀','FIRST LIGHT','通过第一片海域「珊瑚浅滩」。',1,'locate:0','珊瑚浅滩'],
  ['银色风暴','SILVER STORM','保持连猎，在一局内连续捕食 40 次。',40,'locate:0','珊瑚浅滩'],
  ['擦身而过','CLOSE CALL','在一局内用冲刺完成 2 次精准闪避。',2,'locate:1','翡翠海林'],
  ['沧海遗珠','BLACK PEARL','在沉船湾首次开贝时取走黑珍珠。',1,'locate:2','沉船湾'],
  ['踏火逐浪','THROUGH FIRE','在一局内穿越正在喷发的热泉 6 次。',6,'heatRace','穿泉取珠'],
  ['白鲨克星','SHARK TAMER','战胜白鲨之王，决战阶段不掉心。',1,'locate:5','深蓝之眼'],
  ['群星领航','CELESTIAL','集齐六片海域的 18 颗通关星。',18,'map','海域选择'],
  ['海洋学家','NATURALIST','在鱼类图鉴中发现全部 21 种鱼。',fishKeys.length,'book','鱼类图鉴'],
  ['夺金猎手','GOLD RUSH','在 4 项不同的潮汐试炼中获得金牌。',4,'trials','潮汐试炼'],
  ['远洋旅者','OPEN OCEAN','在无尽模式中抵达第 6 波。',6,'endless','挑战无尽'],
  ['海域留影','SIX EXPOSURES','用水下相机在六片海域各生成一张照片。',6,'map','海域选择'],
  ['深海之冠','SOVEREIGN','集齐其余 11 枚勋章，获得深海之冠。',11,'nearest','下一枚勋章']
]
export function honors(p){
  const c=p.career
  const values=[+p.medals[0][0],p.bestChain,c.dodge,+(c.first||p.medals[2][0]&&p.medals[2][2]),c.plumes,
    +(p.medals[5][0]&&p.medals[5][2]),getStars(p),p.found.length,
    p.trials.filter(({best},i)=>rankFor(i,best)===3).length,
    Math.max(0,...Object.values(p.voyages).map(v=>v.wave)),
    reefs.filter((a,i)=>c.photo&(1<<i)).length]
  values.push(values.filter((v,i)=>v>=plaques[i][3]).length)
  const all=plaques.map(([title,en,goal,needed,action,location],id)=>{
    const best=values[id],earned=best>=needed
    return {id,title,en,goal,needed,action,location,best,earned,
      new:earned&&!(c.seen&(1<<id)),worn:earned&&c.pin===id}
  })
  if(!all[10].earned){
    const left=reefs.map((r,i)=>({name:r.name,i})).filter(r=>!(c.photo&1<<r.i))
    const next=left.find(r=>r.i<=unlocked(p))
    const card=all[10]
    if(next){
      card.location='去'+next.name
      card.action='locate:'+next.i
    }
    if(left.length<=2)card.goal='尚未留影　'+left.map(r=>r.name).join('、')
    else if(!c.photo)card.goal='每个海域各拍一张，暂停后可打开相机。'
    else card.goal='每个海域各拍一张，海域图标记已拍地点。'
  }
  const count=all.filter(a=>a.earned).length
  const fresh=all.filter(a=>a.new)
  const pinned=all.find(a=>a.worn)
  const near=all.slice(0,-1).filter(a=>!a.earned)
    .sort((a,b)=>(b.best/b.needed-a.best/a.needed)||a.id-b.id)[0]?.id??11
  return {all,count,fresh,pinned,near,preferred:fresh.at(-1)?.id??pinned?.id??(count===12?11:count?near:0)}
}
export function readHonor(p,id){
  if(!honors(p).all[id]?.new)return false
  p.career.seen|=1<<id
  return true
}
export function pinHonor(p,id){
  if(!Number.isInteger(id)||!honors(p).all[id]?.earned)return false
  p.career.pin=p.career.pin===id?-1:id
  return true
}
