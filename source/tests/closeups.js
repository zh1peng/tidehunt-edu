// Component review scene. These poses are built with the exact same
// materials and meshes as the game at a higher apparent camera magnification.
import * as T from 'three'
import {loadMedia} from '../src/assets.js'
import {Caustics} from '../src/caustics.js'
import {Shells} from '../src/shell.js'
import {Medusae} from '../src/medusae.js'
import {Shoal} from '../src/fish.js'
import {waterPlane,Foam,rgb} from '../src/water.js'
import {reefs} from '../src/catalog.js'

async function main(){
  const images=await loadMedia(()=>{})
  const scene=new T.Scene()
  const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
  renderer.setSize(1200,646)
  renderer.setClearColor(0xff00ff)
  document.body.append(renderer.domElement)
  const camera=new T.PerspectiveCamera(27,1200/646,1,4000)
  const atlas=new Caustics()
  const causticView=new T.Scene()
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{map:{value:atlas.texture}},
    vertexShader:'varying vec2 ST;void main(){ST=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D map;varying vec2 ST;void main(){float f=texture2D(map,ST*vec2(2.,1.08)).r;gl_FragColor=vec4(vec3(f),1.);}'
  }))
  screen.frustumCulled=false
  causticView.add(screen)
  const bg=waterPlane(scene)
  bg.optics.value=atlas.texture
  const wakes=new Foam(scene),bits=new Foam(scene)
  wakes.mesh.renderOrder=-9
  const shells=new Shells(scene,images,atlas.texture)
  const medusae=new Medusae(scene,images)
  const shoal=new Shoal(scene,images)
  window.sample=(name,t=1,opt={})=>{
    scene.children.find(m=>m.renderOrder===-100).visible=!opt.matte
    atlas.update(renderer,t,opt.detail??2)
    if(name==='caustics'){renderer.render(causticView,camera);return}
    const level=opt.level??(name==='shell'?2:name==='jelly'?3:0)
    const w=opt.width||((name==='shell'||name==='jelly')?253:870)
    const h=w/(1200/646)
    const d=h/(2*Math.tan(Math.PI*camera.fov/360))
    camera.position.z=d
    camera.updateProjectionMatrix()
    const tex=images.get(reefs[level].id)
    bg.field.value.set(w,h)
    bg.view.value=tex;bg.ratio.value=w/h/(tex.image.width/tex.image.height)
    bg.dim.value=1;bg.area.value=level;bg.t.value=t
    wakes.reset(w,h,.016);bits.reset(w,h,.016)
    shells.begin();medusae.begin()
    shoal.begin(t,rgb(reefs[level].water),atlas.texture,tex,level)
    if(name==='shell'){
      for(const i of [0,1]){
        const a={x:w*(.25+i*.5),y:h*.566,type:'shell',id:i,available:!opt.closed,rare:!!i}
        shells.show(a,{width:w,height:h,seed:96+Number(!!opt.closed)},t,.016,d,bits,wakes)
      }
    }else if(name==='jelly'){
      for(const i of [0,1]){
        const a={x:w*(.254+i*.492),y:h*.343,id:i,phase:i*1.7,available:!opt.danger,rare:!!opt.rare,sting:!!opt.danger}
        medusae.show(a,{width:w,height:h},t,d,wakes,1)
      }
    }else{
      const fish={key:name,dir:opt.dir||-1,x:w*.5,y:h*.5,phase:opt.phase??t*2.86,pitch:opt.pitch??.065,vx:opt.speed??0}
      const z=22,k=1-z/d
      const animal=shoal.render(fish,0,0,w*.83*k,{detail:true,order:12,z,skin:opt.skin??0,yaw:opt.yaw??.2,roll:opt.roll??-.032,haze:.02,
        motion:opt.motion??.82,bite:opt.bite??.15})
      if(opt.regions&&!animal.material.userData.regions){
        const m=animal.material
        m.userData.regions=1
        m.fragmentShader=m.fragmentShader.replace('void main(){','void original(){')+`
          void main(){
            original();
            if(part.x>.5){
              vec3 hue=part.x>6.71?vec3(.771,.221,.555):part.x<1.5?vec3(.89,.45,.06):part.x<2.5?vec3(.69,.39,1.):part.x<3.5?vec3(1.,1.,.0):part.x<4.5?vec3(.921):part.x<5.5?vec3(.241,.862,.296):vec3(.031,.657,.761);
              gl_FragColor=vec4(hue*(.42+.58*part.z),1.);
            }else{
              gl_FragColor=vec4(min(1.,st.x*4.),1.-st.y,clamp(.5+snout.x*5.,0.,1.),1.);
            }
          }`
        m.needsUpdate=true
      }
    }
    shells.end();medusae.end();shoal.end()
    wakes.finish();bits.finish()
    renderer.render(scene,camera)
  }
  window.ready=true
}
main()

