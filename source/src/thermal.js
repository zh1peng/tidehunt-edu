import * as T from 'three'
import {clamp,rnd,TAU} from './catalog.js'
import {ventRise} from './hunt.js'
import {density,lattice,smooth} from './volume.js'

const ore=[1,.271,.092],chaff=[1,.822,.601]
const press=t=>smooth(clamp(t))
const dustSeed=rnd(69352)
const embers=Array.from({length:119},(_,i)=>({
  lead:dustSeed(),x:dustSeed()*2-1,speed:338+579*dustSeed(),spin:dustSeed()*TAU,
  size:.8+1.58*dustSeed(),air:dustSeed()<.219
}))
export function ventPhase(a){
  const age=a.t-a.warn
  const rising=press(a.t/.418)
  const release=press((a.until-a.t)/.427)
  const warning=clamp(a.t/a.warn)
  const warm=.42*warning+.29*warning*warning+.37*press(age/.085)
  const heat=clamp(warm)*release
  const tip=clamp(ventRise(a),0,a.y+196)
  return {age,tip,heat,warning,rising,release,opacity:rising*release}
}

// A few separate flues form one sulfide chimney. The cross-sections of each
// flue fold over an irregular rim into a hollow, recessed mineral throat.
function chimney(seed){
  const random=rnd(seed)
  const rock=lattice(21,random)
  const pos=[],surface=[],indices=[]
  function tube(x,z,h,r,bend,main){
    const start=pos.length/3,n=main?61:25,b=main?28:14
    const rotation=random()*7.8,offset=random()*5.51
    for(let j=0;j<b+6;j++){
      const t=clamp(j/b)
      const roll=Math.max(0,j-b)
      const prog=smooth(t)
      const cavity=roll<3?0:roll===3?.27:roll===4?.78:1
      for(let i=0;i<n;i++){
        const a=TAU*i/n,dx=Math.cos(a),dz=Math.sin(a)
        const v=t*h
        const noise=rock(.87+dx*r*.004+offset,v*.0034,dz*r*.005)
        const grit=rock(2.5+dx*r*.009,v*.008,dz*r*.013)
        const crust=.613*noise+.387*grit
        const lobe=1.+.1*Math.cos(4*a+rotation)+.11*Math.sin(2*a+v*.051+rotation)
        let w=(.815+.362*Math.cos(2.*t+rotation)+.21*t+1.57*(1-t)**2)
        if(main)w=.952+.247*(1-t)+1.06*(1-t)**2
        const lip=[1,.95,.847,.635,.519,.048][roll]
        w*=r*lobe*(.755+.59*crust)*lip
        let py=v-109+(noise-.51)*(13-4*t)+(grit-.43)*3
        const px=x+w*dx+bend*prog
        const pz=z+dz*w+Math.sin(1.77*t+rotation)*5
        py+=[0,2.08,2.71,1.49,-4.7,-13][roll]*(main?1:.582)
        py-=.234*pz
        pos.push(px,py,pz)
        surface.push(cavity,crust,main?1:0,t)
        if(j>0){
          const a0=start+(j-1)*n+i,a1=start+(j-1)*n+(i+1)%n
          const b0=a0+n,b1=a1+n
          indices.push(a0,b0,a1,a1,b0,b1)
        }
      }
    }
  }
  for(let i=0;i<19;i++){
    const side=i%2?1:-1
    const r=6+random()*13
    const x=(24+random()*53)*side
    tube(x,random()*55-24,random()*26+84-Math.abs(x)*.67,r,random()*19-8,false)
  }
  tube(-29,19,89,13,-2,false)
  tube(24,17,83,12,7,false)
  tube(0,0,109,24,0,true)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('volcanic',new T.Float32BufferAttribute(surface,4))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

const basaltVertex=`
  attribute vec4 volcanic;
  varying vec3 N;
  varying vec3 local;
  varying vec4 state;
  void main(){
    N=normal;
    state=volcanic;
    local=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const basaltFragment=`
  uniform highp sampler3D field;
  uniform float t,heat,jetOn,opacity;
  varying vec3 N;
  varying vec3 local;
  varying vec4 state;
  void main(){
    vec3 n=normalize(N);
    vec4 mineral=texture(field,local*.021);
    vec4 rock=texture(field,local*.0431);
    float rough=.597*mineral.r+.271*rock.a+.13*state.y;
    float height=smoothstep(-85.,-8.,local.y);
    float cavity=state.x;
    float flue=state.z;
    float soot=1.-smoothstep(.52,.691,rough);
    float lighting=dot(n,normalize(vec3(-.42,.88,.39)));
    float top=max(.02,lighting)*(.63+.49*rock.g);
    float fleck=smoothstep(.67,.83,rock.a);
    vec3 c=mix(vec3(.112,.158,.202),vec3(.427,.339,.242),smoothstep(.35,.68,rough));
    c*=.218+.823*top;
    c+=vec3(.18,.21,.23)*fleck*(.34+top*.66);
    c*=.53+.47*height;
    float front=max(.0,dot(n,normalize(vec3(-local.x,29.-local.y,15.-local.z))));
    float inner=1.-smoothstep(16.,63.,length(local.xz)+.34*abs(local.y));
    float crack=1.-smoothstep(.009,.047,abs(rough-.632));
    float veins=1.-smoothstep(.009,.044,abs(.71*mineral.b+.29*rock.g-.483));
    float ember=(.37*crack+.73*veins)*smoothstep(.341,.691,rough)*(.23+.63*height);
    ember*=.72+.31*sin(t*7.14+mineral.r*3.56);
    ember+=.37*front*inner;
    ember+=pow(height,6.)*inner*mineral.g;
    ember+=cavity*(.37+flue*1.1)+.38*max(0.,n.y)*flue*height;
    c*=1.-cavity*.74;
    c+=vec3(1.23,.184,.034)*heat*ember;
    c+=vec3(1.,.614,.159)*pow(heat,2.7)*smoothstep(.48,1.41,ember);
    gl_FragColor=vec4(c,opacity);
  }
`

// A deliberately narrow ray march only covers the turbulent jet's bounds.
// Follow the advected 3D texture, integrate particles from front to back,
// and reuse the local gradient for the blue overhead light on the spray.
// Both emitters share an atlas with one tile apiece. Integrating a plume
// needs far fewer samples per screen unit than the small swimming geometry.
// Preserve the world-space shape, front and turbulence on every quality tier.
const jetVertex=`
  uniform float tile,extent,tip;
  varying vec2 local;
  void main(){
    local=vec2((uv.x-.5)*278.,mix(-13.,tip+93.,uv.y));
    gl_Position=vec4(tile+uv.x-1.,(local.y+13.)/extent*2.-1.,.0,1.);
  }
`
const scatterVertex=`
  uniform vec2 view,origin;
  uniform float tile,extent,tip;
  varying vec2 lookup;
  void main(){
    vec2 local=vec2((uv.x-.5)*278.,mix(-13.,tip+93.,uv.y));
    vec2 p=origin+local*vec2(1.,-1.);
    lookup=vec2((tile+uv.x)*.5,(local.y+13.)/extent);
    gl_Position=vec4(p/view*vec2(2.,-2.)+vec2(-1.,1.),.73,1.);
  }
`
const scatterFrag=`
  uniform sampler2D ash;
  varying vec2 lookup;
  void main(){
    gl_FragColor=texture2D(ash,lookup);
  }
`
const jetFragment=`
  uniform highp sampler3D field;
  uniform float t,heat,jetOn,opacity,age,tip,samples,wobble;
  varying vec2 local;
  float hash(vec2 p){
    vec3 p3=fract(p.xyx*vec3(.1021,.1537,.0781));
    p3+=dot(p3,p3.zxy+33.1);
    return fract((p3.y+p3.x)*p3.z);
  }
  void main(){
    float y=local.y;
    if(y>tip+57.)discard;
    float advect=t-.00227*y;
    float zt=t*.431+wobble;
    float fall=smoothstep(-12.,3.,y)*(1.-smoothstep(tip-29.,tip+42.,y));
    float plume=smoothstep(-13.,144.,y);
    float atrium=smoothstep(.0,267.,y);
    float med=1.-smoothstep(39.,404.,y);
    vec3 coord=vec3(local.x*.0053+wobble,y*.00416-t*1.462,zt);
    vec3 flow=texture(field,coord).rgb-.5;
    float lift=4.37*sin(advect*4.87+wobble)+6.49*sin(advect*3.12);
    float x=local.x-lift*plume;
    x-=flow.g*(11.+14.*atrium);
    float expansion=.75+.25*smoothstep(-11.,46.,y);
    float radius=(29.+11.*plume+4.*flow.x)*expansion;
    float width=1.-exp(-max(0.,y)*.004);
    float billow=17.+7.4*sin(.055*y-t*8.72+wobble)+3.6*cos(.037*y-t*5.91);
    float spread=radius+(billow+8.)*width;
    float ox=abs(x);
    if(ox>spread+52.)discard;
    float jitter=hash(floor(gl_FragCoord.xy))-.5;
    vec3 optical=vec3(0.);
    float opacitySum=0.;
    float ratio=14./samples;
    float fade=opacity*fall*mix(.54,1.,jetOn);
    float jetHeat=heat*(.51+.49*med);
    float cap=smoothstep(-4.,24.,y);
    for(int k=0;k<19;k++){
      if(float(k)>=samples||opacitySum>.99)break;
      float z=(.5-(float(k)+.5+.75*jitter)/samples)*159.;
      vec3 pos=vec3(x,y,z);
      vec3 axis=vec3(x,y-213.*t,z);
      vec3 offset=vec3(wobble,.0,.19*t);
      vec3 uvw=axis*vec3(.008,.005,.009)+offset;
      vec3 wave=texture(field,uvw*.63+flow*.163).rgb-.5;
      vec4 pulse=texture(field,uvw+wave*.43+flow*.051);
      vec4 fine=texture(field,uvw*2.22+vec3(.142*t,.82*t,wobble)+.24*pulse.rgb);
      float coreDistance=length(pos.xz);
      vec2 roll=(pulse.gb-.5)*37.+wave.yz*27.;
      float a=length(pos.xz+roll*width);
      float turb=(pulse.r-.5)*2.37+(fine.r-.5)*1.23+(fine.a-.5)*.423;
      float core=1.-smoothstep(14.,35.,coreDistance);
      float radial=(spread-a)*.017;
      float ash=smoothstep(.073,.481,turb+radial);
      float outer=1.-smoothstep(-3.,42.,a-spread);
      float veil=clamp(.11+.347*turb+radial,0.,1.);
      float raw=clamp(ash*.79+veil*.56,0.,1.)*outer;
      float trial=texture(field,uvw+wave*.43+flow*.051+vec3(-.056,.064,.037)).r;
      float grad=clamp((pulse.r-trial)*3.76,0.,1.);
      float foam=clamp(.74+1.57*(fine.g-.546),.0,1.);
      float lit=clamp((.79*grad+.398*foam)*(.45+smoothstep(-.56,.25,turb)),.0,1.);
      float opacityHere=fade*(1.-exp(-(raw+.832*core)*ratio*.427));
      vec3 soot=vec3(.023,.031,.045);
      vec3 mineral=vec3(.273,.374,.421);
      vec3 silt=mix(soot,mineral,lit*(1.-.65*core)*(.37+.63*width));
      float lantern=1.-smoothstep(6.,34.+med*7.,coreDistance);
      float ember=smoothstep(.29,.762,pulse.g+.416*(fine.g-.5));
      float rawLight=.843*lantern+ember*.089;
      rawLight*=jetHeat*(1.-.34*ash);
      float near=1.-smoothstep(.0,128.,y);
      vec3 radiant=vec3(1.323,.218,.06)*rawLight*(.57+.97*near);
      radiant+=vec3(.93,.428,.069)*pow(rawLight,2.6)*near;
      radiant+=vec3(.84,.163,.021)*ash*near*heat*.419;
      vec3 layer=silt*(1.-.52*rawLight)+radiant;
      float g=(1.-opacitySum)*opacityHere;
      optical+=layer*g;
      opacitySum+=g;
    }
    vec3 color=optical/max(.002,opacitySum);
    float eddy=texture(field,coord*1.481+flow*.117).r;
    float coreX=abs(local.x+4.*flow.g);
    float filament=1.-smoothstep(.74,8.7,abs(coreX-33.-4.*flow.r));
    float col=filament*smoothstep(.316,.732,eddy);
    float amber=1.-smoothstep(24.,41.,coreX);
    color+=vec3(.681,.139,.032)*col*jetOn*(.67+.27*med);
    color+=vec3(.367,.063,.012)*jetHeat*amber*(.38+.42*eddy);
    color+=vec3(.916,.18,.013)*jetHeat*(1.-cap)*exp(-x*x*.0014);
    gl_FragColor=vec4(color,opacitySum);
  }
`


export class Vents{
  constructor(scene,background){
    this.scene=scene
    this.pool=[]
    this.atlas=new T.Scene()
    this.camera=new T.Camera()
    this.color=new T.Color()
    this.target=new T.WebGLRenderTarget(2,2,{depthBuffer:false,stencilBuffer:false})
    this.warp=[background.boil0.value,background.boil1.value]
  }
  create(index){
    const u={tile:{value:index},extent:{value:0},ash:{value:this.target.texture},
      t:{value:0},field:{value:density()},age:{value:0},heat:{value:0},jetOn:{value:0},opacity:{value:1},
      tip:{value:0},samples:{value:14},wobble:{value:0},view:{value:new T.Vector2()},origin:{value:new T.Vector2()}}
    const area=new T.PlaneGeometry(1,1)
    const plume=new T.Mesh(area,new T.ShaderMaterial({
      uniforms:u,vertexShader:scatterVertex,fragmentShader:scatterFrag,
      depthWrite:false,depthTest:false,transparent:true
    }))
    const volume=new T.Mesh(area,new T.ShaderMaterial({
      uniforms:u,vertexShader:jetVertex,fragmentShader:jetFragment,
      depthWrite:false,depthTest:false,blending:T.NoBlending
    }))
    volume.frustumCulled=false
    volume.visible=false
    this.atlas.add(volume)
    const basalt=new T.Mesh(chimney(15837+index*253),new T.ShaderMaterial({
      uniforms:u,vertexShader:basaltVertex,fragmentShader:basaltFragment,
      depthWrite:true,depthTest:true,transparent:true,side:T.DoubleSide
    }))
    basalt.material.forceSinglePass=true
    basalt.renderOrder=-17
    plume.frustumCulled=false
    plume.renderOrder=-16
    plume.visible=basalt.visible=false
    this.scene.add(plume,basalt)
    return {u,plume,basalt,volume}
  }
  prepare(){
    for(let i=0;i<2;i++)this.pool[i]??=this.create(i)
  }
  project(renderer,fieldHeight,factor,detail){
    if(!this.used)return
    const density=Math.min(factor*(detail===2?.854:.768),detail===2?1.295:detail===1?.895:.69)
    const width=32*Math.ceil(278*density/16)
    const height=16*Math.ceil((fieldHeight+267)*density/16)
    this.target.setSize(width,height)
    const prev=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
    renderer.getClearColor(this.color)
    renderer.setRenderTarget(this.target)
    renderer.setClearColor(0x000000,0)
    renderer.render(this.atlas,this.camera)
    renderer.setRenderTarget(prev)
    renderer.setClearColor(this.color,alpha)
  }
  begin(){
    this.used=0
    for(const v of this.warp)v.set(0,0,0,0)
  }
  show(a,world,t,dt,d,fx,under,detail){
    const index=this.used++
    const sample=this.pool[index]??=this.create(index)
    const {u,basalt,plume}=sample
    const {age,tip,heat,warning,rising,release,opacity}=ventPhase(a)
    const w=world.width,h=world.height
    const z=-147,k=1-z/d
    const drift=(1-rising)*74+(1-release)*27
    basalt.position.set((a.x-w*.5)*k,(h*.5-a.y-drift)*k,z)
    basalt.scale.setScalar(k)
    basalt.visible=opacity>.001
    sample.volume.visible=plume.visible=opacity>.001
    u.extent.value=h+267
    u.t.value=t
    u.view.value.set(w,h)
    u.origin.value.set(a.x,a.y+drift)
    u.tip.value=a.erupt?tip:12+warning*61
    u.heat.value=heat
    u.age.value=age;u.wobble.value=a.id*.89
    u.samples.value=detail===2?18:detail===1?13:8
    u.jetOn.value=a.erupt?1:0
    u.opacity.value=opacity
    if(this.warp[index])this.warp[index].set(a.x,a.y,u.tip.value,heat)
    const pulse=.244+.15*Math.sin((a.t+warning*warning)*14.)
    const glow=opacity*(.14+.57*heat+pulse*(a.erupt?.37:1))
    under.draw(a.x,a.y,118+heat*43,52+heat*61,ore,glow*.887,0)
    under.draw(a.x,a.y-4,60,31,[1,.31,.059],glow,0)
    if(!a.erupt){
      const phase=Math.pow(warning,1.53)
      for(let j=0;j<24;j++){
        const f=(j*.147+2+(t+a.id*1.189)*(.37+j%7*.028))%1
        const x=a.x+Math.cos(12.73*j+f*.66)*(21+24*f)
        const y=a.y+drift-f*(107+83*phase)
        under.draw(x,y,1.46+j%4,2.1+j%4,j%3?chaff:ore,(1-f)*(.35+.34*phase)*opacity,1)
      }
    }else{
      // The fast, hot core is thinner than the outer mineral haze.
      for(const s of embers){
        const ydist=((t+a.id*1.173)*s.speed+s.lead*(a.y+98))%(a.y+98)
        if(ydist>tip)continue
        const spin=Math.sin(ydist*.017+1.5*t+s.spin+a.id*2.15)
        const x=a.x+s.x*(s.air?44:32)+(s.air?11:5.6)*spin
        const y=a.y-ydist
        const fall=1.-clamp(ydist/h)*.41
        const size=s.size*(s.air?1.39:1)
        under.draw(x,y,size,size*(s.air?1:1.51+s.size*.657),s.air?chaff:ore,opacity*(.34+.47*fall),s.air?1:4,spin*.195)
      }
      if(dt>0){
        for(let i=0;i<Math.round(75*dt);i++){
          fx.add(a.x+(Math.random()-.5)*59,a.y,Math.random()*166-83,-415-Math.random()*1703,2.1+Math.random()*4,.59,ore,1)
        }
      }
    }
  }
  end(){
    for(let i=this.used;i<this.pool.length;i++){
      this.pool[i].plume.visible=false
      this.pool[i].volume.visible=false
      this.pool[i].basalt.visible=false
    }
  }
}

