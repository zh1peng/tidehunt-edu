// Playwright uses a temporary profile. Tests always start with empty progress.
import {chromium} from 'playwright'
import {mkdir, writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const exe=process.env.TIDE_BROWSER
export const defaultGame=new URL('../潮猎·学海奇航.html',import.meta.url).href

export async function openGame(label,opts={}){
  const base=new URL(opts.url||process.env.TIDE_URL||defaultGame)
  if(opts.seed!==null)base.searchParams.set('seed',String(opts.seed||80357))
  const folder=fileURLToPath(new URL('../output/'+label+'/',import.meta.url))
  await mkdir(folder,{recursive:true})
  const width=opts.width||1280,height=opts.height||720
  const launch={headless:true}
  if(exe)launch.channel=exe
  const gpu=opts.gpu??process.env.TIDE_GPU==='1'
  if(gpu){
    launch.channel=exe||'chromium'
    launch.args=['--use-gl=angle','--use-angle=d3d11','--ignore-gpu-blocklist']
  }else{
    launch.args=['--enable-unsafe-swiftshader','--use-angle=swiftshader']
  }
  const browser=await chromium.launch(launch)
  const ctx=await browser.newContext({
    viewport:{width,height},hasTouch:!!opts.touch,
    deviceScaleFactor:opts.dpr??1,reducedMotion:opts.reduce?'reduce':'no-preference'
  })
  if(opts.init)await ctx.addInitScript(opts.init,opts.data)
  if(opts.offline)await ctx.setOffline(true)
  const page=await ctx.newPage()
  const errors=[],warnings=[],external=[]
  page.on('pageerror',error=>errors.push(String(error)))
  page.on('console',msg=>{
    const line=msg.text().slice(0,512)
    if(msg.type()==='error')errors.push(line)
    if(msg.type()==='warning')warnings.push(line)
  })
  page.on('request',r=>{
    if(/^https?:/.test(r.url())&&(base.protocol==='file:'||new URL(r.url()).origin!==base.origin))external.push(r.url())
  })
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()))
  const wait=async()=>{
    await page.waitForFunction(()=>window.advanceTime&&document.querySelector('#loading').hidden,null,{timeout:45000})
    if(!opts.real)await tick(0)
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    if(opts.classic&&await button('classic').count())await click('classic')
  }
  const tick=ms=>page.evaluate(ms=>window.advanceTime(ms),ms)
  const press=k=>page.keyboard.press(k)
  const button=id=>page.locator('[data-do="'+id+'"]:visible').last()
  const click=id=>button(id).click({timeout:15000})
  const shot=async(name,delay=0)=>{
    if(delay)await page.waitForTimeout(delay)
    await page.screenshot({path:folder+name+'.png',fullPage:false,animations:'disabled',timeout:20000})
  }
  const write=(name,data)=>writeFile(folder+name+'.json',JSON.stringify(data,null,2))
  const check=()=>{assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(warnings.filter(x=>/Missing cue/.test(x)),[])}
  const close=async()=>{
    await write('browser',{errors,warnings,external})
    await browser.close()
  }
  try{
    await page.goto(base.href,{waitUntil:'domcontentloaded',timeout:45000})
    await wait()
  }catch(e){
    console.error(errors,warnings)
    await close()
    throw e
  }
  return {browser,page,ctx,base,hasTouch:!!opts.touch,state,wait,tick,press,button,click,shot,write,errors,warnings,external,check,close,folder}
}

