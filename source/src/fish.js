import * as T from 'three'
import {clamp,mix} from './catalog.js'
import {turnPhase} from './steering.js'
import {lightGLSL,waterColumnGLSL} from './light.js'
import {appendAnatomy} from './anatomy.js'
import {contours} from './contours.js'
import {outlines,wingShadow} from './fins.js'
import {tissueGLSL} from './integument.js'
import {appearance} from './individual.js'

// Stations measured on the lateral skin atlases. Cross sections describe the
// muscular trunk, not the fin outline. The two sides meet along the median plane.
// Each row gives dorsal and ventral limits at 5% steps of the spine.
const profiles={
  fusilier:[.13,[53,40,33,28,23,20,18,17,17,18,20,22,24,28,34,39,41],[55,64,70,75,78,81,83,84,84,83,81,78,73,68,61,56,55]],
  emperor:[.148,[48,46,34,24,16,11,8,6,5,5,7,9,13,18,23,30,39,44],[53,65,73,79,83,85,86,86,86,85,85,82,80,78,72,66,61,56]],
  parrot:[.217,[52,35,18,13,13,17,16,15,14,14,15,17,21,25,29,32,34,36],[57,72,75,78,81,83,84,85,86,85,83,79,75,70,66,63,59,58]],
  lion:[.15,[60,52,47,41,37,35,33,33,34,34,36,39,42,46,49,51,53],[62,68,70,71,72,72,72,72,71,70,69,67,65,63,62,61,61]],
  hatchet:[.111,[55,43,38,34,30,26,23,19,16,18,23,29,35,39,42,47,49],[57,67,74,80,85,90,94,95,95,95,93,87,80,72,66,60,59]],
  angler:[.262,[72,52,38,31,27,24,21,21,20,20,21,23,27,32,38,44,46],[76,83,90,94,95,97,99,98,99,96,94,90,84,79,72,68,64]],
  viper:[.125,[82,31,30,30,30,29,29,29,29,29,30,31,36,37,39,41,45,46],[86,94,85,83,81,80,79,78,77,77,76,75,73,71,69,68,66,65]],
  mackerel:[.169,[59,43,37,32,29,26,24,23,23,23,24,25,27,29,33,39,45,47],[61,68,73,76,78,80,82,82,82,82,80,79,77,74,71,65,59,57]],
  sunfin:[.162,[53,42,35,29,24,22,20,19,19,21,24,28,32,37,41,42,43,44],[59,66,70,74,76,77,77,77,77,77,75,73,69,64,59,58,57,56]],
  sprat:[.119,[57,44,38,34,32,30,29,29,29,30,31,34,35,37,39,42,44,45],[62,71,76,79,80,81,82,83,82,81,80,79,77,74,71,68,66,65]],
  butterfly:[.125,[62,55,45,33,25,20,15,12,10,9,9,10,12,15,23,31,40,44],[64,67,71,75,80,83,86,88,89,89,89,88,86,83,78,72,65,62]],
  tang:[.132,[61,47,30,22,17,13,11,10,9,10,12,15,20,26,33,41,45],[63,70,78,84,88,91,92,92,92,91,89,84,78,74,67,62,59]],
  anthias:[.137,[51,36,29,23,20,18,17,17,18,20,23,26,30,34,38,39],[54,61,66,70,72,72,72,71,69,67,64,61,58,56,55,55]],
  cuda:[.111,[65,41,37,33,28,24,22,21,20,20,21,22,24,26,29,32,36,38],[68,72,73,73,75,75,76,76,77,77,76,75,73,70,67,64,61,60]],
  tuna:[.205,[60,45,39,34,29,26,24,22,20,19,20,22,27,32,38,43,46,50],[62,69,74,78,81,82,84,84,84,83,82,79,75,71,66,62,60,56]],
  shark:[.195,[37,35,32,30,28,26,24,23,22,22,23,26,29,32,36,39,42,43],[39,51,71,72,71,71,71,72,72,71,70,69,66,63,60,57,54,53]],
  grouper:[.225,[57,34,29,25,21,17,15,14,14,15,17,20,23,28,34,37,39],[63,69,72,74,75,77,79,80,80,80,79,78,75,70,64,60,58]],
  lantern:[.098,[49,46,45,43,40,37,34,33,31,30,29,30,31,34,37,41,45,47],[50,50,53,58,66,71,74,76,77,77,77,76,74,70,68,66,63,61]],
  marlin:[.133,[56,56,56,56,55,51,46,43,41,41,42,44,47,50,53,55,58,59],[57,57,57,63,66,70,72,73,74,74,74,73,72,71,70,69,67,66]],
  clown:[.169,[54,36,31,26,22,19,17,16,16,17,20,24,28,33,38,42,43],[57,68,74,77,79,81,81,81,80,78,76,74,71,67,63,61,60]],
  mahi:[.162,[61,34,27,23,20,19,20,22,24,26,28,30,33,36,40,43,45],[63,72,76,77,78,78,77,76,75,74,72,69,65,61,57,54,53]]
}
function spline(arr,u){
  const pos=u*20,i=Math.floor(pos),t=pos-i
  const at=x=>arr[clamp(x,0,arr.length-1)]*.01
  const a=at(i-1),b=at(i),c=at(i+1),d=at(i+2)
  return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
function loft(key,aspect,detail){
  const [depth,hi,lo]=profiles[key]
  const player=key==='sunfin'
  const count=detail?(player?172:128):42, sides=detail?48:12, frill=detail?12:4
  const verts=[],uv=[],indices=[],attr=[],parts=[]
  const stride=sides+frill*2+1
  const silhouette=contours[key]
  const finPath=detail&&!player&&key!=='anthias'?outlines[key]:null
  const muzzle=({sunfin:.004,shark:.006,grouper:.006,angler:0,lion:.015,
    viper:.009,marlin:.05,lantern:.013,parrot:.009,hatchet:.01})[key]??.011
  function section(u){
    const position=Math.max(muzzle,u)*(silhouette.length/2-1),i=2*Math.floor(position),s=position-i*.5
    const limit=suffix=>mix(silhouette[i+suffix],silhouette[i+2+suffix]??silhouette[i+suffix],s)*.001
    const a=limit(0),b=limit(1),margin=Math.min((b-a)*.075,detail?.006:.015)
    const onSnout=muzzle>0&&u<(player||key==='shark'||key==='grouper'?.137:key==='lion'?.039:key==='marlin'?.104:.066)
    const head=key==='shark'&&u<.416
    const roof=a+.0015+(1-clamp(u/.084))*.0013
    const floor=.392+.324*Math.sqrt(1-(1-clamp(u/.106))**3)
    const sail=key==='shark'&&u>.388&&u<.698
    const sailBridge=clamp((u-.388)/.035)*clamp((.698-u)/.048)
    const dorsalBase=mix(roof,Math.max(roof,spline(hi,u)-.004),sailBridge)
    let top=sail?dorsalBase:head?roof:player&&u<.021?.467:onSnout?a+margin:clamp(spline(hi,u),a+margin,b-margin)
    let bottom=head?(u<.126?floor:Math.min(.71,b-.0011)):onSnout?b-margin:clamp(spline(lo,u),top+.0002,b-margin)
    if(key==='lion'&&u<.14){
      top=.592-.2*clamp((u-.025)/.115)
      bottom=.612+.09*clamp((u-.019)/.044)
    }
    const center=(top+bottom)*.5
    if(muzzle>0&&!player&&key!=='shark'&&u<muzzle*1.25){
      const reach=clamp(u/(muzzle*1.25))
      const cap=.27+.73*Math.sqrt(reach*(2-reach))
      top=mix(center,top,cap)
      bottom=mix(center,bottom,cap)
    }
    const t=clamp(u/((hi.length-1)*.05))
    const taper=clamp((hi.length*.05-u)*15)
    const thick=depth*.5*Math.pow(Math.max(.0001,Math.sin(Math.PI*Math.pow(t,.73))),.64)*taper
    const nose=key==='shark'?1+.027*(1-clamp((u-.138)/.183)):1
    const radius=u===0?0:Math.min(thick*nose,(bottom-top)*aspect*.59)
    return {top,bottom,center,radius,dorsal:sail?a:top}
  }
  function feature(u,v,z){
    if(!player)return [z,0,0]
    const eye=Math.exp(-(((u-.132)/.026)**2+((v-.397)/.057)**2)*1.3)
    const gill=Math.exp(-(((u-.225)/.059)**2+((v-.493)/.15)**2)*1.4)
    const wx=(u-.375)/.09,wy=(v-.58)/.125
    const wing=clamp(1-(wx*wx+wy*wy))*clamp((u-.26)*6)
    return [z+clamp(z/.024)*(.0071*eye+.009*gill+wing*(detail?.004:.012)),wing,eye]
  }
  function surface(u,v){
    const {top,bottom,center,radius}=section(u)
    const t=(v-center)/((bottom-top)*.5)
    return feature(u,v,Math.sqrt(Math.max(0,1-t*t))*radius)[0]+.0003
  }
  for(const dir of [1,-1]){
    const base=verts.length/3
    for(let i=0;i<=count;i++){
      const fraction=i/count,u=detail?fraction*(.411+fraction*.589):fraction
      const {top,bottom,center,radius,dorsal}=section(u)
      // Unfold the last few rings into one swept blade. Pinching the two
      // sides to zero depth at a constant v creates a horizontal highlight
      // through both lobes. Preserve the raised keel at the peduncle.
      const a=clamp((u-.789)/.071)
      const blade=a*a*(3-2*a)
      const keel=mix(spline(hi,.813),spline(lo,.813),.5)
      const root=key==='shark'?.019*Math.sin(Math.PI*clamp((u-.416)/.155)):0
      for(let j=-frill;j<=sides+frill;j++){
        const segment=clamp(j/sides)
        const angle=(segment-.5)*Math.PI
        let v=center+(bottom-top)*.5*Math.sin(angle)
        const foilRoot=root>.000021&&dorsal<top-.006
        if(j<0)v=mix(top,foilRoot?dorsal+.0045:0,-j/frill)
        if(j>sides)v=mix(bottom,1,(j-sides)/frill)
        if(blade>0)v=mix(v,(j+frill)/(sides+2*frill),blade)
        const fin=mix(clamp(Math.max(-j,j-sides)/frill),Math.min(1,Math.abs(v-keel)*1.94),blade)
        const [z,wing,eye]=feature(u,v,Math.max(0,Math.cos(angle))*radius)
        let shape=z
        if(blade>0){
          const h=(v-keel)/.057
          const body=(u-.824)/.064
          const ridge=depth*.071*Math.exp(-h*h-body*body)
          const sail=(.0013+.0014*clamp((.96-u)/.105))*Math.sin(Math.PI*v)
          shape=mix(z,ridge+sail,blade)
        }
        if(foilRoot&&v<top+.133){
          const tip=clamp((v-dorsal-.0045)/(top-dorsal-.0045))
          const foot=Math.exp(-Math.max(0,v-top)*31)
          const foil=root*Math.pow(tip,.67)*foot
          shape=Math.hypot(z,foil)
        }
        verts.push(u-.5,(.5-v)*aspect,(shape+(foilRoot&&j<0?0:.00026*fin))*dir)
        uv.push(Math.max(u,muzzle),1-v)
        // Pectoral root and fan lie on a different part of the body for
        // deep-bodied anglers than they do for slender reef fish.
        const px=key==='angler'?.518:key==='tang'?.4:key==='grouper'?.295:.35
        const rel=(v-top)/Math.max(.001,bottom-top)
        const pad=clamp(1-((u-px)/.113)**2-((rel-.61)/.243)**2)
        attr.push(fin,player?wing:key==='shark'||key==='anthias'&&detail||finPath?0:pad*pad,dir,eye)
        if(finPath)parts.push(0,...wingShadow(finPath,u,v))
        else parts.push(0,0,0,0)
        const snoutEdge=key==='shark'?(j<0&&u<.395)||(j>=sides&&u<.249):u<(player||key==='grouper'?.129:muzzle*1.1)&&(j<0||j>=sides)
        const replacedPectoral=detail&&key==='shark'&&u>.248&&u<.627&&j>=sides
        if(!snoutEdge&&!replacedPectoral&&i<count&&j<sides+frill){
          const a=base+i*stride+j+frill,b=a+stride
          if(dir===1)indices.push(a,a+1,b,b,a+1,b+1)
          else indices.push(a,b,a+1,b,b+1,a+1)
        }
      }
    }
  }
  if(detail)appendAnatomy(key,aspect,{verts,uv,indices,attr,parts},surface)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('anatomy',new T.Float32BufferAttribute(attr,4))
  g.setAttribute('feature',new T.Float32BufferAttribute(parts,4))
  g.setIndex(indices)
  g.computeVertexNormals()
  // The two lateral UV islands meet on the same physical ridge. A median
  // vertex must see the same reflected rays from either index buffer.
  if(detail){
    const N=g.getAttribute('normal'),b=(count+1)*stride
    for(let i=0;i<=count;i++)for(const j of [0,sides]){
      const k=i*stride+j+frill
      if(Math.abs(verts[3*k+2])>.0005)continue
      const x=N.getX(k)+N.getX(k+b)
      const y=N.getY(k)+N.getY(k+b)
      const m=Math.hypot(x,y)
      if(m>.0001){
        N.setXYZ(k,x/m,y/m,0)
        N.setXYZ(k+b,x/m,y/m,0)
      }
    }
  }
  g.computeBoundingSphere()
  g.boundingSphere.radius+=.26
  return g
}
const vertexShader=`
attribute vec4 anatomy;
attribute vec4 feature;
uniform vec4 swim;
uniform float hero;
uniform float breath;
uniform vec4 nature;
uniform float shark;
varying vec2 st;
varying vec3 norm;
varying vec3 world;
varying float fin;
varying vec2 pectoral;
varying float lens;
varying vec4 part;
varying vec4 snout;
void main(){
  float u=uv.x;
  float phase=swim.x;
  float motion=swim.y;
  float strike=swim.z;
  float front=abs(normalize(modelMatrix[0].xyz).z);
  strike*=1.-.61*smoothstep(.69,1.,front);
  vec3 v=position;
  // A travelling wave accelerates from the peduncle through the caudal fin.
  float amp=(.018+u*u*u*.122)*motion;
  float theta=phase-6.9*u;
  float offset=sin(theta)*amp;
  v.z+=offset+pow(u,4.)*sin(theta+.6)*swim.w;
  v.x-=u*u*u*motion*(.031+.021*cos(theta*2.));
  v.y+=.0049*sin(phase*.53+u*5.)*u;
  float feather=anatomy.x;
  v.z+=feather*.013*sin(phase*.89-u*11.-feather*2.);
  // A folded ray fan twists progressively away from the dorsal/ventral
  // midline during a bank. Its tissue lags the trunk at the distal edge.
  if(feather>.0){
    float origin=smoothstep(.174,.291,u)*(1.-smoothstep(.669,.81,u));
    float high=step(.5,uv.y);
    float bend=feather*(.52+.48*feather)*origin;
    float strength=(.34+.66*front)*(.65+.35*motion);
    float lateral=sin(.816*phase-6.3*u+high*2.73+feather*.91);
    v.z+=bend*strength*(.028+.081*lateral)*(.52+.48*hero);
    v.y-=bend*(.011+.017*front)*abs(lateral)*(2.*high-1.);
  }
  part=feature;
  float base=.319+.149*sin(phase*.79-.414+anatomy.z*.21)+2.12*swim.w+.054*strike;
  float elevation=sin(phase*.79-1.524);
  pectoral=vec2(base,elevation);
  if(hero<.5&&anatomy.y>.001){
    float fold=anatomy.y*nature.z;
    v.z+=anatomy.z*(.0134*anatomy.y+.0088*fold);
    v.y+=fold*.0047;
  }
  snout=vec4(position.z,normalize(modelMatrix[2].xyz).z,front,anatomy.z);
  vec3 n=normal;
  if(feature.x>3.12&&feature.x<3.5){
    float span=feature.y;
    float side=anatomy.z;
    float flex=sin(phase*.46+side*1.78-span*.77);
    float bend=span*(.64+.36*span);
    float plane=.031*flex+.013*strike;
    plane+=(feature.z-.5)*.052*(.41+.59*front)*sqrt(max(0.,1.-span));
    float trim=-.017*side+.013*sin(phase*.43);
    v.y+=bend*(plane+trim*.61);
    v.z+=side*bend*(.014*flex+.023);
    v.x+=bend*(.015*sin(.51*phase+.74*side)+.039*side);
    n.z-=side*plane*n.y*3.4;
  }else if(feature.x>2.5&&feature.x<3.5){
    float root=feature.y;
    float tip=smoothstep(0.,1.,root);
    float fan=sin(phase*.79-root*.55+anatomy.z*.21);
    float open=.319+.149*fan+2.12*swim.w+.054*strike;
    float lift=sin(phase*.79-1.14-root*.5);
    float ray=(feature.z-.48)*.74;
    float extension=feature.x>3.04?.751:1.;
    v.z+=anatomy.z*(.003+root*.127*sin(open)+ray*tip*.009*sin(phase))*extension;
    v.x-=root*.119*(1.-cos(open))*extension;
    v.y+=tip*(.008*lift-.0029*cos(phase*1.2+ray));
    n.x-=n.z*anatomy.z*open;
  }
  // Teeth are attached to their respective jaw, including the tips that
  // cross the mouth midline. The throat stretches between the two hinges.
  float vertical=1.-uv.y;
  float split=mix(.517+.036*smoothstep(.014,.053,u),.592,shark);
  float width=feature.x>.5&&feature.x<1.5?.055:.004+.03*smoothstep(.052,.111,u);
  float lower=smoothstep(split-width,split+width,vertical);
  if(feature.x>3.5)lower=feature.w<0.?1.:0.;
  if(shark>.5&&u<.089&&vertical<.635&&feature.x<.5)lower=0.;
  if(feature.x>.5&&feature.x<1.5&&(hero>.5||shark>.5)){
    lower=smoothstep(-.21,.21,-cos(feature.y*6.283185));
  }
  float hinge=1.-smoothstep(mix(.017,.066,shark),mix(.136,.195,shark),u);
  if(feature.x>4.5)hinge=1.-smoothstep(.702,1.,abs(feature.y*2.-1.));
  if(feature.x>5.5)hinge=(1.-feature.z)*(1.-smoothstep(.702,1.,abs(sin(feature.y*6.283185))));
  if(feature.x>3.5&&feature.x<4.5){
    hinge=1.-smoothstep(.702,1.,feature.z);
    float reveal=smoothstep(.42,.92,front);
    v.y+=feature.w*feature.y*.024*(1.-reveal);
  }
  if(feature.x>.5&&feature.x<1.5&&(hero>.5||shark>.5)){
    float nearCorner=abs(sin(feature.y*6.283185));
    hinge=feature.z*(1.-smoothstep(.702,1.,nearCorner));
    if(hero>.5){
      // Recess the floor behind the lip. The paired folds follow the jaw
      // as the small rounded tongue appears below the throat in profile.
      float lowerArc=smoothstep(.2,.7,-cos(feature.y*6.283185));
      float inset=smoothstep(.21,.86,feature.z);
      float dome=exp(-pow(abs(u-.054)*53.,2.)-6.7*nearCorner*nearCorner);
      v.y-=lowerArc*inset*(.0093-.0058*dome)*(.68+.32*max(0.,strike));
    }
  }
  float jaw=hinge*lower;
  float lip=hinge*(1.-lower);
  v.y+=(-.056*jaw+.013*lip)*strike*(1.-.37*shark);
  if(strike<0.&&hero>.5){
    v.x-=(-.17*lip+.81*jaw)*.032*strike;
  }else v.x-=(lip+.25*jaw)*.019*strike*(1.-.54*shark);
  if(hero>.5&&feature.x<.5&&u<.021){
    // Round off the median seam of the lower lip. Only a few stations on
    // either side receive this bevel, leaving the jaw's hinge undisturbed.
    float edge=1.-smoothstep(.004,.021,u);
    float dz=clamp((vertical-.585)/.023,-1.,1.);
    v.x+=jaw*edge*(.0017+.0082*dz*dz);
  }
  if(shark>.5&&feature.x<.5&&u<.094){
    float station=position.x+.5;
    float bevel=1.-smoothstep(.0,.026,station);
    float curvature=clamp((vertical-.404)*30.,-1.,1.);
    v.x+=bevel*(.0062+.0061*curvature*curvature);
    v.y-=bevel*.0067;
    float under=smoothstep(.398,.519,vertical)*(1.-smoothstep(.542,.611,vertical));
    float round=1.-smoothstep(.006,.089,u);
    float nostril=smoothstep(.395,.536,vertical)*(1.-smoothstep(.54,.61,vertical));
    float crease=smoothstep(.01,.046,abs(position.z))*(1.-smoothstep(.042,.086,u));
    v.x+=(under*round*.018+nostril*crease*.005)*smoothstep(.35,.97,front);
  }
  if(shark>.5&&feature.x<.5&&u<.248){
    float swing=smoothstep(.657,.97,front);
    float join=swing*(1.-smoothstep(.161,.238,u));
    float side=abs(position.z);
    float lid=.492-.045*smoothstep(.04,.084,side);
    float mask=smoothstep(lid-.042,lid+.064,vertical)*join;
    v.z-=mask*position.z*.289;
    v.x+=.102*mask;
  }
  float gill=exp(-pow(abs(u-.242)*16.,2.));
  v.z+=breath*gill*position.z*.08;
  if(feature.x>5.5&&feature.x<6.8){
    float headOn=smoothstep(.611,.96,front);
    float slot=sin(6.283185*feature.y);
    float reach=smoothstep(.0,.81,feature.z);
    float arch=cos(6.283185*feature.y);
    float wall=hero>.5?.01015:.0039;
    wall+=max(0.,-arch)*.021+.0027*abs(arch);
    v.z+=headOn*reach*slot*wall;
    v.y-=shark*reach*(.0091+.0112*headOn)*max(0.,-arch);
  }
  n.x+=n.z*amp*6.9*cos(theta);
  norm=normalize(normalMatrix*n);
  st=uv;fin=feather;lens=anatomy.w;
  vec4 w=modelMatrix*vec4(v,1.);
  if(feature.x>5.5&&feature.x<6.8){
    vec3 ray=w.xyz-cameraPosition;
    // A camera-relative Z offset used to push cheek lining *behind* the
    // shoulder on distant/foreshortened fish. Bias in anatomical units.
    float gap=min(.217,.109*length(modelMatrix[0].xyz)/max(length(ray),.01));
    w.xyz+=ray*gap;
  }
  world=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragmentShader=`
${lightGLSL}
${waterColumnGLSL}
uniform sampler2D coat;
uniform sampler2D faceMap;
uniform float shark;
uniform vec3 apex;
uniform sampler2D environment;
uniform float closeView;
uniform float fairy;
uniform vec2 look;
uniform vec4 heat0,heat1;
uniform float clock;
uniform float hero;
uniform float skin;
uniform float haze;
uniform float flare;
uniform vec3 water;
uniform vec3 tint;
uniform vec4 nature;
uniform float alpha;
varying vec2 st;
varying vec3 norm;
varying vec3 world;
varying float fin;
varying vec2 pectoral;
varying float lens;
varying vec4 part;
varying vec4 snout;
${tissueGLSL}
vec3 cheekbone(){
  float across=clamp(snout.x*3.06,-.37,.37);
  float v=1.-st.y;
  float y=.145+1.61*(v-.215)+.021*exp(-pow(abs(v-.4)*17.,2.));
  y+=.146*across*across;
  y=min(y,.641);
  vec3 bridge=texture2D(faceMap,vec2(.5+across,1.-y)).rgb;
  return bridge*vec3(.861,.891,.936);
}
vec3 reflectedFire(vec4 heat,vec3 n){
  float x=heat.x-world.x;
  float y=world.y-heat.y;
  float beam=1.-smoothstep(0.,136.,abs(x));
  float near=1.-smoothstep(heat.z,heat.z+98.,y);
  float lum=heat.w*beam*near;
  float lit=max(.0,dot(n,normalize(vec3(x,-37.,37.))));
  vec3 hue=mix(vec3(.77,.133,.053),vec3(.931,.344,.137),lit);
  return hue*lum*(.093+.294*lit);
}
void main(){
  if(!gl_FrontFacing&&part.x<5.5)discard;
  // A deep, oblique first pass through the shafts of surface light.
  if(apex.x>.0){
    vec4 raw=texture2D(coat,st,1.62);
    if(raw.a<.34&&part.x<.5)discard;
    float sil=part.x>.5?1.:smoothstep(.27,.76,raw.a);
    vec3 n=normalize(norm);
    float hot=smoothstep(.28,.87,n.y);
    float contrast=apex.x;
    float rim=pow(1.-abs(n.z),4.5);
    vec3 deep=vec3(.012,.093,.161);
    float shade=smoothstep(.26,.8,raw.g);
    deep+=vec3(.026,.076,.083)*shade*(.36+.47*hot);
    deep+=vec3(.075,.281,.304)*(.31+rim)*hot*(.87+.13*sin(world.x*.055+clock*1.274));
    deep+=vec3(.037,.073,.081)*max(.0,n.y)*rim;
    deep=mix(water*vec3(.39,.713,.846),deep,contrast);
    gl_FragColor=vec4(deep,alpha*sil);
    return;
  }

  if(part.x>7.5){
    vec2 q=vec2(st.x+.92*abs(snout.x),st.y);
    vec4 fold=texture2D(coat,vec2(q.x,clamp(q.y,.311,.526)));
    vec3 side=texture2D(coat,vec2(.225+.061*abs(snout.x),.495+(q.y-.5)*.371)).rgb;
    vec3 layer=mix(side,fold.rgb,smoothstep(.62,.957,fold.a));
    gl_FragColor=vec4(mix(layer*.816,water,haze),alpha);
    return;
  }
  if(part.x>6.71){
    if(snout.z<.626)discard;
    float k=part.z;
    float arc=part.y*6.283185;
    float side=sin(arc),axis=cos(arc);
    float s=abs(side);
    float y=.76-.11*axis-.124*side*side;
    float rim=axis>.0?min(y,.634):y+.018*(1.-s);
    float cheek=.705-(axis>.0?.262:.224)*axis-.062*s*s;
    float yy=mix(rim,cheek,pow(k,.77));
    float xx=mix(.223,.352,k)*side;
    vec4 sampleFace=texture2D(faceMap,vec2(.5+xx,1.-yy));
    float rimShade=mix(.63,.92,smoothstep(.0,.31,k))*(1.-.181*max(0.,axis));
    rimShade*=.951+.071*axis-.068*side;
    vec3 edge=sampleFace.rgb*rimShade;
    float bone=smoothstep(.34,.91,k)*smoothstep(-.27,.38,axis);
    bone=max(bone,smoothstep(.457,.502,st.y)*smoothstep(.006,.252,k));
    edge=mix(edge,cheekbone(),bone);
    gl_FragColor=vec4(mix(softRoll(edge),water,haze),alpha);
    return;
  }
  if(part.x>5.5){
    float k=part.z;
    float s=abs(sin(part.y*6.283185));
    float ripple=.024*cos(28.1*k+s*19.);
    if(part.x>6.18){
      vec3 cheek=texture2D(coat,vec2(clamp(st.x+.132,.263,.398),clamp(st.y,.39,.57))).rgb;
      float fold=.63-.19*smoothstep(.38,.842,k)+ripple;
      vec3 tissue=mix(vec3(.295,.136,.125),cheek,smoothstep(.015,.747,k));
      gl_FragColor=vec4(mix(tissue*fold,water,haze),alpha);
      return;
    }
    vec3 shadow=vec3(.141,.036,.048);
    vec3 rose=vec3(.64,.302,.246);
    vec3 rim=mix(rose,vec3(.704,.641,.576),shark*.612);
    float bright=.26+.56*smoothstep(.1,.88,s);
    vec3 gum=mix(shadow,rim,bright*(1.-smoothstep(.26,1.,k)));
    gum+=vec3(.16,.074,.049)*exp(-k*5.);
    gum+=ripple;
    float x=.5+sign(snout.x)*((hero>.5?.224:.236)+.068*k);
    float y=(hero>.5?.706:.734)-.126*cos(part.y*6.283185);
    vec3 cheek=texture2D(faceMap,vec2(x,1.-y)).rgb;
    float grey=dot(cheek,vec3(.299,.587,.114));
    if(hero>.5&&skin>.5){
      if(skin<1.5)cheek=vec3(.54,1.17,1.45)*grey;
      else if(skin<2.5)cheek=vec3(1.47,1.08,.54)*grey;
      else cheek=vec3(.83,.47,1.47)*grey;
    }
    gum=mix(gum,cheek*vec3(.614,.723,.821),smoothstep(.214,.68,k));
    gl_FragColor=vec4(mix(gum,water,haze),alpha);
    return;
  }
  if(part.x>4.5){
    float signedSide=part.y*2.-1.;
    float s=abs(signedSide),f=part.z;
    float t=part.w>0.?1.-f:f;
    float torus=.817+.171*sin(f*3.141593);
    vec3 lip;
    if(hero>.5){
      float along=part.w>0.?.656+.084*s*s:.705+.03*s*s;
      along+=t*(part.w>0.?-.06:.069);
      lip=texture2D(faceMap,vec2(.5+.208*signedSide,1.-along)).rgb;
      lip=mix(vec3(.363,.12,.119),lip,smoothstep(.0,.193,t));
      float grey=dot(lip,vec3(.299,.587,.114));
      float scale=smoothstep(.026,.45,lip.r-lip.b);
      if(skin>.5&&skin<1.5)lip=mix(lip,vec3(.09,.172,.187)+grey*vec3(.371,.882,1.11),scale);
      if(skin>1.5&&skin<2.5)lip=mix(lip,vec3(.81*lip.r+.3*grey,.79*lip.g+.27*lip.r,.322*grey),scale);
      if(skin>2.5)lip=mix(lip,vec3(.772*grey,.317*grey,1.31*grey+.125),scale);
    }else{
      if(snout.z<.489)discard;
      float along=part.w>0.?.642-.022*s*s:.891-.114*pow(s,2.8);
      along+=t*(part.w>0.?-.046:.025);
      lip=texture2D(faceMap,vec2(.5+.219*signedSide,1.-along)).rgb;
      lip=mix(vec3(.426,.218,.208),lip,smoothstep(.024,.56,t));
    }
    lip*=torus;
    lip+=vec3(.073,.089,.116)*exp(-pow(abs(t-.38)*9.,2.))*(1.-s*.49);
    gl_FragColor=vec4(mix(softRoll(lip),water,haze),alpha);
    return;
  }
  if(part.x>3.5){
    // The lateral enamel on the skin already supplies the silhouette. Reveal
    // the 3D inner row only when the camera can actually look into the mouth.
    if(snout.z<.581||(snout.z<.831&&snout.x*snout.y<-.001))discard;
    float light=dot(normalize(norm),normalize(vec3(.218,.65,1.)));
    float tip=smoothstep(.09,.55,part.y);
    vec3 enamel=mix(vec3(.345,.221,.21),vec3(.932,.87,.757),tip);
    enamel*=.76+.21*light;
    enamel+=.103*pow(max(0.,light),7.);
    gl_FragColor=vec4(mix(enamel,water,haze),alpha);
    return;
  }
  if(part.x>.5&&part.x<1.5){
    float r=part.z;
    float arches=cos(part.y*6.283185);
    float relief=pow(.5+.5*sin(112.*part.y+.9*sin(29.*part.y)),4.);
    float flesh=smoothstep(.23,1.,r);
    vec3 mouth=mix(vec3(.058,.012,.026),vec3(.58,.196,.162),flesh*flesh);
    mouth+=vec3(.109,.058,.054)*flesh*relief;
    mouth+=vec3(.17,.041,.018)*smoothstep(.04,.87,-arches)*flesh;
    mouth+=vec3(.17,.101,.088)*exp(-pow(abs(r-.941)*22.,2.));
    if(shark<.5&&hero<.5)mouth*=vec3(.697,.882,.919);
    if(hero>.5||shark>.5){
      float across=sin(part.y*6.283185)*r;
      vec2 inner=hero>.5?vec2(.5+.103*across,.68-.012*arches*r):vec2(.5+.187*across,.747-.064*arches*r);
      vec3 lining=texture2D(faceMap,vec2(inner.x,1.-inner.y)).rgb;
      mouth=mix(mouth,lining*(.64+.57*flesh),.65);
      if(hero>.5){
        float base=smoothstep(.45,.91,-arches)*smoothstep(.33,.84,r);
        float spread=abs(across);
        float roll=exp(-pow(abs(st.x-.056)*35.,2.)-3.16*spread*spread);
        float groove=smoothstep(.065,.31,spread);
        vec3 pad=mix(vec3(.189,.048,.069),vec3(.697,.337,.311),roll*(.704+.241*groove));
        pad+=vec3(.115,.088,.061)*relief*roll;
        float folds=sin(209.*spread+sin(41.*r));
        pad+=vec3(.09,.069,.077)*smoothstep(.4,.98,folds)*roll*groove;
        float wet=exp(-pow(abs(r-.89)*29.,2.))*(.27+.73*groove);
        pad+=vec3(.252,.227,.231)*wet*roll;
        mouth=mix(mouth,pad,.95*base);
      }
    }
    if(part.w>.5){
      mouth*=vec3(.63,.81,.87);
      mouth+=vec3(.092,.045,.042)*smoothstep(.62,.93,r);
    }
    gl_FragColor=vec4(mix(mouth,water,haze),alpha);
    return;
  }
  // The far silhouette of the photographed jaw must remain behind the
  // actual gum and teeth, including on the outward curve of a turning head.
  if(shark>.5&&part.x<.5&&snout.z>.477&&st.x<.196){
    float v=1.-st.y;
    float yaw=smoothstep(.46,.986,snout.z);
    float cut=.454+.061*yaw;
    if(snout.x*snout.y<-.0025&&v>cut&&v<.656+.027*(1.-yaw))discard;
    float mask=smoothstep(.625,.85,snout.z);
    float r=smoothstep(.118,.188,st.x);
    float along=st.x-.059;
    float upper=.503-.014*cos(37.*along)+.063*r;
    float lower=.687-.119*r;
    if(snout.z>.648&&abs(snout.x)<.079*mask&&v>upper-.015*mask&&v<lower+.026*mask)discard;
  }
  if(shark>.5&&part.x<.5&&snout.z>.662&&st.x<.174*smoothstep(.652,.803,snout.z)&&st.y<.349)discard;
  vec4 tex=texture2D(coat,st);
  // Opaque skin writes depth. Soft alpha on the grazing lip would let the
  // sea show through it while hiding the throat in the same draw call.
  if(tex.a<(st.x<.237?.45:.17)){
    float v=1.-st.y;
    float past=.402+.108*sqrt(clamp(st.x/.057,0.,1.));
    float roof=mix(past,.505,smoothstep(.67,.917,snout.z));
    if(shark<.5||part.x>.5||st.x>.082||snout.z<.66||v>roof)discard;
    float y=.153+1.594*(v-.221);
    tex.rgb=texture2D(faceMap,vec2(.5+snout.x*3.16,1.-y)).rgb;
    tex.a=1.;
  }
  float coverage=st.x<.237?1.:tex.a;
  vec3 n=normalize(norm);
  vec3 c=tex.rgb;
  if(shark>.5&&part.x<.5&&st.x>.361&&st.x<.552&&st.y<.461){
    float v=1.-st.y;
    float cut=smoothstep(.561,.629,v);
    float begin=.384+.182*(v-.61);
    float sel=smoothstep(begin-.012,begin+.016,st.x)*(1.-smoothstep(.51,.543,st.x));
    vec2 back=vec2(.52+(st.x-.437)*.61,st.y+.049);
    vec3 belly=texture2D(coat,back).rgb;
    c=mix(c,belly,cut*sel*.982);
  }
  // The swimmer's pectorals are autonomous meshes. Continue the body texture
  // across their old planar footprint, using scales just behind the socket.
  float layered=0.;
  if(hero>.5&&part.x<.5&&st.x>.281&&st.x<.481){
    float x=(st.x-.292)/.173;
    float u=clamp(x,0.,1.);
    float y=.403+.069*pow(u,2.67);
    float span=.121*pow(max(.0,sin(3.14159*pow(u*.964+.036,1.35))),.487);
    float edge=abs(st.y-y)-span;
    float underlay=(1.-smoothstep(.001,.017,edge))*smoothstep(.004,.129,x)*(1.-smoothstep(.992,1.035,x));
    vec2 flankUV=st+vec2(.191+.01*u,.011-.032*u);
    vec3 scales=texture2D(coat,flankUV).rgb;
    scales*=vec3(1.024,.974,.989);
    c=mix(c,scales,underlay*.987);
    float lift=clamp(pectoral.x,.125,1.2);
    vec2 occluder=vec2(.384-.075*(1.-cos(lift)),.389+.008*pectoral.y);
    vec2 q=(st-occluder)*vec2(10.46,7.44);
    q.y-=q.x*.193;
    layered=(1.-smoothstep(.427,1.245,length(q)))*(.42-lift*.215);
  }
  if(part.x<.5&&part.w>.156){
    float weight=smoothstep(-.008,.019,part.y)*smoothstep(.04,.21,part.z);
    float right=part.w;
    float edge=clamp(part.z,0.,1.);
    float sampleU=right+.017+(1.-edge)*.095;
    vec3 buried=texture2D(coat,vec2(sampleU,st.y+.012+.016*edge)).rgb;
    if(dot(buried,buried)>.0014)c=mix(c,buried*vec3(1.011,1.,.962),.86*weight);
    layered=weight*(.409-.201*min(1.1,pectoral.x));
  }
  if(fairy>.5&&part.x<.5&&st.x>.193&&st.x<.36){
    float k=clamp((st.x-.199)/.155,0.,1.);
    float wave=.443-.002*k;
    float height=.113*pow(max(0.,sin(3.14159*(.206+.794*k))),.63);
    float f=(1.-smoothstep(-.005,.016,abs(st.y-wave)-height))*smoothstep(.014,.22,k);
    vec3 base=texture2D(coat,st+vec2(.166,-.004+.017*k)).rgb;
    c=mix(c,base*vec3(1.07,.987,1.),f*.957);
    float close=clamp(pectoral.x,.125,1.2);
    vec2 pivot=vec2(.277-.054*(1.-cos(close)),.417-.031*pectoral.y);
    float shape=length((st-pivot)*vec2(13.66,8.87));
    layered=(1.-smoothstep(.51,1.221,shape))*(.551-close*.247);
  }
  if(hero>.5&&part.x>2.5){
    float u=clamp(part.y,.0,1.);
    float y=.405+.068*pow(u,2.73);
    vec2 feather=vec2(st.x-.0026*smoothstep(.77,.98,u),mix(st.y,y,.041));
    c=texture2D(coat,feather).rgb;
  }
  if(part.x>3.12&&part.x<3.5){
    float u=part.y;
    float edge=abs(part.z-.5)*2.;
    float charcoal=smoothstep(.77,.958,u);
    if(part.w<0.){
      vec2 uv=vec2(.273+u*.102+.013*part.z,.325+.022*u-.059*part.z);
      vec3 ventral=texture2D(coat,uv).rgb;
      vec3 velvet=texture2D(coat,vec2(.495+.164*u,.454-.094*part.z)).rgb;
      ventral*=vec3(.874,.966,.995)+.38*(velvet-.33);
      float edgePigment=.31*smoothstep(.37,.96,part.z)*smoothstep(.22,.69,u);
      c=mix(ventral,c,clamp(charcoal+edgePigment+.17,0.,1.));
    }
    c*=.79+.226*smoothstep(.0,.212,u);
    c+=vec3(.139,.171,.193)*pow(edge,14.)*(1.-.78*u);
  }
  // The two lateral projections become singular above the nose and below
  // the chin. The fixed forward camera supplies pores and scales across this
  // region. Registration is in rest coordinates, before the swimming rig.
  if((hero>.5||shark>.5)&&part.x<.5&&st.x<.31){
    float v=1.-st.y;
    float z=snout.x;
    vec2 front;
    float useFront=1.-smoothstep(.129,.286,st.x);
    float bridge=1.-smoothstep(.014,.051,abs(z));
    float top=1.-smoothstep(.317,.43,v);
    float bottom=smoothstep(.614,.703,v);
    float angle=smoothstep(.114,.82,snout.z);
    if(hero>.5){
      float x=z*3.618;
      float y=.161+1.538*(v-.192);
      y+=.555*max(0.,v-.442);
      y-=.805*max(0.,v-.558);
      y+=.37*x*x;
      front=vec2(.5+x,1.-y);
      float socket=smoothstep(.106,.166,abs(x))*smoothstep(.301,.381,y)*(1.-smoothstep(.516,.591,y));
      useFront*=1.-socket;
      useFront*=max(.21+.79*bridge,max(top,bottom)*.91);
      float lipSeam=smoothstep(.445,.56,v)*(1.-smoothstep(.563,.639,v));
      useFront*=1.-lipSeam;
      float chin=smoothstep(.55,.573,v)*(1.-smoothstep(.607,.665,v));
      front.y=mix(front.y,1.-(.722+1.8*(v-.57)),chin);
      useFront=max(useFront,chin*(1.-smoothstep(.119,.214,abs(x)))*angle);
    }else{
      float x=z*3.16;
      float y=.151+1.62*(v-.221)+.032*exp(-pow(abs(v-.4)*17.,2.));
      y-=.361*max(0.,v-.51);
      y+=.25*x*x;
      front=vec2(.5+x,1.-y);
      float socket=smoothstep(.142,.235,abs(x))*smoothstep(.33,.41,y)*(1.-smoothstep(.441,.51,y));
      useFront*=1.-socket;
      useFront*=max(.12+.88*bridge,max(top,bottom)*.91);
      useFront*=1.-smoothstep(.45,.51,v)*(1.-smoothstep(.67,.711,v));
    }
    useFront*=1.-smoothstep(.207,.295,abs(front.x-.5));
    useFront*=smoothstep(.004,.043,front.y)*smoothstep(.06,.184,1.-front.y);
    useFront*=1.-smoothstep(.0,.21,fin);
    useFront*=max(angle,bridge*.851);
    vec4 portrait=texture2D(faceMap,clamp(front,0.,1.));
    c=mix(c,portrait.rgb,useFront*portrait.a);
  }
  if(shark>.5&&part.x<.5&&snout.z>.72&&st.x<.238){
    float v=1.-st.y;
    float angle=smoothstep(.72,.956,snout.z);
    float jaw=smoothstep(.453,.505,v)*(1.-smoothstep(.676,.716,v));
    float near=1.-smoothstep(.178,.237,st.x);
    float across=.247+.078*smoothstep(.058,.224,st.x);
    float h=.623+(v-.456)*.837;
    vec3 cheek=texture2D(faceMap,vec2(.5+sign(snout.x)*across,1.-h)).rgb;
    c=mix(c,cheek,jaw*near*angle);
  }
  float l=dot(c,vec3(.299,.587,.114));
  if(part.x>1.5&&part.x<2.5){
    vec2 q=part.yz;
    float r=length(q);
    vec3 L=sunDirection();
    vec2 axes=vec2(textureSize(coat,0));
    float aperture=1.-smoothstep(.435,.92,r);
    vec2 incident=vec2(.34*L.x*snout.w-.218*snout.z,-L.y*.41);
    vec2 gaze=look*.158+vec2(.024*sin(clock*1.3),-.013*cos(clock*2.61));
    vec2 local=gaze*aperture;
    vec2 u=st-part.w*vec2(local.x,-local.y*axes.x/axes.y);
    vec3 iris=texture2D(coat,u).rgb;
    vec3 lensN=normalize(vec3(q.x*snout.w,-q.y,1.-min(1.,r*r))*.76+.24*n);
    vec3 bounce=reflect(-normalize(cameraPosition-world),lensN);
    vec3 view=texture2D(environment,.5+vec2(.36,.397)*bounce.xy,2.22).rgb;
    vec2 lamp=incident+gaze*.34+vec2(sin(clock*.473)*.049,.038*cos(clock*.74));
    float catchlight=exp(-114.*dot(q-lamp,q-lamp));
    float windowGlow=exp(-5.*pow(abs(q.y+.56),2.))*(1.-smoothstep(.53,.99,r));
    float Fresnel=.047+.296*pow(clamp(r,0.,1.),3.4);
    vec3 gloss=mix(iris,view,Fresnel);
    gloss*=.891+.117*smoothstep(.29,.88,r);
    gloss+=vec3(.27,.586,.724)*windowGlow*.138;
    gloss+=sunRGB()*(.68+.27*sunlight())*catchlight;
    gloss+=vec3(.776,.971,1.)*pow(max(0.,dot(lensN,normalize(vec3(.5,-.45,.675)))),79.)*.176;
    gl_FragColor=vec4(mix(softRoll(gloss),water,haze),alpha);
    return;
  }
  vec3 V=normalize(cameraPosition-world);
  float daylight=sunlight();
  vec2 exposure=waterColumn();
  if(apex.z>.0)exposure.y*=.43;
  float incidentLight=mix(1.,exposure.x,.52+.48*daylight);
  vec3 L=sunDirection();
  vec3 sky=sunRGB();
  float scatter=1.-daylight;
  vec2 p=projector(world);
  float ray=sunFlux(p);
  float dorsal=smoothstep(.41,.842,st.y);
  float flank=sin(31.*st.x+5.73*st.y+.4*sin(13.*st.y));
  float under=1.-smoothstep(.224,.494,st.y);
  float metallic=0.;
  vec3 emitted=vec3(0.);
  if(skin>.5){
    // The speckles and scale relief come from the same skin as the red morph.
    // The saddles, iridescent margins and light-organ masks live in UV space.
    float mask=smoothstep(-.033,.39,c.r-c.b);
    float jewel=smoothstep(-.05,.109,c.b-c.r)*smoothstep(.38,.73,c.b);
    jewel*=(1.-smoothstep(.53,.828,l))*(1.-smoothstep(.0,.21,fin))*(1.-smoothstep(.784,.91,st.x));
    if(part.x>2.5)jewel=0.;
    float spine=st.y-.472-.049*sin(4.62*st.x);
    float flankLine=exp(-pow(abs(spine)*42.,2.));
    float tips=smoothstep(.818,.954,st.x)+smoothstep(.24,.73,fin);
    float edgeTone=clamp(tips,0.,1.);
    float pattern=st.x+.015*sin(18.*st.y)+.009*sin(55.*st.y+15.*st.x);
    float saddle=sin(pattern*49.+.78*sin(13.*st.x)+.65*cos(8.*st.y)+1.04*flank);
    float bands=smoothstep(-.17,.8,saddle-.65*(l-.57))*
      smoothstep(.391,.657,st.y+.089*flank)*smoothstep(.13,.284,st.x);
    float sail=smoothstep(.535,.813,st.y)*fin;
    if(skin<1.5){
      vec3 steel=mix(vec3(.297,.921,1.157),vec3(.119,.452,.697),dorsal);
      vec3 scales=vec3(.037,.163,.213)+l*(steel+.18*under);
      scales+=vec3(.106,.107,.082)*smoothstep(.64,.89,l);
      float ventral=1.-smoothstep(.17,.477,st.y+.025*flank);
      scales=mix(scales,vec3(.267,.282,.304)+l*vec3(.824,.952,1.),ventral*.86);
      scales.b*=.921;
      scales*=1.-bands*vec3(.49,.29,.207);
      scales+=vec3(.083,.087,.049)*flankLine;
      scales=mix(scales,vec3(.25,.56,.69)*l,edgeTone*.57);
      scales+=vec3(.11,.15,.14)*sail;
      c=mix(c,scales,mask);
      c=mix(c,vec3(.76,.982,1.)*(.45+.84*l),jewel*.42);
      metallic=.41;
    }else if(skin<2.5){
      float tiger=smoothstep(.19,.81,sin(57.*st.x-5.48*st.y+.73*sin(21.*st.y)+.76*flank));
      float bronze=clamp(.17*dorsal+.68*bands+.31*tiger*fin,0.,.84);
      vec3 gold=vec3(.56*c.r+.725*l,.27*c.r+.756*c.g,.035+.274*l);
      gold+=vec3(.128,.16,.242)*under;
      gold=mix(gold,vec3(.367,.307,.221)+l*vec3(.86,.834,.754),under*.48);
      gold=mix(gold,vec3(.559,.153,.088)*(.48+l),bronze);
      gold=mix(gold,vec3(.902,.403,.09)*(.23+l),edgeTone*.67);
      c=mix(c,gold,mask);
      c=mix(c,vec3(.16,.282,.285)*(.52+l),jewel*.67);
      metallic=.79;
    }else{
      float aurora=.5+.5*sin(23.2*st.x+9.*st.y+2.49*flank);
      float stream=.5+.5*cos(69.*spine+4.*flank);
      float silk=pow(stream,6.)*smoothstep(.14,.78,st.x);
      vec3 scales=mix(vec3(.69,.186,1.275),vec3(.128,.59,1.04),aurora*.56+.39*dorsal);
      scales*=.862*l+.079;
      scales+=vec3(.092,.037,.15);
      scales+=vec3(.125,.27,.22)*under;
      scales+=vec3(.145,.02,.167)*saddle*.28;
      scales+=edgeTone*vec3(.227,.014,.216);
      scales+=vec3(.36,.27,.382)*silk*.57;
      c=mix(c,scales,mask);
      c=mix(c,vec3(.292,.782,.928)*(.73+l*.45),jewel*(.51+.31*dorsal));
      emitted=vec3(.28,.829,.891)*jewel*(.128+.147*dorsal)+
        vec3(.187,.092,.263)*silk*(.53+.17*sin(16.*st.x-clock*1.1));
      metallic=.29;
    }
  }
  // Local highlights read the relief of each scale, including the texture of
  // the actual fin rays. Damp this at a distance to avoid temporal sparkle.
  vec2 grad=clamp(vec2(dFdx(l),dFdy(l)),vec2(-.19),vec2(.19));
  vec3 N=normalize(n-vec3(grad,0.)*closeView*(1.27+.43*metallic));
  float face=clamp(dot(n,V),0.,1.);
  float edge=pow(1.-face,3.);
  float rim=pow(1.-face,2.);
  float diffuse=dot(n,L);
  float direct=smoothstep(-.54,.959,diffuse);
  vec3 H=normalize(L+V);
  float gloss=pow(max(0.,dot(N,H)),42.+metallic*27.);
  float fine=pow(max(0.,dot(N,H)),112.);
  float shine=pow(max(0.,dot(n,normalize(vec3(.26,.82,.35)))),8.);
  vec3 R=reflect(-V,N);
  vec3 env=texture2D(environment,vec2(.5+.412*R.x,.508+.409*R.y),2.86).rgb;
  float backing=smoothstep(-.712,.17,n.y);
  float luminous=(.56+.44*daylight)*(.47+hero*.53);
  vec3 ambient=vec3(.54,.661,.772)+vec3(.018,.026,.073)*scatter;
  vec3 sunlightTint=1.+(sky-vec3(.71,.962,1.))*.47;
  vec3 sunTerm=vec3(.463,.36,.234)*sunlightTint*(.691+.309*daylight);
  ambient+=vec3(-.044,-.031,-.012)*scatter;
  if(area==1.)ambient+=vec3(.008,.041,-.027);
  if(area==3.)ambient+=vec3(-.017,.007,.085)*(.41+.59*dorsal);
  if(area==4.)ambient+=vec3(.093,-.009,-.038)*under;
  if(area==5.)ambient+=vec3(-.056,.014,.047)*dorsal;
  c*=ambient+sunTerm*direct*incidentLight+vec3(.038,.013,.006)*hero;
  c*=1.-exposure.y*vec3(.122,.077,.058)*(.62+.38*dorsal);
  // Narrower silhouettes lose contrast quickly underwater. Counter a little
  // of that loss for the player's thumbnail while retaining ventral shading.
  c+=hero*(1.-closeView)*vec3(.031,.037,.043)*(.3+.68*l);
  c+=hero*(1.-closeView)*sky*(.083+.14*rim)*smoothstep(.58,.858,st.y);
  c*=1.-scatter*vec3(.132,.09,.012)*(1.-hero*.69);
  vec3 caustic=sky*ray*direct*(.207+.435*daylight);
  c+=caustic*(.07+.52*c)*(.71+hero*.23)*incidentLight;
  float spec=(.057+.066*metallic)*gloss+.087*fine+.064*shine;
  spec*=(1.+ray*daylight*1.54)*incidentLight*(1.+.411*nature.y);
  c+=mix(sky,vec3(1.,.83,.49),.69*metallic)*spec*(1.-fin*.5);
  c+=env*(.026+rim*.245+.038*metallic)*(.62+closeView*.38);
  c+=sky*(.044+.054*scatter)*dorsal*direct*incidentLight;
  c+=water*scatter*(.141+.089*rim)*(1.-fin);
  float bounce=1.-.77*closeView;
  c+=vec3(.24,.683,.84)*bounce*(.115*rim+.091*fin)*smoothstep(.34,.84,st.y)*luminous;
  c+=vec3(.284,.648,.821)*bounce*(.083*edge+.104*(1.-backing));
  if(closeView>.021){
    float trans=membrane();
    vec2 crest=swell(p);
    vec3 scatterLight=skinDetail(c,N,V,L,sky,env,crest,trans,incidentLight,coverage);
    c=mix(c,scatterLight,closeView);
  }
  if(area==4.){
    c+=vec3(.35,.092,.048)*(1.-backing)*.4;
    c+=reflectedFire(heat0,N)+reflectedFire(heat1,N);
  }
  c+=vec3(.84,.971,1.)*lens*max(0.,sin(clock*.94))*.091;
  c+=emitted;
  if(part.x>2.5){
    c*=.93+.09*part.y;
    c+=vec3(.22,.45,.56)*pow(part.y,4.)*.128;
    if(part.x>3.04&&part.x<3.12){
      float ribs=.5+.5*cos(76.14*part.z+3.734*part.y+sin(15.*part.z)+.411*clock);
      c*=.979+.069*ribs;
      c+=pow(part.y,3.21)*vec3(.054,.096,.118);
    }
    if(fairy>.5){
      float rail=sin(90.*part.z+2.81*part.y+2.04*cos(7.*part.z));
      c*=vec3(1.099,1.076,1.039)*(.958+.16*pow(max(.0,rail),1.74));
      c+=pow(part.y,3.8)*vec3(.162,.204,.201);
      coverage*=1.-.168*smoothstep(.46,.97,part.y);
    }
  }else if(fairy>.5||part.w>.156){
    c*=1.-layered;
  }else if(hero>.5){
    c*=1.-layered;
    if(closeView>.2){
      float lobe=exp(-pow(abs(st.x-.31-.061*(.678-st.y))*20.,2.)-pow(abs(st.y-.37-.056*pectoral.y)*12.,2.));
      c*=1.-.174*lobe*closeView*(1.-.59*pectoral.x);
      if(skin<.5){
        float peak=max(0.,c.r-.77);
        c.r-=peak*closeView*(.16+.19*dorsal);
      }
    }
  }
  if(apex.y>.0){
    // A trio of pale diagonal marks at the tail peduncle. They catch the
    // light together only while it is safe to bite the king shark.
    float caudal=st.x+.059*(st.y-.37)+.0041*sin(st.y*21.);
    float mask=smoothstep(.656,.762,st.x)*(1.-smoothstep(.902,.969,st.x));
    float scars=exp(-pow(abs(caudal-.775)*169.,1.54));
    scars+=exp(-pow(abs(caudal-.816)*137.,1.66));
    scars+=exp(-pow(abs(caudal-.85)*195.,1.71));
    float stripe=sin(22.*st.y+74.*st.x-.76*clock);
    float glitter=pow(max(.0,stripe),8.);
    float flare=mask*(.62+.24*glitter+.56*scars);
    vec3 amber=vec3(.73,.299,.058)*(.73+.29*c.r)+c*vec3(.21,.41,.237);
    amber+=vec3(.534,.365,.094)*flare;
    amber+=vec3(.375,.464,.262)*scars;
    c=mix(c,amber,apex.y*mask);
  }
  if(apex.z>.0){
    float nose=1.-smoothstep(.025,.29,st.x);
    float sheen=nose*(.49+.51*abs(n.y));
    c+=vec3(.186,.056,.014)*sheen*apex.z;
    c*=1.-apex.z*.117*(1.-nose);
  }
  // Slight, stable differences in chromatophore coverage. Preserve hue on
  // golden, healing and target fish, and leave the player's morph intact.
  c*=1.+.081*nature.y+vec3(.073,.014,-.047)*nature.x;
  if(nature.w>0.){
    vec2 lamp=(st-vec2(.038,.832))*vec2(1.,.549);
    float d=length(lamp);
    float shaft=1.-smoothstep(.027,.046,d);
    float core=exp(-d*d*1850.);
    float glimmer=exp(-d*10.7);
    vec3 glow=vec3(.991,.913,.616);
    c+=glow*glimmer*(.77-.42*shaft)*nature.w*max(.14,n.y+.35);
    vec3 tip=vec3(.94,.673,.274)*(.32+.52*nature.w)+vec3(.497,.606,.779)*core*nature.w;
    c=mix(c,tip,shaft*.814);
  }
  c=mix(c,water,haze);
  c=c*tint+vec3(.49,.7,.57)*flare*(1.-c*.66);
  if(shark>.5&&part.x<.5&&snout.z>.76&&st.x<.269){
    float covering=smoothstep(.76,.982,snout.z)*(1.-smoothstep(.17,.269,st.x));
    covering*=smoothstep(.399,.49,st.y)*(1.-smoothstep(.547,.621,st.y));
    c=mix(c,cheekbone(),covering);
  }
  gl_FragColor=vec4(softRoll(max(vec3(0.),c)),coverage*alpha);
}`
export class Shoal{
  constructor(scene,maps){
    this.scene=scene;this.maps=maps
    this.pool=[];this.geometry={};this.index=0
    this.columnLens=new T.Vector4(0,0,1,0)
    this.columnShift=new T.Vector2()
    this.occluder=new T.Vector4(0,0,0,0)
    this.heat=[new T.Vector4(),new T.Vector4()]
  }
  setVents(heat,w,h){
    for(let i=0;i<2;i++){
      const v=heat[i]
      this.heat[i].set(v.x-w*.5,h*.5-v.y,v.z,v.w)
    }
  }
  begin(clock,water,optics,environment,area=0){
    this.optics=optics;this.environment=environment;this.area=area
    this.index=0;this.clock=clock;this.water=water
  }
  end(){
    for(let i=this.index;i<this.pool.length;i++)this.pool[i].visible=false
  }
  render(f,x,y,len,options={}){
    const key=f.key,hero=key==='sunfin',tex=this.maps.get(key)
    const id=key+(options.detail?'HD':'')
    const aspect=tex.image.height/tex.image.width
    const g=this.geometry[id]??=loft(key,aspect,!!options.detail)
    let mesh=this.pool[this.index++]
    if(!mesh){
      const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,depthWrite:true,
        uniforms:{
          columnLens:{value:this.columnLens},columnShift:{value:this.columnShift},tideOccluder:{value:this.occluder},
          apex:{value:new T.Vector3()},heat0:{value:this.heat[0]},heat1:{value:this.heat[1]},look:{value:new T.Vector2()},optics:{value:this.optics},environment:{value:this.environment},area:{value:0},closeView:{value:0},fairy:{value:0},
          nature:{value:new T.Vector4()},faceMap:{value:null},coat:{value:tex},swim:{value:new T.Vector4()},hero:{value:0},breath:{value:0},shark:{value:0},skin:{value:0},alpha:{value:1},
          water:{value:new T.Vector3()},haze:{value:0},clock:{value:0},tint:{value:new T.Vector3(1,1,1)},flare:{value:0}
        }})
      mat.forceSinglePass=true
      mesh=new T.Mesh(g,mat)
      this.scene.add(mesh)
      this.pool.push(mesh)
    }
    mesh.geometry=g
    mesh.visible=true
    const u=mesh.material.uniforms
    const speed=Math.hypot(f.vx||0,f.vy||0)
    const natural=appearance(options.individual,key,this.clock,f.phase,!!(f.gold||f.heal||f.supply))
    const k=turnPhase(f.turn||0),bank=Math.cos(k*Math.PI)
    let yaw=(.042+Math.sin(f.phase)*.041+natural.angle)*bank+k*Math.PI
    if(options.yaw!=null)yaw=options.yaw+natural.angle*Math.cos(options.yaw)
    const dir=f.dir===-1?1:-1
    const angle=f.dir===-1?yaw:Math.PI-yaw
    mesh.rotation.set((options.roll??Math.cos(f.phase*.51)*.076)+natural.roll,angle,dir*(f.pitch||0)*bank,'ZXY')
    mesh.scale.setScalar(len)
    mesh.position.set(x,y,options.z??0)
    mesh.renderOrder=options.order??3
    u.faceMap.value=this.maps.get(key==='shark'?'shark-face':'muzzle')
    u.coat.value=tex;u.clock.value=this.clock;u.skin.value=options.skin||0
    u.water.value.copy(this.water)
    u.look.value.set(options.eyes?.[0]??-.29,options.eyes?.[1]??-.03)
    u.optics.value=this.optics
    u.environment.value=this.environment
    u.area.value=this.area
    u.fairy.value=key==='anthias'&&options.detail?1:0
    u.closeView.value=options.detail?Math.max(options.inspect||0,clamp((len-104)/211)):0
    u.haze.value=options.haze??.05
    u.apex.value.set(options.shadow||0,options.weak||0,options.hunt||0)
    u.alpha.value=options.alpha??1
    u.flare.value=options.flare||0
    u.hero.value=hero?1:0;u.shark.value=key==='shark'?1:0
    u.breath.value=natural.pulse
    u.nature.value.set(natural.warmth,natural.reflectance,natural.fin,natural.lamp)
    if(options.tint)u.tint.value.set(...options.tint)
    else u.tint.value.set(1,1,1)
    u.swim.value.set(f.phase,(options.motion??clamp(.39+speed*.002,.33,1.39))*natural.motion,
      options.bite??(f.bite>0?Math.min(1,f.bite/.07):hero?-.28+.074*Math.sin(f.phase*.82):natural.gape),Math.max(Math.sin(k*Math.PI),Math.abs(Math.sin(angle))*.79)*.14)
    return mesh
  }
}
