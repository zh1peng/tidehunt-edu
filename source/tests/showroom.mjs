import {openGame} from './classic.mjs'
import {SAVE,defaults,fishKeys} from '../src/catalog.js'
import assert from 'node:assert/strict'
const [label='showroom',dim='1440x810 390x844 844x390',kinds='map0 map1 map2 map3 map4 map5',complete='0']=process.argv.slice(2)
const screens=dim.split(' '),targets=kinds.split(' ')
const env=await openGame(label,{gpu:true,url:process.env.TIDE_URL||'http://127.0.0.1:5186/'})
const {page,wait,state,click,shot,tick,write,check,close}=env
const cases=[]
try{
  if(complete==='1'){
    const p=defaults()
    p.found=fishKeys;p.medals=p.medals.map(()=>[true,true,true]);p.high=p.high.map(()=>123456);p.fast=p.fast.map(()=>68.7)
    await page.addInitScript(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[SAVE,p])
    await page.reload();await wait();assert.equal((await state()).stars,18)
  }
  let open=''
  const show=async target=>{
    let [,id,option]=/^([a-z]+)(.*)$/.exec(target)
    if(id==='home')id=''
    if(id!==open){
      if(open)await page.keyboard.press('Escape')
      if(id)await click(id)
      open=id
    }
    if(option){
      const action=id==='book'?'specimen:'+fishKeys[+option]:id==='map'?'stage:'+option:'skin:'+option
      await click(action)
    }
    await page.evaluate(()=>document.fonts.ready)
    await tick(750)
    const s=await state()
    assert.equal(s.screen||'',id)
    return s
  }
  for(const size of screens){
    const [width,height]=size.split('x').map(Number)
    await page.setViewportSize({width,height})
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    for(const target of targets){
      const s=await show(target)
      const metrics=await page.evaluate(()=>{
        const parent=document.querySelector('.panorama')||document.querySelector('#modal>*')||document.querySelector('#layer>*')
        const markers=parent.querySelectorAll('button,.tank,.ocean-window,.voyage-info,.chart-head,.voyage-chart,.species-tag,.quest,.calligraphy,.logbook,.needs')
        return [...markers].map(el=>{
          const {x,y,width:w,height:h}=el.getBoundingClientRect()
          return {name:el.dataset.do||el.className,x,y,w,h,sw:el.scrollWidth-el.clientWidth,sh:el.scrollHeight-el.clientHeight}
        })
      })
      cases.push({size,target,metrics,selection:s.selected})
      await shot(size+'-'+target)
      console.log(size,target,s.selected)
    }
  }
  check()
}finally{await write('layout',cases);await close()}

