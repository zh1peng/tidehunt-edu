import * as T from 'three'
import {rnd,clamp} from './catalog.js'
import {lightGLSL} from './light.js'

// Streamlines advect with the actual current. Integrating the one-second
// acceleration on each side keeps the trail heads from jumping at a reversal.
export function travelInCurrent(age){
  const t=clamp(age,0,10.5)
  if(t<1)return t*t*.5
  if(t<9.5)return t-.5
  return 9.5-.5*(10.5-t)**2
}
function streamlines(scene,uniforms){
  const n=136,random=rnd(84427),seed=[]
  const g=new T.InstancedBufferGeometry()
  g.copy(new T.PlaneGeometry(1,1,12,1))
  g.instanceCount=n
  for(let i=0;i<n;i++)seed.push(random(),random(),random(),random())
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4))
  const m=new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform vec2 field;
      uniform vec4 current;
      uniform float t;
      attribute vec4 seed;
      varying vec2 st;
      varying vec3 color;
      varying float alpha;
      varying float lengthType;
      void main(){
        st=uv;
        float dir=sign(current.y+.00001);
        float extent=abs(current.y);
        float lane=(seed.x-.5)*117.;
        float outer=abs(lane)/58.5;
        float flow=1.-smoothstep(30.,88.,abs(lane));
        float speed=(1.12+seed.z*.761)*flow;
        float pos=fract(seed.y+current.z*speed/(field.x+518.));
        float type=seed.w;
        float longWake=smoothstep(.894,.977,type);
        float shortWake=1.-smoothstep(.395,.687,type);
        float arc=mix(39.+53.*type,4.+11.*seed.z,shortWake);
        arc=mix(arc,163.+161.*seed.z,longWake);
        float stroke=mix(.96+.364*seed.z,1.21+seed.x*.83,shortWake)+.24*longWake;
        float x=(field.x+518.)*pos-259.-dir*(1.-uv.x)*arc;
        float life=t*.648+seed.y*3.01;
        float a=x*.0116+lane*.026-life;
        float vortex=sin(x*.021-dir*life*.95+lane*.0196+t*.26);
        float choppy=cos(x*.044+seed.y*15.+t*.63);
        float b=x*.022+seed.z*7.98+life*.49;
        float curl=(sin(a)*9.53+cos(b)*2.11+1.83*vortex+.49*choppy)*(1.+.19*outer);
        float width=stroke*(.31+.83*uv.x);
        float y=current.x+lane+curl+position.y*width*1.82;
        gl_Position=vec4(vec2(x,y)/field*vec2(2.,-2.)+vec2(-1.,1.),.91,1.);
        float ripple=.78+.22*cos(life+b);
        alpha=ripple*extent*(.237+.414*seed.z)*(1.-.57*longWake)*(.73+.26*flow);
        color=mix(vec3(.21,.776,.861),vec3(.827,.977,.763),seed.z);
        lengthType=longWake;
      }
    `,fragmentShader:`
      varying vec2 st;
      varying vec3 color;
      varying float alpha;
      varying float lengthType;
      void main(){
        float w=abs(st.y-.5)*2.;
        float tail=pow(st.x,1.24-lengthType*.72);
        float head=smoothstep(.933,1.,st.x);
        float center=1.-smoothstep(.06,1.,w);
        float flare=pow(st.x,13.)*(1.-head)*(.37+.53*lengthType);
        float strength=tail*(1.-head)*.65+flare*1.31;
        gl_FragColor=vec4(color,center*strength*alpha);
      }
    `})
  m.forceSinglePass=true
  const mesh=new T.Mesh(g,m)
  mesh.frustumCulled=false;mesh.renderOrder=-42
  scene.add(mesh)
  return mesh
}

// A forest consists of a few holdfasts, each with its own stipe and several
// helically twisting blades. Every base uses the same numerical centreline as
// its parent. Only the tip acquires the full angular impulse of the flow.
function canopy(scene,uniforms){
  const random=rnd(342376)
  const g=new T.InstancedBufferGeometry()
  g.copy(new T.PlaneGeometry(1,1,8,61))
  const roots=[],frond=[],colour=[]
  function leaf(x,height,rake,id,attach,length,width,heading,phase,tone,material){
    roots.push(x,height,rake,id)
    frond.push(attach,length,width,heading)
    colour.push(phase,tone,material,random())
  }
  // Distances in world units from the respective screen edge, positive left.
  const stems=[
    [27,933,-67,13,.18], [67,635,-38,8,.08],[-81,878,68,11,.02],
    [-21,1023,16,10,.35],[-47,232,-40,6,.13],[23,216,47,6,.49],
    [124,107,-11,4,.2],[-147,168,6,5,.45]
  ]
  for(let i=0;i<stems.length;i++){
    const [x,height,rake,count,grade]=stems[i]
    const id=i*1.8113+2.49
    leaf(x,height,rake,id,0,1,5+random()*7,0,id,grade,0)
    const h=Math.min(1,height/322)
    leaf(x,height,rake,id,.907,174*h,31*h,Math.sign(x)*.28,id+.25,grade+.26,1)
    for(let j=0;j<count;j++){
      const s=.065+(.94-.065)*(j+random()*.71)/count
      const heading=(j%2===1?1:-1)*(.24+random()*.83)
      const len=h*(110+random()*134)*(1.14-s*.239)
      const width=(18+random()*28)*h*(1.01-s*.16)
      const phase=id+random()*5.74
      leaf(x,height,rake,id,s,len,width,heading,phase,grade+random()*.42,1)
      if(j%2===0)leaf(x,height,rake,id,s,7.8+random()*7,6+random()*4,heading,phase,grade+.45,2)
    }
  }
  g.instanceCount=roots.length/4
  g.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(roots),4))
  g.setAttribute('frond',new T.InstancedBufferAttribute(new Float32Array(frond),4))
  g.setAttribute('pigment',new T.InstancedBufferAttribute(new Float32Array(colour),4))
  const m=new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,depthTest:false,depthWrite:false,
    vertexShader:`
      attribute vec4 root;
      attribute vec4 frond;
      attribute vec4 pigment;
      uniform float t;
      uniform vec2 field;
      uniform vec4 current;
      uniform vec2 cameraDrift;
      varying vec2 st;
      varying vec3 world;
      varying vec3 colour;
      varying float kind;
      varying float shade;
      varying float far;
      float tide(float y){
        return current.y*(1.-smoothstep(10.,242.,abs(field.y-y-current.x)));
      }
      vec3 stalk(float s){
        float side=sign(root.x);
        float origin=root.x+(side<0.?field.x:0.);
        float y=s*root.y-36.;
        float wave=sin(6.27*s-root.w-t*.492)+.54*cos(9.13*s-t*.571+root.w*.392);
        float x=origin+root.z*s+sqrt(max(.001,s))*14.*wave;
        x+=s*tide(y)*34.+cameraDrift.x*17.;
        y+=cameraDrift.y*8.;
        float z=-76.+18.*sin(root.w+4.*s)+8.*wave;
        return vec3(x,y,z);
      }
      void main(){
        st=uv;
        float s=uv.y;
        float side=sign(root.x);
        float f=frond.w,p=pigment.x;
        shade=pigment.y;
        kind=pigment.z;
        float width=frond.z;
        vec3 v=stalk(kind<.5?s:frond.x);
        float light=tide(v.y);
        float angle=t*.78+p;
        float flutter=sin(t*1.21-6.*s+p);
        float bend=sin(angle-3.96*s)*(.067+.052*abs(light));
        if(kind<.5){
          width*=.041+.967*sqrt(max(0.,1.-s*s));
          v.x+=position.x*width;
          v.z+=width*.442*sqrt(1.-4.*position.x*position.x);
        }else if(kind<1.5){
          float len=frond.y;
          float c=cos(f),b=sin(f);
          float pulse=light*sin(1.04*t-p-3.21*s)*.024;
          float passing=.628+.368*cos(p*8.21);
          float sway=sin(p+t*.462)*.114;
          float theta=f+.36*light+.29*b*s+sway+.159*flutter*s;
          float branch=sin(theta);
          vec2 d=vec2(branch,cos(theta));
          vec2 up=vec2(cos(theta),-branch);
          vec2 stem=mix(vec2(b,c),d,s*.87)+vec2(light*.081,.0);
          float flicker=sin(p*.779+s*12.7+t*.961);
          float taper=pow(max(.0,sin(3.14159*s)),.564);
          float wrinkles=1.+.089*sin(p+35.*s)+.046*sin(87.*s+p*.32);
          float curl=.33+f*3.2+s*(3.45+passing*3.37)+.445*flutter+.63*sin(8.*s-p);
          float rib=position.x*width*taper*wrinkles;
          v.xy+=s*len*stem;
          v.xy+=up*(s*len*(bend*.665+.022*flicker+pulse)+rib*cos(curl));
          v.z+=s*len*(.12+.146*sin(angle-5.73*s))+rib*sin(curl);
          v.z-=position.x*position.x*width*taper*.418;
        }else{
          float q=position.x*2.;
          float r=1.-q*q;
          float a=s*3.141593;
          float lift=width*sqrt(max(.0,r))*.419*sin(a);
          v.xy+=vec2(s*f*8.+position.x*width*sin(a),s*frond.y);
          v.z+=lift+3.;
        }
        float d=min(v.x,field.x-v.x)/min(field.x,1280.);
        far=smoothstep(.041,.206,d);
        world=v-vec3(.5*field,0.);
        colour=mix(vec3(.141,.179,.065),vec3(.438,.457,.102),shade);
        colour*=.83+.12*sin(s*5.17+p);
        if(kind<.5)colour*=.583;
        if(kind>1.5)colour=vec3(.526,.405,.106);
        gl_Position=vec4(v.xy/field*2.-1.,.727,1.);
      }
    `,fragmentShader:`
      ${lightGLSL}
      varying vec2 st;
      varying vec3 world;
      varying vec3 colour;
      varying float kind;
      varying float shade;
      varying float far;
      float hash(vec2 q){
        vec3 p=fract(vec3(q.xyx)*vec3(.1293,.1632,.1683));
        p+=dot(p,p.yzx+19.36);
        return fract((p.x+p.y)*p.z);
      }
      void main(){
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        if(n.z<0.)n=-n;
        vec3 L=sunDirection();
        float diff=dot(n,L);
        float light=.417+.57*max(0.,diff);
        float gloss=pow(max(0.,dot(n,normalize(L+vec3(0.,0.,1.)))),25.);
        float x=abs(st.x*2.-1.);
        float ridge=1.-smoothstep(.0,.109,x);
        float edge=smoothstep(.78,.999,x);
        float fiber=sin(47.*st.x+2.713*sin(6.8*st.y));
        float grain=hash(floor(st*vec2(22.,123.)));
        float rays=sin(217.*st.y+.83*x+2.24*st.x);
        float ca=sunFlux(projector(world));
        float side=1.-smoothstep(-334.,392.,world.x);
        vec3 tissue=colour*(1.+.064*rays+.087*fiber+.17*(grain-.5));
        tissue+=vec3(.183,.18,.039)*(.4*ridge+.72*edge);
        vec3 tissueLight=tissue*light;
        tissueLight+=vec3(.579,.846,.439)*gloss*.311;
        tissueLight+=tissue*vec3(.82,.83,.45)*max(0.,-diff)*.424;
        tissueLight*=.712+side*.611;
        tissueLight+=max(ca,0.)*vec3(.165,.193,.088)*side;
        vec3 water=vec3(.009,.163,.153);
        vec3 c=mix(tissueLight,water,.26+.29*far);
        float fade=1.-.59*far;
        gl_FragColor=vec4(c,fade*(.82+.17*shade));
      }
    `})
  m.forceSinglePass=true
  const mesh=new T.Mesh(g,m)
  mesh.frustumCulled=false;mesh.renderOrder=-48
  scene.add(mesh)
  return mesh
}

export class Kelp{
  constructor(scene){
    this.u={field:{value:new T.Vector2()},t:{value:0},optics:{value:null},area:{value:1},
      current:{value:new T.Vector4()},cameraDrift:{value:new T.Vector2()}}
    this.leaves=canopy(scene,this.u)
    this.bubbles=streamlines(scene,this.u)
    this.leaves.visible=this.bubbles.visible=false
  }
  update(game,t,offset,optics,motion){
    const c=game?.current
    this.leaves.visible=this.bubbles.visible=!!c
    if(!c)return
    const u=this.u
    u.t.value=t
    u.field.value.set(game.width,game.height)
    u.optics.value=optics
    u.current.value.set(c.y,game.flow(c.y)/c.force,c.dir*c.force*travelInCurrent(10.5-c.timer),0)
    u.cameraDrift.value.copy(offset).multiplyScalar(motion?-1:0)
  }
}

