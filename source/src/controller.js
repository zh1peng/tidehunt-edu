// Standard gamepad layout. The sticks are circular even on drivers that
// report a square range. Preserve fine movement close to centre.
import {clamp} from './catalog.js'
export function stick(x,y,dead=.16){
  const len=Math.hypot(x,y)
  if(!Number.isFinite(len)||len<=dead)return {x:0,y:0}
  const live=clamp((len-dead)/(.98-dead))
  const gain=live*(.71+.29*live)/len
  return {x:x*gain,y:y*gain}
}
export function samplePad(pad){
  const axes=pad.axes
  const left=stick(axes[0],axes[1]),look=stick(axes[2],axes[3],.19)
  let mask=0
  for(let i=0;i<Math.min(17,pad.buttons.length);i++){
    const button=pad.buttons[i]
    if(button?.pressed||button?.value>.56)mask|=1<<i
  }
  const held=i=>(mask>>i)&1
  const arrowX=held(15)-held(14),arrowY=held(13)-held(12)
  const dir=arrowX||arrowY?stick(arrowX,arrowY):left
  const h=Math.abs(dir.x)>Math.abs(dir.y),peak=Math.max(Math.abs(dir.x),Math.abs(dir.y))
  const nav=peak<.42?'':h?dir.x<0?'left':'right':dir.y<0?'up':'down'
  return {...dir,look,mask,nav,active:!!(mask||dir.x||dir.y||look.x||look.y)}
}
export class Controller{
  constructor(){
    this.index=null
    this.sleep()
  }
  sleep(){
    this.mask=0;this.next=0;this.dir=''
    this.sample=null;this.blocked=this.index!==null
  }
  detach(){
    this.index=null;this.sleep()
  }
  read(pads,now){
    let unit=pads[this.index]
    if(this.index!==null&&(!unit||unit.connected===false)){
      this.detach()
      return {lost:true}
    }
    if(!unit){
      for(const p of pads){
        if(!p||p.connected===false||p.mapping!=='standard')continue
        if(samplePad(p).active){unit=p;break}
      }
    }
    if(!unit)return null
    const s=samplePad(unit)
    if(this.blocked){
      // A held confirm button must not start a second hunt after focus loss.
      if(!s.active)this.blocked=false
      return null
    }
    this.index=unit.index
    const fresh=s.mask&~this.mask
    const pressed=i=>!!(fresh&1<<i)
    const nav=s.nav
    const repeat=!!nav&&this.dir===nav&&now>=this.next
    const move=nav&&(nav!==this.dir||repeat)?nav:''
    if(move)this.next=now+(repeat?143:366)
    this.dir=nav;this.mask=s.mask;this.sample=s
    return {...s,move,repeat,pressed}
  }
  stopScroll(){
    // Release the thumbstick / D-pad before moving focus on the next page.
    this.next=Infinity
  }
}

const vectors={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}
export function spatialNext(list,i,dir){
  const [x,y]=vectors[dir]
  const a=list[i]
  if(!a)return 0
  let best=Infinity,n=i
  for(let j=0;j<list.length;j++){
    if(i===j)continue
    const b=list[j]
    const ax=b.x-a.x,ay=b.y-a.y
    const ahead=ax*x+ay*y
    if(ahead<3)continue
    const across=Math.abs(ax*y+ay*x)
    const overlap=across-(x?a.h+b.h:a.w+b.w)*.5
    const gap=ahead-(x?a.w+b.w:a.h+b.h)*.5
    // Prefer the same row. Off-diagonal controls still remain reachable if
    // there are no close neighbours (the top toolbar on the title screen).
    const cost=Math.max(0,gap)+ahead*.31+across*.47+Math.max(0,overlap)*1.35+
      (overlap>2?across>ahead*.7?136:49:0)
    if(cost<best-3){best=cost;n=j}
  }
  return n
}
const selector='button:enabled,input:enabled'
const buttons=root=>[...root.querySelectorAll(selector)].filter(el=>el.getClientRects().length&&!el.closest('[hidden],[inert]'))
const id=el=>el?.dataset.do||el?.id
function mark(el){
  el?.focus({preventScroll:true})
  if(el?.closest('.learning-page'))el.scrollIntoView({block:'nearest',inline:'nearest'})
  return el
}
const preferred=(all,screen,mode)=>{
  const key=screen==='camera'?'.shutter button':screen==='settings'?'#music':screen==='guide'?'.passage':screen==='cabinet'||screen==='book'||screen==='traits'?'[aria-pressed=true]':
    screen==='map'||screen==='skins'||screen==='trials'?'.port':mode==='choice'?'.mutation':'.gold'
  return all.find(e=>e.matches(key))||all.find(e=>e.matches('[aria-pressed=true]'))||all[0]
}
export function focusMenu(root,screen,mode,prior){
  const all=buttons(root)
  const last=prior&&all.find(e=>id(e)===prior)
  return mark(last||preferred(all,screen,mode))
}
export function moveMenu(root,action,screen,mode){
  const all=buttons(root)
  if(!all.length)return
  let el=document.activeElement
  if(!all.includes(el))el=mark(preferred(all,screen,mode))
  const i=all.indexOf(el)
  if(action==='confirm'){if(el.matches('button'))el.click();return}
  if(action==='cycle'||action==='reverse')return mark(all[(i+all.length+(action==='cycle'?1:-1))%all.length])
  if(el.matches('input[type=range]')&&(action==='left'||action==='right')){
    if(action==='left')el.stepDown(5)
    else el.stepUp(5)
    el.dispatchEvent(new Event('input',{bubbles:true}))
    el.dispatchEvent(new Event('change',{bubbles:true}))
    return el
  }
  // Always land on the first secondary action below a wide primary
  // button. Avoid accidentally routing a quick down + confirm to Home.
  if(action==='down'&&!screen&&el.matches('.passage')&&(mode==='pause'||mode==='result')){
    const next=all[i+1]
    if(next)return mark(next)
  }
  const list=all.map(b=>{
    const r=b.getBoundingClientRect()
    return {x:r.x+r.width*.5,y:r.y+r.height*.5,w:r.width,h:r.height}
  })
  return mark(all[spatialNext(list,i,action)])
}
