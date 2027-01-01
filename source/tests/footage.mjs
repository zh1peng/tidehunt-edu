// Frame-accurate capture of real offline gameplay. This drives the same
// input devices and starts from the same blank profile as tests/campaign.
// Screens are kept separate so the video may reorder intact passages.
import {openGame} from './classic.mjs'
import {playback} from './playback.mjs'
import {timeline} from './takes.mjs'
import {voyage} from './voyage.mjs'
import {mkdir,writeFile,stat,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const label=process.argv[2]||'reel'
const preview=process.env.REEL_TEST==='1'
const fps=60
const env=await openGame(label,{gpu:true,dpr:1.5,width:1280,height:720})
const {ctx,page,folder,write,state,click,press,check,close,tick,shot}=env
const replay=playback(page)
const log=[]
const ongoing=async()=>write('cuts',log)
const filename=(id,i)=>folder+id+'/'+String(i).padStart(4,'0')+'.jpg'
const skip=(id)=>!!(process.env.REEL_ONLY&&!process.env.REEL_ONLY.split(' ').includes(id))
async function record(id,count,feed,extra={}){
  const root=folder+id+'/'
  await mkdir(root,{recursive:true})
  const preserved=!process.env.REDO&&await stat(root+'complete.json').catch(()=>false)
  if(preserved||skip(id)){
    if(preserved)log.push(JSON.parse(await readFile(root+'complete.json','utf8')))
    return false
  }
  const start=performance.now()
  const s=await state()
  const frames=preview?Math.min(count,40):count
  let sum=0
  for(let i=0;i<frames;i++){
    await feed(i,count)
    const frame=await page.screenshot({type:'jpeg',quality:95,scale:'device',timeout:12000})
    if(!i){
      const meta=await sharp(frame).metadata()
      assert.deepEqual([meta.width,meta.height],[1920,1080])
    }
    await writeFile(filename(id,i),frame)
    sum+=frame.length
  }
  const end=await state()
  const cut={id,count:frames,seconds:frames/fps,...extra,start:s.time??0,end:end.time??0,score:end.score}
  console.log(id,frames,'frames /',Math.round(performance.now()-start),'ms',Math.round(sum/1024/1024),'MiB','phase',end.mode,end.time)
  await writeFile(root+'complete.json',JSON.stringify(cut))
  log.push(cut);await ongoing();check()
  return true
}
async function prime(){
  await page.evaluate(()=>{
    // The engine is sampled at exactly two simulation ticks per frame.
    // Match the native CSS and Web Animations clocks to those same samples.
    window.filmAnimations=new WeakMap()
    window.filmTime=0
    window.drawFrame=(cmd,step=1/60)=>{
      if(cmd){
        const [clientX,clientY,dash]=cmd
        const mouse={pointerType:'mouse',clientX,clientY,pointerId:1,bubbles:true,button:-1,isPrimary:true}
        document.querySelector('#sea').dispatchEvent(new PointerEvent('pointermove',mouse))
        if(dash){
          const key={code:'Space',key:' ',bubbles:true,cancelable:true}
          document.body.dispatchEvent(new KeyboardEvent('keydown',key))
          document.body.dispatchEvent(new KeyboardEvent('keyup',key))
        }
      }
      window.advanceTime(1000*step)
      window.filmTime+=step*1000
      for(const a of document.getAnimations()){
        if(!window.filmAnimations.has(a)){
          a.pause()
          window.filmAnimations.set(a,window.filmTime)
        }
        const time=window.filmTime-window.filmAnimations.get(a)
        const end=a.effect?.getComputedTiming().endTime
        if(end!=null&&end<=time){
          if(a.playState!=='finished')a.finish()
        }else a.currentTime=time
      }
    }
  })
}
const next=async cmd=>page.evaluate(c=>window.drawFrame(c),cmd||null)
async function ahead(ms){
  const steps=Math.round(ms/50)
  for(let i=0;i<steps;i+=14)await page.evaluate(n=>{
    for(let j=0;j<n;j++)window.drawFrame(null,.05)
  },Math.min(steps-i,14))
}
async function moves(path){
  for(let i=0;i<path.length;i+=27)await replay(path.slice(i,i+27))
}
async function title(){
  await ahead(6900)
  await record('opening',216,()=>next())
}
async function photograph(show=false){
  await press('c')
  const ok=show&&await record('focus',162,async i=>{
    if(i===6)await press('g')
    if(i>=10&&i<=90){
      const u=(i-10)/80
      const value=1+2.35*u*u*(3-2*u)
      await page.locator('.scale-track input').evaluate((el,v)=>{
        el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))
      },value)
    }
    if(i===96)await press('h')
    if(i===101)await page.waitForTimeout(198)
    if(i===119){
      const [d]=await Promise.all([page.waitForEvent('download'),press('Space')])
      await d.saveAs(folder+'shutter.png')
    }
    await next()
  })
  if(!ok||preview){
    const [d]=await Promise.all([page.waitForEvent('download'),press('Space')])
    await d.delete()
  }
  await press('c')
  assert.equal((await state()).mode,'play')
}
import {scenes} from './edit-list.mjs'
async function leg(n,trial=false){
  const t=timeline(n,trial),path=t.path,key=(trial?'t':'c')+n
  await write('events-'+key,t.events)
  if(trial)await tick(2250)
  let cursor=0
  async function travel(to){
    assert.ok(to>=cursor)
    await moves(path.slice(cursor,to))
    cursor=to
  }
  for(const [id,index,num] of scenes[key]||[]){
    await travel(index)
    if(id==='photo'){await photograph(n===1);continue}
    const captured=await record(id,num*9,async i=>next(i%9?null:path[index+i/9]),{key,from:index*18})
    if(captured){
      if(preview)return
      cursor=index+num
    }else await travel(index+num)
  }
  await travel(path.length)
  const f=await state()
  assert.equal(f.score,t.score,key+' captured score')
  if(trial)assert.equal(f.trial.rank,3)
  else assert.ok(f.result?.won,key+' reached a win')
  if(!trial&&n===6){
    const got=await record('victory',253,()=>next())
    if(!got)await tick(4200)
  }else await tick(2410)
  assert.equal((await state()).mode,'result')
  check()
}

async function story(){
  await click('play')
  for(let n=1;n<=6;n++){
    await leg(n)
    if(preview)return
    if(n===1){
      await click('skins');await click('skin:1');await click('wear:1')
    }
    if(n<6)await click('next')
  }
  await click('home')
}
async function cups(){
  await click('skins');await click('skin:0');await click('wear:0')
  await click('trials');await click('track:4')
  await ahead(530)
  await record('trials',144,async i=>{
    if(i===63)await click('track:3')
    await next()
  })
  await click('track:0');await click('race:0')
  for(let n=1;n<=6;n++){
    await leg(n,true)
    if(n<6)await click('race:'+n)
  }
  await click('home')
}
async function waves(){
  await click('endless')
  const {stops}=voyage(80357,5,1)
  for(const [j,s] of stops.entries()){
    await moves(s.path)
    const current=await state()
    assert.equal(current.score,s.score)
    if(j===1)await record('adapt',147,async i=>{
      if(i===49)await page.mouse.move(606,356)
      if(i===91)await page.mouse.move(877,350)
      await next()
    })
    await press(String(s.chosen+1))
  }
  await press('Escape');await click('home')
  await click('cabinet')
  const total=(await state()).honors
  assert.equal(total.earned.length,12)
  await write('achieved',total)
  for(let i=0;i<12;i++)await click('honor:'+i)
  await click('pin:11')
  await record('crown',162,async i=>{
    if(i===10){
      const box=await page.locator('.cabinet .tank').boundingBox()
      await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5)
      await page.mouse.down()
    }else if(i>=11&&i<=98){
      const box=await page.locator('.cabinet .tank').boundingBox()
      const k=Math.sin((i-10)*Math.PI/88)
      await page.mouse.move(box.x+box.width*(.5+.207*k),box.y+box.height*(.5-.079*k))
    }
    if(i===99)await page.mouse.up()
    await next()
  })
  await press('Escape')
  await ahead(1980)
  await record('return',162,()=>next())
}
try{
  await prime();await title();await story()
  if(!preview){await cups();await waves()}
  await ongoing()
  check()
}catch(e){
  console.error(e,env.errors)
  await shot('incomplete').catch(()=>{})
  await write('exception',await state())
  throw e
}finally{await close()}
