import * as T from 'three'
import {TAU,clamp,damp} from './catalog.js'

// A domed, chased medal. The etched front has real displacement. The rolled
// sidewall has two beads framing a knurled edge, down to individual ridges.
export function dieGeometry(){
  const verts=[],ids=[],marks=[]
  const rings=55,steps=288
  const band=[]
  for(let i=0;i<=rings;i++){
    const r=i/rings
    band.push([r,.059+.022*(1-r*r),0])
  }
  band.push([1.008,.058,1],[1.013,.047,1],[1.011,.033,1],[1.003,.024,1],
    [1.002,.019,1.53],[1.002,-.035,1.53],[1.007,-.045,1],[1.013,-.059,1],[1.003,-.072,1],[.943,-.075,1],[0,-.075,1])
  for(let i=0;i<band.length;i++){
    const [r,z,type]=band[i]
    for(let j=0;j<=steps;j++){
      const a=TAU*j/steps
      const d=r+(type>1.2?.0053*Math.cos(96*a):0)
      verts.push(d*Math.cos(a),d*Math.sin(a),z)
      marks.push(type,a)
      if(j===steps||i===band.length-1)continue
      const k=i*(steps+1)+j,b=k+steps+1
      ids.push(k,b,b+1,k,b+1,k+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('cut',new T.Float32BufferAttribute(marks,2))
  g.setIndex(ids);g.computeVertexNormals()
  return g
}

const relief=`
  uniform sampler2D pattern;
  float emboss(vec3 c){
    float base=dot(c,vec3(.412,.431,.157));
    return smoothstep(.046,.63,base)*.68+.32*c.r;
  }`
const vertexShader=`
  ${relief}
  uniform vec3 lamp;
  attribute vec2 cut;
  varying vec2 st,edge;
  varying vec3 nrm,eye,across,up;
  void main(){
    st=position.xy*.5+.5;
    vec3 p=position;
    edge=cut;
    if(cut.x<.5){
      float h=emboss(textureLod(pattern,st,2.3).rgb);
      float rim=1.-smoothstep(.95,.997,length(position.xy));
      p.z+=rim*(.041*h-.009);
    }
    vec4 v=modelViewMatrix*vec4(p,1.);
    eye=-v.xyz;
    nrm=normalize(normalMatrix*normal);
    across=normalize(normalMatrix[0]);
    up=normalize(normalMatrix[1]);
    gl_Position=projectionMatrix*v;
  }`
const fragmentShader=`
  ${relief}
  uniform vec3 lamp;
  uniform float earned;
  uniform float arrival;
  varying vec2 st,edge;
  varying vec3 nrm,eye,across,up;
  float ridge(vec2 p){return emboss(texture2D(pattern,p,.36).rgb);}
  float sq(float a){return a*a;}
  void main(){
    vec3 v=normalize(eye);
    vec3 l=normalize(lamp);
    vec3 n=normalize(nrm);
    vec3 c=texture2D(pattern,st).rgb;
    float metal=smoothstep(.063,.51,c.r-c.b+.1*c.g);
    float bright=dot(c,vec3(.28,.60,.12));
    float spec=0.;
    vec2 r=st*2.-1.;
    float radius=length(r);
    float gloss=0.;
    if(edge.x<.43&&radius<1.001){
      vec2 stepUV=vec2(1.3/480.,0.);
      vec2 d=vec2(ridge(st+stepUV)-ridge(st-stepUV),
                  ridge(st+stepUV.yx)-ridge(st-stepUV.yx));
      vec3 thin=normalize(cross(across,up)+.116*(across*r.x+up*r.y));
      float raised=smoothstep(.831,.917,radius)*.36;
      n=normalize(thin-(across*d.x+up*d.y)*(.473+raised));
      float shine=max(0.,dot(n,normalize(l+v)));
      spec=(.39+.6*bright)*(.045*pow(shine,11.)+.56*pow(shine,138.));
      gloss=exp(-sq((r.y*.32+r.x*.74-arrival)*9.))*.39;
      float ambient=.736+.184*abs(n.z);
      c*=ambient+.184*max(0.,dot(l,n));
    }else{
      float phase=edge.y*96.;
      float grain=sin(phase)*smoothstep(1.06,1.37,edge.x);
      n=normalize(n+grain*.35*across);
      metal=1.;
      float diffuse=.38+.57*max(0.,dot(l,n))+.126*grain;
      c=vec3(1.,.665,.257)*diffuse;
      spec=.112+pow(max(0.,dot(n,normalize(l+v))),54.);
    }
    vec3 b=reflect(-v,n);
    float streak=exp(-sq((b.x-.214*b.y+.33+.39*l.x)*18.));
    streak+=.5*exp(-sq((b.y+b.x*.18-.65)*12.));
    float fresnel=pow(1.-min(1.,abs(dot(n,v))),4.);
    vec3 highlight=mix(vec3(.704,.878,1.),vec3(1.,.874,.571),metal);
    c+=highlight*(spec+streak*(.061+.16*metal)+gloss+.19*fresnel);
    vec3 pearl=vec3(.945,1.,1.05)*dot(c,vec3(.283,.554,.163));
    vec3 pewter=mix(pearl,c,.414)*.856;
    c=mix(pewter+vec3(.001,.026,.058),c,earned);
    c=min(c,vec3(.858))+.142*(1.-exp(-max(vec3(0.),c-.858)/.173));
    gl_FragColor=vec4(c,1.);
  }`

export class Foundry{
  constructor(scene){
    const uniforms=this.uniforms={
      pattern:{value:null},earned:{value:0},arrival:{value:-3},
      lamp:{value:new T.Vector3()}
    }
    const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,
      side:T.DoubleSide,depthWrite:true,depthTest:true})
    mat.forceSinglePass=true
    this.mesh=new T.Mesh(dieGeometry(),mat)
    this.mesh.renderOrder=14
    this.mesh.visible=false;this.mesh.frustumCulled=false
    scene.add(this.mesh)
  }
  show(o,f,t,dt,motion){
    const {w,h,d}=o,s=f.slot
    if(!s)return
    const span=Math.min(s.w*w,s.h*h)
    const x=w*s.x,y=h*s.y
    const u=this.uniforms,m=this.mesh
    const time=motion?t:1.124
    f.total+=dt;f.inspect=Math.max(0,f.inspect-dt)
    if(!f.drag){
      f.orbit=damp(f.orbit,0,f.inspect>0?.247:3.3,dt)
      f.lean=damp(f.lean,0,f.inspect>0?.273:4.3,dt)
    }
    f.yaw=damp(f.yaw,f.orbit,18.3,dt)
    f.roll=damp(f.roll,f.lean,16.3,dt)
    m.visible=true
    u.earned.value=Number(f.unlocked)
    u.pattern.value=o.images.get('die'+f.id)
    u.lamp.value.set(-.419+.21*Math.sin(time*1.334)+o.offset.x*.73,.462+.124*Math.cos(time*.8),1.)
    u.arrival.value=motion?-1.6+f.total*2.17:-2
    const angle=motion?-.138*Math.exp(-f.total*6.2)+.097*Math.sin(time*.877)+o.offset.x*.158:0
    const z=64,k=1-z/d
    m.position.set((x-.5*w)*k,(.5*h-y)*k,z)
    m.scale.setScalar(span*.438*k)
    // Aim the medal towards the lens even when its gallery slot sits well
    // off the optical axis. User rotation is applied in that local frame.
    m.lookAt(o.camera.position)
    m.rotateY(f.yaw+angle)
    m.rotateX(f.roll+(motion?.044*Math.sin(time*.671)-o.offset.y*.16:0))
    m.rotateZ(.013*Math.sin(time*.498))
    o.bg.subject.value.set(x/w,1-y/h,span*2.5,0)
    const cream=f.unlocked?[1.,.648,.166]:[.298,.798,1.]
    o.auras.draw(x,y,span*.784,span*.831,cream,.464)
    for(let i=0;i<32;i++){
      const r=.207*Math.sin(7.328*i)+.584
      const a=2.399963*i+.109*time
      const g=.5+.5*Math.sin(time*1.3+4.26*i)
      const x0=x+Math.cos(a)*span*r,y0=y+Math.sin(a)*span*r
      const size=span*(i%6===2?.033:.0041)*(.51+g)
      o.auras.draw(x0,y0,size,size,cream,clamp(.866*g),i%6===2?3:1,-a)
    }
  }
}
