import {openGame} from './classic.mjs'
const [label='ambient',...times]=process.argv.slice(2)
const {page,tick,shot,state,close,check}=await openGame(label,{gpu:true,width:+(process.env.WIDTH||1280),height:+(process.env.HEIGHT||720)})
try{
  let t=0
  for(const stamp of (times.length?times.map(Number):[0,2,5,10,17,25,34,45])){
    for(let n=t;n<stamp;n+=4){
      await page.evaluate(m=>{for(let i=0;i<m;i++)window.advanceTime(100)},Math.round(Math.min(4,stamp-n)*10))
    }
    t=stamp
    await shot('title-'+stamp)
  }
  check()
  console.log(await state())
}finally{
  await close()
}
