import * as T from 'three'
import {lightGLSL,sunlightGLSL} from './light.js'
import { rnd,TAU,clamp } from './catalog.js'
// All art and transparent shader passes operate on display-referred RGB.
// Only the volumetric effects use additive blending.
export function rgb(hex){
  return new T.Vector3(...hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255))
}
export function waterPlane(scene){
  const m=new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{
    pass:{value:new T.Vector4()},umbra:{value:new T.Vector4()},boil0:{value:new T.Vector4()},boil1:{value:new T.Vector4()},
    view:{value:null},optics:{value:null},subject:{value:new T.Vector4()},field:{value:new T.Vector2(1280,720)},ratio:{value:1},t:{value:0},parallax:{value:new T.Vector2()},dim:{value:0},hot:{value:0},tide:{value:0},area:{value:0},lite:{value:0}
  },vertexShader:`
    varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}
  `,fragmentShader:`
    varying vec2 st;
    uniform sampler2D view;
    ${lightGLSL}
    uniform float ratio,t,dim,hot,tide,lite;
    uniform vec2 field;
    uniform vec4 subject,boil0,boil1,umbra,pass;
    vec2 hotWater(vec4 plume,vec2 w,vec2 smallWave){
      vec2 diff=vec2(w.x-plume.x,plume.y-w.y);
      float heat=(1.-smoothstep(14.,102.,abs(diff.x)))*plume.w;
      heat*=1.-smoothstep(plume.z,plume.z+64.,diff.y);
      heat*=smoothstep(-21.,0.,diff.y);
      float l=diff.y*.083-t*27.+diff.x*.04;
      float eddy=sin(l)+sin(1.52*l+diff.x*.099);
      return heat*(vec2(eddy*1.29,sin(.72*l)*2.34)+smallWave*15.)/field;
    }
    // Broad, site-specific depth transitions. Each plateau moves as a unit
    // so that thick branches, the wreck's bow and rock faces stay rigid.
    float bank(vec2 uv){
      float x=uv.x,h=1.-uv.y;
      float side=abs(x-.5);
      float bottom=smoothstep(.66,1.04,h);
      if(area==0.){
        float right=smoothstep(.34,.522,x+.536*h-.397);
        float left=smoothstep(.469,.593,.38*h-x+.267);
        return max(bottom,max(left,right));
      }
      if(area==1.)return max(bottom,smoothstep(.24,.473,side)+.28*bottom);
      if(area==2.){
        float bow=smoothstep(.537,.693,x+.14*h)*smoothstep(.06,.265,h);
        float shore=smoothstep(.53,.78,1.-x+h*.53-.43);
        return max(bottom,max(.558*bow,.91*shore));
      }
      if(area==3.){
        float cave=max(smoothstep(.38,.523,side),smoothstep(.73,.994,h+side*.496));
        return max(cave,1.-smoothstep(.28,.531,x+.68*h));
      }
      if(area==4.)return max(bottom,smoothstep(.234,.465,side)*smoothstep(.28,.7,h));
      return max(smoothstep(.28,.489,side),smoothstep(.741,.97,h)*smoothstep(.09,.38,side));
    }
    uniform vec2 parallax;
    void main(){
      vec2 c=st-.5;
      vec2 zoom=vec2(min(1.,ratio),min(1.,1./ratio));
      vec2 uv=.5+c*.958*zoom;
      float depth=clamp(bank(uv),0.,1.);
      uv+=parallax*zoom*(.164+.966*depth);
      float h=1.-uv.y;
      float light=sunlight();
      vec3 sun=sunRGB();
      float sourceX=area==1.?.193:area==2.?.138:area==0.?.681:area==3.?.573:.504;
      vec2 screen=(c+parallax)*field;
      float side=smoothstep(.203,.53,abs(uv.x-.5));
      float relief=max(smoothstep(.65,1.,h),depth);
      // A sloping floor and the vertical sides of the reef catch the same light
      // that falls across a fish. The lower edge is nearer the virtual lens.
      float z=-360.-430.*(1.-side)*(1.-smoothstep(.54,.996,h));
      vec2 p=projector(vec3(screen,z));
      vec2 drift=swell(p+vec2(.04*t,.013*t));
      float openSky=1.-smoothstep(.055,.217,h);
      float cutoff=smoothstep(.0,.053,h);
      float overhead=area==3.||area==5.?1.-smoothstep(.16,.286,abs(uv.x-sourceX)):1.-side*.85;
      uv+=drift*vec2(.014,.025)*openSky*overhead;
      uv+=drift*.0015*cutoff*(1.-.83*depth);
      // A small depth-of-field and chroma separation behind a passing fish
      // prevents red fins on the red fan from merging into the same silhouette.
      vec2 separation=(st-subject.xy)*field/max(96.,subject.z);
      float presence=exp(-dot(separation*vec2(1.82,3.61),separation*vec2(1.82,3.61)));
      float background=presence*(.19+.81*depth);
      // Keep the small training silhouettes legible against large red fans.
      if(subject.w<-.5)background=presence*1.24;
      if(area==4.){
        vec2 w=vec2(st.x,1.-st.y)*field;
        uv+=hotWater(boil0,w,drift)+hotWater(boil1,w,drift);
      }
      float blur=dim*(.26+.93*smoothstep(.17,.5,abs(c.x))+.79*smoothstep(.67,1.,h));
      blur+=background*(2.68-.81*dim)+.36*depth;
      vec3 base=texture2D(view,uv,blur).rgb;
      float luminance=dot(base,vec3(.263,.56,.177));
      float receiver=smoothstep(.048,.435,luminance);
      if(area==0.){
        float ridge=smoothstep(.12,.5,uv.x-.44);
        relief=max(relief,ridge*smoothstep(.06,.55,h));
      }
      // Integrate a few different widths of angular scattering. Bright bands
      // drift down the shaft from the wave field, anchored to the overhead sun.
      float a=(uv.x-sourceX)/(.267+h*1.16);
      float cone=exp(-2.61*pow(abs(a),1.37))*(1.-smoothstep(.21,.92,h));
      vec2 az=vec2(.297*a+.011*t+.28,.25+.018*t+.051*h);
      float fan=texture2D(optics,az,1.62).r;
      float fine=texture2D(optics,vec2(.82*a+.27,.436+.052*h+.009*t),1.94).r;
      float glint=sin(a*34.+t*.32)+.67*cos(a*91.+t*.56)+.43*sin(a*135.-t*.51);
      float ray=clamp(fan*.53+fine*.47+glint*.054+.06,0.,1.)*cone;
      float focus=sunFlux(p+drift*.029);
      float causticStrength=.67*relief*(.7+.3*receiver)+.26*openSky*overhead;
      base*=1.+(focus*causticStrength+.018*sin(t*.72+uv.y*6.))*light;
      base+=sun*max(0.,focus)*relief*receiver*light*.091;
      base+=sun*ray*(.15+.207*light)*(.74+.26*receiver);
      base+=vec3(.34,.9,1.)*openSky*overhead*max(0.,drift.y)*.29;
      // Sunlight disperses quickly here. Warm mineral light comes from below.
      if(area==4.){
        float glow=(.74+.17*sin(t*1.94+uv.x*42.)+.09*sin(2.6*t+uv.x*83.));
        float heat=smoothstep(.46,.94,h)*(.32+.45*side);
        base+=vec3(.218,.064,.014)*glow*heat*(.28+base.r*1.48);
      }else if(area==3.){
        float fluor=smoothstep(.23,.61,base.b-base.r);
        base+=vec3(.02,.115,.187)*fluor*relief*(.53+.47*cos(t*1.96+uv.x*52.+uv.y*14.));
      }
      if(pass.w>.001){
        // The animal interrupts the angular shaft beneath its disc. The
        // occlusion broadens and weakens with distance from the wing.
        float altitude=max(.0,pass.y-st.y);
        float dir=(pass.x-sourceX)/(1.242-pass.y);
        float slope=pass.x+altitude*dir;
        float radius=max(.024,.196*pass.z);
        float across=(st.x-slope)/(radius+altitude*.127);
        float shadow=exp(-across*across*1.972)*exp(-4.15*altitude);
        shadow*=smoothstep(-.032,.042,pass.y-st.y)*pass.w;
        base*=1.-shadow*(.154+ray*.321);
      }
      if(umbra.z>.001){
        float sx=umbra.x+.127*(h-.25);
        float dx=(st.x-sx)/max(.125,umbra.w);
        float dy=(st.y-umbra.y)*1.56;
        float shadow=exp(-2.74*dx*dx-2.3*dy*dy);
        float pass=umbra.z*(.14+.57*shadow+.29*smoothstep(.24,.65,length(c)));
        base*=vec3(1.)-pass*vec3(.87,.58,.45);
        base+=vec3(.025,.162,.24)*ray*umbra.z*(1.-shadow);
      }
      base=softRoll(base);
      float around=background*(.493+.17*dim);
      base=mix(base,vec3(.002,.112,.201)+base*vec3(.23,.36,.49),around);
      base+=presence*vec3(.0,.024,.038)*(1.-relief);
      float reef=clamp(relief,.0,1.);
      float v=smoothstep(.15,.72,length(c*vec2(.97,1.06)));
      base*=1.-v*(.16+.31*dim);
      float falloff=smoothstep(.17,.5,abs(c.x))*(1.-smoothstep(.15,.64,c.y));
      float veil=(.5+.5*reef)*dim+.23*falloff;
      base=mix(base,base*vec3(.46,.58,.69)+vec3(.0,.073,.117),veil);
      base=mix(base,vec3(.99,.29,.095),v*hot*.46);
      base+=vec3(.0,.18,.2)*tide*v;
      gl_FragColor=vec4(base,1.);
    }
  `})
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),m)
  plane.frustumCulled=false;plane.renderOrder=-100
  scene.add(plane)
  return m.uniforms
}

export function baitball(scene,map){
  const n=366,random=rnd(2121),param=[],rnds=[]
  const geo=new T.InstancedBufferGeometry()
  geo.copy(new T.PlaneGeometry(1,.31,6,2))
  geo.instanceCount=n
  for(let i=0;i<n;i++){
    const s=Math.floor(i/61)
    const theta=random()*TAU,r=Math.sqrt(random())
    param.push(Math.cos(theta)*r,Math.sin(theta)*r,s,random()*TAU)
    rnds.push(random(),random(),random(),random())
  }
  geo.setAttribute('offsets',new T.InstancedBufferAttribute(new Float32Array(param),4))
  geo.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(rnds),4))
  const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,depthTest:false,
    uniforms:{clock:{value:0},w:{value:1},h:{value:1},water:{value:new T.Vector3()},tex:{value:map},menu:{value:1},
      area:{value:0},anchor:{value:new T.Vector2()}},
    vertexShader:`
      attribute vec4 offsets;
      attribute vec4 seed;
      uniform float clock,w,h,menu,area;
      uniform vec2 anchor;
      varying float shine;
      varying float alpha;
      varying vec2 st;
      void main(){
        float id=offsets.z;
        float dir=mod(id,2.)<.5?1.:-1.;
        float nearer=fract(id*.317+.864);
        float base=clock*(.012+.01*nearer);
        float t=base-offsets.x*.018-seed.w*.007;
        float phase=clock*(5.1+seed.y*3.35)+offsets.w;
        float x=fract(.072+id*.193+base)*1.62-.31;
        if(dir<0.)x=1.-x;
        float ox=offsets.x*(.128+.046*sin(21.*t+id));
        float heading=21.*t+id*1.87;
        float bend=13.*t+id*4.98;
        float lift=.078*sin(heading)+.029*cos(bend);
        float y=.194+id*.122+lift;
        y+=sin(27.*t+offsets.w)*.016+ox*(.083*sin(bend)+.39*cos(heading))*dir;
        y+=offsets.y*(.024+.052*abs(cos(16.6*t+id)));
        float follow=.37*sin(15.*t+id)+seed.z*.084-.042;
        float attitude=.34*cos(heading)*dir+follow*.257;
        vec2 pos=vec2(x+ox+.011*sin(phase*.121),y)+anchor*mix(.005,.019,nearer);
        float scale=6.7+seed.y*6.7+nearer*10.;
        scale*=.91+.15*menu;
        vec2 v=position.xy;
        v.x*=(-dir)*(.87+.123*cos(2.*phase+uv.x*3.)*uv.x*uv.x+.105*cos(heading));
        v.y+=v.x*attitude+.028*sin(phase-uv.x*7.)*uv.x;
        vec2 ndc=pos*2.-1.+2.*v*scale/vec2(w,h);
        gl_Position=vec4(ndc,.95,1.);
        st=uv;
        float angle=cos(seed.x*6.28+clock*1.35+ox*8.);
        float turn=.5+.5*cos(3.23*heading+offsets.y*1.4);
        shine=pow(max(0.,angle),7.)*turn*turn;
        float cover=1.-smoothstep(.258,.487,abs(pos.x-.5));
        cover*=smoothstep(.086,.35,pos.y)*(1.-smoothstep(.901,1.,pos.y));
        if(area==0.)cover*=1.-smoothstep(.53,.744,pos.x-.35*pos.y);
        alpha=(.24+seed.z*.41)*(.48+menu*.51)*cover;
        alpha*=area==4.?.49:1.;
      }
    `,fragmentShader:`
      varying vec2 st;
      varying float shine;varying float alpha;
      uniform vec3 water;uniform sampler2D tex;
      void main(){
        vec4 c=texture2D(tex,st);
        vec3 lit=mix(.39*water,c.rgb*vec3(.62,.91,1.12),.038+shine*.63);
        gl_FragColor=vec4(lit,alpha*c.a);
      }
    `})
  mat.forceSinglePass=true
  const school=new T.Mesh(geo,mat)
  school.frustumCulled=false;school.renderOrder=-70;scene.add(school)
  return mat.uniforms
}

export function plankton(scene){
  // Depth determines focus, sediment size, parallax and current drift. A
  // handful of much closer air pockets drift across the virtual lens.
  const total=2340,geom=new T.BufferGeometry()
  const positions=[],attr=[],random=rnd(18271)
  for(let i=0;i<total;i++){
    const z=random()**1.48
    positions.push(random(),random(),z)
    const type=i%53===0?1:i%151===0?2:0
    attr.push(random()**1.72,random()*TAU,type)
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geom.setAttribute('mote',new T.Float32BufferAttribute(attr,3))
  const m=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
    uniforms:{clock:{value:0},factor:{value:1},cam:{value:new T.Vector2()},strength:{value:1},
      hull:{value:new T.Vector4()},pursuit:{value:new T.Vector4()},
      current:{value:new T.Vector3()},optics:{value:null},area:{value:0},field:{value:new T.Vector2()}},
    vertexShader:`
      ${sunlightGLSL}
      uniform float clock,factor,strength;
      uniform vec2 cam,field;
      uniform vec3 current;
      uniform vec4 hull,pursuit;
      attribute vec3 mote;
      varying float fade;
      varying float bubble;
      varying vec3 tint;
      varying vec3 focus;
      vec2 displaced(vec2 pos,vec4 src,float z){
        if(src.z<=0.)return vec2(0.);
        vec2 r=(pos*field-src.xy)/src.z;
        float d2=dot(r,r);
        if(d2>5.2)return vec2(0.);
        float d=sqrt(d2+.003);
        float layer=smoothstep(.24,.91,z);
        float shift=1.-smoothstep(.0,2.28,d);
        float eddy=.42*sin(d*8.-mote.y);
        vec2 twist=vec2(-r.y,r.x)*eddy;
        return (r+twist)*layer*src.w*shift*shift*src.z/field;
      }
      void main(){
        bubble=mote.z;
        float z=position.z;
        float time=clock*(.038+.065*z);
        float lift=bubble>.5?.242+z*.49:.033+.012*sin(mote.y);
        float x=position.x+time*.03+sin(time*1.67+mote.y)*.022+cam.x*z;
        float y=position.y+time*lift+sin(time*1.45+mote.y)*.014+cam.y*z;
        if(bubble>.5){
          x+=.007*sin(clock*(2.37+z)+mote.y)+.003*sin(clock*3.53+mote.y*1.58);
          y+=.0021*sin(clock*3.2+mote.y);
        }
        float advect=1.-smoothstep(.0,93.,abs(fract(y)*field.y-current.x));
        x+=current.y*advect*(.5+.45*z)/field.x;
        vec2 pos=fract(vec2(x,y));
        pos+=displaced(pos,hull,z)+displaced(pos,pursuit,z);
        float size=mote.x*(1.17+z*z*3.83);
        float distanceFromLens=smoothstep(.66,1.,z);
        float blur=distanceFromLens*.92+(1.-smoothstep(.06,.36,z))*.58;
        float litX=area==1.?.193:area==2.?.138:area==0.?.681:area==3.?.573:.504;
        float beam=exp(-3.14*pow(abs((pos.x-litX)/(.243+1.-pos.y)),1.37));
        float ca=textureLod(optics,vec2(.86*pos.x,.32*pos.y+z*.43),1.69).r;
        float light=beam*(.14+1.32*ca)*sunlight();
        if(area==3.)light+=.11+.096*cos(mote.y*2.4);
        fade=(.106+.306*z)*(.61+.39*sin(time*12.+mote.y))*strength;
        fade*=.59+light+.194*(1.-sunlight());
        fade*=1.-distanceFromLens*.48;
        fade*=mix(1.,.09,smoothstep(.95,1.,pos.y));
        fade+=step(.5,bubble)*(.13+light*.158);
        tint=mix(vec3(.52,.792,.964),sunRGB(),.631*beam);
        if(area==4.&&pos.y<.51)tint=mix(tint,vec3(1.,.52,.17),smoothstep(.0,.57,.57-pos.y));
        focus=vec3(blur,.5+.5*sin(mote.y*3.04+1.17*clock),z);
        gl_Position=vec4(pos*2.-1.,.5,1.);
        float diameter=1.+size*(1.+2.15*distanceFromLens);
        if(bubble>.5)diameter=4.+size*1.65+6.7*z;
        if(bubble>1.5){diameter=13.+size*2.46+z*19.;fade*=.33;}
        gl_PointSize=clamp(diameter*factor,.94,64.);
      }
    `,fragmentShader:`
      varying float fade;varying float bubble;
      varying vec3 focus; varying vec3 tint;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float d=dot(q,q);
        float a=(1.-smoothstep(.012,1.,d))*(1.-focus.x*.53);
        vec3 c=tint;
        if(bubble>.5){
          q.y*=1.037+.164*focus.y;
          q.x+=q.y*.13*(focus.y-.5);
          float r=length(q);
          float blur=bubble>1.5?.085:.031+.061*focus.x;
          float Fresnel=1.-smoothstep(.014,.167+blur,abs(r-.808));
          float arc=smoothstep(-.12,.74,q.y-.39*q.x);
          float top=smoothstep(.11,.86,.46*q.x-q.y);
          float glint=1.-smoothstep(.025,.181+blur,length(q-vec2(-.28,-.523)));
          float core=(1.-smoothstep(.412,.884,r))*.115;
          a=Fresnel*(.197+arc*.741+top*.309)+core+glint*1.29;
          a+=.408*(1.-smoothstep(.008,.074+blur,abs(r-.626)))*arc;
          c=mix(c,vec3(.96,1.,1.),.38+glint*.61);
        }
        gl_FragColor=vec4(c,a*fade);
      }
    `})
  const cloud=new T.Points(geom,m)
  cloud.frustumCulled=false;cloud.renderOrder=60;scene.add(cloud)
  return {uniforms:m.uniforms,geom}
}

// A pool of translucent quads for wakes, bubbles, glints, refraction rings
// and impact flashes, sorted by spawn time in a single draw call.
const MAX=1000
export class Foam{
  constructor(scene){
    this.queue=[]
    const geo=new T.InstancedBufferGeometry()
    geo.copy(new T.PlaneGeometry(2,2));geo.instanceCount=0
    const at=n=>new T.InstancedBufferAttribute(new Float32Array(MAX*n),n).setUsage(T.DynamicDrawUsage)
    this.box=at(4);this.params=at(3);this.color=at(3)
    geo.setAttribute('rect',this.box);geo.setAttribute('params',this.params);geo.setAttribute('shade',this.color)
    const mat=new T.ShaderMaterial({transparent:true,side:T.BackSide,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{size:{value:new T.Vector2()}},vertexShader:`
      uniform vec2 size;
      attribute vec4 rect;
      attribute vec3 params;
      attribute vec3 shade;
      varying vec2 q;
      varying vec3 tint;
      varying vec2 fa;
      void main(){
        float a=params.x;
        vec2 b=position.xy*rect.zw;
        vec2 p=rect.xy+mat2(cos(a),sin(a),-sin(a),cos(a))*b;
        q=position.xy;tint=shade;fa=params.yz;
        gl_Position=vec4(p/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      }
    `,fragmentShader:`
      varying vec2 q;varying vec3 tint;varying vec2 fa;
      void main(){
        float r=length(q);
        float c=0.;
        if(fa.y<.5){c=pow(max(0.,1.-r),2.5);}
        else if(fa.y<1.5){
          c=(1.-smoothstep(.005,.21,abs(r-.82)))*(.54+.34*q.y);
          c+=1.-smoothstep(.016,.241,length(q-vec2(-.37,-.49)));
          c+=.15*(1.-smoothstep(.55,.8,r));
        }else if(fa.y<2.5){
          c=(1.-smoothstep(.0,.042,abs(r-.94)))*.78+.16*pow(min(1.,r),6.)*(1.-smoothstep(.9,.98,r));
        }else if(fa.y<3.5){
          c=pow(max(0.,1.-abs(q.x)),7.)*pow(max(0.,1.-abs(q.y)),2.)+pow(max(0.,1.-abs(q.y)),8.)*max(0.,1.-abs(q.x));
        }else{
            c=(1.-smoothstep(.14,1.,r))*(.65+.35*cos(q.x*3.));
          }
          
gl_FragColor=vec4(tint,c*fa.x);
      }
    `})
    this.mesh=new T.Mesh(geo,mat);this.mesh.frustumCulled=false;this.mesh.renderOrder=42
    scene.add(this.mesh)
  }
  add(x,y,vx,vy,r,duration,color,type=1,opts={}){
    if(this.queue.length<700)this.queue.push({x,y,vx,vy,r,duration,age:0,color,type,...opts})
  }
  burst(x,y,count,color,strength=1){
    for(let i=0;i<count;i++){
      const a=Math.random()*TAU, v=(76+205*Math.random())*strength
      const k=i%6
      this.add(x,y,Math.cos(a)*v,Math.sin(a)*v,(k===0?16:k<=3?5:9)*(.47+Math.random()),.36+Math.random()*.6,color,k===0?3:k<=3?1:4,{angle:a,stretch:k>3?.24:1})
    }
  }
  ring(x,y,r,color,duration=.52){
    this.add(x,y,0,0,r,duration,color,2,{gain:.66})
    this.add(x,y,0,0,r*1.07,duration*.65,color,0,{gain:.34})
  }
  reset(w,h,dt){
    this.c=0
    this.mesh.material.uniforms.size.value.set(w,h)
    for(const a of this.queue){
      a.age+=dt
      if(a.age>=a.duration)continue
      const progress=a.age/a.duration,remain=1-progress
      const fade=Math.exp(-dt*(a.type===4?6:3.7))
      a.x+=a.vx*dt;a.y+=(a.vy-(a.type===1?33:0))*dt
      a.vx*=fade;a.vy*=fade
      const size=a.type===2?a.r*(1-remain*remain*.8):a.r*Math.sqrt(remain)
      this.draw(a.x,a.y,size,size*(a.stretch??1),a.color,remain*(a.gain??.94),a.type,a.angle??0)
    }
    this.queue=this.queue.filter(a=>a.age<a.duration)
  }
  draw(x,y,rx,ry,color,alpha=.6,type=0,angle=0){
    if(this.c>=MAX||alpha<.002)return
    this.box.setXYZW(this.c,x,y,rx,ry)
    this.params.setXYZ(this.c,angle,alpha,type)
    this.color.setXYZ(this.c,...color)
    this.c++
  }
  finish(){
    this.mesh.geometry.instanceCount=this.c
    for(const a of [this.box,this.params,this.color])a.needsUpdate=true
  }
}
