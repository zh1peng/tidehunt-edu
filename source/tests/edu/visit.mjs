import {openGame} from '../browser.mjs'
const [label='home',ww='1280',hh='720',...wanted]=process.argv.slice(2)
const width=+ww,height=+hh
const host=await openGame('edu-'+label,{width,height,gpu:true,reduce:true,touch:width<610})
const {page,click,shot,close,tick,state,press,errors,check}=host
try{
  const walk=wanted.length?wanted:['start','chart','lab','lab-math','album','parents','how','free','lesson','pause']
  const snap=async key=>{if(walk.includes(key)){await shot(key);console.log('snap',key)}}
  await tick(900);await snap('start')
  for(const x of ['chart','lab','album','parents','how']){
    if(!walk.includes(x)&&!(x==='lab'&&walk.includes('lab-math'))&&!(x==='chart'&&walk.includes('treasure')))continue
    await click(x)
    await snap(x)
    if(x==='chart'&&walk.includes('treasure')){
      await click('treasures')
      await snap('treasure')
      await click('gem:4');await click('show-story');await snap('example')
      await click('close')
    }
    if(x==='lab'&&walk.includes('lab-math')){
      await click('labtab:math');await snap('lab-math')
    }
    await click('close')
  }
  if(walk.some(k=>['free','lesson','pause','grow'].includes(k))){
    await click('sail');await tick(100)
    await snap('free')
    for(let t=0;t<10&&(await state()).school?.leg==='free';t++){
      const s=await state()
      if(!s.school.actionable){await tick(600);continue}
      const a=s.fish.slice().sort((a,b)=>Math.abs(a.x-s.player.x)+Math.abs(a.y-s.player.y)-Math.abs(b.x-s.player.x)-Math.abs(b.y-s.player.y))[0]
      await page.mouse.click(a.x/s.width*width,a.y/s.height*height)
      await tick(790)
      if(t===1)await snap('grow')
    }
    await tick(540)
    console.log((await state()).school)
    await snap('lesson')
    if(walk.includes('pause')){await press('Escape');await snap('pause')}
  }
  check()
}finally{
  console.log(errors)
  await close()
}
