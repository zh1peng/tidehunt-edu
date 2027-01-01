import * as T from 'three'
import {TAU} from './catalog.js'

// All parts are swept around a common bell. The tentacle roots use the same
// pulse and scallop function as the lip, so the fringe stays attached during
// contraction. Four broader pleated mouth arms float inside the fine tentacles.
function medusa(lite=false){
  const pos=[],coords=[],indices=[]
  function patch(kind,id,nx,ny){
    const base=pos.length/3
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      // The shader constructs all three surfaces parametrically.
      pos.push(kind,id,0)
      coords.push(i/nx,j/ny)
      if(i===nx||j===ny)continue
      const a=base+j*(nx+1)+i
      indices.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2)
    }
  }
  const hairs=lite?18:38
  for(let i=0;i<hairs;i++)patch(1,i*TAU/hairs,1,lite?9:16)
  for(let i=0;i<4;i++)patch(2,i*TAU/4,lite?4:9,lite?34:87)
  patch(0,0,lite?52:98,lite?16:34)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  geometry.setIndex(indices)
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,-.2,0),1.5)
  return geometry
}

const vertexShader=`
  uniform float swim;
  varying vec2 st;
  varying vec3 vPosition;
  varying vec3 bellNormal;
  varying vec3 local;
  varying float kind;
  varying float layer;
  varying vec2 projected;
  const float PI=3.14159265;

  float squeeze(float t){
    float beat=.5+.5*sin(t*3.12+.26*sin(t*3.12));
    return pow(beat,1.72);
  }
  vec3 bell(float a,float u){
    float contraction=squeeze(swim);
    float arc=u*1.771;
    float crest=pow(u,5.);
    float lobe=cos(a*18.);
    float r=(.47+.006*lobe*crest)*sin(arc)*(1.-.184*contraction*pow(u,1.64));
    float y=.318*cos(arc)-.111+(.059*contraction-.012*lobe)*crest;
    y+=.063*contraction*(1.-u);
    y+=.017*sin(4.*a+swim*1.6)*crest;
    return vec3(r*sin(a),y,r*cos(a));
  }
  void main(){
    st=uv;
    kind=position.x;
    float id=position.y,a=id,u=uv.y;
    float s=uv.x-.5;
    layer=id;
    vec3 p;
    if(kind<.5){
      p=bell(uv.x*PI*2.,u);
    }else if(kind<1.5){
      p=bell(id,1.);
      float q=sin(id*7.418)*.5+.5;
      float len=.227+.365*q+.093*cos(id*11.);
      p.y-=len*u*(1.+.1*sin(id+swim*2.6));
      p.xz*=1.+.117*u*sin(id*6.+swim*1.78)-u*.235;
      p.x+=s*.007+(.077*sin(swim*1.74+id*2.9-u*6.9)+.033*cos(id+u*12.))*u;
      p.z+=.09*cos(id*2.8+u*5.-swim*1.78)*u;
    }else{
      float beat=sin(swim*2.+id);
      float fold=sin(u*39.-swim*3.11+id*1.2);
      float curl=u*7.7-swim*1.73+id;
      float angle=id+u*1.92+.19*sin(swim)+sin(7.*u+id)*.23;
      float rad=.119+.037*sin(curl)+.026*sin(id-u*9.+swim);
      float width=.082+.053*sin(u*PI)+.021*fold;
      float narrowing=1.-smoothstep(.59,1.,u);
      width*=.24+.76*narrowing;
      float lobe=sin(u*63.+.66*fold+id+swim*1.27);
      float wave=(.45+.55*narrowing)*s*(.75*lobe+.29*sin(u*113.+id+swim));
      p.xz=(rad+wave*.034)*vec2(sin(angle),cos(angle));
      p.y=-.037-u*(.715+.086*sin(id+1.7)+.039*beat)+.015*wave;
      p.x+=.116*sin(u*6.8-swim*2.03+beat*.74)*u;
      p.z+=.063*cos(u*5.47+swim)*u;
      float twist=angle+u*7.2+.64*sin(11.2*u+swim+id);
      p.xz+=width*s*vec2(.71+.48*cos(twist),sin(twist));
      p.x+=.011*wave;
    }
    local=p;
    bellNormal=normalMatrix*vec3(p.x,(p.y+.112)*2.14,p.z);
    vec4 view=modelViewMatrix*vec4(p,1.);
    vPosition=view.xyz;
    gl_Position=projectionMatrix*view;
    projected=gl_Position.xy/gl_Position.w*.5+.5;
  }
`

const fragmentShader=`
  varying vec2 st;
  varying vec3 vPosition;
  varying vec3 bellNormal;
  varying vec3 local;
  varying float kind;
  varying float layer;
  varying vec2 projected;
  uniform vec3 hue;
  uniform sampler2D ocean;
  uniform vec2 fit;
  uniform float rare,enabled,swim,hazard,signal;
  float gaussian(float x){return exp(-x*x);}
  void main(){
    float u=st.y;
    vec3 pearl=vec3(.85,.971,1.);
    vec3 pigment=hue;
    vec3 n=normalize(cross(dFdx(vPosition),dFdy(vPosition)));
    if(kind<.5){
      vec3 smoothN=normalize(bellNormal);
      if(dot(n,smoothN)<0.)smoothN=-smoothN;
      n=normalize(mix(n,smoothN,.79));
    }
    vec3 v=normalize(-vPosition);
    float fres=1.-abs(dot(v,n));
    float rim=pow(clamp(fres,0.,1.),1.77);
    float energy=.5+.5*sin(swim*3.1);
    float light=max(0.,dot(n,normalize(vec3(-.24,.85,.58))));
    vec3 c;
    float alpha;
    if(kind<.5){
      float a=6.283185*st.x;
      float ribs=pow(.5+.5*cos(18.*a+.36*sin(u*11.)),11.);
      float cap=1.-smoothstep(.53,.85,u);
      float lip=smoothstep(.934,1.,u);
      float fine=(.5+.5*cos(a*82.+2.8*sin(a*6.)+u*6.1))*smoothstep(.55,.96,u);
      vec2 here=abs(local.xz/.475);
      vec2 uvPetal=(here-vec2(.218,.231))*vec2(1.,.86);
      float petalRadius=.151+.013*sin(45.*uvPetal.y+2.*uvPetal.x+swim*.63);
      float petals=abs(length(uvPetal)-petalRadius);
      float flower=(1.-smoothstep(.003,.045,petals))*cap*smoothstep(.112,.31,length(here));
      float wave=pow(.5+.5*cos(18.*a-2.3*swim),3.);
      float filaments=pow(max(0.,cos(36.*a+1.18*sin(6.*a+10.*u))),11.);
      float branches=pow(max(0.,cos(72.*a+.71*sin(24.*a)+1.06*sin(19.*u))),9.);
      float veins=ribs*.21*smoothstep(.21,.9,u)+.072*fine;
      veins+=filaments*.104*smoothstep(.36,.58,u)+branches*.126*smoothstep(.61,.94,u);
      veins+=.032*sin(57.*u+a*12.+.8*sin(33.*a));
      float spec=pow(max(0.,dot(n,normalize(vec3(-.16,.714,.71)))),34.);
      float second=pow(max(0.,dot(n,normalize(vec3(.61,.35,.79)))),67.);
      vec2 pos=.5+(projected-.5)*fit*.958;
      // Opposing coloured rays along the bell edge suggest refraction
      // without resorting to a full-scene framebuffer copy.
      vec3 refr=texture2D(ocean,clamp(pos+n.xy*(.036+.057*rim),.01,.99),.7).rgb;
      c=mix(refr,hue,.41+.23*rim+.16*light);
      c+=pearl*(.33*rim+.41*lip+.32*flower+spec*.66+second*.33+.074*light);
      c+=pigment*(veins+.13*energy+.15*wave*lip+rare*.08);
      c+=vec3(.71,.51,.89)*flower*(.37+.17*rare);
      c+=signal*vec3(.99,.24,.26)*(.16+lip*.48);
      c+=hazard*vec3(.45,.46,.23)*wave*lip;
      alpha=.41+rim*.42+lip*.21+flower*.37+veins*.55+.046*energy+.13*spec;
    }else if(kind<1.5){
      float glow=pow(.5+.5*cos(layer*6.+swim*5.6-u*11.),7.);
      c=mix(hue,pearl,.33+.35*glow);
      c+=signal*vec3(.88,.3,.24)*glow;
      alpha=(.51+.32*glow)*pow(1.-u,1.34);
    }else{
      float vein=gaussian((st.x-.5)*11.);
      float edge=pow(abs(st.x*2.-1.),8.);
      float cells=.5+.5*sin(st.x*15.+u*129.+layer*2.3+sin(u*33.)*2.);
      cells*=.8+.2*cos(st.x*52.+u*44.+layer);
      float crinkle=.5+.5*sin(44.*u+.65*sin(51.*u)+layer-swim*2.7);
      c=mix(hue,pearl,.22+.19*vein+.24*edge+.19*light+.11*cells);
      c+=.092*crinkle+.07*rim;
      alpha=clamp(.21+.24*cells+.24*edge+.21*vein+.165*crinkle,.22,.88);
      alpha*=1.-smoothstep(.85,1.,u);
    }
    // The collected animal keeps moving and briefly goes translucent.
    gl_FragColor=vec4(c,clamp(alpha,0.,1.)*enabled);
  }
`

export class Medusae{
  constructor(scene,maps){
    this.scene=scene
    this.texture=maps.get('bloom')
    this.geometry=[medusa(true),medusa()]
    this.pool=[]
  }
  create(){
    const u={
      swim:{value:0},hue:{value:new T.Vector3()},rare:{value:0},
      enabled:{value:1},hazard:{value:0},signal:{value:0},
      ocean:{value:this.texture},fit:{value:new T.Vector2(1,1)}
    }
    const m=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,side:T.DoubleSide,
      transparent:true,depthWrite:false,depthTest:true})
    m.forceSinglePass=true
    const object=new T.Mesh(this.geometry[1],m)
    object.renderOrder=0
    this.scene.add(object)
    return {object,u}
  }
  begin(){this.index=0}
  show(a,hunt,t,d,auras,quality=1){
    const index=this.index++,r=this.pool[index]??=this.create()
    const {object,u}=r
    const danger=!!a.sting,bright=!!a.available
    const alert=!!a.pulse
    const time=t+a.phase
    const scale=a.size||(a.rare?107:98),fac=scale/(a.rare?107:98)
    const z=-121+(a.id%4)*2.2,k=1-z/d
    object.visible=true
    object.geometry=this.geometry[quality<.65?0:1]
    object.scale.setScalar(scale*k)
    object.position.set((a.x-hunt.width/2)*k,(hunt.height/2-a.y)*k,z)
    object.rotation.set(-.174+.13*Math.sin(time*.83)+(a.lean||0),.157*time+(a.orbit||0),.19*Math.cos(time*.78)+.14*Math.sin(a.phase))
    u.swim.value=time
    const hue=danger?[1,.139,.38]:a.rare?[.36,.747,1.06]:[.115,.822,1.]
    u.hue.value.set(...hue)
    u.rare.value=a.rare?1:0
    u.enabled.value=danger?.956:bright?.97:alert?.84:.42
    u.hazard.value=danger?1:0
    u.signal.value=alert?.48+.51*Math.sin(time*23.):0
    const ratio=hunt.width/hunt.height/(this.texture.image.width/this.texture.image.height)
    u.fit.value.set(Math.min(1,ratio),Math.min(1,1/ratio))
    const pulse=.84+.16*Math.sin(time*3.12)
    auras.draw(a.x,a.y,scale*1.08,scale*.78,hue,(bright?.46:danger?.42:.085)*pulse)
    if(danger||!bright)return
    const particles=a.rare?16:7
    for(let i=0;i<particles;i++){
      const alpha=(time*.36+i*.61)%1
      const x=a.x+Math.sin(6.1*alpha+i*2.11+a.phase)*(.2+.44*alpha)*scale
      const y=a.y+(.17-alpha*.96)*scale
      const size=(i%3?2.6:4.5)*(1-alpha*.6)*Math.sqrt(fac)
      auras.draw(x,y,size,size,[.59,.925,1.],(1-alpha)*.79,0)
    }
    if(a.rare){
      auras.draw(a.x,a.y,47*fac,48*fac,[.61,.397,1.],.7)
      auras.draw(a.x,a.y-2*fac,13*fac,14*fac,[.87,.837,1.],.79,3,time*.75)
    }
  }
  end(){for(let i=this.index;i<this.pool.length;i++)this.pool[i].object.visible=false}
}

