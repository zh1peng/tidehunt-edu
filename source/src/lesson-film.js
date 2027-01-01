import {clamp,mix,TAU} from './catalog.js'

// A small animated field manual. World units are fractions of the open
// water width. These tracks are separate from all scores and game timers.
const curve=(t,a,b)=>{const p=clamp((t-a)/(b-a));return p*p*(3-2*p)}
const pulse=(t,c,w)=>Math.exp(-Math.pow((t-c)/w,2))
const glacial=[.26,.92,1],gold=[1,.63,.18],green=[.32,1,.66]
export function storyboard(page,t){
  const data={pins:[],fish:[],sparks:[],trails:[],shot:0}
  const opacity=curve(t,0,.48)*(1-curve(t,5.5,6))
  const pin=(x,y,a=1)=>data.pins.push({x,y,a:a*opacity})
  const fish=(key,x,y,len,dir,opt={})=>data.fish.push({key,x,y,len,dir,...opt,alpha:(opt.alpha??1)*opacity})
  const pop=(when,x,y,hue=gold,extent=.149)=>{
    const age=t-when
    if(age>0&&age<.79)data.sparks.push({age,x,y,hue,extent,a:opacity})
  }
  const trail=(x,y,dir,a=1,rise=0,hue=glacial)=>data.trails.push({x,y,dir,alpha:a*opacity,rise,hue})
  const bob=Math.cos(t*2.33)*.018
  const hero=(x,y,len,dir,opt={},indicate=true)=>{
    fish('sunfin',x,y,len,dir,{order:12,...opt})
    if(indicate)pin(x,y-len*.278-.007,opt.alpha)
  }
  const bite=when=>-.23+pulse(t,when-.062,.139)*1.17
  if(page===0){
    const chase=curve(t,1.2,2.9),grow=curve(t,2.72,3.22)
    const x=.204+chase*.235+.013*t,y=.088*(1-chase)+bob*.37
    const len=.354+grow*.111,prey=.668-.036*t
    hero(x,y,len,1,{pitch:.055+pulse(t,1.81,.36)*.21,bite:bite(2.31),flare:pulse(t,2.64,.33)*.38})
    const a=1-curve(t,2.22,2.39)
    if(a>0)fish('anthias',prey,bob*.7,.176*a,1)
    pin(prey,-.076,a)
    pop(2.29,prey,.0,glacial)
    pop(2.64,x,y,gold,.24)
    fish('tang',.906-.005*t-.063*grow,-.098+.097*grow-bob*.46,.224,-1,{alpha:.28+.72*grow,haze:.35-.28*grow})
    data.shot=t<1.82?0:t<2.95?1:2
  }else if(page===1){
    const rush=curve(t,2.14,3),swim=curve(t,2.4,2.88)
    const x=.218+.012*t+swim*.286,y=.055-swim*.178+bob*.54
    const px=.768-.411*rush-.019*t,py=.055+.026*rush
    hero(x,y,.29,1,{pitch:.037+pulse(t,2.55,.16)*.575,flare:pulse(t,2.55,.235)*.42})
    fish('cuda',px,py,.516,-1,{motion:.54+1.05*pulse(t,2.68,.41),bite:pulse(t,2.64,.24)})
    pin(px-.115,py-.087)
    const start=x+.108,end=px-.201
    data.path={x:start,y:.055,w:Math.max(.02,end-start),a:curve(t,.58,1.13)*(1-curve(t,2.15,2.42))*opacity}
    trail(x-.108,y+.032,-1,pulse(t,2.88,.39),.179)
    pop(2.615,.411,-.02,glacial,.188)
    data.shot=t<1.1?0:t<2.81?1:2
  }else if(page===2){
    const boost=curve(t,2.14,3.22),glow=curve(t,3.02,3.57)
    const x=.185+.056*t+.095*boost,y=.006+bob
    hero(x,y,.335,1,{bite:Math.max(bite(1.5),bite(2.76),bite(4.04)),flare:glow*.119})
    for(const [i,key,when,dy] of [[0,'sprat',1.5,-.051],[1,'butterfly',2.76,.025],[2,'clown',4.04,.081]]){
      const f=curve(t,when-1.35,when),a=1-curve(t,when-.098,when+.082)
      const px=mix(.515+.208*i,x+.144,f),py=mix(dy+.011*Math.sin(3*t+i),y,f)
      const hue=i===0?glacial:i===1?gold:green
      if(i)pin(px,py-.081,a)
      if(a>.01)fish(key,px,py,a*[.132,.16,.166][i],-1,{flare:i?.14:0,tint:i===1?[1.34,1.12,.58]:null})
      pop(when,x+.127,y,hue)
    }
    for(let i=0;i<7;i++){
      const age=t-3.38-i*.24,q=curve(age,0,.85),h=i%2===0?-1:1
      const a=curve(age,-.27,.23)*(1-curve(q,.84,1))
      if(a>.01)fish('sprat',mix(.846+(i%3)*.05,x+.152,q),mix((.062+i*.024)*h,y,q),.097,-1,{alpha:a,pitch:.39*h})
    }
    trail(x-.137,y,-1,glow,0,gold)
    data.shot=t<1.78?0:t<3.23?1:2
  }else if(page===3){
    const safe=curve(t,1.96,2.35),take=curve(t,3.65,3.86),go=curve(t,2.6,3.96)
    const x=.175+t*.016+go*.277,y=.095+bob-go*.077
    hero(x,y,.354,1,{pitch:.05+pulse(t,3.2,.31)*.137,bite:bite(3.71)})
    const a=.69+.02*Math.cos(t*1.42),b=-.047+bob
    data.jelly={x:a,y:b,size:.29,sting:safe<.52,available:safe>.52&&take<.9}
    const offset=b-.123
    pin(a,offset,safe*(1-take));pin(a,offset,1-safe)
    pop(3.72,a,b+.057,glacial,.208)
    data.shot=t<2.16?0:t<3.72?1:2
  }else if(page===4){
    const strike=curve(t,1,1.94),run=curve(t,3.28,4.09),leave=curve(t,4.11,5.75)
    const x=.737+.055*Math.sin(t*.8)-.136*run+.142*leave
    const y=-.118+bob*.52+.175*run-.105*leave
    const bx=.695-.359*strike-.047*leave,by=.067
    const target=bx+.639*.315
    const open=curve(t,1.86,2.18)*(1-curve(t,3.93,4.12))
    hero(x,y,.294,-1,{pitch:-.054-pulse(t,3.46,.24)*.72+.31*leave,bite:bite(4.01)})
    fish('shark',bx,by,.639,-1,{weak:open,bite:pulse(t,1.26,.36),motion:.35+pulse(t,1.45,.31)*1.27})
    pin(bx-.165,by-.114,1-strike)
    pin(target,by,open)
    data.path={x:.042,y:by,w:Math.max(.06,bx-.311),a:(1-curve(t,1.01,1.51))*opacity}
    pop(4,target,by,gold,.216)
    data.shot=t<1.84?0:t<3.94?1:2
  }else {
    const burst=curve(t,3.97,5.62),x=.181+.069*t+.211*burst
    hero(x,bob,.34,1,{pitch:.044,bite:Math.max(bite(1.41),bite(2.44),bite(3.54)),flare:.18*burst})
    for(let i=0;i<10;i++){
      const when=1.41+i*.35
      const a=1-curve(t,when-.12,when+.03)
      const px=x+.15+(when-t)*.125,py=Math.sin(1.44*t+i*4)*.052*clamp(when-t)*2
      if(i===4)pin(px,py-.052,a)
      if(a>.02)fish(i===4?'clown':i%2?'sprat':'fusilier',px,py,a*(i===4?.134:.093),1)
      pop(when,x+.16,bob,i===4?green:glacial,.081)
    }
    trail(x-.151,bob,-1,burst)
    data.shot=t<1.36?0:t<4.07?1:2
  }
  return data
}

// The camera uses the same fish hull, fin motion, eyes, water, caustics and
// spectral highlights as the actual hunt. Labels follow projected anchors.
export function teach(o,focus,clock,dt,settings){
  const s=focus.slot
  if(!s||!s.w||!s.h)return
  focus.time+=dt*(settings.motion?1:.72)
  const t=(focus.time+.74)%6,track=storyboard(focus.page,t)
  const w=s.w*o.w,h=s.h*o.h,v=Math.min(w,h*1.89)
  const X=u=>s.x*o.w+(u-.5)*v,Y=r=>s.y*o.h+r*v
  o.bg.subject.value.set(s.x,1-s.y,1.12*v,-1)
  for(const [i,p] of track.fish.entries()){
    const {key,x,y,dir,len,order,alpha,flare,weak,bite,motion,tint}=p
    const f={key,x:X(x),y:Y(y),phase:clock*(i?4.2:3.8)+3*i,dir,pitch:p.pitch??Math.sin(t*2.64+i)*.069}
    o.drawFish(f,v*len,{order:order||5,z:i?16:36,skin:i?0:focus.skin,alpha,flare,weak,bite,motion:motion??.8,tint,
      detail:len>.146,haze:.019,yaw:.096+.087*Math.sin(t*.92+i),roll:.075*Math.cos(t*.98+i)})
    if(flare)o.auras.draw(f.x,f.y,v*len,v*len*.8,gold,flare*1.21*alpha)
  }
  if(track.jelly){
    const j=track.jelly
    o.medusae.show({...j,x:X(j.x),y:Y(j.y),size:v*j.size,rare:true,phase:.2,id:5,orbit:0,lean:0},
      {width:o.w,height:o.h,seed:'manual',special:3},clock,o.d,o.auras,1)
  }
  for(const e of track.sparks){
    const age=e.age/.79,r=v*e.extent
    const amp=(1-age)*(1-age)*e.a
    o.auras.draw(X(e.x),Y(e.y),r*1.63,r,e.hue,amp*.81)
    for(let i=0;i<29;i++){
      const rad=TAU*i/29+age*.48,d=(.64+.34*Math.cos(i*97))*Math.sqrt(age)*r
      const l=r*(.041+(i%6===0?.089:0))
      o.wakes.draw(X(e.x)+Math.cos(rad)*d,Y(e.y)+Math.sin(rad)*d-age*age*r*.42,l,l,e.hue,amp,i%6===0?3:i%7===0?1:0,rad)
    }
  }
  for(const {x,y,dir,rise,alpha,hue} of track.trails){
    if(alpha<.02)continue
    for(let i=0;i<66;i++){
      const q=(clock*1.03+i*.5596)%1
      const u=x+dir*q*.224,r=y+q*rise+Math.sin(11*i+q*5)*(.019+q*.021)
      const l=v*(i%8===0?.014:.006)
      o.wakes.draw(X(u),Y(r),l,l,hue,alpha*(1-q),i%8===0?1:0,0)
      o.auras.draw(X(u),Y(r),v*.066,v*.051,hue,alpha*(1-q)*.218)
    }
  }
  const overlay=focus.overlay
  if(!overlay)return
  function place(el,p){
    if(!p||p.a<.005){el.style.opacity='0';return}
    el.style.left=(.5+(p.x-.5)*v/w)*100+'%'
    el.style.top=(.5+p.y*v/h)*100+'%'
    el.style.opacity=p.a
    if(p.w)el.style.width=p.w*v/w*100+'%'
  }
  overlay.pins.forEach((el,i)=>place(el,track.pins[i]))
  place(overlay.line,track.path)
  if(focus.shot!==track.shot){
    focus.shot=track.shot
    overlay.caption.textContent=focus.shots[track.shot]
    if(settings.motion)overlay.caption.animate([{opacity:.23,translate:'0 .36em'},{opacity:1,translate:'0 0'}],{duration:195})
  }
}
