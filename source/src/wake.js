import * as T from 'three'
import {clamp,mix} from './catalog.js'
import {heading} from './steering.js'

// Two sheets of entrained water shed from the upper and lower caudal tips.
// Positions stay in the water once released, leaving curved tracks through
// turns instead of attaching a pair of straight streaks to the animal.
const count=68
const vert=`
  attribute vec4 wave;
  attribute vec3 hue;
  varying vec3 tint;
  uniform vec2 field;
  varying vec4 v;
  void main(){
    v=wave;
    tint=hue;
    gl_Position=vec4(position.xy/field*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  }
`
const frag=`
  varying vec4 v;
  uniform float t;
  varying vec3 tint;
  float pulse(float x,float width){
    return exp(-abs(x)*width);
  }
  void main(){
    float q=v.x;
    float curl=v.w;
    float dist=v.y;
    float along=dist*.88-t*1.71;
    float rise=sin(curl+along*4.6)*.21+.196*sin(dist*39.+curl*1.67)*smoothstep(.025,.21,dist);
    float flash=sin(34.21*along+5.*rise+curl);
    float sparkle=sin(167.61*along+17.*rise+curl*.13+7.412*t);
    float thin=1./max(.078,fwidth(q)*1.21);
    float glint=pulse(q-rise,thin)*(.73+.16*flash+.11*sparkle);
    float spray=pulse(q-rise-.2+.23*sin(along*9.6+curl*.7),thin*1.3);
    float halo=pulse(q-rise,3.72);
    float tail=1.-smoothstep(.73,.991,abs(q));
    float shatter=smoothstep(.04,.294,dist);
    float fracture=.63+.243*sin(19.9*curl+dist*23.)+.107*sin(curl*8.7+t*37.)+sparkle*.12;
    float gain=(.593*glint+.323*spray+.42*halo)*tail*mix(1.,fracture,shatter);
    vec3 rgb=mix(tint,vec3(.958,.987,1.),glint*.353);
    // The newest segment is the overlap inside the moving fin. Dissolve its
    // straight cap before concentrating the eddy some distance downstream.
    gl_FragColor=vec4(rgb,gain*v.z*smoothstep(.007,.052,dist));
  }
`
export class Wake{
  constructor(scene){
    this.samples=[]
    const g=new T.BufferGeometry()
    this.positions=new T.BufferAttribute(new Float32Array(4*count*3),3).setUsage(T.DynamicDrawUsage)
    this.wave=new T.BufferAttribute(new Float32Array(4*count*4),4).setUsage(T.DynamicDrawUsage)
    this.hue=new T.BufferAttribute(new Float32Array(4*count*3),3).setUsage(T.DynamicDrawUsage)
    g.setAttribute('position',this.positions);g.setAttribute('wave',this.wave);g.setAttribute('hue',this.hue)
    const ix=[]
    for(let k=0;k<count-1;k++)for(let j=0;j<2;j++){
      const a=k*4+j*2
      ix.push(a,a+1,a+4,a+1,a+5,a+4)
    }
    g.setIndex(ix)
    this.u={field:{value:new T.Vector2()},t:{value:0}}
    const mat=new T.ShaderMaterial({
      uniforms:this.u,vertexShader:vert,fragmentShader:frag,
      transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,blending:T.AdditiveBlending
    })
    mat.forceSinglePass=true
    this.mesh=new T.Mesh(g,mat)
    this.mesh.frustumCulled=false;this.mesh.renderOrder=6
    scene.add(this.mesh)
    this.reset()
  }
  reset(){
    this.samples.length=0
    this.mesh.visible=false
    this.owner=-1
    this.time=0
    this.next=0
    this.last=null
  }
  sample(p,boost,surge,intensity){
    const len=p.visLen||p.len
    const vx=p.boss?p.aimX*903:p.vx,vy=p.boss?p.aimY*903:p.vy
    const speed=Math.hypot(vx,vy)
    const force=clamp((speed-106)/651)
    const bank=heading(p)
    const pitch=(p.pitch||0)*bank
    const dx=p.dir*Math.cos(pitch)*bank,dy=Math.sin(pitch)*bank
    const norm=Math.max(1,speed)
    const tx=mix(dx,vx/norm,.57),ty=mix(dy,vy/norm,.57)
    const r=Math.max(.1,Math.hypot(tx,ty))
    const anchor=p.boss?.328:p.key==='sunfin'?.357:.346
    const [red,green,blue]=p.boss?[.49,.76,.83]:surge?[1,.615,.182]:[.198,.751,1]
    const aperture=force*(boost?1:surge?.88:.073+force*.137)
    return {
      x:p.x-len*anchor*dx,y:p.y-len*anchor*dy,tx:tx/r,ty:ty/r,
      size:len*(p.boss?.078:.068),sweep:p.phase-6.66,
      speed:force,gain:aperture*intensity,life:(boost?.56:surge?.43:.35)*(p.boss?1.04:1),
      red,green,blue,age:0
    }
  }
  update(p,dt,w,h,boost=false,surge=false,strength=1){
    this.time+=dt
    if(p&&p.id!==this.owner){
      this.reset()
      this.owner=p.id
    }
    let active=false
    for(const a of this.samples){
      a.age+=dt
      if(a.age<a.life&&a.gain>.011)active=true
    }
    while(this.samples.length&&this.samples[0].age>.598)this.samples.shift()
    if(p){
      const here=this.sample(p,boost,surge,strength)
      const prev=this.last||here
      const freq=1/96
      while(this.next<=dt+.000001){
        const f=dt>0?this.next/dt:1
        const item={}
        for(const k in here)item[k]=mix(prev[k],here[k],f)
        item.age=Math.max(0,dt-this.next)
        this.samples.push(item)
        active=active||item.gain>.011
        this.next+=freq
      }
      this.next-=dt
      this.last=here
    }else this.last=null
    if(this.samples.length>count)this.samples.splice(0,this.samples.length-count)
    this.mesh.visible=active&&this.samples.length>1
    if(!this.mesh.visible)return
    this.u.field.value.set(w,h)
    this.u.t.value=this.time
    // Even after emission stops, each droplet retains the colour it had at
    // release. The inner edge stays feathered as the whole sheet grows old.
    const last=this.samples.at(-1)
    const pos=this.positions,wave=this.wave
    for(let i=0;i<this.samples.length;i++){
      const a=this.samples[i]
      const life=clamp(a.age/a.life)
      const release=1-Math.exp(-a.age*6.33)
      const travel=(a.size*1.1+37)*a.speed*release
      const spread=a.size*(.622+.634*release)+a.speed*release*17.7
      const cx=a.x-a.tx*travel
      const cy=a.y-a.ty*travel-a.age*a.age*24
      const front=this.samples[i-1]?.gain??0
      const next=this.samples[i+1]?.gain??0
      const spreadGain=a.gain*.51+front*.279+next*.211
      const d=clamp((a.age-last.age)/.051)
      const shimmer=spreadGain*(1-life)**1.68*d*d*(3-2*d)
      const width=(4.1+a.size*.397)*(1+release*1.52)
      for(let j=0;j<2;j++){
        const s=j===0?-1:1
        const roll=1.4*s+a.sweep+release*3.51
        const ridge=Math.sin(roll)
        const waveHeight=(.79+.21*ridge+.19*Math.sin(roll*2.17)*release)*spread
        const phase=.9*release*Math.sin(roll-1.77)
        for(let k=0;k<2;k++){
          const idx=i*4+j*2+k
          const q=k*2-1
          const x=cx+a.tx*phase*a.size*.37
          const y=cy+a.ty*phase*a.size*.37
          const dist=(waveHeight+q*width)*s
          pos.setXYZ(idx,x-a.ty*dist,y+a.tx*dist,0)
          this.hue.setXYZ(idx,a.red,a.green,a.blue)
          wave.setXYZW(idx,q,a.age,shimmer*(.77+.23*ridge),roll)
        }
      }
    }
    pos.needsUpdate=wave.needsUpdate=this.hue.needsUpdate=true
    this.mesh.geometry.setDrawRange(0,12*(this.samples.length-1))
  }
}
