import {actionTicks} from './route.mjs'
export const playback=page=>async(path)=>page.evaluate(({moves,ticks})=>{
  const canvas=document.querySelector('#sea')
  for(const [clientX,clientY,boost] of moves){
    const init={pointerType:'mouse',clientX,clientY,pointerId:1,bubbles:true,button:-1,isPrimary:true}
    canvas.dispatchEvent(new PointerEvent('pointermove',init))
    if(boost){
      const keys={code:'Space',key:' ',bubbles:true,cancelable:true}
      document.body.dispatchEvent(new KeyboardEvent('keydown',keys))
      document.body.dispatchEvent(new KeyboardEvent('keyup',keys))
    }
    window.advanceTime(ticks*1000/120)
  }
},{moves:path,ticks:actionTicks})

