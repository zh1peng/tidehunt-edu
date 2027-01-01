import * as T from 'three'
import {clamp} from './catalog.js'
import {heading} from './steering.js'
import {waterColumnGLSL} from './light.js'

// Refract only the patch behind the fish. A single reusable framebuffer
// texture stays on the GPU. The player and all text are composed afterwards,
// so the arc can move across fine detail without distorting the controls.
const glassVert=`
  uniform vec2 size;
  uniform vec4 bubble;
  uniform float bank;
  varying vec2 q;
  varying vec2 world;
  void main(){
    q=position.xy*1.17;
    float s=sin(bank),c=cos(bank);
    world=bubble.xy+mat2(c,s,-s,c)*(q*bubble.zw);
    gl_Position=vec4(2.*world/size-1.,0.,1.);
  }
`
const glassFrag=`
  ${waterColumnGLSL}
  uniform sampler2D patchTex;
  uniform vec2 size;
  uniform vec4 bubble,copyBox;
  uniform float bank,clock,turbulence,film,emergence,detail;
  uniform vec3 strike;
  varying vec2 q;
  varying vec2 world;
  float sat(float x){return clamp(x,0.,1.);}
  float sq(float x){return x*x;}
  void main(){
    // An ellipsoidal film carried by the body. Two travelling harmonics
    // perturb its normal while a pressure pulse follows a blocked attack.
    float radius=length(q);
    if(radius<.49||radius>1.161)discard;
    vec2 n=q/radius;
    float s=sin(bank),c=cos(bank);
    vec2 face=mat2(c,s,-s,c)*n;
    float f=clock*2.185;
    float curl=.009*sin(5.92*n.x+2.5*n.y+f)+.0067*sin(6.*n.y-2.73*n.x-1.34*f);
    float pressure=dot(face,strike.xy);
    float peak=pow(max(0.,pressure),7.);
    float pop=1.-strike.z;
    float thrust=peak*pop;
    curl+=.027*turbulence*sin(3.7*n.y-f*1.4);
    float wave=.17*sin(2.64*strike.z)*pop;
    float r=radius+curl+thrust*.11-wave;
    float rim=1.-r;
    float width=clamp(fwidth(r)*.91,.0035,.051);
    float side=smoothstep(-width*1.45,width*.12,rim);
    float shine=sat(dot(face,vec2(-.43,.901)));
    float glow=sat(dot(face,vec2(.324,-.945)));
    float spec=pow(shine,12.);
    float reflectance=.17+.88*spec+.47*pow(glow,5.);
    float g=cos(17.*face.x+13.*face.y+clock*1.32);
    float feather=1.-smoothstep(.0,.176,abs(rim));
    float edge=(1.-smoothstep(.001,.019+width,abs(rim)))*(.36+.64*shine);
    float thread=exp(-sq((rim-.028-.007*g)/(.008+width)))*.57;
    float flake=exp(-sq((rim-.071-.019*g)/(.035+width)))*spec;
    float filmLight=reflectance*(edge+thread*.54+.24*feather)+flake*.37;
    float caustic=exp(-sq((rim-.123-.021*g)/.079))*(.068+.136*spec);
    float iridescence=.5+.49*sin(9.84*n.x-46.*rim+clock*1.21);
    vec3 seaGlass=mix(vec3(.05,.467,.782),vec3(.19,.862,.874),iridescence);
    vec3 glint=mix(seaGlass,vec3(.91,1.,1.),.18+.72*spec);
    float hit=thrust*(.18+.83*feather)+pop*pop*.09;
    float waveFront=smoothstep(.17,.91,emergence);
    float material=(filmLight*.83+caustic+hit)*film;
    float fill=.79*smoothstep(.55,.88,r)*side*detail*film;
    vec3 dst=vec3(0.);
    if(detail>.5){
      vec2 base=(world-copyBox.xy)/copyBox.zw;
      // The steep inner shoulder behaves as a short diverging lens.
      vec2 off=face*min(bubble.z,bubble.w)*(.086+.086*pop)*feather/copyBox.zw;
      vec3 behind=texture2D(patchTex,base-off).rgb;
      float sub=1.-.17*feather+.066*spec;
      dst=behind*sub+seaGlass*feather*(.126+.14*spec);
      dst=mix(dst,seaGlass,.099*feather);
    }
    float alpha=sat(fill+material);
    vec3 light=material*mix(glint,vec3(.965,1.,1.),sat(2.*thrust+.44*(1.-waveFront)));
    vec2 exposure=waterColumn();
    light*=mix(1.,exposure.x,.835)*(1.-.163*exposure.y);
    vec3 rgb=(fill*dst+light)/max(.001,alpha);
    float soften=smoothstep(.491,.652,radius)*(1.-smoothstep(1.022,1.159,radius));
    gl_FragColor=vec4(rgb,alpha*soften);
  }
`

export class Membrane{
  constructor(scene){
    const uniforms={
      size:{value:new T.Vector2()},bubble:{value:new T.Vector4()},bank:{value:0},clock:{value:0},
      columnLens:{value:new T.Vector4()},columnShift:{value:new T.Vector2()},tideOccluder:{value:new T.Vector4()},
      patchTex:{value:null},copyBox:{value:new T.Vector4()},detail:{value:0},
      turbulence:{value:0},film:{value:1},emergence:{value:1},strike:{value:new T.Vector3(0,0,1)}
    }
    const mat=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
        vertexShader:glassVert,fragmentShader:glassFrag})
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
    this.u=uniforms;this.mesh=mesh
    this.point=new T.Vector2()
    this.dims=new T.Vector2()
    mesh.visible=false
    mesh.frustumCulled=false
    mesh.renderOrder=9
    mesh.onBeforeRender=renderer=>this.capture(renderer)
    scene.add(mesh)
    this.clear()
  }
  capture(renderer){
    const u=this.u
    if(!u.detail.value)return
    const active=renderer.getRenderTarget()
    const {x:width,y:height}=active?this.dims.set(active.width,active.height):renderer.getDrawingBufferSize(this.dims)
    const {x:cx,y:cy}=u.bubble.value
    const x0=active?.viewport.x||0,y0=active?.viewport.y||0
    const kx=(active?.viewport.z||width)/u.size.value.x,ky=(active?.viewport.w||height)/u.size.value.y
    const edge=Math.ceil(Math.max(kx,ky)*385/32)*32
    const w=Math.min(width,edge),h=Math.min(height,edge)
    if(!this.patch||this.patch.image.width!==w||this.patch.image.height!==h){
      this.patch?.dispose()
      this.patch=new T.FramebufferTexture(w,h)
      this.patch.minFilter=this.patch.magFilter=T.LinearFilter
      u.patchTex.value=this.patch
    }
    const x=clamp(Math.round(cx*kx+x0-w*.5),0,width-w)
    const y=clamp(Math.round(cy*ky+y0-h*.5),0,height-h)
    u.copyBox.value.set((x-x0)/kx,(y-y0)/ky,w/kx,h/ky)
    renderer.copyFramebufferToTexture(this.patch,this.point.set(x,y))
  }
  clear(){
    this.crack=1
    this.mesh.visible=false
    this.age=0
  }
  strike(e,enabled=true){
    const dx=e.sx-e.x,dy=e.y-e.sy
    const den=Math.hypot(dx,dy)
    this.crack=enabled?0:1
    this.u.strike.value.set(den>.001?dx/den:.707,den>.001?dy/den:.707,this.crack)
  }
  show(p,ocean,dt,active){
    const u=this.u
    if(active){
      this.crack=1
      this.age=Math.min(1,this.age+dt*3.9)
    }else if(this.crack<1){
      this.crack=Math.min(1,this.crack+dt*2.83)
    }else this.age=0
    const on=active||this.crack<1
    this.mesh.visible=on
    if(!on)return
    if(ocean.shoal){
      u.columnLens.value=ocean.shoal.columnLens
      u.columnShift.value=ocean.shoal.columnShift
      u.tideOccluder.value=ocean.shoal.occluder
    }
    const turn=heading(p)
    const speed=clamp(Math.hypot(p.vx,p.vy)/984)
    const visible=Math.max(118,p.visLen)
    const stretch=1+.049*speed
    const pop=active?1:1-this.crack
    const inflate=1+.122*Math.sin(Math.PI*this.age)
    const unit=visible*inflate
    const rx=unit*stretch*(.409+.161*Math.abs(turn))
    const ry=unit*(.406-.042*speed)
    u.size.value.set(ocean.w,ocean.h)
    u.bubble.value.set(p.x,ocean.h-p.y,rx,ry)
    u.bank.value=-p.pitch*p.dir*turn
    u.clock.value=ocean.amb
    u.film.value=pop*(.863+.035*Math.sin(ocean.amb*3.46))
    u.strike.value.z=this.crack
    u.emergence.value=this.age
    u.detail.value=ocean.detail>0?1:0
    u.turbulence.value=speed
  }
}

