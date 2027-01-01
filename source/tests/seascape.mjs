import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import assert from 'node:assert/strict'

const folder='output/'+(process.argv[2]||'seascape')+'/'
const sets=process.argv.slice(3)
if(!sets.length)sets.push('1:3','2:3','3:2','4:3','5:8','6:3')
await mkdir(folder,{recursive:true})
const js=await build({entryPoints:['tests/seascape.js'],bundle:true,write:false,format:'esm'})
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--use-gl=angle','--use-angle=d3d11','--ignore-gpu-blocklist']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:+(process.env.WIDTH||1320),height:+(process.env.HEIGHT||744)}})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/ocean.html',route=>route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><body style="margin:0;overflow:hidden"><script type="module" src="./ocean.js"></script></body>'}))
  await page.route('**/ocean.js',route=>route.fulfill({contentType:'application/javascript',body:js.outputFiles[0].text}))
  await page.goto('http://127.0.0.1:5186/ocean.html',{waitUntil:'domcontentloaded',timeout:14500})
  await page.waitForFunction(()=>window.ready,null,{timeout:15000})
  for(const set of sets){
    const [i,at,variant]=set.split(':')
    const clean=!!process.env.CLEAN
    const pos=process.env.HOVER
    const opts={level:+i-1,t:+at,variant,clean,hover:pos?pos.split(',').map(Number):undefined,quality:process.env.QUALITY||'high'}
    const state=await page.evaluate(obj=>window.sceneFrame(obj),opts)
    if(process.env.COST){
      state.timing=await page.evaluate(count=>window.cost(count),Number(process.env.COST))
      console.log(state.timing)
    }
    await writeFile(folder+set.replaceAll(':','-')+'.json',JSON.stringify(state,null,2))
    await page.screenshot({path:folder+set.replaceAll(':','-')+'.png'})
  }
  console.log('Captured '+sets.join(' ')+' in '+folder)
  assert.equal(errors.length,0,JSON.stringify(errors).slice(0,1450))
}finally{
  await writeFile(folder+'errors.json',JSON.stringify(errors,null,2))
  await browser.close()
}
