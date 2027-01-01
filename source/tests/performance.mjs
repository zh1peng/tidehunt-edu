// rAF timings in a fresh browser, without the deterministic clock or overriding
// the graphics options. Label the renderer so a software fallback isn't confused
// with a hardware measurement. Run with TIDE_GPU=1 on a Windows graphics device.
import {openGame} from './classic.mjs'
import {performance} from 'node:perf_hooks'
const start=performance.now()
const width=+(process.env.WIDTH||1920)
const height=+(process.env.HEIGHT||1080)
const label=process.argv[2]||'performance'
const env=await openGame(label,{width,height,real:true,dpr:1})
const {page,state,press,click,shot,write,check,close}=env
const elapsed=()=>Math.round(performance.now()-start)
const duration=Number(process.env.DURATION)||10000
const results={width,height,bootMs:elapsed(),durations:[]}
try{
  Object.assign(results,await page.evaluate(()=>{
    const gl=document.querySelector('#sea').getContext('webgl2')
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),antialias:gl.getContextAttributes().antialias,
      version:gl.getParameter(gl.VERSION),metrics:performance.getEntriesByType('navigation').map(n=>({type:n.type,dom:n.domContentLoadedEventEnd,response:n.responseEnd,bytes:n.decodedBodySize}))}
  }))
  const sample=async(name,dur,play)=>{
    const stats=await page.evaluate(({dur,play})=>new Promise(resolve=>{
      const ticks=[],changes=[]
      let last=0,start=0,dash=500,oldSize
      const canvas=document.querySelector('#sea')
      const frame=now=>{
        if(last)ticks.push(now-last)
        if(!last)start=now
        last=now
        const ms=now-start
        if(play){
          const dx=Math.sin(ms*.00172),dy=Math.sin(ms*.00234)
          const init={pointerType:'mouse',clientX:innerWidth*(.51+.379*dx),clientY:innerHeight*(.47+.31*dy),pointerId:1,bubbles:true,button:-1,isPrimary:true}
          canvas.dispatchEvent(new PointerEvent('pointermove',init))
          if(ms>dash){
            const keys={code:'Space',key:' ',bubbles:true,cancelable:true}
            document.body.dispatchEvent(new KeyboardEvent('keydown',keys))
            document.body.dispatchEvent(new KeyboardEvent('keyup',keys))
            dash+=1950
          }
        }
        if(canvas.width!==oldSize){
          changes.push({t:Math.round(ms),width:canvas.width,height:canvas.height})
          oldSize=canvas.width
        }
        if(ms<dur)requestAnimationFrame(frame)
        else {
          const sorted=[...ticks].sort((a,b)=>a-b)
          const n=sorted.length
          const pct=v=>+sorted[Math.floor((n-1)*v)].toFixed(2)
          const mem=performance.memory
          resolve({n,ms:Math.round(ms),fps:+(n*1e3/ms).toFixed(2),medianMs:pct(.5),p95ms:pct(.95),p99ms:pct(.99),maxMs:pct(1),
            over30ms:ticks.filter(d=>d>30).length,over55ms:ticks.filter(d=>d>55).length,changes,
            heapMiB:mem?Math.round(mem.usedJSHeapSize/1048576):null})
        }
      }
      requestAnimationFrame(frame)
    }),{dur,play})
    const s=await state()
    const row={name,...stats,mode:s.mode,time:s.time,combo:s.bestCombo,meals:s.meals,layers:s.layers}
    results.durations.push(row);console.log(JSON.stringify(row))
  }
  console.log(JSON.stringify(results))
  await sample('home',duration*.65,false)
  await click('play')
  await sample('game cold',duration,true)
  if((await state()).mode==='play')await press('Escape')
  if((await state()).mode==='result'||(await state()).mode==='pause')await click('retry')
  await sample('game warm',duration,true)
  await shot('last')
  check()
}finally{
  results.allMs=elapsed()
  await write('timings',results)
  await close()
}

