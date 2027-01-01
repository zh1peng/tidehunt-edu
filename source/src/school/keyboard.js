// Numeric labels are not menu positions. Read a complete decimal label
// without timing out. If 5 and 54 coexist, a child can confirm 5 with
// Enter or a following operator. Any touch cancels the unfinished prefix.
const signs={'+':'＋','-':'－','*':'×','x':'×','X':'×','/':'÷','<':'＜','>':'＞','=':'＝',
  '＋':'＋','－':'－','×':'×','÷':'÷','＜':'＜','＞':'＞','＝':'＝'}
const keypad={NumpadAdd:'＋',NumpadSubtract:'－',NumpadMultiply:'×',NumpadDivide:'÷'}
const quantity=label=>String(label).match(/^([0-9]+)(?:\s*(?:画|米|厘米|页))?$/)?.[1]
export function playKey(w,e){
  if(e.ctrlKey||e.metaKey||e.altKey)return false
  const k=e.code,st=w.currentStep
  const sign=keypad[k]||signs[e.key]
  const digit=!sign&&!e.shiftKey&&/^(Digit|Numpad)[0-9]$/.test(k)?k.at(-1):''
  const confirm=(k==='Enter'||k==='NumpadEnter')&&!!w.numberEntry
  if((st?.cast||st?.board)&&['Space','NumpadEnter','Enter'].includes(k)&&!e.target?.matches?.('button,input')){
    const near=w.handOff
    if(near&&w.select(near.i))near.byHand=true
    return true
  }
  if(k==='Backspace'){w.undo();return true}
  if(!digit&&!sign&&!confirm)return false
  if(w.wait||w.done)return true
  const options=w.sites.filter(t=>!t.hidden&&!t.gone)
  const valid=options.filter(t=>quantity(t.pick.label)!=null)
  const explain=text=>{w.notice=text;w.last='step';w.revision++}
  const match=num=>valid.find(t=>quantity(t.pick.label)===num)
  if(digit){
    if(st?.board){
      // A hidden fifth numeric shortcut must never submit a model.
      explain('用方向键选，再按回车。')
      return true
    }
    if(!valid.length){
      // Keep the original position shortcuts for nonnumeric word cards.
      if(!st||st.kind!=='operation'&&!st.picks.some(p=>Object.values(signs).includes(p.label)))
        w.select((+digit+9)%10)
      else explain('请按画面上的符号。')
      return true
    }
    const num=(w.numberEntry||'')+digit
    const exact=match(num)
    if(valid.some(t=>quantity(t.pick.label).length>num.length&&quantity(t.pick.label).startsWith(num))){
      w.numberEntry=num
      explain('已输入 '+num+'。'+(exact?'可接着输，或按回车确认。':'接着输下一位。'))
    }else{
      w.numberEntry=''
      if(exact)w.select(exact.i)
      else explain('没有 '+num+'，再看看数字。')
    }
    return true
  }
  if(w.numberEntry){
    const number=match(w.numberEntry)
    w.numberEntry=''
    if(!number){explain('请先输入完整的数。');return true}
    w.select(number.i)
  }
  if(sign){
    const site=options.find(t=>t.pick.label===sign)
    if(site)w.select(site.i)
    else if(!st)return false
    else explain('这里没有这个符号。')
  }
  return true
}


// Keyboard navigation for the quantity drawing. It only changes focus.
// Confirmation follows the same button, route and physical arrival as a tap.
// The board may have two rows or a two-column grid of up to four boxes.
export function boardFocus(root,code){
  const [vx,vy]=({ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]})[code]||[0,0]
  if(!vx&&!vy)return false
  const choices=[...root.querySelectorAll('.buoy-proof:not([hidden]):enabled')].map(el=>{
    const {left,top,width,height}=el.getBoundingClientRect()
    return {el,x:left+width*.5,y:top+height*.5}
  })
  const here=choices.find(t=>t.el===root.ownerDocument.activeElement)
  let next
  if(here){
    const possible=choices.map(t=>{
      const dx=t.x-here.x,dy=t.y-here.y
      const along=dx*vx+dy*vy,off=Math.abs(dx*vy-dy*vx)
      return {t,along,cost:along+2.4*off}
    }).filter(r=>r.along>2)
    next=possible.sort((a,b)=>a.cost-b.cost)[0]?.t||here
  }else next=choices.sort((a,b)=>Math.abs(a.y-b.y)>2?a.y-b.y:a.x-b.x)[0]
  next?.el.focus({preventScroll:true})
  return true
}
