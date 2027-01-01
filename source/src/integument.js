// Thin tissue at the trailing edges and the iridescent outer layer of the
// flank. Fine structure is sampled in rest UVs. The source of light moves in
// water coordinates, so individual scale highlights move with both the bank
// and the wave normals. Limit these extra texture reads to near specimens.
export const tissueGLSL=`
float membrane(){
  if(shark>.5)return 0.;
  if(part.x>2.5)return smoothstep(.12,.88,part.y);
  float tail=smoothstep(.812,.938,st.x);
  float limb=smoothstep(.021,.883,fin);
  return max(limb,tail);
}
float glancing(float x){return x*x;}
vec3 skinDetail(vec3 albedo, vec3 N,vec3 V,vec3 L,vec3 sky,
  vec3 reflected,vec2 refraction,float trans,float illum,inout float opacity){
  vec2 pixel=1./vec2(textureSize(coat,0));
  vec3 Y=vec3(.291,.588,.121);
  vec3 m=texture2D(coat,st).rgb;
  vec3 l=texture2D(coat,st-vec2(pixel.x*1.38,0.)).rgb;
  vec3 r=texture2D(coat,st+vec2(pixel.x*1.38,0.)).rgb;
  vec3 top=texture2D(coat,st+vec2(0.,pixel.y*1.24)).rgb;
  vec3 low=texture2D(coat,st-vec2(0.,pixel.y*1.24)).rgb;
  float micro=clamp(dot(m-.25*(l+r+top+low),Y),-.152,.129);
  float incidence=max(0.,dot(N,L));
  float facing=clamp(dot(N,V),0.,1.);
  vec3 snell=normalize(vec3(refraction*.33,1.));
  vec3 light=normalize(L+vec3(snell.x,.013,snell.y));
  vec3 sunspot=normalize(light+V);
  float wet=pow(max(0.,dot(N,sunspot)),92.);
  float thin=smoothstep(.06,.55,trans);
  // The red trout's fin margins have a narrow blue structural band. Vary its
  // visibility with the angle to the surface, leaving the blue ocelli alone.
  float pigment=smoothstep(.029,.231,m.b-m.r)*smoothstep(.37,.724,m.g)*thin;
  if(hero>.5&&skin<.5){
    float tint=.49+.31*(1.-incidence);
    vec3 margin=mix(vec3(.486,.254,.12),albedo*.74+.045,.47);
    albedo=mix(albedo,margin,pigment*tint);
  }
  vec3 c=albedo;
  if(trans>.0){
    float strut=smoothstep(-.017,.067,micro);
    // Ray struts are opaque. The tissue between them becomes thin and
    // transmits light from behind when unfurled broadside to the camera.
    float veil=trans*(.58+.42*facing)*(.86-.53*strut);
    float scatter=pow(max(0.,dot(-N,light)),.6);
    float back=.24+.29*incidence+.37*scatter;
    c*=1.-trans*(.117-.079*strut);
    c+=trans*back*(.026+.049*strut)*sky;
    vec3 transmission=albedo*vec3(.109,.048,.033)+sky*.052;
    c+=transmission*veil*(.72+illum*.42);
    c+=(.084*.5+.084*back)*trans*reflected;
    opacity*=1.-closeView*veil*(.293+pigment*.46);
    if(part.x>2.5)c*=.762+.224*smoothstep(.0,.46,part.y);
  }
  // The scales' long facets form a broken ribbon under the surface. Use a
  // curved reflection lobe modulated by the individual raised scale edges.
  float ribbon=smoothstep(.152,.356,st.x)*(1.-smoothstep(.673,.87,st.x));
  float plates=(1.-thin)*(shark>.5?.13:1.)*(part.x>2.5?.0:1.);
  float rail=.385+.177*refraction.x+.063*sin(12.56*st.x+refraction.y);
  float sun=exp(-glancing((N.y-rail)*12.9));
  float glint=smoothstep(.014,.079,micro)*sun;
  vec3 opal=.71+.22*cos(vec3(0.,1.62,3.45)+facing*8.3+5.3*N.y+5.1*refraction.x);
  c+=plates*ribbon*opal*sky*glint*illum*(.219+.112*incidence);
  c+=wet*sky*illum*(.034+.082*thin);
  c+=albedo*micro*(.23+.17*plates);
  c*=1.+(incidence-.5)*(.097+.059*plates);
  c+=sky*plates*ribbon*pow(1.-facing,3.)*.071*incidence;
  return c;
}
`
