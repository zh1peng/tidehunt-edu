import {clamp,rnd} from './catalog.js'

// This stream never chooses spawns. Reading a choice, switching to the
// record or keeping a loadout cannot reroll the ocean underneath it.
export const mutations={
  seek:{name:'逐光',en:'Sonar',tag:'寻食',sig:'echo',hue:'#7df9d9',
    intro:'断食 3 秒后追踪附近小鱼。下一口多补 8% 饱食度。',limit:'冷却 12 秒'},
  surge:{name:'蓄势',en:'Jetstream',tag:'爆发',sig:'comet',hue:'#7adfff',
    intro:'冲刺就绪后等 1 秒，吸食范围扩大 40%。冲刺捕食后 0.75 秒内再吃一条，奖 600 分。',limit:'奖励冷却 5 秒'},
  prize:{name:'悬赏',en:'Bounty',tag:'得分',sig:'catch',hue:'#ffd071',
    intro:'每隔 11 秒标出一条猎物。5 秒内吃到它，额外获得 850 分。',limit:'追逐金色靶环'},
  counter:{name:'回锋',en:'Riposte',tag:'反击',sig:'flash',hue:'#ffb080',
    intro:'完美闪避或穿过热泉后，3 秒内反吃一条鱼，奖励 900 分和 6% 饱食度。',limit:'冷却 6 秒'},
  frenzy:{name:'余潮',en:'Afterglow',tag:'连猎',sig:'surge',hue:'#ddb1ff',
    intro:'每达成 10 连猎，下次狂潮延长 1.2 秒。若正在狂潮中，立即延长。',limit:'每次狂潮最多延长一次'},
  mend:{name:'蜕鳞',en:'Regenesis',tag:'恢复',sig:'lotus',hue:'#85fac3',
    intro:'本波吃掉 6 条中大型鱼，受伤时恢复一颗心。满血时保留到下一次受伤。',limit:'每波一次'},
  school:{name:'集群',en:'Shoal',tag:'引鱼',sig:'school',hue:'#8ed5ff',
    intro:'在一次连猎中吃掉 6 条小鱼，召来一队银鳀，沿你前方的水层游过。',limit:'冷却 14 秒'},
  stride:{name:'破阵',en:'Lancer',tag:'猎手',sig:'lancer',hue:'#ffab8e',
    intro:'在冲刺中吃掉一条中大型鱼，额外获得 450 分。',limit:'冷却 4 秒'}
}
export const mutationIds=Object.keys(mutations)
export const migrationXP=128
export const trophySize=155
export function migrationProgress(h){
  const earned=Math.min((h.evo?.trophies||0)/3,clamp((h.waveClock-(h.evo?.peak??0))/5))
  return clamp(Math.max((h.xp-h.cfg.goals[2])/migrationXP,earned))
}

const nearest=(w,bounty,vents=null)=>{
  let best=null,rank=Infinity
  const p=w.player
  for(const f of w.fish){
    if(f.gone||f.len>p.len||f.gold||f.heal||f.supply||f.x<22||f.x>w.width-22)continue
    const dx=f.x-p.x,dy=f.y-p.y
    const d=Math.hypot(dx,dy)
    const value=bounty?-f.len+.064*Math.abs(d-366)-(f.x>.22*w.width&&f.x<w.width*.78?32:0):d
    // A plume scatters plankton into the next lane. Avoid tempting the
    // player through two columns, or towards a fish already leaving view.
    let cost=value
    if(vents){
      const x=f.x+clamp(.32*f.vx,-70,70)
      const n=vents.filter(a=>(p.x-a.x)*(x-a.x)<0).length
      const margin=Math.min(...vents.map(a=>Math.abs(a.x-x)))
      cost+=n===1?-370:n>1?350:0
      cost+=margin<70?282:0
      cost+=Math.abs(p.y-f.y)*.43+(x<24||x>w.width-24?315:0)
    }
    if(cost<rank){best=f;rank=cost}
  }
  return best
}

export class Evolution {
  constructor(seed){
    this.rng=rnd((seed^0xad69373)>>>0)
    this.active=[];this.hits={};this.bonuses={};this.draws=0;this.first=false
    this.pending=null;this.lastMeal=0;this.charged=false;this.nextFever=false
    this.resetWave()
  }
  resetWave(){
    this.mended=false;this.mature=0;this.trophies=0;this.lastHarvest=-1;this.peak=null
    this.seek=null;this.target=null;this.tiny=0
    this.wake=0;this.seekReady=0;this.bounty=3.8;this.targetUntil=0
    this.dashReady=0;this.jet=false;this.double=0;this.charged=false;this.called=false
    this.revenge=0;this.expiry=0;this.schoolReady=0;this.lancer=0
    this.lastMeal=0
  }
  has(key){return this.active.includes(key)}
  draw(w,reason){
    if(this.pending||w.done)return
    this.first=true
    const draft=[]
    const add=pool=>{
      const ids=pool.filter(id=>!this.has(id)&&!draft.includes(id))
      if(ids.length)draft.push(ids[Math.floor(this.rng()*ids.length)])
    }
    // Each set includes sustain, an active play pattern and a score route.
    add(['mend','seek','school'])
    add(['surge','frenzy',...((w.evades||w.crossings||w.level===4)?['counter']:[])])
    add(['prize','stride',...(w.level===4?['counter']:[])])
    while(draft.length<3)add(mutationIds)
    const replace=this.active.length>=3
    this.pending={reason,keys:draft,replace,number:++this.draws}
    w.dashBuffer=0
    w.emit('choose',{number:this.draws})
  }
  choose(w,index){
    const offer=this.pending
    if(!offer||!Number.isInteger(index)||index<0||index>2&&!(index===3&&offer.replace))return false
    this.pending=null
    const id=offer.keys[index]||null
    let dropped=null
    if(id){
      if(offer.replace){
        dropped=this.active[index]
        this.active[index]=id
      }else this.active.push(id)
      this.hits[id]??=0
      this.bonuses[id]??=0
      if(!this.has('frenzy'))this.nextFever=false
      if(!this.has('surge'))this.jet=this.charged=false
      if(!this.has('prize')||id==='prize'){this.target=null;this.bounty=w.waveClock+2.1}
      if(!this.has('seek'))this.seek=null
    }
    w.dashBuffer=0
    w.emit('adapt',{id,dropped,wave:w.wave,number:offer.number})
    return true
  }
  award(w,id,points=0,food=0){
    this.hits[id]=(this.hits[id]||0)+1
    this.bonuses[id]=(this.bonuses[id]||0)+points
    if(points)w.score+=points
    if(food)w.hunger=Math.min(100,w.hunger+food)
    w.emit('proc',{id,x:w.player.x,y:w.player.y,points,food})
  }
  dash(){
    this.jet=this.charged&&this.has('surge')
    // A gold catch, growth or a perfect dodge can refresh a dash inside
    // the double-catch window. The original deadline still applies.
    this.charged=false;this.wake=0
  }
  seedSupply(w){
    if(this.lastHarvest===w.ventCount)return
    this.lastHarvest=w.ventCount
    const f=nearest(w,false,w.hazards.filter(a=>a.type==='vent'))
    if(!f)return
    if(this.target===f){this.target=null;this.bounty=w.waveClock+.16}
    if(this.seek===f)this.seek=null
    f.supply=w.height>=1100?10:7
    w.emit('seed',{x:f.x,y:f.y,food:f.supply})
  }
  escape(w){
    if(!this.has('counter')||w.waveClock<this.revenge)return
    this.expiry=w.waveClock+3
  }
  frenzy(w){
    this.extended=false
    this.feverLimit=w.fever
    if(this.nextFever)this.extend(w)
  }
  extend(w){
    this.nextFever=false;this.extended=true
    w.fever+=1.2
    this.feverLimit=w.fever
    this.award(w,'frenzy')
  }
  restore(w){
    if(this.has('mend')&&this.mature>=6&&!this.mended&&w.player.hp<w.maxHp&&w.player.hp>0){
      this.mended=true;w.player.hp++
      this.award(w,'mend')
      w.emit('heal',{x:w.player.x,y:w.player.y})
    }
  }
  eat(w,f){
    const t=w.waveClock
    if(f.supply){
      w.hunger=Math.min(100,w.hunger+f.supply)
      w.emit('supply',{x:f.x,y:f.y,food:f.supply})
    }
    if(this.has('seek')&&t-this.lastMeal>=3&&t>=this.seekReady){
      this.award(w,'seek',0,8);this.seekReady=t+12
    }
    this.lastMeal=t;this.seek=null
    if(this.has('prize')&&this.target===f&&t<=this.targetUntil){
      this.target=null;this.award(w,'prize',850)
    }
    if(this.has('counter')&&t<this.expiry){
      this.revenge=t+6;this.expiry=0
      this.award(w,'counter',900,6)
    }
    if(this.has('surge')&&t>=this.dashReady){
      if(t<=this.double&&this.double>0){
        this.award(w,'surge',600)
        this.double=0;this.dashReady=t+5
      }else if(w.player.dash>0&&this.jet)this.double=t+.75
    }
    if(w.player.dash>0){
      if(f.len>=102&&this.has('stride')&&t>=this.lancer){
        this.award(w,'stride',450);this.lancer=t+4
      }
    }
    if(w.combo%10===0&&this.has('frenzy')){
      if(w.fever>0&&!this.extended)this.extend(w)
      else this.nextFever=true
    }
    if(f.len>=102&&this.has('mend')){
      this.mature++;this.restore(w)
    }
    if(w.combo===1)this.tiny=0
    if(f.len<90&&this.has('school')&&t>=this.schoolReady&&++this.tiny>=6){
      this.tiny=0;this.schoolReady=t+14;this.called=true
      this.award(w,'school')
    }
    if(w.tier===3&&f.len>=trophySize)this.trophies=Math.min(3,this.trophies+1)
  }
  update(w,dt){
    if(!this.first&&w.wave===1&&w.tier>=2)this.draw(w,'growth')
    const t=w.waveClock,p=w.player
    if(this.has('surge')){
      this.wake=p.boost||p.dash?0:this.wake+dt
      this.charged=this.wake>=1
      if(!p.dash)this.jet=false
    }
    if(this.has('seek')&&t>=this.seekReady&&t-this.lastMeal>=3){
      if(!this.seek||this.seek.gone||this.seek.x<0||this.seek.x>w.width)this.seek=nearest(w,false)
    }
    if(this.has('prize')){
      const f=this.target
      if(f&&(t>this.targetUntil||f.gone||f.x<0||f.x>w.width))this.target=null
      if(t>=this.bounty){
        this.target=nearest(w,true)
        this.bounty=t+(this.target?11:.44)
        this.targetUntil=t+5
      }
    }
    if(this.called){
      this.called=false
      const dir=p.x<w.width*.5?1:-1
      const baseY=clamp(p.y+p.vy*.19,w.top+56,w.bottom-56)
      const school=w.nextId()
      for(let i=0;i<5;i++){
        const x=dir===1?-30-i*46:w.width+30+i*46
        const y=baseY+[-14,11,3,-23,22][i]
        w.spawn('sprat',x,y,dir,{school,sway:t,speed:138})
      }
    }
  }
}
