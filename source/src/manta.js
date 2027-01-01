import * as T from 'three'
import {TAU,clamp,mix} from './catalog.js'
import {lightGLSL} from './light.js'

// A background animal, outside the hunting plane. Stations run from the
// centre of the disc to either wingtip; columns are the leading and trailing
// edges and the half-thickness of a cambered section. One unit is a wingspan.
const profile=[
  [0,-.207,.254,.058],[.078,-.211,.247,.061],[.147,-.209,.217,.052],
  [.182,-.195,.181,.041],[.252,-.165,.152,.031],[.353,-.122,.132,.024],
  [.48,-.079,.116,.018],[.598,-.047,.103,.014],[.737,-.012,.09,.0098],
  [.849,.013,.081,.0068],[.932,.027,.071,.0046],[.981,.035,.055,.0027],[1,.041,.042,.0004]
]
function section(s,j){
  let i=0
  while(i<profile.length-2&&s>profile[i+1][0])i++
  const a=profile[i],b=profile[i+1]
  const p=profile[Math.max(0,i-1)],q=profile[Math.min(profile.length-1,i+2)]
  const width=b[0]-a[0],u=clamp((s-a[0])/width)
  const begin=(b[j]-p[j])*width/(b[0]-p[0])
  const end=(q[j]-a[j])*width/(q[0]-a[0])
  return mix(a[j],b[j],u*u*(3-2*u))+u*(1-u)*((1-u)*begin-u*end)
}
export function rayGeometry(detail=true){
  const positions=[],attributes=[],ids=[],seams=[]
  function surface(cols,rows,component,make){
    const first=positions.length/3
    for(let i=0;i<=cols;i++){
      const u=i/cols
      const edge=first+i*(rows+1)
      seams.push([edge,edge+rows])
      for(let j=0;j<=rows;j++){
        const v=j/rows
        const [x,y,z]=make(u,v)
        positions.push(x,y,z);attributes.push(component,u,v)
        if(i===cols||j===rows)continue
        const a=first+i*(rows+1)+j,b=a+rows+1
        ids.push(a,b,a+1,a+1,b,b+1)
      }
    }
  }
  surface(detail?104:54,detail?32:18,0,(u,v)=>{
    const s=Math.sin((u-.5)*Math.PI),t=Math.abs(s)
    const lead=section(t,1),trail=section(t,2),thick=section(t,3)
    const b=v*TAU
    const fraction=.5-.5*Math.cos(b)
    const x=mix(lead,trail,fraction)
    const camber=.282-.61*(fraction-.214)**2
    let y=(Math.sin(b)*(1.28-.685*fraction)+camber)*thick
    y-=.019*Math.exp(-t*t*23)*fraction*fraction
    y+=.017*Math.sin(fraction*Math.PI)*Math.exp(-((t-.12)**2)*462)
    y-=.0048*t+.013*fraction
    return [x,y,s*.5]
  })
  // Flexible flagellum with a teardrop dorsal and a pair of pelvic lobes.
  surface(50,8,1,(u,v)=>{
    const a=v*TAU,r=.0028+.0094*(1-u)**4
    return [.182+.606*u,-.021+.0074*u+Math.cos(a)*r,Math.sin(a)*r]
  })
  surface(10,8,2,(u,v)=>{
    const x=mix(.116+.104*u,.235-.007*u,.5+.5*Math.cos(v*TAU))
    const y=.013+Math.sin(u*Math.PI*.496)*.077
    return [x,y,(1-u)*.0084*Math.sin(v*TAU)]
  })
  for(const side of [-1,1]){
    surface(10,10,3,(u,v)=>{
      const x=.132+.102*u
      const f=Math.sin(Math.PI*u)**.55
      return [x,-.023+.01*Math.cos(v*TAU)*f,side*(.056-.017*u+.028*f*Math.sin(v*TAU))]
    })
    // The cephalic lobes roll inwards along their inner edge.
    surface(26,24,4,(u,v)=>{
      const envelope=.5-.5*Math.cos(v*TAU)
      const theta=mix(-1.927,2.135+u*.84,envelope)
      const radius=(.94+.29*Math.sin(u*Math.PI))*(1-u**5)**.42
      const curl=(1.+.15*Math.sin(v*TAU))*radius
      const x=-.159-.157*u+.026*u*u+.008*envelope
      const y=.0075-.054*u+.028*u*u*u+Math.sin(theta)*.018*curl+.009*envelope
      const z=.061+.012*u-.022*u*u+Math.cos(theta)*.022*curl
      return [x,y,side*z]
    })
    surface(12,8,5,(u,v)=>{
      const f=Math.sin(u*Math.PI),a=v*TAU
      return [-.183+.0174*Math.cos(u*Math.PI),.013+.0128*Math.sin(a)*f,side*(.092+.015*Math.cos(a)*f)]
    })
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('piece',new T.Float32BufferAttribute(attributes,3))
  g.setIndex(ids);g.computeVertexNormals();g.computeBoundingSphere()
  const n=g.getAttribute('normal')
  const first=new T.Vector3(),last=new T.Vector3()
  for(const [a,b] of seams){
    first.fromBufferAttribute(n,a);last.fromBufferAttribute(n,b)
    first.add(last).normalize()
    n.setXYZ(a,first.x,first.y,first.z);n.setXYZ(b,first.x,first.y,first.z)
  }
  return g
}

const vertexShader=`
  uniform vec3 stroke;
  attribute vec3 piece;
  varying vec3 station,original,point,velvet;
  varying vec2 screen;
  void main(){
    vec3 p=position;
    vec3 nn=normal;
    station=piece;
    original=p;
    float lateral=abs(p.z)*2.;
    float beat=stroke.x;
    float delay=clamp(4.*p.x+.34,0.,1.);
    // Integrate tangent directions along the span. The wingtip lags the
    // shoulder on both strokes. Bending conserves span rather than scaling.
    if(lateral>.144&&piece.x<.5){
      float segment=(lateral-.144)/7.;
      vec2 arc=vec2(0.,.072);
      float twist=0.;
      for(int i=0;i<7;i++){
        float s=(float(i)+.5)*segment;
        float a=min(1.,2.6*s);
        float wave=sin(beat-s*2.29-.659*delay+sign(p.z)*.163);
        twist=(.875*wave-.071+.062*s)*a*(1.+.28*s);
        arc+=vec2(sin(twist),cos(twist))*segment*.5;
      }
      float rise=position.y;
      float rot=-sign(position.z)*twist;
      nn.yz=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*nn.yz;
      p.y=arc.x+rise*cos(twist);
      p.z=sign(position.z)*(arc.y-rise*sin(twist));
      p.x+=lateral*lateral*.0089*sin(beat-.8*lateral+delay);
    }
    if(piece.x>.5&&piece.x<1.5){
      float u=piece.y;
      p.z+=u*u*(.036*sin(beat*.536-4.6*u)+stroke.y);
      p.y+=u*(.021*sin(beat-3.9*u)-.03*u);
    }
    if(piece.x>3.5&&piece.x<4.5){
      p.y+=.012*piece.y*piece.y*cos(beat*.54-.5*piece.y+sign(p.z)*.46);
    }
    vec4 w=modelMatrix*vec4(p,1.);
    point=w.xyz;
    velvet=normalMatrix*nn;
    gl_Position=projectionMatrix*viewMatrix*w;
    screen=gl_Position.xy/gl_Position.w*.5+.5;
  }`
const fragmentShader=`
  ${lightGLSL}
  uniform vec3 water;
  uniform vec3 stroke;
  uniform sampler2D seabed;
  uniform float aspect;
  varying vec3 station,original,point,velvet;
  varying vec2 screen;
  float square(float x){return x*x;}
  float freckle(vec2 q){
    vec2 cell=floor(q);
    float h=fract(sin(dot(cell,vec2(123.517,71.13)))*32768.66);
    float h2=fract(h*17.71);
    vec2 u=fract(q)-.27-.46*vec2(h,h2);
    return (1.-smoothstep(.063,.16,length(u)))*smoothstep(.48,.73,h);
  }
  void main(){
    vec3 n=normalize(velvet+vec3(.000001));
    vec3 eye=normalize(cameraPosition-point);
    n*=dot(n,eye)<0.?-1.:1.;
    float ndv=clamp(dot(eye,n),0.,1.);
    float rim=square(1.-ndv);
    float x=original.x,z=abs(original.z),part=station.x;
    float back=step(.5,station.z);
    float white=1.-smoothstep(.12,.45,z+.19*max(0.,x-.067));
    float ventral=smoothstep(.49,.509,station.z)*(1.-smoothstep(.94,.972,station.z));
    vec3 graphite=vec3(.055,.082,.104);
    float collar=exp(-square((x+.079+.18*z)*17.)-square((z-.101)*16.));
    float saddle=exp(-square((x-.078)*15.)-square((z-.171)*12.));
    float scallop=max(0.,.43*sin(33.*x+64.*z)+.26*sin(94.*x-26.*z));
    float ivory=clamp(smoothstep(.47,.605,collar+.25*scallop)+.56*saddle,0.,1.);
    vec3 dorsal=mix(graphite,vec3(.56,.62,.64),ivory*.92);
    float crease=exp(-square((z-.037)*136.)-square((x-.031)*7.));
    dorsal+=vec3(.106,.115,.12)*crease;
    vec3 belly=mix(graphite,vec3(.86,.912,.922),white*.95);
    float spots=freckle(vec2(x,original.z)*38.)*white*smoothstep(-.115,.143,x);
    belly*=1.-.82*spots;
    // Five paired ventral slits converge toward the median line.
    float channel=0.;
    for(int i=0;i<5;i++){
      float j=float(i);
      float seam=x+.108-.032*j-.018*cos((z-.036)*23.)+.14*z;
      float slit=exp(-square(seam*268.))*(1.-smoothstep(.024,.046-.002*j,abs(z-.059)));
      channel=max(channel,slit);
    }
    belly*=1.-.65*channel;
    belly+=.035*vec3(.72,.93,1.)*cos(z*133.+47.*x)*exp(-square((z-.046)*29.));
    vec3 pigment=mix(dorsal,belly,ventral);
    if(x<-.188&&z<.074){
      float b=original.y-.003+z*z*1.1;
      pigment=mix(pigment,vec3(.027,.047,.05),1.-smoothstep(.006,.016,abs(b)));
    }
    if(part>.5) pigment=graphite;
    if(part>3.5){
      float fold=smoothstep(.52,.88,station.z);
      pigment=mix(vec3(.103,.123,.151),belly*.89,fold);
      pigment*=.671+.329*smoothstep(.0,.35,abs(.5-station.z));
    }
    if(part>4.5)pigment=mix(graphite,vec3(.422,.563,.521),smoothstep(.23,.89,rim));
    vec3 sun=sunDirection();
    vec2 focus=projector(point);
    float caustic=sunFlux(focus);
    float lit=.19+.69*max(.0,dot(sun,n))+.15*n.y;
    float sheen=pow(max(0.,dot(normalize(eye+sun),n)),43.);
    vec3 lum=pigment*(.19+.806*lit)+sunRGB()*(.037+.197*sheen+.093*rim);
    lum*=1.+.68*caustic;
    vec3 tint=mix(vec3(.007,.075,.109),water*.54,.564);
    vec3 c=tint+.629*lum*vec3(.41,.853,1.);
    c+=.115*rim*sunRGB();
    // Long paths absorb contrast, not opacity. Sample the low spatial
    // frequencies of this exact stretch of water as veiling light so no
    // branch tips or surface ripples can be seen through the body.
    vec2 sky=.5+(screen-.5)*.958*vec2(min(1.,aspect),min(1.,1./aspect));
    vec3 haze=textureLod(seabed,sky,5.74).rgb;
    vec3 veil=mix(haze,water,.193)+sunRGB()*.045;
    float power=clamp(stroke.z*2.314,0.,1.);
    float body=clamp(stroke.z,.34,.848);
    c=mix(veil*.869,c,body);
    c*=1.-.096*(1.-rim);
    if(area==0.){
      float v=1.-screen.y;
      power*=1.-smoothstep(.863,1.032,screen.x+.384*v);
    }
    if(area==1.)power*=1.-smoothstep(.311,.517,abs(screen.x-.5));
    gl_FragColor=vec4(c,power);
  }`


// Cross the reef only during a quiet part of the light cycle, far behind
// the hunt. These positions never enter targeting, scoring or the spawn RNG.
export function passage(t,area,home,aspect,photo=false){
  if(area!==0&&area!==1&&area!==5)return null
  const start=home?2.07:area===0?3.6:area===1?7.9:13.31
  const period=home?34.2:area===1?48.7:43.86
  const duration=home?16.7:area===1?18.1:16.22
  const k=((t-start)%period+period)%period/duration
  if(k>=1)return null
  const reverse=!home&&area===1
  const direction=reverse?1:-1
  const travel=1.31-k*1.62+.034*Math.sin(k*TAU)
  const x=reverse?1-travel:travel
  const beat=t*2.11+.276*Math.sin(t*.659)
  // The title fish occupies the same patch of water as a full downstroke.
  // Rise gently only on an overlapping stroke; leave the next upstroke clear.
  const clear=home?.078*clamp((aspect-.72)*1.75)*Math.exp(-(((x-.676)/.166)**2))*
    (.5+.5*Math.cos(beat+.56)):0
  const y=(home?.199:area===1?.233:.243)+(home?.021:.036)*Math.cos(5.9*k+.47)-.014*Math.sin(beat-.63)+.037*k-clear
  const strength=clamp(Math.sin(Math.PI*k)*1.772)
  const opacity=(home?.74:area===1?.47:area===5?.427:.491)*(photo?1.29:1)*strength
  const width=(home?.374:.457)*(.915+.17*Math.sin(5.8*k-.23))*Math.min(1,.733*aspect+.162)
  return {x,y,beat,width,opacity,direction,
    yaw:direction<0?.752+.243*Math.sin(6.1*k+.4):Math.PI-.94-.327*Math.sin(5.83*k),
    bank:direction*(.498+.224*Math.cos(7.73*k)+.091*Math.sin(beat-1.5)),
    tilt:direction*(.103*Math.sin(beat)+.244*Math.cos(4.96*k)),
    descent:.043*Math.sin(6.4*k),vis:strength}
}

export class Manta{
  constructor(scene,optics){
    this.u={seabed:{value:null},aspect:{value:1},stroke:{value:new T.Vector3()},area:{value:0},optics:{value:optics},water:{value:new T.Vector3()}}
    const g=rayGeometry()
    const make=(depth,order)=>{
      const m=new T.ShaderMaterial({uniforms:this.u,vertexShader,side:T.DoubleSide,
        transparent:true,depthWrite:depth,colorWrite:!depth,depthTest:true,
        fragmentShader:depth?'void main(){gl_FragColor=vec4(1.);}':fragmentShader})
      m.forceSinglePass=true
      const mesh=new T.Mesh(g,m)
      mesh.frustumCulled=false;mesh.renderOrder=order
      scene.add(mesh)
      return mesh
    }
    // One depth prepass keeps the projected wing opaque to its own tail,
    // while the water between the ray and the camera stays translucent.
    this.primer=make(true,-86)
    this.mesh=make(false,-85)
  }
  update(o,t,area,game,gallery,colour){
    const {w,h,d}=o
    const pass=!gallery&&!game?.boss&&!game?.trial?passage(t,area,!game,w/h,!!o.negative):null
    this.primer.visible=this.mesh.visible=!!pass
    const cast=o.bg.pass.value
    cast.set(0,0,0,0)
    if(!pass)return
    const {x,y,width,opacity,beat,bank,tilt,yaw,descent}=pass
    const u=this.u
    u.seabed.value=o.bg.view.value;u.aspect.value=o.bg.ratio.value
    u.stroke.value.set(beat,descent,opacity)
    u.water.value.copy(colour)
    u.area.value=area
    const z=-.411*d,k=1-z/d
    const span=width*h*k
    for(const m of [this.primer,this.mesh]){
      m.position.set((x-.5)*w*k,(.5-y)*h*k,z)
      m.scale.setScalar(span)
      m.rotation.set(bank,yaw,tilt,'ZYX')
    }
    cast.set(x,1-y,width*h/w,opacity)
  }
}
