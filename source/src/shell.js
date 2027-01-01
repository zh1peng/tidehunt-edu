import * as T from 'three'
import {clamp,damp} from './catalog.js'
import {lightGLSL} from './light.js'

// Each shell consists of two cupped valves hinged at the rear. Alternating
// radial ribs shape the scalloped lip as well as the ridges on the outside.
function valve(sign){
  // Sweep the radial surface around a rolled calcium rim into the much
  // smoother inner cup. The narrow band on the rim gets its own normals.
  const radiusSteps=25,ribs=142,lip=5,rows=radiusSteps*2+lip
  const positions=[],uv=[],faces=[],region=[]
  const stride=ribs+1
  for(let i=0;i<=rows;i++){
    const v=clamp((i-radiusSteps)/lip)
    const s=Math.min(i,rows-i,radiusSteps)/radiusSteps
    const turn=Math.PI*v,forward=Math.sin(turn)
    for(let j=0;j<=ribs;j++){
      const u=j/ribs,a=(u-.5)*Math.PI
      const stripe=Math.cos(29*a+.29*Math.sin(a*7)+.034*Math.sin(14*s+6*a))
      const rough=Math.sin(a*31.17+s*14)*.0017+.0016*Math.cos(a*73.8)+.0012*Math.sin(198*s+37*a)
      const fan=.529+Math.cos(a)*.446
      const r=fan*(1+.017*stripe*s*s+.008*Math.sin(5*a)+rough)+forward*.0155
      const sine=Math.max(0,Math.sin(Math.PI*s))
      const depth=.22*sine**.77*Math.max(0,Math.cos(a))**.49
      const ridge=(stripe*(.021-.007*v)+.003*Math.sin(a*58))*s**.71
      const hinge=Math.min(1,s*13)*Math.min(1,Math.max(0,Math.cos(a))*9)
      const x=.702*r*s*Math.sin(a)
      const z=.83*r*s*Math.cos(a)
      const wall=.0138*(.89+.165*Math.sin(7*a+4.3*s)+.09*stripe)
      const y=sign*(depth+hinge*wall*(.93+Math.cos(turn)))+hinge*(ridge+rough*.45)
      positions.push(x,y,z)
      uv.push(u,s)
      region.push(v,sign,forward)
      if(i<rows&&j<ribs){
        const w=i*stride+j
        if(sign>0)faces.push(w,w+stride,w+1,w+1,w+stride,w+stride+1)
        else faces.push(w,w+1,w+stride,w+1,w+stride+1,w+stride)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('layer',new T.Float32BufferAttribute(region,3))
  g.setIndex(faces)
  g.computeVertexNormals()
  return g
}
const vertexShader=`
  varying vec3 pShell;
  attribute vec3 layer;
  varying vec3 stratum;
  varying vec3 vN;
  varying vec3 vView;
  varying vec2 st;
  void main(){
    st=uv;
    stratum=layer;
    pShell=(modelMatrix*vec4(position,1.)).xyz;
    vN=normalize(normalMatrix*normal);
    vec4 viewPosition=modelViewMatrix*vec4(position,1.);
    vView=-viewPosition.xyz;
    gl_Position=projectionMatrix*viewPosition;
  }`

const shellFragment=`
  ${lightGLSL}
  varying vec3 stratum;
  varying vec3 vN;
  varying vec3 pShell;
  varying vec3 vView;
  varying vec2 st;
  uniform sampler2D reef,shell;
  uniform float rare,lit,clock;
  void main(){
    vec3 view=normalize(vView);
    float x=(st.x-.5)*3.1415927;
    float d=st.y;
    float inner=stratum.x;
    float rim=stratum.z;
    float wing=stratum.y;
    float ribs=29.*x+.29*sin(7.*x)+.047*sin(8.*d+x*3.);
    float ridge=.5+.5*cos(ribs);
    float vein=sin(x*12.+.94*sin(6.*d))*sin(ribs*.39);
    float r=d+.008*vein+.003*sin(31.*d+7.*x);
    // Albedo detail comes from the calcite and mother-of-pearl patches on
    // the same shell atlas. Only centre patches are sampled, away from alpha.
    vec2 calcite=vec2(.353+.223*(.5+.5*sin(5.1*x+1.2*r)),.842+.047*sin(r*7.2+2.*x));
    vec2 satin=vec2(.231+.081*sin(x*3.76+.78*r),.287+.052*cos(4.71*r+x));
    vec3 rock=texture2D(shell,calcite).rgb;
    vec3 petal=texture2D(shell,satin).rgb;
    vec3 surface=mix(rock,petal,inner);
    vec2 speckleUV=vec2(.42+.133*sin(x*8.17+1.48*r),.839+.055*cos(r*18.348+x*1.8));
    vec3 grit=texture2D(shell,speckleUV).rgb;
    float fleck=1.-smoothstep(.47,.774,dot(grit,vec3(.28,.48,.24)));
    float line=1.-smoothstep(.107,.677,fwidth(r)*11.);
    float tiny=sin(r*480.+.34*vein)+.36*cos(817.*r+.23*cos(x*45.));
    float rings=sin(r*61.)*.041+cos(r*208.)*.029+tiny*.025*line;
    float hair=dot(surface,vec3(.21,.715,.075))+.4*rings;
    vec3 n=normalize(vN-vec3(dFdx(hair),dFdy(hair),0.)*(1.04-.44*inner));
    vec3 L=sunDirection();
    float lambert=clamp(dot(n,L)*.534+.534,0.,1.);
    float back=max(0.,dot(-n,L));
    float facing=max(0.,dot(view,n));
    float edge=smoothstep(.77,.99,d);
    float fres=pow(1.-facing,3.);
    vec3 R=reflect(-view,n);
    float glint=pow(max(0.,dot(R,L)),62.);
    float stripe=.5+.5*sin(6.*x+.87*sin(x*13.)+.51*vein);
    vec3 env=texture2D(reef,.5+.38*R.xy,1.89).rgb;
    float beam=sunFlux(projector(pShell));
    vec3 ecru=mix(vec3(.337,.192,.152),vec3(.916,.822,.728),.14+.48*ridge+.177*stripe);
    ecru=mix(ecru,rock,.41)+rings+ridge*.059;
    ecru=mix(ecru,rock*vec3(.79,.57,.395),.32*edge);
    // Film interference drifts with the micro-normal. Higher bands collapse
    // at grazing angles to avoid noisy shimmer across the tiny in-game shells.
    float band=facing*8.39+2.37*ridge+1.43*stripe+r*6.8+.83*vein+hair*7.5;
    vec3 film=.5+.5*cos(vec3(0.,2.25,4.39)+band);
    vec3 nacre=petal*vec3(.78,.751,.702)+vec3(.145,.102,.092);
    nacre+=film*vec3(.127,.183,.184)*(.48+.48*ridge+.27*fres);
    nacre+=vec3(.082,.088,.083)*ridge+rings*.54;
    nacre=mix(nacre,vec3(.812,.752,.736),.125*rare);
    float glimmer=pow(.5+.5*cos(band*.74),7.);
    nacre+=film*glimmer*.174;
    vec3 c=mix(ecru,nacre,inner);
    c*=1.-(.32-.284*inner)*fleck;
    c+=mix(grit-.75,vec3(.0),inner)*.14;
    c*=vec3(.286,.321,.376)+vec3(.667,.626,.54)*lambert;
    c+=vec3(.396,.205,.115)*back*(.45+.45*edge);
    c+=sunRGB()*beam*(.177+.191*c)*lambert;
    c+=env*(.071+fres*.54)+glint*mix(.23,.66,inner);
    c+=mix(vec3(.98,.791,.601),vec3(.836,.799,.973),inner)*rim*(.205+.171*ridge);
    c+=vec3(.132,.166,.201)*fres;
    // A contact shadow inside the bottom valve anchors the loose pearl.
    vec2 q=(st-vec2(.5,.595))*vec2(4.77,2.86);
    float contactOcclusion=exp(-dot(q,q)*2.13)*inner*(1.-step(0.,wing));
    c*=1.-lit*contactOcclusion*.738;
    c*=.53+.47*smoothstep(.01,.38,d);
    c*=1.-inner*.187*(1.-edge);
    c*=1.-inner*max(.0,wing)*.153*exp(-dot(q,q)*1.64);
    c+=mix(vec3(.32,.116,.079),vec3(.147,.082,.238),rare)*inner*lit*(1.-d)*.28;
    c=mix(c,vec3(.012,.095,.168),.052+.517*(1.-lit));
    gl_FragColor=vec4(softRoll(max(c,0.)),1.);
  }`

const pearlFragment=`
  ${lightGLSL}
  varying vec3 pShell;
  varying vec3 vN;
  varying vec3 vView;
  varying vec2 st;
  uniform sampler2D reef,shell;
  uniform float rare,lit,clock,lessonBead;
  void main(){
    vec3 n=normalize(vN),v=normalize(vView);
    vec2 p=vec2(.508,.348)+n.xy*vec2(.153,.159);
    vec3 glaze=texture2D(shell,p).rgb;
    float relief=dot(glaze,vec3(.302,.593,.105));
    n=normalize(n-vec3(dFdx(relief),dFdy(relief),0.)*.318);
    vec3 R=reflect(-v,n);
    vec2 uv=vec2(atan(R.x,R.z)*.159155+.5,.5+asin(clamp(R.y,-1.,1.))*.31831);
    vec3 scene=texture2D(reef,uv,1.).rgb;
    float fresnel=1.-max(0.,dot(n,v));
    float f=.56+.32*n.y+.11*pow(fresnel,1.5);
    float band=dot(n,vec3(.46,.68,.63));
    vec3 sheet=.5+.5*cos(vec3(0.,2.4,4.8)+band*4.+fresnel*6.2+clock*.42);
    vec3 ivory=mix(vec3(.55,.423,.448),vec3(.886,.855,.824),f)+.126*sheet;
    vec3 black=vec3(.016,.011,.053)+sheet*vec3(.146,.094,.234);
    black+=vec3(.047,.16,.189)*pow(1.-abs(band),5.);
    vec3 c=mix(ivory,black,rare);
    c*=.497+.492*f;
    c=mix(c,glaze*(.65+.41*f),.277*(1.-rare));
    c+=scene*(.173+.124*rare);
    float mantle=clamp(.64-.376*R.y,0.,1.);
    vec2 u=vec2(.46+.36*R.x,.813-mantle*.638);
    vec3 reflection=texture2D(shell,u,1.3).rgb;
    c+=reflection*vec3(.14,.086,.105)*smoothstep(.25,.98,mantle);
    float beam=sunFlux(projector(pShell));
    c+=sunRGB()*beam*max(.0,dot(n,sunDirection()))*.194;
    float group=sin(17.*n.y+14.*n.x+1.81*sin(17.*n.x))*cos(22.*n.x);
    c+=sheet*(glaze-.62)*.37*rare+vec3(.025)*group;
    c+=max(0.,-n.y)*vec3(.18,.122,.077);
    vec3 light=normalize(vec3(-.45+.09*sin(clock),.68,.71));
    float spot=max(0.,dot(n,light));
    float spec=.94*pow(spot,93.)+.12*pow(spot,8.);
    c+=vec3(.96,1.,1.)*spec;
    c+=mix(vec3(.98,.9,.84),vec3(.48,.95,1.),rare)*(.25+.42*rare)*pow(fresnel,2.);
    if(lessonBead>.5){
      c*=vec3(1.20,.933,.50);
      c+=vec3(.192,.129,.018)*f+spec*.37;
      c*=.63+.37*smoothstep(-.925,-.14,n.y);
    }
    c*=.68+.32*smoothstep(-.97,-.37,n.y);
    gl_FragColor=vec4(softRoll(max(c,0.)),1.);
  }`

function material(uni,frag,side){
  const m=new T.ShaderMaterial({uniforms:uni,vertexShader,fragmentShader:frag,side,
    depthTest:true,depthWrite:true,transparent:true})
  m.forceSinglePass=true
  return m
}

export class Shells{
  constructor(scene,maps,optics){
    this.optics=optics
    this.scene=scene
    this.maps=maps
    this.valves=[valve(1),valve(-1)]
    this.bead=new T.SphereGeometry(1,64,44)
    this.pool=[]
  }
  create(){
    const group=new T.Group()
    const uniforms={lessonBead:{value:0},shell:{value:this.maps.get('shell')},optics:{value:this.optics},area:{value:2},rare:{value:0},clock:{value:0},lit:{value:1},reef:{value:this.maps.get('wreck')}}
    const paint=material(uniforms,shellFragment,T.FrontSide)
    const top=new T.Mesh(this.valves[0],paint),base=new T.Mesh(this.valves[1],paint)
    const pearl=new T.Mesh(this.bead,material(uniforms,pearlFragment,T.FrontSide))
    group.add(top,base,pearl)
    top.renderOrder=base.renderOrder=pearl.renderOrder=1
    this.scene.add(group)
    return {top,base,group,pearl,beads:[pearl],uniforms,lid:0,energy:0}
  }
  begin(){this.count=0}
  show(a,world,t,dt,d,bits,wakes){
    const i=this.count++,r=this.pool[i]??=this.create()
    const {group,top,base,pearl,uniforms}=r
    const rare=!!a.rare,active=!!a.available
    const key=world.seed+'-'+a.id
    const preview=!a.cool&&!a.spent&&a.tick>3.8&&a.tick<4.15&&(world.endless||world.special<3||rare)
    const gap=active?1:preview?clamp((4.15-a.tick)/.35):0
    const different=r.key!==key
    r.key=key
    r.lid=different?gap:damp(r.lid,gap,gap>r.lid?20:11,dt)
    r.energy=different?Number(active):damp(r.energy,Number(active),8,dt)
    const z=-113,k=1-z/d,size=a.size||96,fac=size/96
    group.position.set((a.x-world.width/2)*k,(world.height/2-a.y-2)*k,z)
    group.scale.setScalar(size*k)
    group.visible=true
    group.rotation.set(.088+(a.lean||0),-.315+.098*i+(a.orbit||0)+(a.size?.135*Math.sin(.672*t):0),.037*Math.cos(i*2.14))
    top.rotation.x=.186-r.lid*1.2+(a.size?.24*Math.pow((1+Math.cos(t*1.352))*.5,11):0)
    base.rotation.x=.186
    top.position.z=base.position.z=-.392
    pearl.visible=active||preview
    pearl.position.set(0,-.115+.045*r.lid+.006*Math.sin(t*2.52+i),.096)
    pearl.scale.setScalar((rare?.185:.144)*clamp(r.lid*1.54))
    // A filled classroom shell shows exactly the delivered count. No
    // decorative centre pearl or extra halo to mistake for one more.
    const delivered=a.delivered
    uniforms.lessonBead.value=delivered==null?0:1
    if(delivered!=null){
      group.rotation.y=-.046+.028*Math.sin(.58*t+i)
      top.rotation.x=a.shelf?-.166-r.lid*.678:.186-r.lid*1.18
      const radius=delivered===4?.088:delivered===3?.103:.119
      while(r.beads.length<delivered){
        const b=new T.Mesh(this.bead,pearl.material)
        b.renderOrder=pearl.renderOrder
        group.add(b);r.beads.push(b)
      }
      for(let j=0;j<delivered;j++){
        const b=r.beads[j],dx=(j-(delivered-1)*.5)*radius*2.30
        b.visible=true
        b.position.set(dx,-.066+.32*dx*dx+.005*Math.sin(2*t+i+j),.136-dx*dx*.53)
        b.scale.setScalar(radius*clamp(r.lid*1.63))
      }
      if(!delivered)pearl.visible=false
    }
    for(let j=Math.max(1,delivered||1);j<r.beads.length;j++)r.beads[j].visible=false
    uniforms.rare.value=rare?1:0
    uniforms.lit.value=.12+.88*r.energy
    uniforms.clock.value=t
    if(active){
      const glow=rare?[.56,.37,1]:[1,.69,.285]
      const x=a.x-3*fac,y=a.y+8*fac
      if(delivered!=null)return
      wakes.draw(x,y,81*fac,64*fac,glow,rare?.65:.36)
      bits.draw(x-6*fac,y-9*fac,12*fac,14*fac,[.93,1,.94],.35+.22*Math.sin(t*3.4+i),3,t*.36)
      if(rare){
        for(let q=0;q<11;q++){
          const phase=(t*.27+q*.778)%1
          bits.draw(x+Math.sin(q*5.73+t)*32*phase*fac,y-phase*83*fac,3.6*Math.sqrt(fac),5.5*Math.sqrt(fac),[.8,.73,1.],.82*(1-phase),3,t+q)
        }
      }
    }
  }
  end(){
    for(let i=this.count;i<this.pool.length;i++){
      this.pool[i].group.visible=false
      this.pool[i].key=null
    }
  }
}

