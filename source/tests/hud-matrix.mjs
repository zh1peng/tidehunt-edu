import {build} from 'esbuild'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const [label='hud-matrix',dim='',kinds='']=process.argv.slice(2)
const path='output/'+label+'/'
const screens=(dim||'320x740 360x800 390x844 430x932 768x1024 1024x768 1280x720 1366x768 1920x1080 2560x1080 568x320 667x375 844x390 915x412 800x600').split(' ')
const menu=process.env.MENU==='1'
const states=(kinds||'intro tip hurt charge collector long flood paired marlin awake approach ambush weak regen growth fever final calm small illume longscore blitz endless report').split(' ')
const visual=process.env.VISUAL==='1'
const patches=[],rows=[],errors=[]
await mkdir(path,{recursive:true})
const js=await build({entryPoints:[menu?'tests/menu-samples.js':'tests/hud-samples.js'],bundle:true,write:false,format:'esm'})
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--use-gl=angle','--use-angle=d3d11','--ignore-gpu-blocklist']})
function verify(r){
  const {name,width,height,boxes,buttons,overflow}=r
  const size=width+'x'+height
  function issue(what,elements){patches.push({size,name,what,elements})}
  if(menu){
    for(const [what,items] of r.problems)issue(what,items)
    return
  }
  const fixed=['.leftHUD','.tools','.mission','.growth','.dashSlot','.tip','.ann','.prestart']
  for(let i=0;i<fixed.length;i++){
    const a=boxes[fixed[i]]
    if(!a)continue
    if(a.x<-.25||a.y<-.25||a.x+a.w>width+.5||a.y+a.h>height+.5)issue('outside',[fixed[i]])
    for(let j=i+1;j<fixed.length;j++){
      const b=boxes[fixed[j]]
      if(!b)continue
      const gapX=Math.max(a.x-b.x-b.w,b.x-a.x-a.w)
      const gapY=Math.max(a.y-b.y-b.h,b.y-a.y-a.h)
      if(gapX<0&&gapY<0)issue('collision',[fixed[i],fixed[j]])
    }
  }
  for(const b of buttons)if(b.w<43.9||b.h<43.9)issue('tiny',[b.action])
  if(overflow.length)issue('overflow',overflow)
}
try{
  const page=await browser.newPage()
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))})
  await page.route('**/matrix.html*',route=>route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><link rel="stylesheet" href="style.css"><style>*{animation:none!important;transition:none!important}</style><main id="game"><canvas id="sea"></canvas><div id="hud"></div><div id="layer"></div><div id="modal"></div></main><script type="module" src="./matrix.js"></script></html>'}))
  await page.route('**/matrix.js',route=>route.fulfill({contentType:'application/javascript',body:js.outputFiles[0].text}))
  await page.goto('http://127.0.0.1:5186/matrix.html'+(visual?'?ocean':''),{waitUntil:'domcontentloaded',timeout:18500})
  await page.waitForFunction(()=>window.ready,null,{timeout:25000})
  for(const size of screens){
    const [width,height]=size.split('x').map(Number)
    await page.setViewportSize({width,height})
    for(const key of states){
      const state=await page.evaluate(id=>window.hudFrame(id),key)
      rows.push(state)
      verify(state)
      if(visual)await page.screenshot({path:path+size+'-'+key+'.png'})
    }
    await writeFile(path+'patches.json',JSON.stringify(patches,null,2))
  }
}finally{
  await writeFile(path+'errors.json',JSON.stringify(errors,null,2))
  await writeFile(path+'measurements.json',JSON.stringify(rows,null,2))
  const report={}
  for(const p of patches){
    const key=p.what+' '+p.elements.map(v=>Array.isArray(v)?v[0]:v).join('/')
    const g=report[key]??={n:0,sizes:[],names:[]}
    if(!g.sizes.includes(p.size))g.sizes.push(p.size)
    if(!g.names.includes(p.name))g.names.push(p.name)
    g.n++
  }
  await writeFile(path+'report.json',JSON.stringify(report,null,2))
  console.log(rows.length+' states',patches.length+' layout exceptions',report)
  await browser.close()
  assert.equal(errors.length,0,JSON.stringify(errors).slice(0,1100))
  if(process.env.STRICT)assert.equal(patches.length,0)
}
