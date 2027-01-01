import * as T from 'three'
import {clamp,TAU} from '../../catalog.js'
import {StageLight} from './stage-light.js'
import {showFrame} from './show.js'

// Miniatures for the reef stage. All geometry lives in the ocean scene.
// A springy pennant is pinned along the mast. The clapper, ball and two
// sticks swing independently of the animals. All five props are pooled.
const gold=[1,.749,.273,1],bright=[1,.873,.434,1],copper=[.71,.363,.078,1]
const cord=[.955,.821,.596,2],oak=[.342,.094,.038,0],ink=[.026,.135,.189,2]
const ruby=[.88,.071,.048,2],skin=[1,.853,.663,3],black=[.041,.021,.018,0]
const white=[1,.978,.883],aqua=[.295,.812,1],warm=[1,.648,.18]
const up=[Math.PI/2,0,0]
const ease=u=>{const x=clamp(u);return x*x*(3-2*x)}
const lerp=(a,b,t)=>a+(b-a)*t
const glowAt=(t,p,w)=>Math.exp(-(((t-p)/w)**2))

function flag(group,m,material){
  m.cyl(oak,-.321,.004,0,.021,.029,1.127)
  m.cyl(gold,-.321,.493,0,.035,.042,.112)
  m.dot(bright,-.321,.575,0,.059,13)
  m.cyl(gold,-.321,-.493,0,.032,.033,.061)
  for(const y of [.39,.167,-.026])m.hoop(gold,-.321,y,0,.041,.016,up)
  group.add(m.build(material))
  const cols=46,rows=28,g=new T.PlaneGeometry(.83,.547,cols,rows)
  const pos=g.getAttribute('position'),paints=[]
  const list=[]
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows
    const x=(u-.366)*1.38, y=v-.5, a=Math.atan2(y,x)
    const star=Math.hypot(x,y)<.163+.053*Math.cos(5*a+Math.PI/2)
    const edge=i===0||j===0||i===cols||j===rows
    const paint=star?bright:edge?gold:i<3?ink:i>23?[.774,.081,.082,2]:ruby
    paints.push(...paint)
    list.push([u,v])
  }
  g.setAttribute('patina',new T.Float32BufferAttribute(paints,4))
  const cloth=new T.Mesh(g,material)
  cloth.frustumCulled=false
  group.add(cloth)
  let last
  return (t,act)=>{
    if(last===t&&!act)return
    last=t
    const speed=3.68*t
    for(let i=0;i<list.length;i++){
      const [u,v]=list[i],f=speed-u*5.31
      const sway=Math.sin(f+v*.53)
      const end=u**4*(1-2*Math.abs(.5-v))
      const flutter=.6*Math.sin(f*1.9-.31*v)
      pos.setXYZ(i,-.309+u*.849-.15*end-u*.032*(1-sway),
        .459-.55*v+u*(.042*sway-.079+.035*flutter+.072*act),
        u*(.132*sway+.028*flutter)+.012)
    }
    pos.needsUpdate=true
    g.computeVertexNormals()
  }
}
function bell(group,m,material,craft){
  m.cyl(oak,0,.321,0,.054,.061,.321)
  m.dot(gold,0,.475,0,.083,16)
  m.hoop(bright,0,.536,0,.062,.019)
  for(const y of [.184,.227,.381])m.cyl(bright,0,y,0,.07,.068,.024)
  m.dot(gold,0,.085,0,.179,16)
  m.cyl(gold,0,-.031,0,.171,.244,.294)
  m.cyl(bright,0,-.198,0,.226,.324,.181)
  m.cyl(gold,0,-.304,0,.317,.403,.088)
  for(const [y,r] of [[.098,.168],[-.162,.258],[-.243,.304],[-.335,.384]])m.hoop(bright,0,y,0,r,.025,up)
  m.cyl(black,0,-.351,0,.36,.36,.008)
  group.add(m.build(material))
  const cl=craft()
  cl.cyl(copper,0,-.231,0,.012,.019,.42)
  cl.dot(copper,0,-.428,0,.088,15)
  const tongue=cl.build(material)
  group.add(tongue)
  return (t,act,time)=>{tongue.rotation.z=.077*Math.sin(t*2.3)+act*.622*Math.sin(18*time-.86)}
}
function drum(group,m,material,craft){
  m.cyl(ruby,0,-.143,0,.43,.43,.426)
  m.cyl(skin,0,.09,0,.415,.421,.046)
  for(const y of [.063,-.349]){
    m.cyl(oak,0,y,0,.446,.446,.071)
    m.hoop(gold,0,y+.031,0,.436,.022,up)
    m.hoop(bright,0,y-.022,0,.45,.012,up)
  }
  for(let j=0;j<14;j++){
    const a=TAU*j/14
    m.dot(gold,.443*Math.cos(a),-.004,.443*Math.sin(a),.029)
    const p=[0,.5,1].map((q,i)=>[.445*Math.cos(a+q*TAU/14),i===1?-.298:.019,.445*Math.sin(a+q*TAU/14)])
    m.tube(cord,[p[0],p[1]],.012,4)
    m.tube(cord,[p[1],p[2]],.012,4)
  }
  group.add(m.build(material))
  const sticks=[]
  for(const side of [-1,1]){
    const tool=craft()
    tool.cyl(oak,0,.281,0,.025,.013,.586)
    tool.cyl(gold,0,.488,0,.031,.03,.041)
    tool.dot(ruby,0,.57,0,.074,14)
    const b=tool.build(material)
    group.add(b)
    b.position.set(side*.457,.293,.155)
    sticks.push(b)
  }
  return (t,act,time)=>{
    sticks.forEach((b,i)=>{
      const tap=glowAt(time,i?.97:.37,.103)
      b.rotation.z=(i?1:-1)*(1.311+.122*act+.365*tap)
      b.rotation.x=i?.124:-.128
      b.position.y=.287+.049*Math.sin(t*2+i)-.083*tap
    })
  }
}


export class PropShelf{
  constructor(scene,material,craft,parcelModel){
    this.scene=scene;this.material=material
    this.craft=craft;this.parcelModel=parcelModel
    this.models=new Map()
    this.light=new StageLight(scene,material.uniforms.optics)
    // Only the lantern's glass responds to its cue. Keep it visibly
    // unlit until that actor has been called, then let the light persist.
    this.fire={value:0}
    this.frosted=new T.ShaderMaterial({
      vertexShader:material.vertexShader,uniforms:{...material.uniforms,fire:this.fire},
      fragmentShader:'uniform float fire;\n'+material.fragmentShader.replace('gl_FragColor=',
        'if(coat.a>3.5)c=mix(.082*vec3(.43,.75,1.)+env*.19+vec3(.11,.21,.29)*f+pow(spot,71.),c*1.32,fire);\n  gl_FragColor='),
      transparent:true,depthWrite:true,depthTest:true,side:T.DoubleSide
    })
  }
  model(prop){
    if(this.models.has(prop))return this.models.get(prop)
    const group=new T.Group()
    let post=null
    switch(prop){
      case '灯':group.add(this.parcelModel(this.frosted,prop));break
      case '旗':post=flag(group,this.craft(),this.material);break
      case '鼓':post=drum(group,this.craft(),this.material,this.craft);break
      case '铃':post=bell(group,this.craft(),this.material,this.craft);break
      default:group.add(this.parcelModel(this.material,prop))
    }
    this.scene.add(group)
    group.traverse(p=>p.renderOrder=16)
    const props={group,post}
    this.models.set(prop,props)
    return props
  }
  clear(){this.light.clear();for(const p of this.models.values())p.group.visible=false}
  draw(o,w,time,motion){
    const {pack,who}=w.currentCard.theatre,r=w.run,p=w.player
    const t=motion?time:0
    this.light.draw(w,t)
    const d=w.width/w.height
    const radius=Math.min(w.width*.133,w.height*.122,139)
    const z=135,depth=1-z/o.d
    const holder=prop=>{
      if(r.step.ordering)return w.sites.find(site=>who[site.pick.label]===prop)
      const slot=pack.indexOf(prop)
      return w.sites[r.taken[slot]??r.kept[slot]]
    }
    for(const [index,prop] of pack.entries()){
      const site=holder(prop)
      const passing=!site&&index===r.taken.length
      if(!site&&!passing)continue
      const {group,post}=this.model(prop)
      const role=site?.prey||p
      const frame=site?showFrame(w,site.i):null
      const u=Math.max(frame?.elapsed||0,0)
      const act=frame?.power||0
      const power=act*(motion?1:.53)
      const length=role.len
      const base=passing?.85:1
      let scale=base*radius*(1+.236*power)
      const weft=w.lastGift
      const transfer=motion&&weft?.slot===index&&!!site&&!r.step.ordering
      const drift=.032*Math.sin(t*2.31+index*1.2)
      let x=role.x+(passing?Math.min(w.width*.129,length*.72)*Math.sign(o.w*.5-role.x||1):0)
      let y=passing?role.y-length*.04:role.y-length*.311-radius*(.426+drift)
      if(passing&&w.carried){
        x=w.carried.x
        y=w.carried.y-radius*.7
      }
      if(transfer){
        const lerped=ease((w.clock-weft.t)/.485)
        const arc=Math.sin(lerped*Math.PI)
        x=lerp(weft.x*w.width,x,lerped)
        y=lerp(weft.y*w.height,y,lerped)-radius*.62*arc
        scale*=.77+.23*lerped+.239*arc
      }
      const lift=power*(d<.94?.383:.286)
      const nod=.062*Math.sin(t*1.61+index*.849)
      let rx=.08,ry=.157*Math.cos(t*1.6-index*.337),rz=nod
      if(prop==='鼓'){
        rx=.357;ry=.08*Math.sin(t*1.86)
        rz*=.46
        y+=radius*(glowAt(u,.368,.083)+glowAt(u,.976,.09))*.083*power
      }else if(prop==='铃'){
        rx=-.246
        rz+=power*.71*Math.sin(u*13.24)
        x+=scale*.266*Math.sin(rz)
      }else if(prop==='旗'){
        ry=.074*Math.cos(t*1.8)
        rz+=power*.157*Math.sin(u*5.2)
        y-=scale*.33*lift
        x+=scale*.137
      }else if(prop==='球'){
        // The ball meets the muzzle on each beat. Accelerated fall and
        // an increasingly short recoil make the taps distinct.
        const k=(u-.31)/.6,first=clamp(k+1),second=clamp(k),third=clamp((k-1)*1.53)
        const arc=4*(first*(1-first)+second*(1-second)+.61*third*(1-third))
        y+=scale*(.142-.62*arc)*power
        rz+=u*3.31*power
        ry+=u*1.53*power
      }
      y-=scale*lift
      if(!passing&&d>.94)y=Math.max(o.h*.248+scale*.55,y)
      group.visible=true
      group.position.set((x-o.w/2)*depth,(o.h/2-y)*depth,z)
      group.rotation.set(rx,ry,rz)
      group.scale.setScalar(depth*scale)
      post?.(t,power,u)
      const hue=prop==='灯'||prop==='铃'?warm:aqua
      const flame=prop==='灯'?ease((u-.42)/.24):0
      if(prop==='灯')this.fire.value=flame
      o.auras.draw(x,y,scale*1.56,scale*1.48,hue,.39+.22*power+.18*flame)
      if(passing||act||flame){
        const b=scale*(1.28+.77*power)
        if(site&&act)o.bits.draw(role.x,role.y,length*2.17,length*1.253,hue,.267*power)
        if(flame)o.bits.draw(x,y,b*1.27,b*1.27,warm,.31+.28*power)
        const n=motion?7:1
        for(let j=0;j<n;j++){
          const f=(t*.61+j/n)%1
          const da=j*2.399+t*.51
          const q=scale*(.57+.33*f)
          const h=(.631-f)*scale*.74
          const spark=scale*(.085+.082*Math.sin(f*Math.PI))
          const intensity=(.65+.32*power)*Math.sin(Math.PI*f)
          o.bits.draw(x+Math.cos(da)*q,y+Math.sin(da)*q*.7+h,spark,spark,white,intensity,3,da)
        }
      }
    }
  }
}

