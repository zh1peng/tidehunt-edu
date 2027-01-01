import assert from 'node:assert/strict'
import {openGame} from './classic.mjs'
import {playback} from './playback.mjs'
import {route} from './route.mjs'

// Use the camera via its real DOM controls. Each request is
// [input step, optical centre (CSS px), zoom, aperture, stock, exposure, subject]
const shots=[
 [[167,630,338,3.5,2,0,.05],[233,372,418,2.35,1,1,0],[240,642,285,3.5,3,0,.1]],
 [[170,634,354,2.65,2,1,.1],[217,769,223,2.35,2,0,.2]],
 [[162,746,373,1.9,1,0,.2],[276,894,419,3.4,2,0,.15]],
 [[157,287,388,2.04,0,0,.1],[165,648,265,1.6,1,0,.2]],
 [[236,497,404,1.63,1,0,.1],[380,809,266,2.3,2,0,.15],[408,618,287,1.83,1,0,0]],
 [[504,667,336,1.95,0,0,.1,'boss'],[510,361,309,1.74,1,0,0,'boss'],
  [539,618,300,1.66,1,0,.2,'boss'],[544,903,384,1.53,0,0,.05,'boss'],
  [598,355,386,1.8,0,0,.15,'boss']]
]
const env=await openGame(process.argv[2]||'postcards',{gpu:true,dpr:1})
const {state,page,click,press,tick,close,check,shot,write,folder}=env
const book=[]
const input=playback(page)
try{
  await click('play')
  for(const [i,frames] of shots.entries()){
    const r=route(i,80357,i?1:0)
    let cursor=0
    async function travel(goal){
      while(cursor<goal){
        const end=Math.min(goal,cursor+21)
        await input(r.path.slice(cursor,end))
        cursor=end
      }
    }
    for(const [j,cx,cy,zoom,fStop,film,ev,target='player'] of frames){
      await travel(j)
      const s=await state()
      const id=(i+1)+'-'+j
      assert.equal(s.mode,'play')
      assert.ok(s[target])
      await press('c')
      if(target==='boss')await page.mouse.click(s[target].x,s[target].y)
      await page.evaluate(({fStop,film,ev,zoom})=>{
        const set=(i,v)=>{
          document.querySelector('[data-do="dial:'+i+'"]').click()
          const ruler=document.querySelector('.scale-track input')
          ruler.value=String(v)
          ruler.dispatchEvent(new Event('input',{bubbles:true}))
        }
        document.querySelector('[data-do="tone:'+film+'"]').click()
        set(2,ev);set(1,fStop);set(0,zoom)
      },{fStop,film,ev,zoom})
      const c=(await state()).camera
      const dx=Math.round((c.centre[0]*1280-cx)*c.zoom),dy=Math.round((c.centre[1]*720-cy)*c.zoom)
      if(dx||dy){
        await page.mouse.move(618-dx*.32,326-dy*.32)
        await page.mouse.down()
        await page.mouse.move(618+dx*.68,326+dy*.68,{steps:2})
        await page.mouse.up()
      }
      await page.waitForTimeout(241)
      const photo=(await state()).camera
      if(j===510||j===167||j===162||j===408)await shot(id+'-viewfinder')
      const [file]=await Promise.all([page.waitForEvent('download',{timeout:25000}),press('Space')])
      await file.saveAs(folder+id+'.png')
      await press('c')
      const back=await state()
      for(const key of ['time','score','player','fish','comboSec','meals','boss','hazards'])assert.deepEqual(back[key],s[key])
      book.push({id,area:s.area,hero:s.player,boss:s.boss,score:s.score,time:s.time,photo})
      console.log(s.area,id,photo.stock,photo.focus,photo.centre,photo.locked?'locked':'infinity')
      check()
    }
    await travel(r.path.length)
    const finish=await state()
    assert.equal(finish.score,r.score)
    assert.ok(finish.result.won)
    await tick(2400)
    if(i===0){
      await click('skins');await click('skin:1');await click('wear:1')
    }
    if(i<5)await click('next')
  }
  assert.equal((await state()).stars,18)
  if(process.env.TIDE_COLLECT){
    const {collector}=await import('./collector.mjs')
    await collector(env)
  }
  check()
}finally{
  await write('captures',book)
  await close()
}
