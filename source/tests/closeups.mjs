import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import assert from 'node:assert/strict'

const folder='output/'+(process.argv[2]||'closeups')+'/'
const names=process.argv.slice(3)
if(!names.length)names.push('shell','sunfin')
await mkdir(folder,{recursive:true})
const js=await build({entryPoints:['tests/closeups.js'],bundle:true,write:false,format:'iife'})
const browser=await chromium.launch({headless:true,channel:'chromium',args:['--use-gl=angle','--use-angle=d3d11','--ignore-gpu-blocklist']})
const errors=[]
try{
  const page=await browser.newPage({viewport:{width:1200,height:646}})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.route('**/studio.html',route=>route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><body style="margin:0;overflow:hidden"><script src="./studio.js"></script></body>'}))
  await page.route('**/studio.js',route=>route.fulfill({contentType:'application/javascript',body:js.outputFiles[0].text}))
  await page.goto('http://127.0.0.1:5186/studio.html',{waitUntil:'domcontentloaded',timeout:14500})
  await page.waitForFunction(()=>window.ready,null,{timeout:15000})
  for(const name of names){
    const cases=process.env.POSE==='breath'?[-.52,-.425,-.30,-.156,.0,.33,.8].map((bite,i)=>[.2,{yaw:.26,bite,pitch:.01,roll:0,phase:1.24,matte:!!process.env.MATTE}]):process.env.POSE==='face'?(process.env.ANGLES?process.env.ANGLES.split(',').map(Number):process.env.SINGLE?[1.571,1.13]:[0,.43,.83,1.18,1.424,1.571,1.71,1.92]).map((yaw,i)=>[1.7,{yaw,bite:+(process.env.BITE||.2),pitch:0,roll:0,phase:1.71,matte:!!process.env.MATTE}]):name==='shell'?[[1,{}],[2,{closed:true}]]:name==='sunfin'?
      [[1,{}],[3,{skin:1}],[4,{skin:2}],[2,{skin:3}],[1.4,{yaw:1.25}],[.24,{bite:1,dir:1}]]:
      name==='jelly'?[[.31,{}],[.88,{rare:true}],[1.72,{danger:true}]]:[[1,{}],[2.5,{yaw:-.45,bite:.85,dir:1}]]
    for(let i=0;i<cases.length;i++){
      cases[i][1].regions=!!process.env.REGIONS
      if(process.env.SKIN)cases[i][1].skin=+process.env.SKIN
      if(process.env.PHASE)cases[i][1].phase=+process.env.PHASE
      await page.evaluate(opts=>window.sample(...opts),[name,...cases[i]])
      await page.screenshot({path:folder+name+'-'+i+'.png'})
    }
  }
  console.log('Captured '+names.join(', ')+' in '+folder)
  assert.equal(errors.length,0,JSON.stringify(errors).slice(0,1450))
}finally{
  await writeFile(folder+'errors.json',JSON.stringify(errors,null,2))
  await browser.close()
}

