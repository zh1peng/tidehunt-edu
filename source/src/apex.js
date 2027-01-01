import {clamp,mix} from './catalog.js'
import {bodyPoint} from './hunt.js'
const press=v=>{const a=clamp(v);return a*a*(3-2*a)}
const gleam=[1,.695,.251],white=[1,.966,.79],frost=[.52,.89,1]

export function entrance(b,w,h){
  const phase=clamp(1-b.wait/2.15)
  const dir=-b.entryDir
  const high=Math.sin(phase*Math.PI)
  const size=Math.min(w*.829,h*1.63)
  const length=size*(.45+.83*press(phase*1.47))
  const x=w*.5+dir*((phase-.416)*w*.948+size*(phase-.39)*.91)
  const y=h*(.409-.044*high+.069*Math.cos(phase*6.18-.7))
  const power=press(phase/.274)*press((1-phase)/.275)
  const theta=-.124*Math.cos(phase*6.34)+.041
  return {phase,dir,length,x,y,theta,high,power}
}
function looming(ocean,b,t,motion){
  const {w,h,bg}=ocean
  const v=entrance(b,w,h)
  const {x,y,dir,length,theta,phase,high,power}=v
  const fish={...b,x,y,dir,phase:2.+phase*9.3,pitch:theta}
  const z=-804+high*383
  const visibility=press((phase-.02)/.25)*press((1-phase)/.214)
  const yaw=.368*Math.cos(phase*5.13)+.094
  ocean.drawFish(fish,length,{z,haze:.25,detail:true,order:-56,alpha:visibility*(motion?.78:.543),
    yaw,shadow:Math.max(.091,Math.sqrt(power)*.96),motion:.72,roll:.114*Math.sin(t*1.53),bite:.027})
  bg.umbra.value.set(x/w,1-y/h,power*.92,length/w)
  ocean.flakes.uniforms.pursuit.value.set(x,h-y,length*.29,motion?.277:.11)
}

export function greatWhite(ocean,b,t,dt,motion){
  if(b.mode==='approach'){
    if(b.entryDir)looming(ocean,b,t,motion)
    return
  }
  const {w,h,bg,wakes,auras,bits}=ocean
  const run=b.mode==='charge',aim=b.mode==='windup',weak=b.mode==='weak'
  const primed=aim?clamp(1.-b.wait/b.warningTime):0
  const flash=weak?.91+.086*Math.sin(t*10.42):0
  const pressure=run?1:aim?.47+primed*.51:0
  const hover=weak?Math.sin(3.1*t)*.091:.0
  ocean.drawFish(b,b.len,{detail:true,z:-16,bite:run?1:aim?.31+.47*primed:weak?-.13:.04,
    haze:.03,order:4,weak:flash,hunt:pressure,roll:hover,flare:b.mode==='exit'?.045:0,
    motion:run?1.6:aim?.72+primed*.53:weak?.78:.95})
  if(weak&&!ocean.negative){
    const a=bodyPoint(b,-.315)
    const rem=b.wait/b.weakPeriod
    const beat=.5+.5*Math.cos((rem*2.3-1.9*Math.log(1.3-rem))*4.67)
    auras.draw(a.x,a.y,136,93,gleam,.414+.13*beat)
    bits.draw(a.x,a.y,45,43,gleam,.24)
    for(let k=0;k<4;k++){
      const v=(t*.466+k*.255)%1
      const theta=k*8.13+v*2.74
      const r=mix(54,8,v)
      const size=5+Math.sin(v*3.14)*3.47
      bits.draw(a.x+Math.cos(theta)*r,a.y+Math.sin(theta)*r,size,size*1.46,white,.719*Math.sin(v*3.14),3,-theta)
    }
    if(dt>0&&Math.random()<dt*19){
      const z=bodyPoint(b,-.377+Math.random()*.1)
      wakes.add(z.x,z.y+Math.random()*12,Math.random()*50-25,-111-Math.random()*71,3+Math.random()*4,.614,gleam,3,{angle:t,gain:.66})
    }
  }
  if(run||aim){
    const snout=bodyPoint(b,.379)
    bg.umbra.value.set(b.x/w,1.-b.y/h,pressure*.419,b.len/w)
    ocean.flakes.uniforms.pursuit.value.set(snout.x,h-snout.y,b.len*.31,pressure*(motion?1.17:.24))
    if(!dt)return
    const tangent=Math.atan2(b.aimY,b.aimX)
    const thrust=run?1:primed*.31
    if(run)auras.draw(snout.x,snout.y,103,61,[.365,.706,.994],.181,0,tangent)
    for(let i=0;i<Math.round(dt*(run?156:58)*thrust);i++){
      const side=Math.random()>.5?-1:1
      const along=b.len*(.171+Math.random()*.237)
      const offset=b.len*(.045+Math.random()*.057)*side
      const x=b.x+b.aimX*along-b.aimY*offset
      const y=b.y+b.aimY*along+b.aimX*offset
      const recoil=144+Math.random()*260
      const scatter=(52+Math.random()*124)*side
      wakes.add(x,y,-b.aimX*recoil-b.aimY*scatter,-b.aimY*recoil+b.aimX*scatter,1.91+Math.random()*4.4,
        .343+Math.random()*.32,frost,1,{gain:.26+Math.random()*.46})
    }
  }
}

