import * as T from 'three'
import {TAU,clamp} from './catalog.js'

const vertexShader=`
varying vec3 nrm;
varying vec3 local;
varying vec3 world;
uniform vec2 size;
uniform float finish;
uniform float t;
float slack(float f){
  // A travelling bend dies at both ends. The mooring is fixed on the bed.
  return -f*size.x+sin(3.1415926*f)*(.042+.021*sin(1.91*t-3.9*f)
    +.012*cos(t*.88-7.4*f))*min(size.y,825.);
}
void main(){
  local=position;
  nrm=normalMatrix*normal;
  world=(modelMatrix*vec4(position,1.)).xyz;
  if(finish>2.5&&finish<3.5){
    float k=.5-local.y;
    float angle=atan((slack(k+.01)-slack(k-.01))/max(1.,size.y*.02));
    world.x+=slack(k);
    world.z-=k*127.;
    nrm.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*nrm.xy;
  }
  vec4 pos=viewMatrix*vec4(world,1.);
  // Keep a timed passage exactly over its physical gate, even at 32:9.
  pos.xy*=-pos.z/cameraPosition.z;
  gl_Position=projectionMatrix*pos;
}`
const fragmentShader=`
  varying vec3 nrm;
  varying vec3 local;
  varying vec3 world;
  uniform vec3 color;
  uniform float finish;
  uniform float t;
  uniform float emission;
  uniform float opacity;
  uniform sampler2D water;
  uniform vec2 size;
  uniform vec2 range;
  float sq(float x){return x*x;}
  void main(){
    vec3 n=normalize(nrm);
    if(!gl_FrontFacing)n=-n;
    vec3 v=normalize(cameraPosition-world);
    vec3 l=normalize(vec3(-.42,.81,.49));
    float ndv=clamp(dot(v,n),0.,1.);
    float a=atan(local.y,local.x);
    float turn=fract(.25-a*.15915494);
    if(turn>range.y||turn<range.x)discard;
    float fres=pow(1.-ndv,2.7);
    vec3 reflected=reflect(-v,n);
    vec2 st=.5+reflected.xy*.393;
    vec3 caustic=texture2D(water,st,2.45).rgb;
    float film=smoothstep(-.2,.9,n.y);
    float incidence=smoothstep(-.28,.97,dot(n,l));
    vec3 sun=vec3(1.,.934,.73);
    float spec=pow(max(0.,dot(n,normalize(l+v))),54.);
    float line=pow(max(0.,reflected.y),9.);
    float point=pow(max(0.,dot(reflected,normalize(vec3(.5,-.4,.27)))),24.);
    float glitter=sin(a*7.-t*2.4)*.5+.5;
    float scratch=.5+.5*sin(local.y*291.+3.1*sin(local.z*22.)+3.7*cos(81.*local.x));
    float ripple=sin(world.x*.027+world.y*.041-.76*t);
    ripple=.36+.64*pow(.5+.5*cos(world.y*.119+t+4.153*ripple),6.);
    vec3 base=color;
    if(finish>1.5&&finish<2.5){
      // Fired enamel signal float: two horizontal bars of reflective tape
      // and a submerged verdigris skirt below the water line.
      float y=local.y;
      float band=step(.47,y)*step(y,.675)+step(-.59,y)*step(y,-.345);
      base=mix(base,vec3(.93,.967,.763),band);
      base=mix(base,vec3(.169,.326,.329),1.-smoothstep(-.73,-.68,y));
      base*=.967+.046*scratch;
    }
    vec3 rgb=base*(.34+.21*ndv+.49*incidence+.096*film);
    rgb+=caustic*(.167+.44*fres)+sun*(spec*.73+line*.24+point*.31);
    rgb+=vec3(.58,.913,.982)*(.276*fres+.117*film*ripple);
    if(finish<.5){
      float s=cos(a*68.);
      float tooth=smoothstep(.55,.9,s);
      float sunward=.5+.5*sin(a+.66);
      float inlay=smoothstep(.39,.91,cos(a*8.-.44*t));
      rgb*=.56+.37*incidence+.109*sunward;
      rgb+=sun*tooth*(.107+.126*glitter)+vec3(.118,.083,.027)*inlay*sunward;
      rgb*=1.+.097*(scratch-.5);
    }else if(finish<1.5){
      // Thin-film nacre. The moving colored underlayer is independent of
      // the two reflected highlights on the polished outer shell.
      vec3 phase=vec3(0.,1.82,3.46)+ndv*9.6+n.y*2.63+.25*sin(t*1.7);
      vec3 opal=.63+.33*cos(phase);
      float spot=exp(-28.*(sq(n.x+.421)+sq(n.y-.46)));
      rgb=mix(rgb,base*opal+.23*opal,.52)+n.z*base*.14;
      rgb+=fres*vec3(.44,.72,.94)+sun*spot*.82;
    }
    float strength=emission;
    float alpha=opacity;
    if(finish<.5)strength*=.25+.62*incidence+.2*sin(a+.46);
    if(finish>2.5&&finish<3.5){
      float k=.5-local.y;
      float winding=cos(1.185*world.y+atan(local.z,local.x)*3.);
      rgb*=.837+.144*winding;
      rgb=mix(rgb,vec3(.015,.129,.178),.72*k);
      alpha*=1.-.91*smoothstep(.1,.968,k);
    }
    if(finish>3.5){
      float shock=abs(cos(a-size.y)-cos(3.14159265*size.x));
      float crest=exp(-shock*11.);
      rgb+=sun*(.4+crest*.82);
      alpha*=.14+.84*crest;
    }
    rgb+=base*strength*(.57+.43*glitter)+sun*(strength*.13*incidence);
    gl_FragColor=vec4(rgb,alpha);
  }`
const ivory=[.956,.948,.692],teal=[.161,.97,.861],cyan=[.188,.776,.99]
const steel=[.189,.365,.402],gold=[.975,.594,.143],pearl=[.704,.443,1.]
const crimson=[1,.281,.091],white=[.91,.999,1.]
function geometry(){
  const shape=new T.Shape()
  shape.moveTo(-.57,-.83)
  shape.lineTo(-.08,-.83);shape.lineTo(.64,0);shape.lineTo(-.08,.83)
  shape.lineTo(-.57,.83);shape.lineTo(.04,0);shape.closePath()
  const curve=[[0,-1],[.34,-.99],[.51,-.86],[.72,-.52],[.788,-.19],[.79,.16],[.68,.535],[.36,.83],[.3,.91],[.235,.97],[0,.97]]
  return {
    hoop:new T.TorusGeometry(1,.053,12,92),
    filament:new T.TorusGeometry(1,.014,8,84),
    rim:new T.TorusGeometry(1,.102,10,52),
    lens:new T.SphereGeometry(1,28,18),
    buoy:new T.LatheGeometry(curve.map(q=>new T.Vector2(...q)),36),
    tether:new T.CylinderGeometry(1,.77,1,12,53,true),
    pipe:new T.CylinderGeometry(1,1,1,29),
    pointer:new T.ExtrudeGeometry(shape,{depth:.132,bevelThickness:.043,bevelSize:.044,bevelSegments:3,steps:1})
  }
}

export class Course{
  constructor(scene){
    this.scene=scene
    this.pool=[]
    this.geos=null
    this.active=0
  }
  hide(){
    for(let i=0;i<this.active;i++)this.pool[i].visible=false
    this.active=0
  }
  begin(o,w,t){
    this.geos??=geometry()
    this.width=w.width;this.height=w.height;this.clock=t
    this.environment=o.shoal.environment
    this.light=o.auras;this.specks=o.wakes
  }
  put(kind,x,y,z,size,color,emission=0,alpha=1,finish=0){
    const index=this.active++
    let mesh=this.pool[index]
    if(!mesh){
      const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,depthTest:true,
        uniforms:{color:{value:new T.Vector3()},finish:{value:0},t:{value:0},emission:{value:0},opacity:{value:1},
          water:{value:null},range:{value:new T.Vector2(0,1)},size:{value:new T.Vector2()}}})
      mat.forceSinglePass=true
      mesh=new T.Mesh(this.geos[kind],mat)
      mesh.frustumCulled=false
      this.pool.push(mesh)
      this.scene.add(mesh)
    }
    mesh.visible=true;mesh.geometry=this.geos[kind]
    mesh.position.set(x-this.width*.5,this.height*.5-y,z)
    mesh.rotation.set(0,0,0)
    mesh.scale.setScalar(size)
    mesh.renderOrder=z<0?1.36:9
    const u=mesh.material.uniforms
    mesh.material.depthWrite=alpha>.72
    u.color.value.set(...color)
    u.finish.value=finish
    u.emission.value=emission
    u.opacity.value=alpha
    u.t.value=this.clock
    u.water.value=this.environment
    u.range.value.set(0,1)
    return mesh
  }
  glow(x,y,r,color,intensity){
    this.light.draw(x,y,r,r,color,intensity)
  }
  ring(x,y,r,color,intensity,alpha=1,z=-66,full=1,fine=false){
    const m=this.put(fine?'filament':'hoop',x,y,z,r,color,intensity,alpha)
    m.material.uniforms.range.value.set(0,full)
    return m
  }
  arrow(x,y,r,dir,color,gain,alpha){
    const m=this.put('pointer',x,y,-38,r,color,gain,alpha)
    m.rotation.z=dir===1?0:Math.PI
  }
  pearl(x,y,r,lit=1,z=-27){
    const tone=lit?pearl:[.409,.422,.563]
    this.put('lens',x,y,z,r,tone,lit*.29,.97,1)
    this.glow(x,y,r*4.48,pearl,.26+.47*lit)
    if(lit)this.specks.draw(x-r*.46,y-r*.44,r*1.37,r*1.37,white,.5+lit*.27,3,this.clock*.43)
  }
  orbit(x,y,r,n,value,phase=colorPhase(this.clock)){
    for(let i=0;i<n;i++){
      const a=i*TAU/n+phase
      const orbit=r*(.974+.048*Math.sin(3*a+phase*3))
      const diameter=2+1.7*(1+Math.sin(5.08*i+phase*7))
      this.specks.draw(x+orbit*Math.cos(a),y+orbit*Math.sin(a),diameter,diameter,value,.63,0,phase)
    }
  }
  passage(g,preview,wrong,reverse=false){
    const t=this.clock
    const {x,y,r,dir}=g
    const value=preview?cyan:wrong?gold:teal
    const alpha=preview?.54:1
    const m=this.ring(x,y,r,value,.31,alpha,preview?-88:6,1,preview)
    const angle=dir*(1.068+Math.sin(t*1.27)*.064)
    m.rotation.y=angle
    if(!preview){
      const wire=this.ring(x,y,r*1.104,ivory,.42,.64,5,1,true)
      wire.rotation.y=angle
      this.glow(x,y,2.5*r,value,.32)
      for(let i=0;i<37;i++){
        const a=i*TAU/37+t*.93*dir
        const sx=x+r*Math.cos(angle)*Math.cos(a),sy=y+r*Math.sin(a)
        const alpha=.5+.5*Math.sin(i*19.74+t*5.74)
        this.specks.draw(sx,sy,3+alpha*4,3+alpha*4,white,alpha*.89,0,t)
      }
    }
    const count=preview?1:3
    for(let j=0;j<count;j++){
      const a=preview?.37:.4+.6*(.5+.5*Math.sin(t*7.35-j*1.83))
      const offset=preview?0:(j-1)*r*.218
      this.arrow(x+dir*offset,y,r*(preview?.204:.235),dir,preview?cyan:ivory,a,preview?.57:.65+.35*a)
    }
    if(wrong||reverse){
      const waitX=x-dir*r*1.164
      const beat=.5+.5*Math.sin(t*5.96)
      this.ring(waitX,y,r*(.24+beat*.041),gold,.449,.62+beat*.34,-21,1,true)
      this.glow(waitX,y,r*(.84+.19*beat),gold,.26+.22*beat)
      this.arrow(waitX,y,r*.171,dir,ivory,.54,.81)
    }
  }
  discharge(c,w){
    const g=c.lastGate
    const elapsed=w.clock-c.lastHit
    if(!g||elapsed<0||elapsed>.32)return
    const q=clamp(elapsed/.32),a=1-(1-q)**1.85
    const m=this.put('hoop',g.x,g.y,-8,g.r*(1+.16*a),ivory,.7,(1-q*q)*.84,4)
    m.rotation.y=g.dir*1.05
    m.material.uniforms.size.value.set(a,g.hit)
    for(let j=0;j<2;j++){
      const angle=g.hit+(j?-1:1)*a*Math.PI
      const x=g.x+g.r*Math.cos(angle)*.56,y=g.y-g.r*Math.sin(angle)
      this.glow(x,y,81,teal,.78*(1-q))
      this.specks.draw(x,y,19,19,white,.91*(1-q),3,this.clock)
    }
  }
  dock(a,cargo){
    const {x,y,r}=a
    const tone=cargo?gold:steel
    this.ring(x,y,r,tone,cargo?.61:.12,1,-72)
    this.ring(x,y,r*1.137,ivory,.52,.66,-75,1,true)
    this.glow(x,y,r*2.87,gold,cargo?.35:.14)
    for(let i=0;i<3;i++){
      const u=x+(i-1)*r*.537,v=y+r*(i===1?-.24:.214)
      this.ring(u,v,r*.228,ivory,.13,1,-40)
      if(cargo>i)this.pearl(u,v,r*.184,1)
    }
    if(cargo)this.orbit(x,y,r*1.08,21,ivory)
  }
  cadence(t){
    const a=t.target
    if(!a.focus)return
    const r=66,color=a.beatPeak?gold:teal
    if(!a.available){
      // Short guide ticks anticipate the next animal without painting a
      // second full target over a bell that can still sting the player.
      const q=clamp((.65-(t.untilBeat-1.44))/.65)
      for(let i=0;i<3;i++){
        const arc=this.ring(a.x,a.y,r*(1.56+.32*q),a.sting?steel:cyan,.14,a.sting?.47:.7,-90,.067,true)
        arc.rotation.z=i*TAU/3+this.clock*.42
      }
      return
    }
    const d=clamp(t.untilBeat/1.35,-.52,1)
    this.ring(a.x,a.y,r,color,.43,.86,-88,1,true)
    this.ring(a.x,a.y,r*(1+d*.87),color,.57,a.beatPeak?1:.73,-91)
    this.orbit(a.x,a.y,r,18,color)
    if(a.beatPeak)this.glow(a.x,a.y,212,gold,.83)
  }
  prize(w,t){
    const jet=w.hazards[0]
    if(!t.armed&&(!jet||jet.rewarded||jet.t>=jet.until-.22))return
    const a=t.target,open=!!t.armed
    const r=a.r
    this.pearl(a.x,a.y,21,open?1:0)
    this.ring(a.x,a.y,r,open?pearl:ivory,.4,open?1:.58,-34,open?clamp((t.armed-w.clock)/2.5):1)
    if(open)this.orbit(a.x,a.y,r,17,pearl)
    else if(jet){
      const dir=t.cardinal
      for(let j=0;j<2;j++){
        const dx=dir*(-104+j*24)
        const x=jet.x+dx,y=a.y
        this.arrow(x,y,18,dir,jet.erupt?teal:ivory,.74,jet.erupt?clamp((jet.until-.22-jet.t)/.133):.68)
        if(jet.erupt)this.glow(x,y,56,teal,.36)
      }
    }
  }
  float(w,t){
    const b=w.boss
    if(t.shattered||!b||b.mode==='exit'||b.mode==='weak')return
    const {x,y,r}=t.target
    const lift=2.7*Math.sin(2.96*this.clock)
    const tilt=.098*Math.sin(this.clock*1.87)
    const s=r*.539
    const fy=y+lift
    const locking=Math.abs(y-(b.mode==='approach'?w.player.y:b.y))<r
    // An anchored enamel buoy with a brass collar, top lens and mooring.
    this.put('buoy',x,fy,-59,s,crimson,.05,1,2).rotation.z=tilt
    for(const side of [-1,1]){
      const m=this.put('rim',x+side*s*tilt*.75,fy+side*.74*s,-59,s*.533,ivory)
      m.rotation.set(Math.PI/2-.13,tilt,0)
    }
    this.put('pipe',x-s*tilt,fy-1.06*s,-59,1,steel).scale.set(s*.179,s*.46,s*.179)
    this.put('lens',x-s*tilt,fy-1.34*s,-59,s*.224,locking?teal:gold,.87)
    this.glow(x-s*tilt,fy-1.34*s,59,locking?teal:gold,.58+.21*Math.cos(this.clock*6.7))
    const swing=.117*Math.sin(this.clock*1.91-.5)
    const chainX=d=>s*Math.sin(tilt)+d*swing
    const chainY=fy+s*Math.cos(tilt)
    const below=Math.max(12,w.height-chainY-36)
    const rope=this.put('tether',x+chainX(36),chainY+36+below*.5,-59,1,steel,.048,.67,3)
    rope.scale.set(1.94,below,1.94)
    rope.material.uniforms.size.value.set(chainX(36),below)
    for(let i=0;i<4;i++){
      const d=3+i*9.9
      const chain=this.put('rim',x+chainX(d),chainY+d,-58,6.4,gold,.16)
      chain.scale.x=4.49
      chain.rotation.y=(i%2?.96:.31)+tilt
      chain.rotation.z=swing
    }
    this.ring(x,y,r,locking?teal:gold,.46,.9,-83,1,true)
    this.orbit(x,y,r,18,locking?teal:ivory)
    if(b.mode==='approach'){
      this.ring(x,y,r*1.09,ivory,.47,.87,-80,clamp(b.wait/3.5))
      const sign=w.player.x<x?1:-1
      const d=Math.abs(w.player.x-x)
      for(let j=r+15;j<d+6;j+=27){
        this.specks.draw(x-sign*j,y,8,3,locking?teal:ivory,.6)
      }
    }
  }
  render(o,w,t){
    this.begin(o,w,t)
    const c=w.trial
    if(c.level===0){
      for(const f of w.fish){
        if(c.marked.has(f.id))this.glow(f.x,f.y,f.len*1.574,f.key==='anthias'?pearl:teal,.367)
      }
    }else if(c.level===1){
      this.discharge(c,w)
      this.passage(c.ahead,true,false)
      this.passage(c.target,false,(w.player.x-c.target.x)*c.target.dir>0,c.index>0&&c.index%3===0)
    }else if(c.level===2)this.dock(c.target,c.cargo)
    else if(c.level===3)this.cadence(c)
    else if(c.level===4)this.prize(w,c)
    else this.float(w,c)
  }
}
const colorPhase=t=>t*.83
