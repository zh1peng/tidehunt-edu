import * as T from 'three'
import { showcase } from './exhibit.js'
import { Vents } from './thermal.js'
import { greatWhite } from './apex.js'
import { Wake } from './wake.js'
import { Course } from './course.js'
import {Landmarks} from './school/term/treasure.js'
import { Membrane } from './membrane.js'
import { Kelp } from './kelp.js'
import { Manta } from './manta.js'
import { Foundry } from './foundry.js'
import { reefSchools } from './drift.js'
import { Caustics } from './caustics.js'
import { Shoal } from './fish.js'
import { Shells } from './shell.js'
import { Medusae } from './medusae.js'
import { waterPlane,plankton,baitball,rgb,Foam } from './water.js'
import { reefs,clamp,mix,damp,TAU,skins,fieldHeight } from './catalog.js'
import {bodyPoint} from './hunt.js'

const ice=[.35,.94,1], pearl=[1,.95,.78], sun=[1,.6,.16], pink=[1,.29,.44]
const seaColor=reefs.map(s=>rgb(s.water))
const skinColor=skins.map(s=>rgb(s.color).toArray())

class Scenery{
  constructor(scene,images){
    this.scene=scene;this.images=images
    this.pool=[];this.used=0
    this.shape=new T.PlaneGeometry(1,1,22,22)
  }
  show(key,x,y,len,t,z,opts={}){
    let m=this.pool[this.used++]
    if(!m){
      const mat=new T.ShaderMaterial({
        transparent:true,depthWrite:false,uniforms:{
          surface:{value:null},t:{value:0},tint:{value:new T.Vector3()},op:{value:1},
          kind:{value:0},open:{value:0},blur:{value:0}
        },
        vertexShader:`
          uniform float kind,t,open;
          varying vec2 st;
          void main(){
            st=uv;
            vec3 p=position;
            if(kind==1.){
              float a=sin(t*4.4);
              p.x*=1.+.105*a;
              p.y*=1.-.062*a;
              p.z+=cos(p.x*3.141)*cos(p.y*3.141)*.19;
              p.x+=.055*max(0.,.34-p.y)*cos(t*3.+2.5*p.y);
            }else if(kind==2.){
              if(uv.y>.46)p.y-=.35*(1.-open)*(uv.y-.46)*1.62;
              p.z+=.17*(1.-length(p.xy)*1.67);
            }else{
              p.x+=uv.y*uv.y*.044*sin(t*1.13+uv.x*3.+uv.y*2.);
              p.z+=uv.y*.11*sin(t*.91+uv.x*6.);
            }
            gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
          }`,
        fragmentShader:`
          uniform sampler2D surface;
          uniform vec3 tint;
          uniform float op,blur;
          varying vec2 st;
          void main(){
            vec4 c=texture2D(surface,st,blur);
            gl_FragColor=vec4(c.rgb*tint,c.a*op);
          }`})
      m=new T.Mesh(this.shape,mat);this.scene.add(m);this.pool.push(m)
    }
    const u=m.material.uniforms
    const map=this.images.get(key)
    u.surface.value=map;u.t.value=t;u.op.value=opts.alpha??1;u.tint.value.set(...(opts.tint||[1,1,1]))
    u.kind.value=key==='jelly'?1:key==='shell'?2:0
    u.blur.value=opts.blur||0;u.open.value=opts.open||0
    m.position.set(x,y,z);m.visible=true;m.renderOrder=opts.order??0
    m.scale.set(len,len*map.image.height/map.image.width,len)
    m.rotation.z=opts.rot||0
  }
  finish(){
    for(let i=this.used;i<this.pool.length;i++)this.pool[i].visible=false
    this.used=0
  }
}
export class Ocean {
  constructor(canvas,maps){
    this.canvas=canvas;this.images=maps
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
    this.renderer=renderer
    renderer.setClearColor('#042742')
    this.camera=new T.PerspectiveCamera(27,1,10,12000)
    this.scene=new T.Scene()
    this.optics=new Caustics()
    this.bg=waterPlane(this.scene)
    this.manta=new Manta(this.scene,this.optics.texture)
    this.bg.optics.value=this.optics.texture
    this.flock=baitball(this.scene,maps.get('sprat'))
    this.shoal=new Shoal(this.scene,maps)
    this.shells=new Shells(this.scene,maps,this.optics.texture)
    this.medusae=new Medusae(this.scene,maps)
    this.kelp=new Kelp(this.scene)
    this.vents=new Vents(this.scene,this.bg)
    this.flakes=plankton(this.scene)
    this.bits=new Foam(this.scene)
    this.auras=new Foam(this.scene)
    this.auras.mesh.renderOrder=-9
    this.wakes=new Foam(this.scene)
    this.wakes.mesh.renderOrder=7
    this.membrane=new Membrane(this.scene)
    this.swirls=[new Wake(this.scene),new Wake(this.scene)]
    this.lure=new T.Vector3()
    this.course=new Course(this.scene)
    this.landmarks=new Landmarks(this.scene,this.optics.texture,maps.get('wreck'))
    // The paired sheets emerge from behind the fin, not its front surface.
    this.swirls[1].mesh.renderOrder=1.75
    this.streakSeed=0
    this.scenery=new Scenery(this.scene,maps)
    this.offset=new T.Vector2()
    this.shake=0
    this.flash=0
    this.time=0
    this.ghost=[]
    this.wakeSeed=0
    this.trail=[]
    this.amb=0
  }
  async prime(){
    // The first hardware draw may compile ANGLE's shader specializations.
    // Fence that draw before arming input or advancing a newly started game.
    const gl=this.renderer.getContext()
    for(const key of [...new Set(reefs[0].food.concat(reefs[0].danger))]){
      this.renderer.initTexture(this.images.get(key))
    }
    if(gl.isContextLost()||!gl.fenceSync)return
    const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
    if(!fence)return
    gl.flush()
    const start=performance.now()
    try{
      while(!gl.isContextLost()&&performance.now()-start<2200){
        if(gl.clientWaitSync(fence,0,0)!==gl.TIMEOUT_EXPIRED)break
        await new Promise(resolve=>setTimeout(resolve,12))
      }
    }finally{gl.deleteSync(fence)}
  }
  reset(){
    this.shake=this.flash=this.amb=0
    this.ghost=[];this.trail=[]
    this.bits.queue=[];this.wakes.queue=[];this.auras.queue=[]
    this.membrane.clear()
    for(const swirl of this.swirls)swirl.reset()
  }
  resize(width,height,ratio){
    this.canvasW=width;this.canvasH=height
    // A physical unit is constant on both axes. Portrait retains room to dodge.
    const ar=width/height
    this.h=fieldHeight(width,height)
    this.w=this.h*ar
    this.d=this.h/(2*Math.tan(this.camera.fov*Math.PI/360))
    this.camera.position.z=this.d
    this.camera.aspect=ar
    this.camera.updateProjectionMatrix()
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(width,height,false)
    this.factor=height*ratio/this.h
  }
  fx(e,world,settings){
    const b=this.wakes,p=world.player,{x,y}=e
    if(e.type==='tidePair'){
      for(let i=0;i<e.count;i++){
        const a=i/e.count*TAU
        this.bits.add(x+17*Math.cos(a),y+21*Math.sin(a),95*Math.cos(a),89*Math.sin(a),13,.7,e.half?pearl:sun,3,{angle:a,gain:.94})
      }
    }
    if(e.type==='scoreTrial'||e.type==='ignite'||e.type==='cargo'){
      const c=e.type==='ignite'?[.756,.371,1]:e.by>1||e.rank?sun:ice
      b.ring(x,y,e.rank?184:88,c,.5)
      b.burst(x,y,e.rank?25:12,c,1.09)
      this.bits.burst(x,y,e.rank?21:7,pearl,.99)
    }else if(e.type==='wave'){
      this.reset()
      b.ring(p.x,p.y,174,ice,.69)
      b.burst(p.x,p.y,21,pearl,1.14)
    }else if(e.type==='eat'){
      this.ghost.push({...e,age:0,fromX:x,fromY:y})
      this.bits.burst(x,y,e.big?8:e.gold?7:4,e.gold||e.special?sun:ice,e.big?1:.62)
      b.ring(x,y,e.big?54:29,e.gold?sun:ice,.34)
      if(e.big)this.shake=Math.max(this.shake,2)
    }else if(e.type==='grow'||e.type==='counter'||e.type==='fever'){
      const color=e.type==='grow'?ice:sun
      b.burst(x,y,40,color,1.85)
      this.bits.burst(x,y,8,color,1.1)
      b.ring(x,y,220,color,.65);b.ring(x,y,140,pearl,.44)
      this.shake=5
    }else if(e.type==='evade'){
      b.burst(x,y,27,pearl,1.3)
      b.ring(x,y,127,ice,.43)
      this.shake=3
    }else if(e.type==='crossing'){
      const flare=[1,.51,.18]
      b.burst(x-e.dir*51,y,17,flare,1.17)
      this.bits.burst(x-e.dir*49,y,12,pearl,.9)
      b.ring(x-e.dir*46,y,97,flare,.46)
    }else if(e.type==='awaken'){
      const hue=e.key==='shell'?[.77,.51,1]:ice
      b.ring(x,y,264,hue,.86);b.burst(x,y,36,hue,1.5)
    }else if(e.type==='special'){
      const hue=e.rare?[.81,.65,1]:pearl
      b.burst(x,y,e.rare?42:26,hue,1.36);b.ring(x,y,e.rare?175:97,hue)
    }else if(e.type==='dash'){
      const side=p.visLen*.132
      this.auras.add(x,y,-e.dx*64,-e.dy*64,46, .216,ice,2,{gain:.315,stretch:.77,angle:Math.atan2(e.dy,e.dx)+Math.PI*.5})
      for(let i=0;i<23;i++){
        const v=62+Math.random()*305
        const seed=(Math.random()-.5)*2
        const dy=seed*133,trail=9+Math.random()*p.visLen*.27
        const px=x-e.dx*trail-seed*side*e.dy,py=y-e.dy*trail+seed*side*e.dx
        b.add(px,py,-v*e.dx-dy*e.dy,-v*e.dy+dy*e.dx,1.4+Math.random()**1.4*4.23,.247+Math.random()*.41,ice,1,{gain:.62})
      }
    }else if(e.type==='hit'){
      if(e.shield){
        this.membrane.strike(e,settings.motion)
        const theta=Math.atan2(e.sy-y,e.sx-x)
        const r=p.visLen*.49
        const ax=x+Math.cos(theta)*r,ay=y+Math.sin(theta)*r
        b.burst(ax,ay,16,ice,.87)
        this.bits.burst(ax,ay,5,[.32,.675,.78],.74)
      }else{
        b.burst(x,y,29,pink)
        b.ring(x,y,151,pink)
      }
      if(!e.shield){this.flash=1;this.shake=10}
    }else if(e.type==='vent'){
      b.burst(x,y,14,sun);this.shake=3.75
    }else if(e.type==='end'&&e.won){
      b.burst(p.x,p.y,74,sun,2.4)
      b.ring(p.x,p.y,Math.max(235,p.len*.68),sun,.87)
      this.bits.burst(p.x,p.y,9,pearl,1.28)
      this.shake=Math.min(this.shake,3)
    }else if(e.type==='lunge'){
      b.burst(x,y,15,pearl)
    }
    if(!settings.motion)this.shake=0
  }
  drawFish(f,len,options={}){
    const w=this.w,h=this.h,z=options.z||0,scale=1-z/this.d
    if(this.negative){
      options.flare=0;options.weak=0
      options.detail=true
      options.inspect=clamp((len*this.factor-53)/463)
    }
    return this.shoal.render(f,(f.x-w*.5)*scale,(h*.5-f.y)*scale,len*scale,options)
  }
  home(t,pointer,settings,focus){
    const w=this.w,h=this.h,portrait=w/h<=1.00001
    const px=(pointer?.x??.5)-.5,py=(pointer?.y??.5)-.5
    const m=settings.motion?1:.24
    const centerX=focus?(portrait?.5:.625):(portrait?.53:.716)
    const centerY=focus?(portrait?.32:.465):(portrait?.28:.464)
    const length=portrait?Math.min(w*.84,h*.62):Math.min(w*(focus?.51:.51),h*.997)
    const x=w*centerX+Math.sin(t*.57)*m*10+px*m*17
    const y=h*centerY+Math.sin(t*.82)*m*12+py*m*19
    const phase=t*2.86
    const f={key:'sunfin',x,y,dir:-1,phase,pitch:.13+Math.sin(t*.57)*.046-py*.094*m}
    const sc=this.scenery
    if(!focus){
      reefSchools(t,w,h,this.offset,(f,len,opts)=>this.drawFish(f,len,opts))
      this.bits.draw(x-30,y-36,length*.74,length*.57,ice,.112)
    }
    this.bg.subject.value.set(x/w,1-y/h,length,0)
    this.drawFish(f,length,{z:78,yaw:.227+Math.cos(t*.58)*.082+px*.114*m,
      roll:-.065+.069*Math.cos(t*.043+phase*.3),motion:.89,
      eyes:[clamp(this.offset.x*1.76-.23,-.83,.67)+.127*Math.tanh(6*Math.sin(t*.976)),-this.offset.y*1.32-.052*Math.sin(t*2.1)],
      bite:-.339+.073*Math.sin(3.17*t)+.46*Math.pow((1+Math.cos(t*.794+2.74))*.5,26),detail:true,haze:.017,skin:focus?.skin??settings.skin,order:10})
    if(!focus){
      const z=209,k=1-z/this.d
      sc.show('fan',(-w/2+30+px*13)*k,(-h/2+4)*k,Math.min(334,w*.23)*k,t,z,{tint:[.38,.41,.53],blur:2.5,rot:-.23,order:17})
      sc.show('fan',(w/2+px*31+27)*k,(-h/2-48)*k,Math.min(331,w*.247)*k,t+4,z,{tint:[.31,.45,.59],blur:2.16,rot:.38,order:17})
    }
  }
  drawHazards(hunt,t,dt){
    const sc=this.scenery,b=this.bits,w=this.w,h=this.h
    if(hunt.current){
      const y=hunt.current.y,flow=Math.abs(hunt.flow(y))/hunt.current.force
      this.auras.draw(w*.5,y,w*.86,112,[.19,.827,.751],.073*flow,4)
    }
    for(const a of hunt.hazards){
      const x=a.x-w/2,y=h/2-a.y
      if(a.type==='jelly'){
        this.medusae.show(a,hunt,t,this.d,this.auras,this.factor)
      }else if(a.type==='shell'){
        this.shells.show(a,hunt,t,dt,this.d,this.bits,this.auras)
      }else{
        this.vents.show(a,hunt,t,dt,this.d,this.wakes,this.auras,this.detail)
      }
    }
    const side=66,edge=42
    if(hunt.level===1){
      sc.show('weed',-w/2,-h/2+edge,274,t,side,{tint:[.4,.56,.59],blur:1.67,order:16})
      sc.show('weed',w/2+30,-h/2+edge,285,t+5,side,{tint:[.32,.47,.58],blur:1.44,order:16})
    }else if(hunt.level===0||hunt.level===2){
      sc.show('fan',-w/2,-h/2,193,t,side,{tint:[.65,.59,.63],blur:1.78,order:16})
    }
  }
  // Post-game poses live only in presentation. The landed bite, time and
  // score in Hunt stay frozen while the victory animation follows through.
  outroPose(world,settings){
    const p=world.player,t=world.outro||0,won=world.done.won
    const length=mix(p.visLen,p.len,1-Math.exp(-t*4.5))
    const ease=clamp(t/(world.level===5?1.45:1.13))
    const k=ease*ease*(3-2*ease)
    const radius=Math.min(this.w*.47,length*.57)
    const aimX=clamp(p.x+p.dir*144,radius,this.w-radius)
    const safeX=mix(aimX,this.w*.5,settings.motion?.44:0)
    const safeY=clamp(p.y,this.h*.445,this.h*.734)
    const x=won?mix(p.x,safeX,k):p.x
    const y=won?mix(p.y,safeY,k):p.y+t*21
    const fit=won?Math.min(this.w*.91,length*(1+k*.153)):length
    const speed=Math.exp(-t*5)
    return {...p,x,y,turn:Math.max(0,p.turn-t*7),phase:p.phase+t*3.73,visLen:fit,len:fit,
      vx:p.vx*speed,vy:p.vy*speed,glow:p.glow*speed,feed:p.feed*speed,bite:Math.max(0,p.bite-t*.64),
      pitch:mix(p.pitch,won?-.079:.31,1-Math.exp(-t*3.68))}
  }
  play(world,t,dt,settings){
    const b=this.bits
    const end=world.outro||0
    const p=world.done?this.outroPose(world,settings):world.player
    const finish=world.done?.won?clamp(end/1.3):0
    this.flakes.uniforms.hull.value.set(p.x,this.h-p.y,p.visLen*.442,settings.motion?.21+.63*clamp(Math.hypot(p.vx,p.vy)/840):.12)
    this.bg.subject.value.set(p.x/this.w,1-p.y/this.h,p.visLen*1.27,1)
    this.drawHazards(world,t,dt)
    if(world.trial&&!end&&!this.negative)this.course.render(this,world,t)
    if(world.currentStep?.cast&&!end&&!this.negative)this.landmarks.perform(this,world,t,settings.motion)
    if(world.currentStep?.board&&!end&&!this.negative)this.landmarks.workshop(this,world,t,settings.motion)
    if(world.currentStep?.fleet&&!end&&!this.negative)this.landmarks.convoy(this,world,t,settings.motion)
    if(world.currentStep?.signal&&!end&&!this.negative)this.landmarks.transmit(this,world,t,settings.motion)
    if(world.mailFlight&&!end&&!this.negative)this.landmarks.post(this,world,t,settings.motion)
    if(world.currentStep?.post&&!end&&!this.negative)this.landmarks.deliver(this,world,t,settings.motion)
    if(world.trip?.term&&world.currentStep?.kind==='lamp'&&!end&&!this.negative)this.landmarks.festival(this,world,t,settings.motion)
    if(world.trip?.term&&world.leg==='gift'&&!end&&!this.negative)this.landmarks.draw(this,world,t,settings.motion)
    if(world.level===4)this.shoal.setVents(this.vents.warp,this.w,this.h)
    for(const f of world.fish){
      const countable=f.drifter||f.tagged&&world.isLesson&&['sort','survey','school','quota','census','fleet','cast'].includes(world.currentStep?.kind)
      const z=countable?79:-48+(f.id%11)*2.56
      const play=end?{...f,x:f.x+f.vx*end*.4,y:f.y+f.vy*end*.4,phase:f.phase+end*2.1}:f
      const mesh=this.drawFish(play,f.len,{individual:f.id,detail:f.key==='shark',haze:f.distant?.61:f.tagged?.025:.072+(f.id%7)*.008+finish*.52,alpha:f.distant?.34:1-finish*.67,order:countable?14:2,z,flare:f.mode==='windup'?.11+Math.sin(f.wait*25)*.1:0,
        bite:f.mode==='charge'?.94:undefined,tint:f.gold?[1.31,1.05,.48]:undefined})
      if(end)continue
      if(world.school&&(f.light||f.tagged)&&!this.negative){
        const a=.73+.19*Math.sin(t*3.86+f.id)
        const light=f.gold?sun:pearl
        this.auras.draw(f.x,f.y,f.len*1.54,f.len*.95,light,(f.tagged?.31:.42)*a)
        if(f.light)this.wakes.draw(f.x-f.dir*f.len*.47,f.y-f.len*.058,10,10,light,a*.94,3,t+f.id)
      }
      if(f.mode==='charge'&&dt&&Math.random()<dt*45){
        b.add(f.x-f.dir*f.len*.34,f.y,0,0,4,.44,ice)
      }
      if(!this.negative&&(f.supply||world.evo?.target===f||world.evo?.seek===f)){
        const food=f.supply?[.87,.48,1]:world.evo?.target===f?sun:[.47,1,.77]
        const energy=.77+.23*Math.sin(t*6.93)
        this.auras.draw(f.x,f.y,f.len*1.42,f.len*.78,food,energy*.58)
        this.wakes.draw(f.x-f.len*.316*f.dir,f.y-4,8,8,food,.91*energy,3,t)
      }
      if(f.gold){
        b.draw(f.x,f.y,f.len*.88,f.len*.63,sun,.42)
        b.draw(f.x-f.len*.21*f.dir,f.y-f.len*.11,14,16,pearl,.8,3,t)
      }
      if(f.heal&&!this.negative)b.draw(f.x,f.y,79,69,ice,.35)
      if(f.key==='angler'){
        // Reproject the bulb in model space so a bank cannot separate the
        // corona from the end of the illicium.
        const a=mesh.material.uniforms,s=a.swim.value
        const lamp=a.nature.value.w
        const q=this.lure.set(-.462-.019*s.z,.182+.013*s.z,Math.sin(f.phase-.26)*.018*s.y)
          .multiplyScalar(mesh.scale.x).applyQuaternion(mesh.quaternion).add(mesh.position)
        const scale=1-q.z/this.d
        const x=this.w*.5+q.x/scale,y=this.h*.5-q.y/scale
        const len=f.len*(.218+.049*lamp)
        const visible=Math.min(1,.17+Math.abs(Math.cos(mesh.rotation.y)))
        b.draw(x,y,len,len,pearl,.55*lamp*visible)
        b.draw(x,y,len*.26,len*.26,sun,.48*lamp*visible,3,t*.43+f.id)
      }
      if(f.key==='lantern'||f.key==='hatchet'||f.key==='viper')b.draw(f.x,f.y,55,20,ice,.22)
    }
    if(world.school&&!end&&!this.negative){
      const point=world.target||world.pointer
      if(point){
        const dx=point.x-p.x,dy=point.y-p.y,length=Math.hypot(dx,dy)
        this.auras.draw(point.x,point.y,111,92,ice,.43)
        for(let i=0;i<Math.min(27,Math.floor(length/29));i++){
          const phase=(i*29+(settings.motion?t*89%29:0))/length
          if(phase<.08||phase>.97)continue
          const k=Math.sin(phase*Math.PI)
          b.draw(p.x+dx*phase,p.y+dy*phase+4*Math.sin(9*phase-t*4)*k,6.8,6.8,pearl,.37+.54*k,3,t*.6+i)
        }
      }
      for(const site of world.sites)if(!site.gone&&!site.hidden&&!site.flock.length){
        const r=site.kind==='ruler'?39:site.boss?132:84
        this.auras.draw(site.x,site.y,r,r,site.final?sun:ice,.23+.07*Math.sin(t*2+site.i))
      }
    }
    // Wake emission follows the current charging fish.
    const boss=world.boss
    const thrust=boss?.mode==='charge'?boss:world.fish.find(f=>f.mode==='charge')
    this.swirls[0].update(end?null:p,dt,this.w,this.h,p.dash>0,world.fever>0,settings.motion?.93:.37)
    this.swirls[1].update(end?null:thrust,dt,this.w,this.h,true,false,settings.motion?.677:.27)
    if(boss)greatWhite(this,boss,t,dt,settings.motion)
    for(const f of this.ghost){
      f.age+=dt
      const k=clamp(f.age/(f.boss?.535:f.big?.225:.133))
      const a=bodyPoint(p,.35-k*.23)
      f.x=mix(f.fromX,a.x,Math.sqrt(k));f.y=mix(f.fromY,a.y,Math.sqrt(k))
      this.drawFish(f,f.len*(1-k*.91),{order:5,z:12,alpha:1-k*k,flare:k})
    }
    this.ghost=this.ghost.filter(f=>f.age<(f.boss?.535:f.big?.225:.133))
    const height=p.visLen
    const quick=Math.hypot(p.vx,p.vy)
    const moving=quick>80
    const mouth=bodyPoint(p,.4)
    if(!this.negative&&p.feed>.02)this.wakes.draw(mouth.x,mouth.y,47,40,pearl,p.feed*1.26)
    if(!this.negative&&!end&&p.immune>.01&&world.hits>0&&p.immune<2.1&&!p.shield)this.wakes.draw(p.x,p.y,height*.65,height*.63,ice,.14+.072*Math.sin(t*16),2)
    // A still image excludes the tactical shell, but the stored shield
    // and its refraction/impact animation must be intact on resume.
    if(!this.negative)this.membrane.show(p,this,dt,p.shield&&!end)
    if(world.fever&&!end)this.wakes.draw(p.x,p.y,height,height*.61,sun,.43)
    if(p.glow>0)this.wakes.draw(p.x,p.y,height,height,ice,p.glow*.7)
    if(finish>0){
      this.wakes.draw(p.x,p.y,height*1.22,height*.89,sun,.44*finish)
      if(dt>0&&Math.random()<dt*42){
        const a=Math.random()*TAU,r=height*(.37+Math.random()*.32)
        b.add(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r*.63,Math.cos(a)*32,-56-Math.random()*60,4+Math.random()*12,.61,pearl,3,{angle:a,gain:.72})
      }
    }
    if(dt>0){
      const tint=world.school&&settings.motion?world.keepsake?.tint:null
      this.wakeSeed+=dt*(moving?22:2)
      if(p.dash>0)this.wakeSeed+=dt*36
      while(this.wakeSeed>=1){
        this.wakeSeed--
        const q=bodyPoint(p,-.39)
        this.wakes.add(q.x,q.y+(Math.random()-.5)*height*.14,-p.vx*.117+Math.random()*28-14,-p.vy*.14+Math.random()*42-21,
          (2.2+Math.random()*3)*(1+world.tier*.119),.32+Math.random()*.45,world.fever?sun:ice,1,{gain:.72})
        if(tint&&!end&&moving){
          // Coloured light is cosmetic. Never change feeding, velocity or scoring.
          const large=world.leg==='free'&&!world.fever
          const phase=Math.sin(t*11+q.x*.004)*height*.058
          this.wakes.add(q.x-8*p.dir,q.y+phase,-p.vx*.21+Math.random()*25-11,-p.vy*.17-29+12*phase/height,
            (large?9:5)+Math.random()*4,(large?.82:.43)+Math.random()*.27,tint,3,{gain:large?.95:.69,angle:t})
          this.auras.draw(q.x,q.y,height*.51,height*.26,tint,.24)
        }
      }
      if(!end&&(p.dash>0||world.fever>0)){
        let a=Math.atan2(p.vy,p.vx)
        const q=bodyPoint(p,-.36)
        this.streakSeed+=dt*(p.dash>0?59:23)
        while(this.streakSeed>=1){
          this.streakSeed--
          const speed=p.dash>0?1:.66
          this.wakes.add(q.x+Math.random()*20-10,q.y+Math.random()*31-16,-p.vx*.39,-p.vy*.38,(54+Math.random()*25)*speed,.28,world.fever?sun:ice,4,{angle:a,stretch:.036,gain:.37})
        }
      }
    }
    this.drawFish(p,height*(1+p.feed*.14),{order:12,z:51,detail:true,skin:world.school?world.skin:settings.skin,
      haze:0,flare:p.glow*.19+(!end&&p.immune>0&&p.immune<1.94?.105+.092*Math.sin(t*23):0),motion:.4+clamp(quick*.0023,0,1.24)})
  }
  render(dt,game,settings,aim,focus=null,level=null){
    this.time+=dt
    this.amb+=dt*(settings.motion?1:.27)
    const t=this.time,at=this.amb,w=this.w,h=this.h
    const L=level??game?.level??focus?.level??0
    const area=reefs[L]
    const tex=this.images.get(area.id)
    const menu=game?0:1
    this.shake*=Math.exp(-dt*9.6)
    this.flash*=Math.exp(-dt*4)
    const dx=Math.sin(t*104)*this.shake,dy=Math.cos(t*130)*this.shake*.64
    this.camera.position.set(dx,dy,this.d)
    const ax=game?game.player.x/w:aim?.x??.5,ay=game?game.player.y/h:aim?.y??.5
    this.offset.x=damp(this.offset.x,ax-.5,3.1,dt)
    this.offset.y=damp(this.offset.y,.5-ay,3.1,dt)
    const bg=this.bg
    const fidelity=settings.quality==='high'?2:settings.quality==='low'||this.factor<.68?0:1
    this.detail=fidelity
    this.membrane.mesh.visible=false
    if(this.foundry)this.foundry.mesh.visible=false
    for(const swirl of this.swirls)swirl.mesh.visible=false
    this.vents.begin();this.course.hide();this.landmarks.begin(tex)
    if(L===4)this.vents.prepare()
    this.optics.update(this.renderer,at,fidelity)
    bg.lite.value=fidelity===0?1:0
    bg.field.value.set(w,h)
    bg.view.value=tex
    bg.ratio.value=w/h/(tex.image.width/tex.image.height)
    bg.t.value=at
    bg.parallax.value.copy(this.offset).multiplyScalar(settings.motion?.028:0)
    bg.parallax.value.x+=.002*Math.sin(at*.63)+dx/w
    bg.parallax.value.y+=.002*Math.cos(at*.45)+dy/h
    bg.dim.value=1-menu
    bg.hot.value=this.negative?0:this.flash;bg.area.value=L
    bg.tide.value=game?.fever?1:0
    const flok=this.flock
    flok.clock.value=at
    flok.area.value=L
    flok.anchor.value.copy(this.offset).multiplyScalar(settings.motion?1:0)
    flok.w.value=w;flok.h.value=h;flok.menu.value=menu
    flok.water.value.copy(seaColor[L])
    const parts=this.flakes.uniforms
    parts.hull.value.set(0,0,0,0)
    parts.pursuit.value.set(0,0,0,0)
    bg.umbra.value.set(0,0,0,0)
    parts.clock.value=at;parts.factor.value=this.factor
    parts.optics.value=this.optics.texture
    parts.area.value=L
    parts.field.value.set(w,h)
    const flow=game?.current
    parts.current.value.set(flow?h-flow.y:-200,flow?game.flow(flow.y)*.51:0,0)
    parts.strength.value=menu?.96:.78
    parts.cam.value.copy(this.offset).multiplyScalar(settings.motion?-.061:0)
    this.flakes.geom.setDrawRange(0,this.factor<.75?980:menu?2340:1830)
    this.manta.update(this,at,L,game,focus,seaColor[L])
    this.kelp.update(game,at,this.offset,this.optics.texture,settings.motion)
    this.bits.reset(w,h,dt);this.wakes.reset(w,h,dt);this.auras.reset(w,h,dt);this.shells.begin();this.medusae.begin()
    if(this.negative){
      // Remove the floating point effects from the exposure without
      // disturbing the particles that should continue when play resumes.
      this.wakes.c=0;this.bits.c=0
    }
    this.shoal.columnLens.set(1/(w*this.factor),1/(h*this.factor),bg.ratio.value,L)
    const vp=this.negative?.viewport
    if(vp){
      this.shoal.columnLens.x=1/vp.z;this.shoal.columnLens.y=1/vp.w
      this.shoal.columnShift.set(-vp.x/vp.z,-vp.y/vp.w)
    }else this.shoal.columnShift.set(0,0)
    this.shoal.occluder=bg.umbra.value
    this.shoal.begin(t,seaColor[L],this.optics.texture,tex,L)
    if(game)this.play(game,t,dt,settings)
    else if(focus?.kind==='cabinet'){
      this.foundry??=new Foundry(this.scene)
      this.foundry.show(this,focus,at,dt,settings.motion)
    }
    else if(focus?.kind)showcase(this,focus,at,dt,settings)
    else this.home(at,aim,settings,focus)
    this.shoal.end();this.shells.end();this.medusae.end();this.vents.end()
    this.bits.finish();this.wakes.finish();this.auras.finish();this.scenery.finish()
    this.vents.project(this.renderer,h,this.factor,fidelity)
    if(this.negative)this.renderer.setRenderTarget(this.negative)
    this.renderer.render(this.scene,this.camera)
  }
}
