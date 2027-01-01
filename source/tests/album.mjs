import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
const folder='output/'+(process.argv[2]||'portfolio')+'/'
await mkdir(folder,{recursive:true})
const route=['1-167','1-233','2-170','2-217','3-162','3-276','4-157','4-165','5-236','5-408','6-504','6-539']
const browser=await chromium.launch({headless:true})
const context=await browser.newContext({hasTouch:true,viewport:{width:1440,height:810}})
const page=await context.newPage()
const faults=[]
page.on('pageerror',e=>faults.push(e.message))
page.on('request',req=>{if(/^http/.test(req.url()))faults.push(req.url())})
const go=async sel=>page.locator(sel).click({timeout:2400})
const image=async()=>page.locator('#print').evaluate(async img=>{await img.decode();return img.naturalWidth})
const grab=async id=>page.screenshot({path:folder+id+'.png',animations:'disabled'})
const press=k=>page.keyboard.press(k)
try{
  await page.goto(new URL('../潮猎·水下摄影.html',import.meta.url).href,{timeout:28000})
  assert.equal(await page.locator('#strip button').count(),12)
  await page.evaluate(()=>document.fonts.ready)
  const downloads=[]
  for(let i=0;i<route.length;i++){
    if(i)await press('ArrowRight')
    assert.equal(await image(),2560)
    const [download]=await Promise.all([page.waitForEvent('download'),go('#save')])
    const file=await readFile(await download.path())
    assert.ok(file.equals(await readFile('output/full-circle/'+route[i]+'.png')))
    downloads.push([route[i],download.suggestedFilename(),file.length])
    if(i===0||i===10)await grab('exposure'+i)
  }
  await writeFile(folder+'exact.json',JSON.stringify(downloads,null,2))
  await go('#next')
  await go('#detail');await image()
  await page.mouse.move(620,380);await page.mouse.down()
  await page.mouse.move(389,563);await page.mouse.up()
  await grab('zoom')
  await press('Escape')
  for(const [width,height] of [[390,844],[320,568],[568,320],[844,390],[768,1024],[430,932],[320,480],[393,620],[520,744],[1024,1024],[2560,1080]]){
    await page.setViewportSize({width,height})
    await page.locator('#strip button').nth(9).click()
    await image()
    const issues=await page.evaluate(()=>{
      const controls=[...document.querySelectorAll('button,.title,.eyebrow,.head,.meta')].filter(e=>e.getClientRects().length)
      const collisions=[]
      for(let n=0;n<controls.length;n++){
        const node=controls[n],a=node.getBoundingClientRect()
        if(a.x<-.05||a.y<-.05||a.right>innerWidth+.05||a.bottom>innerHeight+.05)collisions.push(['outside',node.id||node.className])
        for(let j=n+1;j<controls.length;j++){
          const b=controls[j].getBoundingClientRect()
          if(a.right>b.x+3&&a.x+3<b.right&&a.bottom>b.y+3&&a.y+3<b.bottom)collisions.push([node.id||node.className,controls[j].id||controls[j].className])
        }
      }
      return collisions
    })
    if(issues.length)faults.push([width,height,issues])
    await grab(width+'x'+height)
    await page.locator('#strip button').nth(10).click()
  }
  await page.setViewportSize({width:390,height:844})
  const send=await context.newCDPSession(page)
  const touch=(type,x)=>send.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{id:0,x,y:318}]:[]})
  await touch('touchStart',309);await touch('touchMove',132);await touch('touchEnd')
  assert.ok((await page.locator('#index').textContent()).startsWith('12'))
  await touch('touchStart',109);await touch('touchMove',318);await touch('touchEnd')
  assert.ok((await page.locator('#index').textContent()).startsWith('11'))
  await press('h')
  assert.equal(await page.locator('body').evaluate(e=>e.classList.contains('clear')),true)
  await press('Escape')
  await go('#run')
  await page.waitForFunction(()=>document.querySelector('#index').textContent.startsWith('12'),null,{timeout:8000})
  await press('Space')
  assert.equal(await page.locator('#run').getAttribute('aria-pressed'),'false')
  await writeFile(folder+'faults.json',JSON.stringify(faults,null,2))
  assert.deepEqual(faults,[])
  console.log('12/12 original photos restored byte-for-byte. All controls fit, slide timing and navigation OK.')
}finally{await browser.close()}
