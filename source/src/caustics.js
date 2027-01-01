import * as T from 'three'

// A small, periodic sheet of waves refracts incoming rays into a second plane.
// The packet area after projection determines irradiance. Folded wavefronts
// contribute additively. Integers in the wave vectors make all four borders
// tile exactly, including the section that projects across a neighbouring tile.
const vertexShader=`
  uniform float clock;
  varying vec2 source;
  varying vec2 slope;
  const float TAU=6.28318531;
  void wave(inout vec3 h,vec2 k,float height,float phase,float speed){
    vec2 f=k*TAU;
    float az=dot(f,source)+phase+speed*clock;
    h.x+=height*sin(az);
    h.yz+=height*f*cos(az);
  }
  void main(){
    source=position.xy;
    vec3 sheet=vec3(0.);
    wave(sheet,vec2(2.,1.),.0052,2.71, .68);
    wave(sheet,vec2(0.,3.),.00428,.89,-.76);
    wave(sheet,vec2(4.,2.),.00248,4.36, .84);
    wave(sheet,vec2(3.,-5.),.00161,1.89,-1.13);
    wave(sheet,vec2(-6.,1.),.00129,1.43,1.25);
    wave(sheet,vec2(0.,7.),.00091,4.98,-1.39);
    wave(sheet,vec2(8.,6.),.00051,1.99,-1.71);
    wave(sheet,vec2(-4.,9.),.000375,3.11,1.81);
    wave(sheet,vec2(11.,3.),.000291,.57,-1.97);
    wave(sheet,vec2(-9.,-6.),.000239,1.75, 1.42);
    wave(sheet,vec2(5.,7.),.00039, .78, -1.579);
    slope=sheet.yz;
    vec3 normal=normalize(vec3(-sheet.yz,1.));
    vec3 incident=normalize(vec3(-.062,.021,-1.));
    vec3 ray=refract(incident,normal,.75018);
    vec2 ground=source+ray.xy*(.598+sheet.x)/-ray.z;
    gl_Position=vec4(ground*2.-1.,0.,1.);
  }
`
const fragmentShader=`
  uniform float pixels;
  varying vec2 source;
  varying vec2 slope;
  void main(){
    vec2 dx=dFdx(source)*pixels,dy=dFdy(source)*pixels;
    float flux=abs(dx.x*dy.y-dx.y*dy.x);
    float e=min(flux*.177,.861);
    gl_FragColor=vec4(e,clamp(.5+slope,0.,1.)*e,1.);
  }
`

export class Caustics{
  constructor(){
    this.scene=new T.Scene()
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.01,2)
    this.camera.position.z=1
    this.shapes=[72,139,207].map(n=>new T.PlaneGeometry(1.32,1.32,n,n).translate(.5,.5,0))
    this.paint=new T.ShaderMaterial({vertexShader,fragmentShader,
      uniforms:{clock:{value:0},pixels:{value:0}},side:T.DoubleSide,
      transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending})
    this.paint.forceSinglePass=true
    this.mesh=new T.Mesh(this.shapes[1],this.paint)
    this.mesh.frustumCulled=false
    this.scene.add(this.mesh)
    this.target=new T.WebGLRenderTarget(384,384,{depthBuffer:false,stencilBuffer:false,
      wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,minFilter:T.LinearMipmapLinearFilter,
      magFilter:T.LinearFilter,generateMipmaps:true,type:T.UnsignedByteType})
    this.texture=this.target.texture
    this.texture.name='Refracted daylight'
    this.clear=new T.Color()
    this.last=-1
  }
  update(renderer,time,level=1){
    const pixels=[224,384,512][level]
    const changed=this.target.width!==pixels
    if(!changed&&time>=this.last&&time-this.last<(level===0?.058:.021))return
    this.last=time
    if(changed)this.target.setSize(pixels,pixels)
    this.mesh.geometry=this.shapes[level]
    this.paint.uniforms.clock.value=time
    this.paint.uniforms.pixels.value=pixels
    const target=renderer.getRenderTarget()
    const clear=renderer.getClearColor(this.clear)
    const alpha=renderer.getClearAlpha()
    renderer.setRenderTarget(this.target)
    renderer.setClearColor(0,1)
    renderer.render(this.scene,this.camera)
    renderer.setRenderTarget(target)
    renderer.setClearColor(clear,alpha)
  }
}

