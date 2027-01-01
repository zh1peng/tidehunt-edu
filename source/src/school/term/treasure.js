import * as T from 'three'
import {origami,sail} from './skiff.js'
import {PropShelf} from './stagecraft.js'
import {tray,lightZone} from './strand.js'
import {countState} from './formation.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {clamp,TAU} from '../../catalog.js'
import {lightGLSL} from '../../light.js'

// Objects made for the four return journeys. A single interleaved palette
// lets the static pieces share a draw call. The chest hinge, optic, moving
// ring and two travelling pearls are separate rigid bodies.
const vertexShader=`
attribute vec4 patina;
varying vec4 coat;
varying vec3 worldP,localP,N,V;
void main(){
  localP=position;
  coat=patina;
  worldP=(modelMatrix*vec4(position,1.)).xyz;
  vec4 eye=modelViewMatrix*vec4(position,1.);
  V=-eye.xyz;
  N=normalMatrix*normal;
  gl_Position=projectionMatrix*eye;
}`
const fragmentShader=`
${lightGLSL}
uniform float clock,charge;
uniform sampler2D reef;
varying vec4 coat;
varying vec3 worldP,localP,N,V;
float grit(vec3 p){
  vec3 a=fract(p*.1031);
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float grain(vec3 v){
  vec3 p=floor(v),f=fract(v);f=f*f*(3.-2.*f);
  vec3 e=vec3(1.,0.,1.);
  float a=mix(grit(p),grit(p+e.xyy),f.x);
  float b=mix(grit(p+e.yxy),grit(p+e.xxy),f.x);
  float c=mix(grit(p+e.yyx),grit(p+e.xyx),f.x);
  float d=mix(grit(p+e.yxx),grit(p+e.xxx),f.x);
  return mix(mix(a,b,f.y),mix(c,d,f.y),f.z);
}
void main(){
  vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
  vec3 v=normalize(V),r=reflect(-v,n);
  float f=pow(1.-max(0.,dot(n,v)),3.);
  vec3 key=normalize(vec3(-.52,.83,.57));
  float top=max(0.,dot(n,key));
  float spot=max(0.,dot(r,key));
  float wide=max(0.,dot(r,normalize(vec3(.78,.29,.25))));
  float speck=grain(localP*63.);
  float sky=sunFlux(projector(worldP));
  vec3 env=texture2D(reef,.48+.43*r.xy,1.8).rgb;
  vec3 m=coat.rgb;
  vec3 c=m*(.51+.42*top+.19*n.y+.24*sky*top);
  c+=sunRGB()*sky*.044;
  if(coat.a<.5){
    // Curved growth rings from long narrow planks.
    float fib=localP.y+localP.z+.025*sin(6.*localP.x)+.04*grain(localP*vec3(2.,9.,9.));
    c*=.84+.09*sin(fib*306.)+.31*grain(vec3(localP.x*13.,fib*174.,1.));
    c+=.11*env+.26*m*pow(spot,12.);
  }else if(coat.a<1.5){
    float ox=grain(localP*16.)*.62+speck*.38;
    c=m*(.49+.36*n.y+.17*sky+vec3(.33,.28,.19)*top+env*.69);
    c+=m*(pow(spot,12.)*1.31+pow(wide,51.)*1.53);
    c+=vec3(.98,.94,.79)*pow(spot,143.)*1.54;
    c+=m*(.31*f+.11*sin(15.*r.y+sin(r.x*11.)));
    c=mix(c,vec3(.05,.30,.25),.51*smoothstep(.67,.89,ox));
  }else if(coat.a<2.5){
    c+=env*(.23+f*.27)+pow(spot,19.)*.37+pow(wide,52.)*.22;
  }else if(coat.a<3.5){
    // Opaline pearl, reflected reef, warm bounce light and thin nacre.
    vec3 opal=.53+.45*cos(16.*dot(n,v)+9.*r.x+vec3(.2,2.3,4.7));
    c=m*(.69+.19*n.y+.15*top)+.16*env+.176*opal+.46*f*m;
    c+=vec3(.9,1.,1.)*(pow(spot,72.)*1.44+pow(wide,111.)*.7);
    c+=.19*max(0.,-n.y)*vec3(.98,.67,.32);
  }else if(coat.a>4.5){
    // Polished nacre. A cool lower rim picks up back-scattered light,
    // with a broad sky reflection above it and a tight highlight.
    float mu=clamp(dot(v,n),0.,1.);
    float skin=pow(1.-mu,1.5);
    vec3 interference=.5+.5*cos(7.*mu+1.9*r.x+.43*speck+vec3(.3,2.37,4.47));
    float rim=pow(max(0.,dot(r,normalize(vec3(-.65,-.67,-.54)))),7.);
    c=m*(.31+.46*top+.15*mu+.13*n.y)+(.083+.098*skin)*env;
    c*=.95+.085*speck;
    c+=.092*interference*(.49+skin);
    c+=vec3(.1,.19,.24)*max(0.,-n.y)*mu;
    c+=vec3(.89,.976,1.)*(2.6*pow(spot,79.)+.32*pow(spot,7.)+.38*pow(wide,31.));
    c+=vec3(.95,.53,.24)*rim*.38+(m*.24+.06)*skin;
    c*=1.-.34*f;
  }else{
    c=m*(.70+.20*n.y+.14*sin(clock*2.8)+charge*.53)+env*.38;
    c+=f*.63+pow(spot,84.)+pow(wide,23.)*.47;
  }
  c+=.062*(speck-.5)+f*vec3(.035,.14,.19);
  c+=charge*m*.18;
  if(area==3.&&coat.a>3.5)c*=.34+.66*charge;
  gl_FragColor=vec4(softRoll(max(c,vec3(.002))),1.);
}`
const bronze=[.97,.61,.218,1],brass=[1,.823,.431,1],old=[.61,.29,.095,1]
const sea=[.082,.446,.42,2],dark=[.077,.12,.142,2],coal=[.098,.056,.048,0]
const shell=[1,.852,.705,3],lapis=[.226,.912,1.,4],sky=[.287,.514,1.,4],sun=[1,.735,.22,4]
const rose=[.88,.23,.118,2],pale=[.996,.926,.812,2]
const zyx=[Math.PI/2,0,0]
function craft(){
  const pos=[],norm=[],palette=[],index=[]
  const put=(geometry,p,x,y,z,angles)=>{
    const offset=pos.length/3
    if(angles)geometry.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...angles)))
    const v=geometry.getAttribute('position'),n=geometry.getAttribute('normal')
    for(let i=0;i<v.count;i++){
      pos.push(x+v.getX(i),y+v.getY(i),z+v.getZ(i))
      norm.push(n.getX(i),n.getY(i),n.getZ(i))
      palette.push(...p)
    }
    if(geometry.index)for(const i of geometry.index.array)index.push(i+offset)
    else for(let i=0;i<v.count;i++)index.push(i+offset)
    geometry.dispose()
  }
  return {
    box:(p,x,y,z,a,b,c,r=.007,angles)=>put(new RoundedBoxGeometry(a,b,c,1,r),p,x,y,z,angles),
    dot:(p,x,y,z,r,n=9)=>put(new T.SphereGeometry(r,n,Math.max(6,Math.ceil(.7*n))),p,x,y,z),
    cyl:(p,x,y,z,a,b,h,angles,n=28)=>put(new T.CylinderGeometry(a,b,h,n),p,x,y,z,angles),
    hoop:(p,x,y,z,r,h,angles)=>put(new T.TorusGeometry(r,h,9,72),p,x,y,z,angles),
    tube:(p,pts,r,n=32)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),n,r,7),p,0,0,0),
    build(material,order=1.25){
      const g=new T.BufferGeometry()
      for(const [k,a,size] of [['position',pos,3],['normal',norm,3],['patina',palette,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,size))
      g.setIndex(index)
      const m=new T.Mesh(g,material)
      m.renderOrder=order
      return m
    }
  }
}

function chest(material){
  const body=craft(),cap=craft()
  const wood=[[.716,.297,.084,0],[.56,.21,.069,0],[.63,.232,.071,0]]
  body.box(coal,0,-.271,0,1.008,.096,.598)
  for(let j=0;j<4;j++)for(const side of [-1,1]){
    const y=-.197+.079*j
    body.box(wood[j%3],0,y,.274*side,.984,.077,.044)
    body.box(wood[(j+2)%3],.462*side,y,0,.059,.077,.516)
  }
  for(const x of [-.456,-.296,.296,.456]){
    for(const sign of [-1,1]){
      body.box(x*x>.185?bronze:old,x,-.111,.302*sign,.067,.389,.032)
      for(let j=0;j<4;j++)body.dot(brass,x,.011-j*.082,.32*sign,.014)
    }
    body.box(old,x,-.307,0,.063,.054,.638)
  }
  for(let i=0;i<23;i++){
    const x=Math.sin(27.42*i)*.369,z=.17*Math.cos(i*3.564)
    body.cyl(i%3?bronze:brass,x,-.031+.062*Math.cos(1.36*i),z,.062,.061,.023,[.31*Math.sin(i),0,.53*Math.cos(i)],14)
  }
  for(const side of [-1,1]){
    for(const y of [.064,-.274])body.box(bronze,0,y,side*.303,1.039,.047,.044)
    body.box(bronze,.492*side,.064,0,.054,.047,.586)
    body.hoop(brass,.527*side,-.129,0,.078,.012,[.21,Math.PI/2,0])
    body.cyl(old,.519*side,-.063,0,.033,.041,.047,[0,0,Math.PI/2])
    for(const y of [.122,.161,.194])cap.box(wood[0],side*.468,y-.072,.288,.066,.05,.58-y*1.13,.009)
    cap.box(old,side*.459,.054,.291,.07,.139,.516)
    cap.hoop(brass,side*.5,.054,.29,.056,.009,[0,Math.PI/2,0])
    cap.dot(lapis,side*.496,.054,.286,.044)
  }
  body.box(old,0,-.032,.313,.191,.195,.032,.025)
  body.box(bronze,0,-.032,.339,.147,.159,.04,.019)
  body.dot(dark,0,-.023,.357,.028)
  body.box(dark,0,-.059,.36,.026,.054,.015)
  // Barrel top: twelve overlapping curved staves and forged straps.
  for(let i=0;i<12;i++){
    const theta=(i+.5)*Math.PI/12,s=Math.sin(theta),c=Math.cos(theta)
    cap.box(wood[(i+2)%3],0,s*.192,.293+c*.287,.991,.086,.042,.008,[-Math.atan2(.287*s,.192*c),0,0])
  }
  for(const x of [-.456,-.296,.296,.456]){
    const path=Array.from({length:23},(_,i)=>[x,.209*Math.sin(i*Math.PI/22),.29+.308*Math.cos(i*Math.PI/22)])
    cap.tube(Math.abs(x)>.4?brass:bronze,path,.028)
    for(let i=2;i<=20;i+=3){
      const [u,v,z]=path[i]
      cap.dot(brass,u,v*1.14,z+(z-.29)*.087,.014)
    }
  }
  cap.box(bronze,0,.004,.596,1.043,.049,.043)
  cap.box(brass,0,.021,.613,.078,.106,.025)
  cap.dot(lapis,0,.028,.636,.027)
  const base=body.build(material),moving=cap.build(material)
  moving.position.set(0,.09,-.29)
  return {base,moving}
}

function lighthouse(material){
  const body=craft(),glass=craft()
  for(let i=0;i<8;i++){
    const r=.215-.012*i
    body.cyl(i%4<2?pale:rose,0,-.412+i*.085,0,r-.012,r,.085)
    body.cyl(i%2?old:bronze,0,-.37+i*.085,0,r-.008,r-.012,.007)
  }
  for(let i=0;i<3;i++)body.cyl(i?sea:old,0,-.5+i*.03,0,.246-i*.02,.253-i*.02,.031)
  for(let i=0;i<3;i++){
    const y=-.334+i*.209,z=.213-i*.032
    body.box(old,0,y,z-.014,.071,.11,.024,.01)
    body.box(i?sun:dark,0,y,z,.054,.088,.015,.007)
    body.box(bronze,0,y,z+.009,.008,.091,.008)
  }
  for(const y of [.206,.405])body.cyl(old,0,y,0,.177,.169,.027)
  body.cyl(brass,0,.204,0,.208,.189,.014)
  for(const y of [.233,.279,.403])body.hoop(brass,0,y,0,y===.403?.151:.197,.006,zyx)
  for(let j=0;j<12;j++){
    const c=Math.cos(j*TAU/12),s=Math.sin(j*TAU/12)
    if(j%2===0)body.cyl(brass,c*.128,.31,s*.128,.009,.009,.21)
    body.cyl(brass,c*.197,.244,s*.197,.004,.004,.077)
  }
  body.cyl(rose,0,.458,0,.03,.207,.106)
  body.dot(brass,0,.53,0,.031)
  body.cyl(brass,0,.557,0,.007,.011,.07)
  glass.dot(lapis,0,0,0,.095,27)
  for(let i=-3;i<=3;i++)glass.hoop(i%2?shell:sky,0,i*.021,0,.106-.002*i*i,.006,zyx)
  const base=body.build(material),moving=glass.build(material)
  moving.position.y=.311
  return {base,moving}
}

function arch(material,flow){
  const fixed=craft(),ring=craft()
  if(flow){
    // Two forged fins bracket the current. Success lights up the wake.
    for(let i=0;i<6;i++){
      const angle=TAU*i/6
      const path=Array.from({length:12},(_,j)=>{
        const f=j/11,a=angle+f*.76,r=.51+.102*f*f
        return [Math.cos(a)*r,Math.sin(a)*r,-.025+.06*f]
      })
      fixed.tube(bronze,path,.019)
      fixed.dot(sun,...path.at(-1),.022)
    }
  }
  fixed.hoop(flow?old:sea,0,0,0,.449,.035)
  for(const r of [.412,.487])fixed.hoop(brass,0,0,0,r,.01)
  for(let i=0;i<8;i++){
    const angle=i*TAU/8,s=Math.sin(angle),c=Math.cos(angle)
    fixed.box(bronze,c*.452,s*.452,0,.124,.065,.087,.02,[0,0,angle])
    fixed.dot(i%2?lapis:shell,c*.452,s*.452,.041,.031)
    for(const q of [-1,1])fixed.dot(brass,c*.452+q*s*.054,s*.452-q*c*.054,.024,.011)
  }
  for(let i=0;i<3;i++){
    const wave=Array.from({length:41},(_,j)=>{
      const angle=j*TAU/120+TAU*i/3
      const r=.364+.019*Math.sin(angle*6)
      return [Math.cos(angle)*r,Math.sin(angle)*r,Math.cos(3*angle)*.038]
    })
    ring.tube(flow?sun:lapis,wave,.009,46)
    ring.dot(flow?shell:lapis,...wave[2],.022)
  }
  ring.hoop(flow?lapis:bronze,0,0,-.065,.318,.006,[0,.259,.08])
  return {base:fixed.build(material),moving:ring.build(material)}
}


const amber=[1,.73,.32],ice=[.35,.94,1],violet=[.67,.5,1],white=[1,.97,.86]
const ease=u=>{u=clamp(u);return u*u*(3-2*u)}
const makers=[null,m=>arch(m,false),chest,lighthouse,m=>arch(m,true)]


// Suspended reef lanterns. The cool light has a ribbed glass globe; the
// warm light a conical canopy. Each object uses one indexed draw. The
// paired station displays both designs, not a third price.
function lampGlass(material,gold){
  const m=craft(),tint=gold?sun:lapis,trim=gold?bronze:sea
  const glow=gold?[1,.52,.097,4]:[.097,.598,.99,4]
  m.hoop(brass,0,.419,0,.099,.015)
  m.cyl(old,0,.324,0,.058,.071,.072,undefined,18)
  m.cyl(brass,0,.288,0,.092,.117,.044)
  if(gold){
    m.cyl(rose,0,.212,0,.115,.369,.132)
    m.cyl(brass,0,.14,0,.377,.382,.03)
    for(let j=0;j<8;j++){
      const a=j*TAU/8
      m.tube(brass,[[.111,.277],[.231,.226],[.353,.158]].map(([r,y])=>[r*Math.cos(a),y,r*Math.sin(a)]),.009,7)
    }
  }else{
    m.cyl(sea,0,.222,0,.157,.269,.103)
    m.cyl(brass,0,.177,0,.294,.293,.032)
    m.cyl(bronze,0,.291,0,.166,.165,.025)
  }
  m.cyl(old,0,.123,0,.251,.24,.05)
  m.cyl(tint,0,.097,0,.231,.221,.016)
  m.dot(glow,0,-.095,0,.244,26)
  m.cyl(tint,0,-.073,0,.235,.236,.228)
  for(let j=0;j<6;j++){
    const a=(j+.5)*TAU/6
    const x=Math.cos(a),z=Math.sin(a)
    m.tube(j%2?brass:bronze,[[.222,.114],[.269,.039],[.267,-.127],[.247,-.24],[.197,-.30]]
      .map(([r,y])=>[r*x,y,r*z]),j%2?.012:.017,13)
    m.dot(brass,.235*x,-.266,.235*z,.024)
  }
  m.cyl(brass,0,-.287,0,.259,.253,.04)
  m.cyl(trim,0,-.33,0,.251,.164,.066)
  m.cyl(bronze,0,-.373,0,.18,.084,.048)
  m.dot(brass,0,-.427,0,.048)
  return m.build(material,1.37)
}


// Small travelling gifts. Nothing marks the correct party until the child
// has actually made contact. The seal is a separate wax disc on the flap.

// In-water punctuation hoops. The writing is on a transparent face in
// the HUD at the same projection centre. Nothing changes with correctness
// until the entire message has been delivered.
function signalFrame(material){
  const m=craft()
  m.hoop(sea,0,0,0,.453,.055)
  for(const r of [.407,.502])m.hoop(brass,0,0,.029,r,.015)
  for(let i=0;i<12;i++){
    const t=i*TAU/12,x=.458*Math.cos(t),y=.458*Math.sin(t)
    m.box(bronze,x,y,.038,.096,.051,.045,.01,[0,0,t])
    m.dot(i%3?shell:lapis,x,y,.066,i%3?.016:.032,10)
  }
  const mesh=m.build(material,2)
  return mesh
}

function parcelModel(material,kind){
  if(kind==='灯')return lampGlass(material,true)
  const m=craft()
  if(kind==='球'){
    m.dot(rose,0,0,0,.403,28)
    for(const a of [0,TAU/6,TAU/3])m.hoop(pale,0,0,0,.402,.022,[0,a,.23])
    m.hoop(sky,0,0,0,.401,.043,[Math.PI/2,0,.23])
  }else if(kind==='信'){
    m.box(pale,0,0,0,1,.68,.092,.034)
    for(const side of [-1,1]){
      m.tube(old,[[.47*side,.31,.044],[.23*side,.115,.066],[0,-.07,.071]],.017,14)
      m.tube(brass,[[.47*side,-.31,.043],[.32*side,-.167,.046],[.19*side,.012,.048]],.011,10)
    }
    m.cyl(rose,0,-.056,.079,.113,.111,.046,zyx,16)
    m.hoop(bronze,0,-.056,.113,.073,.009)
    m.box(sun,0,-.056,.112,.06,.06,.009,.002,[0,0,.787])
  }else{
    m.box(old,0,0,0,1,.789,.064,.029)
    m.box(pale,0,0,.031,.951,.726,.034,.017)
    m.box(sky,0,.118,.049,.816,.328,.02)
    m.cyl(sun,.198,.128,.079,.094,.092,.023,zyx,18)
    m.box(sea,0,-.147,.054,.817,.263,.027,.004)
    m.box(rose,-.087,-.09,.089,.346,.09,.021,.039,[0,0,-.075])
    m.box(old,-.081,.05,.096,.024,.232,.025)
    m.box(shell,.004,.064,.099,.158,.146,.016,.014,[0,0,-.17])
  }
  return m.build(material,13)
}

class LanternRack{
  constructor(scene,material){
    this.scene=scene
    this.models=[lampGlass(material,false),lampGlass(material,true)]
    this.idle=[]
    const geom=new T.BufferGeometry()
    geom.setAttribute('position',new T.BufferAttribute(new Float32Array(51*3),3))
    this.wire=new T.Line(geom,new T.LineBasicMaterial({color:0xac9366,transparent:true,opacity:.88,depthWrite:false}))
    this.wire.frustumCulled=false
    this.wire.renderOrder=1.29
    scene.add(this.wire)
    this.clear()
  }
  clear(){
    this.wire.visible=false
    for(const lamp of this.idle)lamp.visible=false
    this.n=0
  }
  place(o,t,metal,x,y,size,turn,arc,power){
    const i=this.n++
    const original=this.models[metal]
    let m=this.idle[i]
    if(!m){
      m=this.idle[i]=original.clone()
      this.scene.add(m)
    }
    m.geometry=original.geometry
    const z=-81,k=1-z/o.d
    m.position.set((x-o.w/2)*k,(o.h/2-y)*k,z)
    m.scale.setScalar(size*k)
    m.rotation.set(.094,turn,arc)
    m.visible=true
    const tint=metal?amber:ice
    o.bits.draw(x,y+size*.091,size*1.45,size*1.41,tint,.14+.44*power)
    o.bits.draw(x-.058*size,y+.029*size,size*.36,size*.35,white,.18+.51*power,3,t*.71+turn)
  }
  light(o,w,t,motion){
    const won=w.last==='win'
    const age=won?w.clock-w.litAt:0
    const size=Math.min(o.w*.184,o.h*.178,175)
    if(!won){
      for(const q of w.sites){
        const type=q.pick.type,twins=type===2
        const lampSize=twins?size*.773:size
        const selected=q===w.target||w.run.show&&w.run.possible().includes(q.i)
        for(let j=0;j<(twins?2:1);j++){
          const h=t*.95+3.21*q.i+j*.65
          const swing=motion?.077*Math.sin(h):0
          const x=q.x+(twins?(j-.5)*lampSize*.797:0)
          this.place(o,t,twins?j:type,x,q.y-size*.102+lampSize*.016*Math.cos(h),
            lampSize*(selected?1.105:1),.126+Math.sin(h)*.169,swing,selected?.91:.29)
        }
      }
      return
    }
    const n=w.currentStep.lightCount,tint=w.currentCard.decision
    // One rope, exactly N lamps. Each model changes from dim to bright
    // in the direction of the child's arrival. No task ever times out.
    const left=.121*o.w,right=.879*o.w
    const gap=(right-left)/(n-1),s=Math.min(size*.86,gap*.855)
    const y=x=>o.h*(.388+.147*4*x*(1-x)+.008*Math.sin(t+.93*x))
    const shape=this.wire.geometry.getAttribute('position')
    const z=-92,k=1-z/o.d
    for(let i=0;i<51;i++)shape.setXYZ(i,(left+(right-left)*i/50-o.w/2)*k,(o.h/2-y(i/50))*k,z)
    this.wire.visible=true
    shape.needsUpdate=true
    const begin=w.lastSite?.x<o.w/2?1:-1
    for(let j=0;j<n;j++){
      const h=t*1.4+j*.46
      const a=motion?ease((age-.117*(begin>0?j:n-1-j))*2.43):1
      if(a<=0)continue
      const x=left+gap*j,angle=motion?.133*Math.sin(h)*(.4+.6*a):0
      const metal=tint===2?w.lampChoice:tint
      const cy=y(j/(n-1))
      this.place(o,t,metal,x+.487*s*Math.sin(angle)*a,cy+.488*s*a,s*a,.236*Math.sin(h),angle,.9)
      if(motion&&a<.96)for(let b=0;b<8;b++){
        const theta=b*TAU/8+age
        const u=.63*s*a
        o.bits.draw(x+u*Math.cos(theta),cy+.431*s+u*Math.sin(theta),s*.19,s*.19,
          metal?amber:ice,(1-a)*.88,3,-age)
      }
    }
  }
}

export class Landmarks{
  constructor(scene,optics,fallback){
    this.scene=scene
    this.uniforms={optics:{value:optics},reef:{value:fallback},area:{value:1},clock:{value:0},charge:{value:0}}
    this.material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:this.uniforms,
      transparent:true,depthWrite:true,depthTest:true,side:T.DoubleSide})
    this.objects=[]
    this.orbs=[]
  }
  begin(texture){
    this.uniforms.reef.value=texture
    for(const q of this.objects)if(q)q.group.visible=false
    for(const bead of this.orbs)bead.visible=false
    this.rack?.clear()
    this.stage?.clear()
    if(this.skiff)this.skiff.visible=false
    for(const q of this.strings?.values()||[])q.visible=false
    for(const q of this.chains?.values()||[])q.visible=false
    for(const m of this.clocks||[])if(m)m.visible=false
    for(const m of this.parcels?.values()||[])m.visible=false
  }
  transmit(o,w,time,motion){
    const t=motion?time:0,u=this.uniforms
    u.area.value=w.level;u.clock.value=t;u.charge.value=.43
    this.clocks??=[]
    const size=Math.min(o.w*.181,o.h*.153),z=-58,k=1-z/o.d
    for(const q of w.sites){
      if(q.gone)continue
      let ring=this.clocks[q.i]
      if(!ring){
        ring=this.clocks[q.i]=this.clocks[0]?.clone()||signalFrame(this.material)
        this.scene.add(ring)
      }
      const phase=t*.18+q.offset,active=w.target===q||w.run.show&&w.run.beacons().includes(q.i)
      ring.visible=true
      ring.position.set((q.x-o.w/2)*k,(o.h/2-q.y)*k,z)
      ring.rotation.set(.12*Math.sin(phase),.12*Math.cos(phase),q.i%2?phase:-phase)
      ring.scale.setScalar(size*k)
      for(let j=0;j<6;j++){
        const angle=TAU*j/6+phase*2
        const r=size*(.56+.033*Math.cos(phase*4+j))
        const star=size*(.062+.024*Math.cos(angle*3+t))
        o.bits.draw(q.x+r*Math.cos(angle),q.y+r*Math.sin(angle),star,star,active?amber:ice,.82,3,phase)
      }
      if(active)o.auras.draw(q.x,q.y,size*1.85,size*1.85,amber,.48)
    }
  }
  deliver(o,w,time,motion){
    const s=w.currentStep,gift=s.post.gift
    if(w.pickedAt==null)return
    const done=w.postedAt!=null,t=motion?time:0
    const u=this.uniforms,p=w.player
    u.clock.value=t;u.area.value=w.level;u.charge.value=.49
    this.parcels??=new Map()
    if(!this.parcels.has(gift)){
      const m=parcelModel(this.material,gift)
      m.renderOrder=13
      this.scene.add(m);this.parcels.set(gift,m)
    }
    const mesh=this.parcels.get(gift)
    const carried=ease((w.clock-w.pickedAt)/.34)
    const delivered=done?ease((w.clock-w.postedAt-.04)/.68):0
    const giver=w.sites[w.run.taken[0]].prey
    const receiver=done?w.lastSite.prey:p
    const join=(a,b,c)=>(a+(b-a)*carried)*(1-delivered)+c*delivered
    const scale=Math.min(o.w*.093,o.h*.079,p.len*.46)
    const x=join(giver.x,p.x-p.len*p.dir*.154,receiver.x)
    const y=join(giver.y,p.y-p.len*.29,receiver.y-receiver.len*.33)-scale*(.11+.102*Math.sin(3.41*t)+.9*Math.sin(delivered*Math.PI))
    const z=156,k=1-z/o.d
    const size=scale*(.49+.51*carried)*(1+.174*Math.sin(Math.PI*delivered))
    mesh.position.set((x-o.w/2)*k,(o.h/2-y)*k,z)
    mesh.scale.setScalar(k*size)
    mesh.rotation.set(.09+.075*Math.sin(t*3),gift==='球'?t*.84:.18*Math.cos(t*2),.153*Math.sin(1.71*t)+.14*Math.sin(delivered*Math.PI))
    mesh.visible=true
    o.bits.draw(x,y,2.12*size,1.76*size,amber,.27+.16*delivered)
    for(let i=0;i<(motion?5:1);i++){
      const a=t*1.46+TAU*i/5
      const r=size*(.58+.154*Math.sin(1.96*t+i))
      const b=size*(.137+.054*Math.cos(t*3.01-i))
      o.bits.draw(x+r*Math.cos(a),y+.738*r*Math.sin(a),b,b,white,.78,3,a)
    }
  }
  post(o,w,time,motion){
    if(!this.skiff){
      this.skiff=origami(this.material,craft)
      this.scene.add(this.skiff)
    }
    this.uniforms.area.value=w.level
    this.uniforms.clock.value=motion?time:0
    this.uniforms.charge.value=.59
    this.stage??=new PropShelf(this.scene,this.material,craft,parcelModel)
    sail(o,w,time,motion,this.skiff,this.stage)
  }
  perform(o,w,time,motion){
    const u=this.uniforms
    u.area.value=w.level;u.clock.value=motion?time:0;u.charge.value=w.performance?.91:.34
    this.stage??=new PropShelf(this.scene,this.material,craft,parcelModel)
    this.stage.draw(o,w,time,motion)
  }
  // A tray is an actual row of independently lit objects, with brass
  // knots rather than ornamental pearls at its ends. The length of
  // each strand is determined by the number of objects, never the sum.
  workshop(o,w,time,motion){
    const t=motion?time:0,u=this.uniforms,z=164,k=1-z/o.d
    u.clock.value=t;u.area.value=w.level;u.charge.value=.38
    this.chains??=new Map()
    const colour=[[.415,.813,.988,5],[1,.628,.448,5],[.986,.868,.753,5]]
    const landed=w.last==='win'
    for(const site of w.sites){
      const p=site.pick
      if(p.kind==='seal')continue
      const frame=tray(w,p)
      const q=motion?lightZone(w,w.clock,site.i):Number(w.run.taken.includes(site.i))
      const wave=.93+.06*Math.sin(2.7*t+site.i*.81)
      if(p.kind==='clam'){
        if(q)o.bits.draw(site.x,site.y,frame.width*1.15,frame.height*1.34,amber,q*wave*.56)
        continue
      }
      const {count:n}=p
      const tint=w.currentStep.board.groups?2:p.name==='蓝鱼'?0:p.name==='小红鱼'?1:p.row
      const key=(site.i*12+n)*3+tint
      const x=i=>(i-(n-1)*.5)+(n>5?(i<5?-.069:.069):0)
      const y=i=>.048*Math.abs(i-(n-1)*.5)
      let row=this.chains.get(key)
      if(!row){
        const rack=craft()
        const pearls=Array.from({length:n},(_,i)=>[x(i),y(i),-.032])
        rack.tube(brass,[[x(0)-.426,y(0),-.03],...pearls,[x(n-1)+.426,y(n-1),-.03]],.045)
        const surface=colour[tint]||shell
        for(let i=0;i<n;i++){
          rack.dot(surface,x(i),y(i),.027,.399,25)
          if(i+1<n){
            const x0=(x(i)+x(i+1))/2
            rack.cyl(bronze,x0,(y(i)+y(i+1))*.5,-.03,.082,.082,.112,[0,0,Math.PI/2],12)
          }
        }
        row=rack.build(this.material,17)
        this.chains.set(key,row);this.scene.add(row)
      }
      const length=frame.gap*(.963+.063*q)
      const float=motion?Math.sin(1.8*t+site.i*.93)*.022:0
      const y0=frame.y+length*(.045+float)
      row.position.set((frame.x-o.w/2)*k,(o.h/2-y0)*k,z)
      row.rotation.set(-.035,.02*Math.sin(t*.78+site.i),0)
      row.scale.setScalar(length*k)
      row.visible=true
      if(q){
        const bright=q*wave*(landed?.275:.197)
        for(let i=0;i<n;i++){
          const bx=frame.x+x(i)*length,by=y0-y(i)*length
          o.bits.draw(bx,by,length*1.57,length*1.63,amber,bright)
          const shine=clamp(1-Math.abs((.66*t+site.i*.27)%2*n-.5-i)*1.25)
          if(shine)o.bits.draw(bx-length*.165,by-length*.198,length*.77,length*.77,white,shine*q*.79,3,t*.72)
        }
      }
    }
  }
  convoy(o,w,time,motion){
    const t=motion?time:0,u=this.uniforms
    const won=w.last==='win'
    u.area.value=w.level;u.clock.value=t;u.charge.value=won?.86:.39
    const demo=won?countState(w,motion):null
    this.strings??=new Map()
    let index=0
    for(const site of w.sites){
      if(site.gone)continue
      const n=site.pick.batch
      // One reusable mesh per strand. Spacing includes a wider gap after
      // five beads, to make six through nine easier to count at a glance.
      const gap=Math.min(.186,.994/(n+(n>5?.45:0)))
      for(const [j,fish] of site.flock.entries()){
        const pool=index++ + 20*n
        if(!this.strings.has(pool)){
          let source=this.strings.get(20*n)
          if(!source){
            const rack=craft()
            const x=i=>(i-(n-1)/2+(n>5?(i<5?-.21:.21):0))*gap
            const y=i=>.075*(2*i/(n-1)-1)**2
            rack.tube(brass,Array.from({length:n},(_,i)=>[x(i),y(i),0]),.011)
            for(let i=0;i<n;i++)rack.dot(shell,x(i),y(i),.026,gap*.437,14)
            source=rack.build(this.material,15)
            this.strings.set(20*n,source)
            this.scene.add(source)
            source.visible=false
          }
          if(!this.strings.has(pool)){
            const clone=source.clone()
            this.scene.add(clone)
            this.strings.set(pool,clone)
          }
        }
        const mesh=this.strings.get(pool)
        const at=won&&motion?clamp((w.clock-w.harvestedAt-.046*j)/.84):1
        const flying=Math.sin(at*Math.PI),length=fish.len
        const k=1-112/o.d
        const x=fish.x+.018*length*Math.cos(1.35*t+fish.id)
        const y=fish.y+length*(.353-.111*flying+.009*Math.sin(2.5*t+j))
        mesh.position.set((x-o.w/2)*k,(o.h/2-y)*k,112)
        mesh.rotation.set(.144,.06*Math.cos(t*.6+fish.id),-.029*Math.sin(.92*t+j))
        mesh.scale.setScalar(k*length*(.985+.13*flying))
        mesh.visible=true
        if(demo?.n){
          const {form,n}=demo
          if(form===1&&j===0){
            for(let i=0;i<n;i++){
              const dx=(i-(site.pick.batch-1)/2+(site.pick.batch>5?(i<5?-.21:.21):0))*gap
              const dy=.075*(2*i/(site.pick.batch-1)-1)**2
              const size=length*gap
              o.bits.draw(x+dx*length,y-dy*length,size*2.46,size*2.46,amber,.52)
              if(i===n-1)o.bits.draw(x+dx*length,y-dy*length,size*2.1,size*2.1,white,.94,3,t*.84)
            }
          }
          if(form===1?j===0:j<n){
            const active=form===1||j===n-1
            o.bits.draw(fish.x,fish.y,length*1.47,length*.9,form===1?amber:ice,active?.51:.21)
            if(active&&form!==1)o.bits.draw(x+length*.37,y,length*.41,length*.41,white,.96,3,t*1.34)
          }
        }
        if(flying>.12){
          const size=length*.33
          o.bits.draw(x+length*(at-.5),y,size,size,amber,.88*flying,3,t*1.3)
        }
      }
    }
  }
  festival(o,w,time,motion){
    const t=motion?time:0,u=this.uniforms
    u.clock.value=t;u.area.value=w.level;u.charge.value=w.last==='win'?.98:.36
    this.rack??=new LanternRack(this.scene,this.material)
    this.rack.light(o,w,t,motion)
  }
  group(level){
    if(this.objects[level])return this.objects[level]
    const obj=makers[level](this.material)
    const group=new T.Group()
    group.add(obj.base,obj.moving)
    this.scene.add(group)
    return this.objects[level]={group,...obj}
  }
  bead(i){
    if(this.orbs[i])return this.orbs[i]
    const pearl=craft()
    pearl.dot(shell,0,0,0,1,22)
    this.scene.add(this.orbs[i]=pearl.build(this.material,13))
    return this.orbs[i]
  }
  draw(o,w,time,motion){
    const level=w.level,x0=w.player.x,y0=w.player.y
    const t=motion?time:0
    const end=w.last==='finish'
    const age=end?w.celebrate-w.wait:0
    const a=w.landing,glow=ease(age*1.8)
    if(end&&(level===0||level===5)){
      // Concentric sprays from the last group encounter and shark's star.
      const p=w.lastSite||w.player
      const r=Math.min(o.w*.27,o.h*.28,222)
      for(let j=0;j<(motion?46:8);j++){
        const theta=TAU*j/46+time*.42
        const u=clamp(age*(.76+.16*Math.sin(j*29.916)))
        const ring=r*(motion?1-(1-u)**3:.57)*(.72+.24*Math.sin(54.32*j))
        const size=5+11*Math.sin(Math.PI*u)
        o.bits.draw(p.x+ring*Math.cos(theta),p.y+ring*Math.sin(theta)-17*u,size,size,j%3?amber:ice,(1-u)*.85,j%2?3:1,theta)
      }
      return
    }
    if(!makers[level]||!w.gathered)return
    const u=this.uniforms
    u.area.value=level;u.clock.value=t;u.charge.value=glow
    const size=Math.min(217,o.h*.25,o.w*.282)
    const radius=Math.min(19,o.w*.021,o.h*.026)
    const tint=level===1?ice:level===2?amber:level===3?violet:amber
    // Two real beads travel with the protagonist, then arc into the lock
    // or lighthouse lens. Projection accounts for the camera's Z distance.
    if(level===2||level===3)for(let i=0;i<Math.min(2,w.gathered);i++){
      const bead=this.bead(i)
      const z=144,k=1-z/o.d
      const beta=i*Math.PI+t*1.65
      const f=ease((age-.14*i)*1.63)
      const scale=radius*(.91+.12*Math.cos(beta))*(1-ease((age-.91)*2.8))
      let x=x0+.305*w.player.len*Math.cos(beta),y=y0-w.player.len*(.216+.074*Math.sin(beta))
      if(a){
        x+=f*(a.x-x+(.5-i)*size*.16)
        y+=f*(a.y-y-size*(level===3?.31:.08))-size*.38*Math.sin(Math.PI*f)
      }
      bead.position.set((x-o.w/2)*k,(o.h/2-y)*k,z)
      bead.scale.setScalar(k*scale)
      bead.visible=scale>.035
      o.bits.draw(x,y,scale*4.1,scale*4.1,tint,.54)
      o.bits.draw(x-scale*.37,y-scale*.42,scale*.99,scale*.99,white,.78,3,t+.43*i)
    }
    if(!a)return
    const {group,moving}=this.group(level)
    const {x,y}=a
    const z=-176,k=1-z/o.d
    const factor=motion?.67+.33*ease(w.modeTime*2.25):1
    group.visible=true
    group.position.set((x-o.w/2)*k,(o.h/2-y)*k,z)
    group.scale.setScalar(size*k*factor)
    group.rotation.set(.083+.039*Math.cos(t*.87),-.19*a.sign+.098*Math.sin(.68*t),.023*Math.sin(1.15*t))
    if(level===2){
      group.rotation.x=.28+.029*Math.sin(t)
      group.rotation.y=-.32*a.sign+.109*Math.sin(t*.84)
      moving.rotation.x=-.028-.025*(1+Math.sin(t*2.5))-1.32*ease(age*1.54)
    }else if(level===3)moving.rotation.y=t
    else moving.rotation.z=(level===1?1:-1)*t*.73
    const eyeY=y-(level===3?.304:level===2?.028:0)*size
    o.auras.draw(x,eyeY,2.21*size,1.8*size,tint,.28+.58*glow)
    if(level===3){
      const flare=size*(.57+glow*.75)
      o.bits.draw(x,eyeY,flare*2.6,flare*.153,ice,.069+glow*.575)
      o.bits.draw(x,eyeY,flare,flare,white,.07+glow*.46)
      o.bits.draw(x,eyeY,flare*.32,flare*.32,white,.15+glow*.56,3,t*.244)
      const focus=Math.sin(t*1.84)
      for(let i=1;i<12;i++)o.auras.draw(x+a.sign*i*size*.14*focus,eyeY-i*size*.03,size*.68,size*(.161+.039*i),ice,(.009+.151*glow)*(1-i/14))
    }
    if(level===2){
      o.bits.draw(x,y-size*.081,size*1.24,size*.33,amber,.094+glow*.48)
      o.bits.draw(x,y-size*.13,size*(.382+.365*glow),size*(.382+.365*glow),white,.121+glow*.38,3,t*.7)
    }
    const base=level===1||level===4?.42:.113
    for(let i=0;i<19;i++){
      const phase=(t*.27+.618*i)%1
      const rad=size*(base+.073*Math.sin(72.31*i)+phase*.12+glow*phase*.291)
      const theta=TAU*i/19+t*.45
      const sx=x+rad*Math.cos(theta),sy=eyeY+rad*Math.sin(theta)-size*(level===2||level===3?.4*phase:0)
      const f=Math.sin(phase*Math.PI),len=size*(.025+f*.055)
      o.bits.draw(sx,sy,len,len,i%4?tint:white,.98*f,i%3?3:1,theta)
    }
    // A gently winding path is visible before the first movement. It also
    // works for a child swimming manually without the click-to-steer arrow.
    if(!end&&!w.target)for(let i=1;i<14;i++){
      const f=(i+(t*.89)%1)/15
      const sx=x0+(x-x0)*f,sy=y0+(y-y0)*f+Math.sin(f*TAU+t*.88)*o.h*.036*Math.sin(f*Math.PI)
      const l=5.7+3.6*Math.cos(5*f-t*2)
      o.wakes.draw(sx,sy,l,l,tint,.51,3,t*.384)
    }
  }
}

