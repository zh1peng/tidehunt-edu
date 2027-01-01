import {clamp} from '../catalog.js'

// Origin and destination are measured only on a change of layout. Positions
// stay fractional so all travel follows the camera during a handheld resize.
function centre(root,node){
  if(!node||!node.getClientRects().length)return null
  const a=node.getBoundingClientRect(),r=root.getBoundingClientRect()
  if(!r.width||!r.height)return null
  return {x:(a.x+a.width/2-r.left)/r.width,y:(a.y+a.height/2-r.top)/r.height}
}
const place=(el,x,y)=>{
  el.style.left=(x*100).toFixed(3)+'%'
  el.style.top=(y*100).toFixed(3)+'%'
}
const effect=(node,frames,duration)=>node?.animate?.(frames,{duration,easing:'ease-out'})

export class Courier{
  constructor(hud){
    this.hud=hud
    const bag=this.bag=document.createElement('span')
    bag.className='pearl-carrier'
    bag.hidden=true
    bag.setAttribute('aria-hidden','true')
    hud.over.appendChild(bag)
    this.flights=[]
    this.loading=null
  }
  event(e,w){
    const hud=this.hud
    if(!hud.prefs.motion)return
    if(e.type==='arrange'){
      if(w.currentStep.mail&&w.last==='win')return
      const from=centre(hud.root,hud.nodes?.[w.lastSite?.i]?.querySelector('.token-face'))
        ||{x:e.x/w.width,y:e.y/w.height}
      const el=document.createElement('b')
      el.className='caught-letter'
      el.setAttribute('aria-hidden','true')
      if(w.currentStep.kind==='spell')el.classList.add('latin')
      el.textContent=e.label
      hud.over.appendChild(el)
      this.flights.push({el,from,start:w.clock,step:w.sequence,slot:e.slot})
    }
    if(e.type==='cargo'&&e.deposit)this.delivered=e.id
    if(e.type==='observe')this.census=w.lastSite.i
    if(e.type==='tidePair')this.row=w.currentStep.units.length-(e.half?2:1)
  }
  layout(w){
    const hud=this.hud,step=w.currentStep,bag=this.bag
    if(hud.prefs.motion){
      for(const f of this.flights){
        const slot=hud.clues.querySelectorAll('.clue-slots b,.mail-fragment b,.paper-line')[f.slot]
        f.to=centre(hud.root,slot||hud.clues.querySelector('mark')||hud.clues)
      }
      if(this.delivered!=null){
        const port=hud.nodes?.[this.delivered]?.querySelector('.delivery')
        effect(port,[{scale:.88},{scale:1.11},{scale:1}],336)
      }
      if(this.census!=null){
        effect(hud.aid.querySelector('[data-target="'+this.census+'"]'),[{scale:.22},{scale:1.48},{scale:1}],390)
      }
      if(this.row!=null){
        const row=hud.aid.querySelector('.array-mat')?.children[this.row]
        effect(row,[{scale:.85},{scale:1.09},{scale:1}],404)
      }
    }
    this.delivered=null;this.row=null;this.census=null
    if(step?.kind==='shell'){
      const count=w.pending.length*step.carry
      const stock=[...hud.aid.querySelectorAll('.to-share .bead-row i')]
      stock.slice(0,count).forEach(p=>p.classList.add('assigned'))
    }
    const attached=step?.kind==='shell'&&w.target?.kind==='shell'&&w.run.usable(w.target.i)
    if(!attached){
      bag.hidden=true;this.loading=null;return
    }
    // Reserve a physical bead (or one equal bag) from the stock. Leave
    // an outline in its place rather than showing the same pearl twice.
    const reserved=[...hud.aid.querySelectorAll('.to-share .bead-row i')].slice(0,step.carry)
    if(reserved.length!==step.carry){bag.hidden=true;this.loading=null;return}
    if(!this.loading){
      const from=centre(hud.root,reserved[0])
      this.loading={start:w.clock,from}
      bag.innerHTML='<i></i>'.repeat(step.carry)
      bag.classList.toggle('sealed',!!step.groups)
    }
    for(const p of reserved)p.classList.add('in-transit')
    bag.hidden=false
  }
  render(w){
    const motion=this.hud.prefs.motion
    if(this.loading&&!this.bag.hidden){
      const {start,from}=this.loading
      const t=motion&&from?clamp((w.clock-start)/.162):1
      const k=1-(1-t)**2,pt=w.player.mouth||w.player
      const x=clamp(pt.x/w.width,.103,.897)
      const y=clamp(pt.y/w.height+.023,.29,.802)
      place(this.bag,(from?.x??x)*(1-k)+x*k,(from?.y??y)*(1-k)+y*k)
    }
    for(let i=this.flights.length-1;i>=0;i--){
      const f=this.flights[i],t=(w.clock-f.start)/.39
      if(!motion||t>=1||f.step!==w.sequence||!f.to){
        f.el.remove();this.flights.splice(i,1);continue
      }
      const k=t*t*(3-2*t)
      const d=Math.sin(k*Math.PI)
      place(f.el,f.from.x*(1-k)+f.to.x*k+(f.from.x>.5?1:-1)*.037*d,
        f.from.y*(1-k)+f.to.y*k-.041*d)
      f.el.style.opacity=clamp((1-t)*3.4)
      f.el.style.scale=(1-.45*k+.112*d).toFixed(3)
    }
  }
}
