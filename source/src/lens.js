import * as T from 'three'
import {clamp} from './catalog.js'

// Compose in normalized top-left space. Both gesture anchors and the focus
// point refer to the original frame, so neither drifts while it is enlarged.
export function fitFilm(W,H,longEdge,pixels){
  const s=Math.min(longEdge/Math.max(W,H),Math.sqrt(pixels/(W*H)))
  return [Math.max(2,Math.round(W*s)),Math.max(2,Math.round(H*s))]
}
export class Composition{
  constructor(x=.5,y=.5){
    this.origin=[x,y]
    this.reset()
  }
  reset(){
    this.zoom=1;this.exposure=0;this.aperture=1;this.film=0
    this.x=this.y=.5;[this.fx,this.fy]=this.origin
    this.grid=false;this.clean=false
  }
  project(u,v){return [this.x+(u-.5)/this.zoom,this.y+(v-.5)/this.zoom]}
  focus(u,v){[this.fx,this.fy]=this.project(u,v)}
  subject(){return [.5+this.zoom*(this.fx-this.x),.5+this.zoom*(this.fy-this.y)]}
  pan(x,y){
    const r=.5/this.zoom
    this.x=clamp(x,r,1-r);this.y=clamp(y,r,1-r)
  }
  scale(next,u=.5,v=.5){
    const [px,py]=this.project(u,v)
    this.zoom=clamp(next,1,3.5)
    this.pan(px-(u-.5)/this.zoom,py-(v-.5)/this.zoom)
  }
  reframe(zoom){
    const [u,v]=this.subject()
    this.scale(zoom,clamp(u),clamp(v))
  }
}
// The render target clips every layer, including point sprites and the
// screen-space sea, to the same region. The border retains bokeh highlights
// and allows small movements within the current high resolution exposure.
export function filmWindow(state,w,h,max=16384){
  const zoom=Math.max(1,Math.min(state.zoom*.858,max/Math.max(w,h)))
  const W=Math.round(w*zoom),H=Math.round(h*zoom)
  const x=clamp(Math.round(state.x*W-.5*w),0,W-w)
  const y=clamp(Math.round((1-state.y)*H-.5*h),0,H-h)
  return {x,y,W,H,w,h}
}
export function covers(rect,state){
  if(!rect)return false
  const {x,y,W,H,w,h}=rect
  const r=.5/state.zoom
  return (state.x-r)*W>=x-.45&&(state.x+r)*W<=x+w+.45&&
    (1-state.y-r)*H>=y-.45&&(1-state.y+r)*H<=y+h+.45
}
export function needsRefinement(rect,state,maxSpan){
  if(state.zoom<1.29)return false
  if(!covers(rect,state))return true
  return Math.max(rect.W,rect.H)<maxSpan-1&&state.zoom>rect.W/rect.w*1.44
}
function plate(w,h){
  return new T.WebGLRenderTarget(w,h,{
    depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType),
    depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
  })
}
const vertexShader=`
  varying vec2 coords;
  void main(){
    coords=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`

const fragmentShader=`
  varying vec2 coords;
  uniform sampler2D film;
  uniform sampler2D range,referenceDepth;
  uniform vec4 crop;
  uniform vec3 windowUV;
  uniform vec2 focus;
  uniform vec2 pixel;
  uniform vec3 metric;
  uniform vec3 control;
  uniform float saving;
  float eyeDistance(float d){
    return metric.x*metric.y/(metric.y-d*(metric.y-metric.x));
  }
  float distanceTo(vec2 p){return eyeDistance(texture2D(range,p).x);}
  vec3 look(vec3 c,float tone){
    float grey=dot(c,vec3(.228,.686,.086));
    float highlight=smoothstep(.56,.97,grey);
    float shade=1.-smoothstep(.0,.52,grey);
    if(tone>.5&&tone<1.5){
      c=mix(vec3(grey),c,1.068);
      c*=vec3(1.194,1.053,.885);
      c+=vec3(.103,.053,.008)*grey+vec3(.079,.026,.0)*highlight;
      c+=vec3(.033,.019,.009)*shade;
    }else if(tone>1.5&&tone<2.5){
      c=mix(vec3(grey),c,1.19)*vec3(.874,1.057,1.109);
      c+=vec3(-.014,.037,.046)*(1.-highlight);
      c+=vec3(.076,.074,.119)*highlight;
      c=(c-.37)*1.137+.37;
    }else if(tone>2.5){
      float silver=clamp(grey+.167*c.r-.112*c.b,0.,1.);
      silver=.38*silver+.62*smoothstep(.028,.883,silver);
      c=mix(vec3(.017,.034,.05),vec3(1.037,1.018,.968),silver);
    }
    return c;
  }
  void main(){
    vec2 q=coords;
    if(saving>.5)q.y=1.-q.y; // WebGL readback rows run bottom to top
    vec2 uv=(windowUV.xy+(q-.5)/windowUV.z-crop.xy)*crop.zw;
    vec3 c=texture2D(film,uv).rgb;
    float f=eyeDistance(texture2D(referenceDepth,focus).x);
    float d=distanceTo(uv);
    float field=control.x;
    // Circle of confusion, relative to the selected plane. Keep the
    // foreground contour clean while the distant caustics become bokeh.
    float delta=max(0.,abs(1.-f/d)*metric.z-3.);
    float blur=smoothstep(0.,131.,delta)*.74+.26*smoothstep(11.,566.,delta);
    float radius=blur*field;
    if(radius>.06){
      vec3 sum=c*.235;
      float total=.235;
      vec2 axis=vec2(1.,0.);
      float lod=max(0.,log2(max(1.,radius))*.71-.56);
      for(int i=0;i<24;i++){
        float ring=sqrt((float(i)+.42)/24.);
        vec2 p=uv+axis*pixel*ring*radius;
        axis=mat2(-.7373689,.6754903,-.6754903,-.7373689)*axis;
        float fd=distanceTo(p);
        // Protect the focused plane, not every out-of-focus silhouette.
        float coc=abs(1.-f/fd)*metric.z;
        float protectedEdge=1.-smoothstep(2.,49.,min(coc,delta));
        float k=1.-.994*protectedEdge*smoothstep(.0,65.,abs(fd-d));
        vec3 v=texture2DLodEXT(film,p,lod).rgb;
        float light=dot(v,vec3(.243,.646,.111));
        k*=1.+1.74*smoothstep(.56,1.,light);
        sum+=v*k;
        total+=k;
      }
      c=mix(c,sum/total,smoothstep(.0,1.52,radius));
    }
    if(field>0.&&radius<1.5){
      vec3 blurred=texture2DLodEXT(film,uv,1.43).rgb;
      c+=.163*(c-blurred)*(1.-smoothstep(.12,1.5,radius));
    }
    c=look(c,control.z);
    if(control.z>1.5&&control.z<2.5){
      // A soft shoulder preserves blue gradients above the thermocline.
      c=min(c,vec3(.724))+vec3(.273)*(1.-exp(-max(c-.724,0.)/.294));
    }
    c=1.-pow(clamp(1.-c,0.,1.),vec3(exp2(.87*control.y)));
    float falloff=dot(q-.5,q-.5);
    c*=1.-falloff*falloff*(control.z>.5?.636:.217);
    float x=dot(gl_FragCoord.xy,vec2(.06711056,.00583715));
    c+=(fract(52.982*fract(x))-.5)*(control.z>2.5?.027:.005);
    gl_FragColor=vec4(c,1.);
  }`

// Inspect the actual depth coverage around a tap, including the deformation
// during a turn. The 41x41 mask is read only when a new subject is requested.
const spotShader=`
  uniform sampler2D referenceDepth;
  uniform vec2 center,reach;
  uniform vec3 metric;
  varying vec2 coords;
  void main(){
    vec2 st=center+(coords-.5)*reach;
    float raw=texture2D(referenceDepth,st).x;
    float d=metric.x*metric.y/(metric.y-raw*(metric.y-metric.x));
    float ratio=d/metric.z;
    float hit=ratio>.39&&ratio<1.55&&st.x>0.&&st.y>0.&&st.x<1.&&st.y<1.?1.:0.;
    gl_FragColor=vec4(hit,0.,0.,1.);
  }`
export function pickSubject(mask){
  const ok=(x,y)=>mask[(x+y*41)*4]>0?1:0
  let best=401,result=null
  for(let y=1;y<=39;y++)for(let x=1;x<=39;x++){
    if(!ok(x,y))continue
    const r=(x-20)**2+(y-20)**2
    if(r>=best)continue
    let score=0
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)score+=ok(x+i,y+j)
    const cost=r+(9-score)*13
    if(cost>=best||score<3)continue
    result=[(x-20)/41,(y-20)/41];best=cost
  }
  return result
}
// One immutable colour/depth exposure, then a lightweight fullscreen pass
// on every lens edit. All targets are disposed on leaving the camera.
export class Lens{
  constructor(){
    this.scene=new T.Scene()
    this.cam=new T.OrthographicCamera(-1,1,1,-1,0,2)
    const u=this.u={
      film:{value:null},range:{value:null},control:{value:new T.Vector3()},
      referenceDepth:{value:null},crop:{value:new T.Vector4()},
      metric:{value:new T.Vector3()},pixel:{value:new T.Vector2()},
      windowUV:{value:new T.Vector3()},focus:{value:new T.Vector2()},saving:{value:0}
    }
    const m=this.quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      vertexShader,fragmentShader,depthTest:false,depthWrite:false,uniforms:u
    }))
    m.frustumCulled=false
    this.scene.add(m)
    this.mask=new Uint8Array(41*41*4)
    this.probe=new T.WebGLRenderTarget(41,41,{depthBuffer:false})
    this.spot=new T.ShaderMaterial({
      vertexShader,fragmentShader:spotShader,depthTest:false,depthWrite:false,
      uniforms:{metric:u.metric,referenceDepth:u.referenceDepth,center:{value:new T.Vector2()},reach:{value:new T.Vector2()}}
    })
  }
  expose(ocean,world,prefs){
    const {camera,renderer}=ocean
    this.renderer=renderer
    const W=ocean.canvasW,H=ocean.canvasH
    const mobile=Math.min(W,H)<620||navigator.deviceMemory<=4
    const max=renderer.capabilities.maxTextureSize
    const [w,h]=fitFilm(W,H,Math.min(max,mobile?2400:3840),mobile?3630000:8340000)
    const [ox,oy]=fitFilm(W,H,Math.min(max,mobile?1920:2560),mobile?2240000:4160000)
    this.output=[ox,oy]
    clearTimeout(this.timer)
    this.rect=null
    if(this.frame?.width!==w||this.frame?.height!==h){
      this.frame?.dispose()
      this.fine?.dispose();this.fine=null
      this.frame=plate(w,h)
    }
    const gl=renderer.getContext()
    this.maxSpan=Math.min(...gl.getParameter(gl.MAX_VIEWPORT_DIMS))
    this.mobile=mobile
    this.ocean=ocean;this.world=world;this.prefs=prefs
    this.exposure(this.frame)
    this.u.referenceDepth.value=this.frame.depthTexture
    this.u.metric.value.set(camera.near,camera.far,ocean.d)
  }
  exposure(f){
    const o=this.ocean,old=o.factor
    try{
      o.factor=f.viewport.w/o.h
      o.negative=f
      o.render(0,this.world,{...this.prefs,quality:'high'})
    }finally{
      o.negative=null;o.factor=old
      this.renderer.setRenderTarget(null)
    }
  }
  ready(s){return !needsRefinement(this.rect,s,this.maxSpan)}
  autofocus(s,distance){
    const r=this.renderer,u=this.spot.uniforms
    u.center.value.set(s.fx,1-s.fy)
    u.reach.value.set(2*distance/this.ocean.canvasW/s.zoom,2*distance/this.ocean.canvasH/s.zoom)
    const mat=this.quad.material
    try{
      this.quad.material=this.spot
      r.setRenderTarget(this.probe)
      r.render(this.scene,this.cam)
      r.readRenderTargetPixels(this.probe,0,0,41,41,this.mask)
      const shift=pickSubject(this.mask)
      if(!shift)return false
      s.fx+=shift[0]*u.reach.value.x
      s.fy-=shift[1]*u.reach.value.y
      return true
    }finally{
      this.quad.material=mat
      r.setRenderTarget(null)
    }
  }
  develop(s){
    clearTimeout(this.timer)
    if(this.ready(s))return
    const w=this.frame.width,h=this.frame.height
    if(!this.fine)this.fine=plate(w,h)
    const rect=filmWindow(s,w,h,this.maxSpan)
    this.fine.viewport.set(-rect.x,-rect.y,rect.W,rect.H)
    this.exposure(this.fine)
    this.rect=rect
  }
  draw(state){
    const u=this.u,r=this.renderer
    clearTimeout(this.timer)
    if(!this.ready(state)){
      this.timer=setTimeout(()=>{this.develop(state);this.draw(state)},163)
    }
    const refined=state.zoom>=1.29&&covers(this.rect,state)
    const f=refined?this.fine:this.frame
    const {width:w,height:h}=f
    const vp=f.viewport
    u.film.value=f.texture;u.range.value=f.depthTexture
    u.crop.value.set(-vp.x/vp.z,-vp.y/vp.w,vp.z/w,vp.w/h)
    u.pixel.value.set(1/w,1/h)
    u.windowUV.value.set(state.x,1-state.y,state.zoom)
    u.focus.value.set(state.fx,1-state.fy)
    const scale=Math.min(vp.z,vp.w)/1080*Math.pow(state.zoom,-.695)
    u.control.value.set([0,3.69,7.62,13.6][state.aperture]*scale,state.exposure,state.film)
    r.render(this.scene,this.cam)
  }
  async export(state){
    this.develop(state)
    const [w,h]=this.output,r=this.renderer
    const canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d',{alpha:false})
    const raw=new Uint8Array(w*h*4)
    const target=new T.WebGLRenderTarget(w,h,{depthBuffer:false})
    try{
      this.u.saving.value=1
      r.setRenderTarget(target)
      this.draw(state)
      r.readRenderTargetPixels(target,0,0,w,h,raw)
    }finally{
      r.setRenderTarget(null)
      this.u.saving.value=0
      target.dispose()
    }
    ctx.putImageData(new ImageData(new Uint8ClampedArray(raw.buffer),w,h),0,0)
    return new Promise((resolve,reject)=>canvas.toBlob(b=>{
      canvas.width=1;canvas.height=1
      if(b)resolve(b);else reject(new Error('Image encoding failed'))
    },'image/png'))
  }
  dispose(){
    clearTimeout(this.timer)
    this.fine?.dispose()
    this.spot.dispose();this.probe.dispose()
    this.frame?.dispose()
    this.quad.material.dispose()
    this.quad.geometry.dispose()
    this.frame=null
  }
}

