import * as T from 'three'
import {clamp,TAU} from '../../catalog.js'

// A folded paper boat, in scene coordinates. Each half is flat-shaded
// separately. The folds, gilded edge, red seal and flag are real geometry.
const sheet=[1,.965,.866,2],edge=[.993,.686,.268,1],deep=[.176,.448,.504,2]
const lining=[.66,.843,.83,2],letter=[.956,.282,.103,2],seal=[1,.797,.335,1]
const ice=[.50,.973,1],gold=[1,.84,.428]
const ease=v=>{const t=clamp(v);return t*t*(3-2*t)}
const lerp=(a,b,t)=>a+(b-a)*t
export function origami(material,craft){
  const boat=new T.Group(),lines=craft()
  const pos=[],pigment=[]
  const fold=(ink,a,b,c)=>{pos.push(...a,...b,...c);pigment.push(...ink,...ink,...ink)}
  for(const side of [-1,1]){
    const centre=[0,-.248,.19*side],mouth=[0,-.034,.252*side],top=[0,.393,0]
    // The inner triangle rises out of a recessed well.
    for(const dir of [-1,1]){
      const bow=[.672*dir,.103,0],chine=[.414*dir,-.24,.086*side],join=[.351*dir,-.036,.111*side]
      fold(dir===side?sheet:lining,centre,chine,mouth)
      fold(dir===side?lining:sheet,mouth,chine,bow)
      fold(deep,bow,join,mouth)
      fold(dir===side?sheet:lining,top,[0,-.093,.16*side],join)
      if(side===1)fold(sheet,top,join,[.351*dir,-.036,-.111*side])
      const halfway=[(mouth[0]+bow[0])*.5,(mouth[1]+bow[1])*.5,(mouth[2]+bow[2])*.5]
      lines.tube(edge,[mouth,halfway,bow],.009,3)
      lines.tube(lining,[centre,[(centre[0]+chine[0])*.5,-.254,(centre[2]+chine[2])*.5],chine],.006,4)
      lines.tube(edge,[bow,[.543*dir,-.069,.043*side],chine],.006,4)
    }
  }
  // One gold star in the seal.
  lines.cyl(letter,0,-.101,.26,.084,.084,.029,[Math.PI/2,0,0],18)
  lines.hoop(seal,0,-.101,.279,.065,.008)
  lines.box(seal,0,-.101,.282,.055,.055,.008,.002,[0,0,Math.PI/4])
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('patina',new T.Float32BufferAttribute(pigment,4))
  geometry.computeVertexNormals()
  boat.add(new T.Mesh(geometry,material),lines.build(material,14))
  boat.traverse(q=>q.renderOrder=14)
  return boat
}
export function launchLetter(w){
  const o=w.currentCard.mail
  const site=w.sites.find(s=>s.pick.label===o.to)
  w.mailFlight={site,at:w.clock,x:site.x/w.width,y:site.y/w.height}
  // Dismiss the word couriers. The recipient remains the same fish that
  // carried its name in the child's completed note.
  for(const t of w.sites)if(t!==site){
    t.gone=true
    for(const f of t.flock)f.gone=true
  }
  site.prey.mark=false
  site.prey.dir=-1
}
export function sail(o,w,time,motion,mesh,stage){
  const data=w.mailFlight
  if(!data)return
  const actor=data.site.prey,t=motion?time:0,age=w.clock-data.at
  const onward=motion?ease((age-.21)/1.85):1
  const arc=Math.sin(Math.PI*onward)
  const side=w.width/w.height>=1.2
  const scale=Math.min(o.w*(side?.105:.177),o.h*.143)
  const start=side?.59:.253
  const x=lerp(start*o.w,actor.x-scale*.41,onward)
  const y=lerp((side?.692:.759)*o.h,actor.y+actor.len*.328,onward)-arc*scale*.92+Math.cos(2.6*t)*scale*.052
  const z=137,k=1-z/o.d
  const size=scale*(motion?.58+.42*ease(age/.38):1)*(1-.436*onward+.22*arc)
  mesh.visible=true
  mesh.position.set((x-o.w/2)*k,(o.h/2-y)*k,z)
  mesh.scale.setScalar(size*k)
  mesh.rotation.set(.25+.109*Math.cos(1.84*t),-.21-.25*arc,.122*Math.sin(2.2*t)-.1*arc)
  o.auras.draw(x,y,size*2.12,size*1.36,ice,.22+.24*arc)
  if(motion)for(let i=0;i<18;i++){
     const h=i/18,a=h*TAU+2*t,offset=arc*h*1.38
     const r=size*(.61+.066*Math.sin(a*3.2))
     const s=size*(.036+.035*(1+Math.cos(2.41*t+i)))
     o.bits.draw(x+r*Math.cos(a)-offset*size,y+.35*r*Math.sin(a)-offset*r*.12,s,s,
        i%3?ice:gold,.68-.21*Math.sin(h*TAU),3,a)
  }
  const show=motion?ease((age-1.59)/.74):1
  if(show<=0)return
  const prop=w.currentCard.mail.item.slice(-1)
  const {group,post}=stage.model(prop)
  stage.fire.value=show
  group.visible=true
  const height=scale*.68*show
  const xx=actor.x-actor.len*.443
  const yy=actor.y-actor.len*.23-.104*height*Math.cos(1.8*t)
  group.scale.setScalar(k*height)
  group.position.set((xx-o.w/2)*k,(o.h/2-yy)*k,z)
  group.rotation.set(.128+.053*Math.sin(2*t),.32*Math.cos(1.57*t),.106*Math.sin(t+1))
  post?.(t,0,2.2)
  o.auras.draw(xx,yy,height*2.13,height*2.13,prop==='灯'?gold:ice,prop==='灯'?.64:.25)
}

