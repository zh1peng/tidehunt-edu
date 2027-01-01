// World-space projection shared by the fish, stones and stems. The shallow
// reefs receive a narrow sun, with more scattered light below the thermocline.
// All of these shaders operate on display-referred values, including the coats.
export const sunlightGLSL=`
uniform sampler2D optics;
uniform float area;

float sunlight(){
  if(area<.5)return 1.;
  if(area<1.5)return .84;
  if(area<2.5)return .63;
  if(area<3.5)return .23;
  if(area<4.5)return .14;
  return .62;
}
vec3 sunRGB(){
  if(area==1.)return vec3(.99,1.,.70);
  if(area==2.)return vec3(1.,.93,.76);
  if(area==3.)return vec3(.43,.71,1.);
  if(area==4.)return vec3(.41,.9,.88);
  return vec3(.71,.962,1.);
}
vec3 sunDirection(){
  float tilt=area==1.||area==2.?-.46:area==0.?.24:.035;
  return normalize(vec3(tilt,.86,.54));
}
`
export const lightGLSL=`
${sunlightGLSL}
vec2 projector(vec3 world){
  vec3 light=sunDirection();
  vec2 p=world.xz+world.y*vec2(-light.x,.82);
  return mat2(.913,.404,-.404,.913)*p/639.+vec2(.174,.408);
}
vec2 swell(vec2 p){
  // The texture stores the power-weighted average wave normal in G and B.
  vec3 broad=texture2D(optics,p*.71,1.8).rgb;
  return clamp(broad.gb/max(.014,broad.r)-.5,-.3,.3);
}
float sunFlux(vec2 p){
  float wave=texture2D(optics,p,.43).r;
  float crossWave=texture2D(optics,mat2(.713,-1.26,1.26,.713)*p+.712,.74).r;
  return .82*wave+.31*crossWave-.193;
}
// Preserve colour and highlight texture when several refracted rays overlap.
vec3 softRoll(vec3 c){
  const float k=.857;
  return min(c,vec3(k))+(1.-k)*(1.-exp(-max(c-k,0.)/(1.-k)));
}
`


// Very broad beams are shared by the scene plate, small schooling animals
// and the refracting shell. The fourth channel identifies the sea. The cast
// vector is written by the approaching shark before the scene is submitted.
export const waterColumnGLSL=`
uniform vec4 columnLens;
uniform vec2 columnShift;
uniform vec4 tideOccluder;
vec2 waterColumn(){
  if(columnLens.x<.0000001)return vec2(1.,0.);
  vec2 st=gl_FragCoord.xy*columnLens.xy+columnShift;
  float ratio=columnLens.z,sea=columnLens.w;
  vec2 uv=.5+(st-.5)*.958*vec2(min(1.,ratio),min(1.,1./ratio));
  float h=1.-uv.y;
  float sunX=sea==1.?.193:sea==2.?.138:sea==0.?.681:sea==3.?.573:.504;
  float theta=(uv.x-sunX)/(.267+h*1.16);
  float beam=exp(-2.61*pow(abs(theta),1.37))*(1.-smoothstep(.21,.92,h));
  float sky=.768+.195*beam+.162*(1.-h);
  float shade=0.;
  if(tideOccluder.z>.001){
    float dx=(st.x-tideOccluder.x-.127*(h-.25))/max(.125,tideOccluder.w);
    float dy=(st.y-tideOccluder.y)*1.56;
    shade=tideOccluder.z*(.23+.77*exp(-2.74*dx*dx-2.3*dy*dy));
  }
  return vec2(sky*(1.-.39*shade),shade);
}
`
