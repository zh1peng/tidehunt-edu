import * as T from 'three'
import {showFrame} from './show.js'

// A set of three refracted light cones tied to the actual curtain calls.
// They use the same animated surface displacement texture as the reefs.
// Clip-space placement keeps the pool on the fish after a window rotation.
const vertex=`
varying vec2 loc;
void main(){
  loc=vec2(uv.x,1.-uv.y);
  gl_Position=vec4(2.*uv-1.,.85,1.);
}`
const fragment=`
varying vec2 loc;
uniform sampler2D caustics;
uniform float clock,aspect,width;
uniform vec3 centres,levels;
float gauss(float p){return exp2(-p*p);}
vec3 shaft(float centre,float power,float shift){
  float y=loc.y;
  float base=.556+.017*power;
  float slip=(centre-.5)*.19-.031;
  float x=loc.x-centre+slip*(1.-y/base);
  float r=width*(.409+1.06*y+.19*power);
  float d=x/r;
  // Dissolve the outer fringe in the water. The light scattering along
  // each ray has finer ripple structure near the air-water interface.
  float fray=.028*sin(18.*y+shift+clock*.74);
  float q=d+fray;
  float glint=texture2D(caustics,vec2(.52+.038*q+.034*shift,.55-.034*y+.016*sin(clock*.36))).r;
  float silk=sin(d*16.+clock*.53+shift*6.)*.5+.5;
  float ripples=mix(.54,.93,silk)+.19*sin(q*43.-shift-clock*.64);
  float feather=gauss(q*1.04)*(.84+.16*gauss(q*1.846));
  float distanceGain=exp(-.91*y)*smoothstep(.0,.14,y)*(1.-smoothstep(.51,.687,y));
  float beam=feather*distanceGain*(.58+.31*glint+.32*ripples);
  float halo=gauss(x/width*.84)*gauss((y-base)/(aspect*width)*.88);
  float pool=gauss(x/width*1.11)*gauss((y-base-.068)*.87/(width*aspect)*7.);
  vec3 tint=mix(vec3(.23,.838,1.),vec3(1.,.818,.456),power);
  float density=mix(.076,.53,power);
  return tint*((.78*beam+.29*pool)*density+.15*halo*power);
}
void main(){
  vec3 light=shaft(centres.x,levels.x,.13)+shaft(centres.y,levels.y,2.61)+shaft(centres.z,levels.z,4.91);
  gl_FragColor=vec4(light,1.);
}`
export class StageLight{
  constructor(scene,map){
    const uniforms=this.u={caustics:map,clock:{value:0},aspect:{value:1},width:{value:1},centres:{value:new T.Vector3()},levels:{value:new T.Vector3()}}
    const mat=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
      transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending})
    this.screen=new T.Mesh(new T.PlaneGeometry(2,2),mat)
    this.screen.frustumCulled=false
    this.screen.renderOrder=-8.7
    scene.add(this.screen)
  }
  clear(){this.screen.visible=false}
  draw(w,t){
    this.screen.visible=true
    const u=this.u
    u.clock.value=t;u.aspect.value=w.width/w.height
    u.width.value=Math.min(.139,.176/u.aspect.value)
    for(const s of w.sites){
      u.centres.value.setComponent(s.i,s.x/w.width)
      const highlight=showFrame(w,s.i)?.power??(w.target===s ? .39 : 0)
      u.levels.value.setComponent(s.i,highlight)
    }
  }
}

