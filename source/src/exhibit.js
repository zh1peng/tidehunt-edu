import {mix,clamp,damp,reefs,fishKeys,fishes} from './catalog.js'

import {teach} from './lesson-film.js'
import {trials} from './trials.js'

// The specimens are the swimming models from the hunt. A DOM viewport
// reserves only the open water in each responsive layout. Projection stays
// exact in screen units even on ultrawide displays and at reduced render DPR.
export const lead=['grouper','butterfly','shell','jelly','marlin','shark']
export const occupation=['巨石斑','金鳍鱼','黑珍珠','星辉水母','旗鱼','白鲨之王']
export const reefOf=key=>Math.max(0,reefs.findIndex(r=>r.food.includes(key)||r.danger.includes(key)))
export function exhibit(kind,stage,key,skin,profile){
  const map=kind==='map'||kind==='trials',book=kind==='book'
  const hidden=book&&!profile.found.includes(key)
  const animal=kind==='trials'?trials[stage].specimen:map?lead[stage]:book?key:'sunfin'
  const level=map?stage:book?reefOf(animal):[0,5,1,3][skin]
  return {kind,level,key:animal,skin:animal!=='sunfin'?0:book?profile.skin:skin,hidden,orbit:0,lean:0,
    yaw:0,roll:0,drag:null,inspect:0,total:0,slot:null}
}
export function podium(world,profile){
  const won=world.done.won
  let key='sunfin'
  if(!won){
    key=world.lastCause==='白鲨之王'?'shark':world.lastCause==='水母放电'?'jelly':
      fishKeys.find(k=>fishes[k].name===world.lastCause)||'sunfin'
  }
  const focus=exhibit('result',world.level,key,world.skin,profile)
  return {...focus,level:world.level,key,won,dir:won?world.player.dir:1,skin:key==='sunfin'?world.trial?profile.skin:world.skin:0}
}
export function measureShowcase(focus,node){
  if(!focus||!node)return
  if(focus.kind==='guide')focus.overlay={pins:node.querySelectorAll('.lesson-pin'),line:node.querySelector('.lesson-path'),caption:node.nextElementSibling}
  const {left,top,width,height}=node.getBoundingClientRect()
  focus.slot={x:(left+width*.5)/innerWidth,y:(top+height*.5)/innerHeight,
    w:width/innerWidth,h:height/innerHeight}
}
const pearl=[.82,.96,1],sun=[1,.66,.18]
export function showcase(o,f,t,dt,settings){
  if(f.kind==='guide')return teach(o,f,t,dt,settings)
  const {key,slot:s}=f
  if(!s||s.w<=0||s.h<=0)return
  const map=f.kind==='map'||f.kind==='trials'
  const report=f.kind==='result'
  const photo=o.images.get(key).image
  const ratio=photo.height/photo.width
  const w=o.w,h=o.h
  const safeW=s.w*w,safeH=s.h*h
  const swim=settings.motion?1:.24
  const golden=map&&key==='butterfly'
  const shell=key==='shell',jelly=key==='jelly'
  const maxAspect=shell?.99:jelly?1.39:ratio+.034
  let length=Math.min(safeW*(map?.95:.96),safeH/maxAspect*.987)
  f.total+=dt;f.inspect=Math.max(0,f.inspect-dt)
  if(!f.drag){
    f.orbit=damp(f.orbit,0,f.inspect>0?.08:3.4,dt)
    f.lean=damp(f.lean,0,f.inspect>0?.28:4.8,dt)
  }
  f.yaw=damp(f.yaw,f.orbit,19,dt)
  f.roll=damp(f.roll,f.lean,15,dt)
  const dx=o.offset.x*swim,dy=o.offset.y*swim
  let x=w*s.x+(Math.sin(t*.65)*swim+dx)*safeW*.012
  let y=h*s.y+(Math.cos(t*.828)*swim-dy)*safeH*.029
  const flight=f.origin
  const q=flight?clamp(f.total/.604):1
  const ease=q*q*(3-2*q)
  if(flight){
    x=mix(flight.x*w,x,ease)
    y=mix(flight.y*h,y,ease)
    length=mix(flight.length*w,length,ease)
  }
  // Small wakes and refracted flecks in the water between the trophy and
  // the objective ledger. They never exist in the combat simulation.
  if(report&&f.won){
    for(let j=0;j<63;j++){
      const rise=(j*.33729+t*(.085+.032*Math.sin(j)))%1
      const u=.5+.49*Math.sin(j*44.71+t*.151+rise*1.23)
      const dx=(u-.5)*safeW
      const py=y+safeH*(.53-rise*1.37)
      const extent=Math.sin(rise*Math.PI)*(.6+.4*Math.cos(j*15.41+t*2.56))
      const sz=length*(.003+.006*(j%4===0)+.014*(j%11===0))
      o.wakes.draw(x+dx,py,sz,sz,pearl,.72*extent,j%11===0?3:j%6===0?1:0,t*.41)
      if(j%4===0)o.auras.draw(x+dx,py,sz*11,sz*7,sun,extent*.39)
    }
  }
  o.bg.subject.value.set(x/w,1-y/h,length*(jelly||shell?1.78:1),0)
  if(shell||jelly){
    const tank={width:w,height:h,seed:'gallery',special:3}
    const a={x,y:y+(shell?.111:-.129)*length,available:true,rare:true,sting:report,phase:0,id:5,size:length,orbit:f.yaw,lean:f.roll}
    if(shell)o.shells.show(a,tank,t,dt,o.d,o.bits,o.auras)
    else o.medusae.show(a,tank,t,o.d,o.auras,1)
    return
  }
  const hungry=key==='shark',hero=key==='sunfin'
  const finSpeed=hungry?1.84:key==='marlin'?2.43:hero?2.89:3.21
  const phase=flight?flight.phase+f.total*finSpeed+.204*(1-Math.exp(-4.1*f.total)):t*finSpeed+.81
  const pitch=(report?-.075:hungry?.026:.046)+Math.sin(t*.57)*.026+dy*.062+f.roll*.084
  const fish={key,x,y,dir:report?f.dir:-1,phase,pitch:flight?mix(flight.pitch,pitch,ease):pitch}
  const eyes=[clamp(o.offset.x*1.61-.18,-.83,.68)+.08*Math.tanh(Math.sin(t*.98)*6),-o.offset.y*1.32-.04*Math.sin(t*1.61)]
  const jaws=hero?-.306+.06*Math.sin(3.31*t)+.76*((1+Math.cos(t*.81+2.71))*.5)**33
    :hungry?.067+.505*((1+Math.cos(t*.816+.94))*.5)**8:undefined
  const z=36
  if(!f.hidden)o.auras.draw(x,y-length*.018,length*.81,length*ratio*1.15,golden?sun:pearl,golden?.37:.104)
  const yaw=(hero?.202:.127)+Math.cos(t*.558)*.098+dx*.169+f.yaw
  const roll=-.054+.071*Math.cos(t*.047+phase*.311)+f.roll
  o.drawFish(fish,length,{z,order:10,yaw:mix(.042+.041*Math.sin(phase),yaw,ease),
    roll:mix(Math.cos(phase*.51)*.076,roll,ease),motion:mix(.41,.836,ease),
    eyes,bite:jaws,detail:true,haze:.013,skin:f.skin,tint:golden?[1.25,1.04,.64]:undefined,shadow:f.hidden?.99:0})
  if(golden||(!f.hidden&&key==='angler')){
    const tint=golden?sun:pearl
    const r=golden?.47:.224
    for(let j=0;j<(golden?21:11);j++){
      const phase=(j*.641+t*.151)%1
      const px=x+length*((golden?.274:-.381)+(phase-.44)*r-.062*Math.cos(13*j+1.65*t))
      const py=y+length*((golden?.02:-.09)-phase*(golden?.13:.31)+Math.sin(5*j+t)*r*.35)
      const size=length*(j%3?.006:.018)
      o.wakes.draw(px,py,size,size,tint,.74*Math.sin(phase*Math.PI),j%3?0:3,t*.45)
    }
  }
}

