import {Lens,Composition} from './lens.js'
import {clamp} from './catalog.js'
import {bodyPoint} from './hunt.js'
import {cmd,icon} from './icons.js'

const stock=['原色','日照','冷翠','银盐']
const controls=[
  {icon:'zoom',label:'变焦',key:'zoom',min:1,max:3.5,step:.05,value:v=>v.toFixed(2).replace(/0$/,'')+'×'},
  {icon:'focus',label:'光圈',key:'aperture',min:0,max:3,step:1,value:v=>['f/16','f/5.6','f/2.8','f/1.8'][v]},
  {icon:'exposure',label:'曝光',key:'exposure',min:-1.5,max:1.5,step:.1,value:v=>(v>0?'+':'')+v.toFixed(1)}
]
const clean=x=>Math.round(x*1000)/1000
const midpoint=(p,q)=>[(p.x+q.x)*.5,(p.y+q.y)*.5]
const span=(a,b)=>Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))
const frameButton=(action,label,key)=>cmd('plate:'+action,label,key,'round')
function panel(w,paused){
  const area=w.cfg.name
  return `<section class="viewfinder" aria-label="水下相机">
    <div class="focus-sheet"></div>
    <div class="finder-lines" hidden></div>
    <div class="laser">${icon('frame')}<i>AF</i></div>
    <header class="dive-header">
      <div class="exhibit-name">${cmd('close',paused?'返回暂停菜单':'继续游戏','back')}<div>
        <h2>水下相机</h2>
        <small>${area}　<i></i>　${w.cfg.depth} M</small>
      </div></div>
      <nav>${frameButton('grid','九宫格 (G)','grid')}${frameButton('reset','重置镜头 (R)','restart')}${frameButton('clean','隐藏界面 (H)','hidden')}</nav>
    </header>
    <footer class="film-console">
      <div class="film-rack" aria-label="色调">
        ${stock.map((title,i)=>`<button data-do="tone:${i}" title="${title}"><i></i><span>${title}</span></button>`).join('')}
      </div>
      <div class="shutter">
        <button type="button" data-do="plate:shoot" aria-label="保存照片 (Space)" title="保存本地 PNG (Space)">
          <i></i>
        </button>
        <b>保存照片</b>
      </div>
      <div class="dials">
        <div class="dial-select">
          ${controls.map(({icon:name,label},i)=>`<button data-do="dial:${i}" title="${label}">
             ${icon(name)}<span>${label}</span><b></b>
          </button>`).join('')}
        </div>
        <div class="zoom-rule">${cmd('plate:minus','减小','minus','nudge')}
          <div class="scale-track"><input type="range" aria-label="变焦"></div>
          ${cmd('plate:plus','增大','plus','nudge')}
        </div>
      </div>
      <div class="framing-tip"></div><span class="developed" aria-live="polite" hidden></span>
    </footer>
    <i class="snap-light"></i>
  </section>`
}
export class Camera{
  constructor(w,paused,toast,audio,onGenerate){
    this.onGenerate=onGenerate
    this.old=paused
    this.world=w
    this.lens=new Lens()
    const eye=bodyPoint({...w.player,len:w.player.visLen||w.player.len},.266)
    this.state=new Composition(clamp(eye.x/w.width),clamp((eye.y-w.player.len*.051)/w.height))
    this.locked=true
    this.toast=toast;this.audio=audio
    this.edit=0
    this.hands=new Map()
    this.busy=false
  }
  mount(el,o,prefs,pad,touch){
    el.innerHTML=panel(this.world,this.old)
    this.ocean=o;this.prefs=prefs;this.touch=touch;this.pad=pad
    const $=q=>el.querySelector(q)
    this.root=$('.viewfinder')
    this.ring=$('.laser')
    this.tip=$('.framing-tip')
    this.notice=$('.developed')
    this.range=$('.scale-track input')
    this.sheet=$('.focus-sheet')
    this.rule=$('.finder-lines')
    this.modes=[...el.querySelectorAll('.dial-select button')]
    this.tones=[...el.querySelectorAll('.film-rack button')]
    this.bar=$('[data-do="plate:grid"]')
    this.button=$('[data-do="plate:shoot"]')
    this.range.addEventListener('input',()=>this.value(+this.range.value))
    this.sheet.addEventListener('wheel',e=>{
      e.preventDefault()
      const norm=e.deltaMode===1?17:e.deltaMode===2?innerHeight:1
      this.edit=0
      this.state.scale(this.state.zoom*Math.exp(-clamp(e.deltaY*norm,-262,262)*.00152),e.clientX/innerWidth,e.clientY/innerHeight)
      this.refresh()
    },{passive:false})
    this.sheet.addEventListener('pointerdown',e=>this.hand(e))
    this.sheet.addEventListener('pointermove',e=>this.sweep(e))
    for(const k of ['pointerup','pointercancel','lostpointercapture'])this.sheet.addEventListener(k,e=>this.lift(e))
    this.sheet.addEventListener('contextmenu',e=>e.preventDefault())
    this.expose()
  }
  expose(){
    this.hands.clear()
    this.root.classList.remove('framing')
    this.dismiss()
    this.lens.expose(this.ocean,this.world,this.prefs)
    this.focus()
    this.refresh()
  }
  focus(){
    this.locked=this.lens.autofocus(this.state,this.touch?19.2:11.4)
    this.ring.classList.toggle('open-water',!this.locked)
    this.ring.lastElementChild.textContent=this.locked?'AF':'∞'
  }
  hand(e){
    if(e.button!==0||this.hands.size===2)return
    this.sheet.setPointerCapture(e.pointerId)
    const p={x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,move:false}
    this.hands.set(e.pointerId,p)
    const [a,b]=this.hands.values()
    if(b)a.move=b.move=true
    this.root.classList.add('framing')
  }
  sweep(e){
    const p=this.hands.get(e.pointerId)
    if(!p)return
    const a=this.state
    const partner=[...this.hands.values()].find(q=>q!==p)
    const point={x:e.clientX,y:e.clientY}
    if(partner){
      const ratio=span(partner,point)/span(partner,p)
      const [u,v]=midpoint(partner,p),[x,y]=midpoint(partner,point)
      a.scale(a.zoom*ratio,u/innerWidth,v/innerHeight)
      a.pan(a.x-(x-u)/innerWidth/a.zoom,a.y-(y-v)/innerHeight/a.zoom)
    }else{
      if(Math.hypot(e.clientX-p.ox,e.clientY-p.oy)<5&&!p.move)return
      a.pan(a.x-(point.x-p.x)/innerWidth/a.zoom,a.y-(point.y-p.y)/innerHeight/a.zoom)
    }
    p.x=point.x;p.y=point.y;p.move=true
    this.refresh()
  }
  lift(e){
    const p=this.hands.get(e.pointerId)
    if(!p)return
    this.hands.delete(e.pointerId)
    if(!this.hands.size)this.root.classList.remove('framing')
    if(!p.move&&e.type==='pointerup'){
      if(this.state.clean)this.state.clean=false
      else{
        this.state.focus(e.clientX/innerWidth,e.clientY/innerHeight)
        this.focus()
        if(this.prefs.motion)this.ring.animate([{scale:1.52,opacity:.31},{scale:.86,opacity:1},{scale:1}],{duration:247})
        this.audio.bubble(834,1225,.052,.033)
      }
      this.refresh()
    }
  }
  dial(i){this.edit=i;this.refresh()}
  value(v){
    const ctrl=controls[this.edit]
    v=clean(clamp(v,ctrl.min,ctrl.max))
    if(ctrl.key==='zoom')this.state.reframe(v)
    else this.state[ctrl.key]=v
    this.refresh()
  }
  action(key,param){
    if(key==='tone'){this.state.film=+param;this.refresh();return}
    if(key==='dial'){this.dial(+param);return}
    if(key!=='plate')return
    if(param==='shoot'){this.save();return}
    const s=this.state
    if(param==='clean')s.clean=!s.clean
    if(param==='reset'){this.edit=0;s.reset();this.focus()}
    if(param==='grid')s.grid=!s.grid
    if(param==='minus'||param==='plus'){
      const ctrl=controls[this.edit]
      this.value(s[ctrl.key]+(param==='plus'?1:-1)*(this.edit===0?.25:ctrl.step))
      return
    }
    this.refresh()
  }
  keyboard(e){
    const k=e.code
    if(e.target.matches('input')&&k.startsWith('Arrow'))return
    if(!this.state.clean&&e.target.matches('button')&&['Enter','NumpadEnter'].includes(k))return
    const action={KeyH:'clean',KeyG:'grid',KeyR:'reset',Space:'shoot',Enter:'shoot',NumpadEnter:'shoot',Equal:'plus',Minus:'minus',NumpadAdd:'plus',NumpadSubtract:'minus'}
    if(action[k]){
      e.preventDefault()
      if(!e.repeat||action[k]==='plus'||action[k]==='minus')this.action('plate',action[k])
      return
    }
    if(k==='KeyL')this.dial((this.edit+1)%3)
    if(k==='KeyT')this.action('tone',(this.state.film+1)%4)
    if(k==='KeyQ'){this.state.focus(.5,.5);this.focus();this.refresh()}
    if(k.startsWith('Arrow')||['KeyW','KeyA','KeyS','KeyD'].includes(k)){
      e.preventDefault()
      const dx=k==='ArrowLeft'||k==='KeyA'?-1:k==='ArrowRight'||k==='KeyD'?1:0
      const dy=k==='ArrowUp'||k==='KeyW'?-1:k==='ArrowDown'||k==='KeyS'?1:0
      this.shift(dx*.036,dy*.036)
    }
  }
  shift(dx,dy){
    const a=this.state
    a.pan(a.x+dx/a.zoom,a.y+dy/a.zoom)
    this.refresh()
  }
  refresh(){
    const s=this.state
    this.root.classList.toggle('clean',s.clean)
    this.root.classList.toggle('zoomed',s.zoom>1.005)
    this.rule.hidden=!s.grid
    this.bar.setAttribute('aria-pressed',String(s.grid))
    for(const [i,b] of this.tones.entries())b.setAttribute('aria-pressed',String(i===s.film))
    for(const [i,b] of this.modes.entries()){
      const c=controls[i]
      b.setAttribute('aria-pressed',String(i===this.edit))
      b.lastElementChild.textContent=c.value(s[c.key])
    }
    const ctrl=controls[this.edit],input=this.range
    input.min=ctrl.min;input.max=ctrl.max;input.step=ctrl.step;input.value=s[ctrl.key]
    input.setAttribute('aria-label',ctrl.label)
    input.setAttribute('aria-valuetext',ctrl.value(s[ctrl.key]))
    input.style.setProperty('--read',100*(s[ctrl.key]-ctrl.min)/(ctrl.max-ctrl.min)+'%')
    const [u,v]=s.subject()
    this.ring.hidden=u<0||v<0||u>1||v>1||!s.aperture
    this.ring.style.left=u*100+'%';this.ring.style.top=v*100+'%'
    const hint=this.pad?'右摇杆构图 · Y 对焦 · X 保存':this.touch?'轻点对焦 · 双指缩放':s.zoom>1.02?'点击对焦 · 拖动构图':'点击对焦 · 滚轮变焦'
    this.tip.textContent=hint
    this.button.title='保存 PNG　'+this.lens.output.join(' × ')+' (Space)'
    this.lens.draw(s)
  }
  dismiss(){
    clearTimeout(this.afterSave)
    this.notice.hidden=true
    this.root.classList.remove('proof')
  }
  feedback(message){
    this.dismiss()
    this.notice.textContent=message
    this.notice.hidden=false;this.root.classList.add('proof')
    this.afterSave=setTimeout(()=>this.dismiss(),2450)
  }
  async save(){
    if(this.busy)return
    this.busy=true
    const button=this.button
    button.setAttribute('aria-busy','true')
    const white=this.root.querySelector('.snap-light')
    if(this.prefs.motion)white.animate([{opacity:0},{opacity:.47,offset:.11},{opacity:0}],{duration:341})
    this.audio.sweep(1920,338,.096,.32)
    this.audio.cue('nip',.46,1.292)
    this.audio.cue('pop',.275,.773,0,.092)
    try{
      const [w,h]=this.lens.output
      // Migration can resume before toBlob resolves. The photograph belongs
      // to the place and time at the shutter, even after the lens closes.
      const level=this.world.level,area=this.world.cfg.name
      const id=new Date().toISOString().replace(/[-:.TZ]/g,'')
      const blob=await this.lens.export(this.state)
      const a=document.createElement('a')
      a.download='潮猎-'+area+'-'+id+'.png'
      a.href=URL.createObjectURL(blob)
      document.body.appendChild(a);a.click();a.remove()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      this.onGenerate?.(level)
      if(this.lens.frame&&this.lens.output[0]===w&&this.lens.output[1]===h)this.feedback('已生成照片　'+w+' × '+h)
    }catch{this.toast('照片导出失败，请重试')}
    finally{button.removeAttribute('aria-busy');this.busy=false}
  }
  info(){
    const s=this.state
    return {zoom:clean(s.zoom),locked:this.locked,focus:[clean(s.fx),clean(s.fy)],centre:[clean(s.x),clean(s.y)],
      fStop:controls[1].value(s.aperture),ev:s.exposure,stock:stock[s.film],grid:s.grid,clean:s.clean,output:this.lens.output}
  }
  dispose(){this.dismiss();this.lens.dispose();this.hands.clear()}
}
