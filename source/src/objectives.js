import {fishes,playerLengths} from './catalog.js'

// Select actual newly edible prey here so the unlock lesson cannot name
// a fish that never visits this habitat.
export function preyLesson(w,tier){
  const candidates=[...new Set([...w.cfg.food,...w.cfg.danger,...w.fish.map(f=>f.key)])]
    .filter(k=>fishes[k].len>playerLengths[tier-1]&&fishes[k].len<=playerLengths[tier])
  const rank=k=>fishes[k].xp+(w.fish.some(f=>f.key===k&&f.x>0&&f.x<w.width)?36:0)
  candidates.sort((a,b)=>rank(b)-rank(a))
  if(tier===3&&!w.endless){
    if(w.level===0)return ['grouper']
    if(w.level===4)return ['marlin']
    if(w.level===5)return []
  }
  return candidates.slice(0,2)
}

// Campaign goals. Collection levels have a second step that becomes available
// once the player can safely travel farther from the first school.
export const gate = [1,6,4,5,3,3]
export const goalText = ['反吃巨石斑','捕获金鳍鱼','收集珍珠','采集荧光','反吃旗鱼','击败白鲨之王']
export const objectives = ['巨石斑','金鳍鱼','珍珠','荧光','旗鱼','反击']
export const rareItem = {2:'黑珍珠',3:'星辉'}
export function harvestStage(w){
  if(w.endless||w.trial||![2,3].includes(w.level))return 'free'
  if(w.special<3)return 'gather'
  if(w.tier<2)return 'wait'
  return w.special<gate[w.level]?'rare':'done'
}
export function goalLine(w){
  const b=w.boss
  if(w.done)return w.done.won?'海域通过':'狩猎结束'
  if(b){
    if(b.entryDir)return '首领接近中'
    if(b.mode==='weak')return '咬住金色弱点！'
    if(b.mode==='charge'||b.mode==='windup')return b.hp===1&&!b.repeat?'连续冲锋，先躲两次！':'游出红色水道！'
    return b.repeat?'警惕折返！':'等待下一次冲锋'
  }
  const L=w.level
  if(L===0)return w.tier===3?'反吃巨石斑':'长到 4 阶，反吃巨石斑'
  if(L===5)return '长到 4 阶，迎战白鲨之王'
  const target=gate[L],found=Math.min(w.special,target)
  const prefix=w.tier<3?'成长至 4 阶　·　':''
  const suffix=w.tier<3?'　·　成长至 4 阶':''
  switch(harvestStage(w)){
    case 'gather':return (w.tier<2?'成长至 3 阶　·　':'')+objectives[L]+' '+found+' / 3'
    case 'wait':return '成长至 3 阶，'+(L===2?'寻找黑珍珠':'唤醒水母群')
    case 'rare':return (L===2?'收集黑珍珠':'星辉 '+(found-3)+' / 2')+suffix
    case 'done':return (L===2?'珍珠已集齐':'星辉已集齐')+suffix
  }
  return found===target?objectives[L]+'已捕获'+suffix:prefix+objectives[L]+' '+found+' / '+target
}
// The shift is announced once, on the frame following the last ordinary
// collection or the transition to the third growth stage, whichever is later.
export function awaken(w){
  w.awakeAt=w.waveClock
  const shell=w.level===2
  if(shell){
    const at=w.player.x>w.width*.5?0:2
    for(let i=0;i<w.hazards.length;i++){
      const a=w.hazards[i]
      a.rare=i===at
      a.cool=0;a.available=false;a.open=false
    }
  }else{
    const count=w.hazards.length+2,half=w.height*.5
    for(const dir of [-1,1]){
      const x=dir<0?-55:w.width+55
      const y=half+dir*w.height*.084
      w.hazards.push({type:'jelly',x,y,anchor:x,base:y,phase:2.4+dir,id:w.nextId()})
    }
    for(let i=0;i<count;i++){
      const a=w.hazards[i]
      a.joinX=a.x;a.joinY=a.y
      a.orbit=(i/count-.32)*Math.PI*2
      a.rare=true;a.cool=0;a.open=true;a.available=false
    }
  }
  w.emit('awaken',{key:shell?'shell':'jelly',x:w.player.x,y:w.player.y})
}

