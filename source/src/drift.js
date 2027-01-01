import {clamp,TAU} from './catalog.js'

// Small, loosely spaced groups cross the title panorama. Path parameter is
// shared, but followers lag the lead fish along the curve. All turns are
// rotations about the spine, including the moment the school is end-on.
// [x,y, horizontal radius, depth swing, period, phase, depth, members]
// Members are [species, length, delay in seconds, lift, lateral displacement].
const groups=[
  [.664,.166,.379,223,36.75,1.087,352,[
    ['tang',65,1.13,-.018,-.019],['tang',79,.0,.023,.0],['tang',59,1.74,.033,.016],
    ['tang',44,3.52,-.007,-.0],['tang',56,2.93,.02,.007]
  ]],
  [.596,.731,.452,276,47.6,1.85,406,[
    ['butterfly',68,0,-.042,-.019],['butterfly',55,1.61,-.022,.007],['butterfly',51,2.07,.034,-.021]
  ]],
  [.579,.758,.524,185,29.4,4.986,307,[
    ['anthias',50,.0,.003,.0],['anthias',57,1.12,-.038,.002],['anthias',44,.58,.045,.01],
    ['anthias',34,2.06,.012,.008],['anthias',45,3.6,-.012,.007]
  ]],
  [.615,.238,.481,159,30.19,1.887,749,[
    ['sprat',47,0,.014,-.0],['sprat',56,.5,-.023,.0],['sprat',39,.17,.054,.019],
    ['sprat',43,1.38,.026,.0],['sprat',35,1.26,-.038,.022],['sprat',42,2.13,.011,.006]
  ]],
  [.639,.466,.538,388,50.53,3.543,967,[
    ['fusilier',61,.32,-.022,.0],['fusilier',48,1.38,.01,.02],['fusilier',57,1.11,-.082,.019]
  ]]
]

export function reefSchools(t,w,h,offset,draw){
  const tall=w<=h
  let i=0
  for(const [cx,cy,span,reach,period,initial,back,members] of groups){
    for(const [key,size,delay,dy,dx] of members){
      i++
      const rate=TAU/period
      const time=t-delay,angle=initial+rate*time+.029*Math.sin(time*rate*3.04)
      const amplitude=Math.max(.18,.34*span*w/reach)
      const orbit=reach*Math.sin(angle)
      const vx=-span*w*Math.sin(angle)*rate
      const vz=reach*Math.cos(angle)*rate
      const travel=Math.hypot(vx,vz)
      const z=-back+orbit-delay*11
      const drift=.71+.32*Math.cos(1.7*time+i*2.84)
      const near=clamp(.5+.5*orbit/reach)
      const u=cx+span*Math.cos(angle)+dx+.006*Math.sin(i+time*1.4)
      let v=cy+dy+.026*Math.sin(angle*2+i*.124)+.007*Math.sin(time*1.19+i*2.017)+.029*Math.cos(3.07*angle+cy)
      if(tall)v=cy<.5?v*.689:.375+v*.583
      const visibility=clamp(1.17-Math.abs(u-.69)*.624)
      const behind=tall?clamp(3.64*(v-.172))*clamp(4.66*(.772-v)):clamp((.563-u)*4.23)*clamp((v-.129)*9.)*clamp((.811-v)*8.)
      const shade=clamp(.167+.324*(1.-near)+.23*behind+.12*back/960)
      const x=u*w-offset.x*(96+z*.073)
      const y=v*h+offset.y*(45+z*.036)
      const yspeed=h*(.052*rate*Math.cos(angle*2+i*.124)+.0083*Math.cos(time*1.19+i*2.017)-.089*rate*Math.sin(3.07*angle+cy))
      const yaw=clamp(Math.atan2(vz,Math.abs(vx)), -1.567,1.567)
      const dir=vx<0?-1:1
      const phase=t*(3.38+(i%7)*.231)+i*2.37
      const pitch=clamp(Math.atan2(yspeed,travel),-.44,.44)
      const f={key,dir,x,y,pitch,phase,vx,vy:yspeed}
      const len=size*(.71+near*.36)*(tall?.83:1)
      if(x<-len||x>w+len)continue
      draw(f,len,{individual:i,yaw,z,order:1,haze:shade,alpha:(1.-behind*.51)*visibility,
        roll:.031*Math.sin(phase)+.117*clamp(Math.cos(angle)*amplitude,-1,1),motion:.52+.18*drift})
    }
  }
}

