import { openGame } from './classic.mjs'
import assert from 'node:assert/strict'
const env=await openGame(process.argv[2]||'orbit',{gpu:true,width:1440,height:810})
const {page,shot,tick,click,press,state,check,close}=env
async function spin(id,x,y,returnToCenter=true){
 const slot=await page.locator('.tank').boundingBox()
 const a=slot.x+slot.width*.5,b=slot.y+slot.height*.5
 await page.mouse.move(a,b);await page.mouse.down()
 await page.mouse.move(a+slot.width*x,b+slot.height*y,{steps:4})
 await tick(740);await shot(id)
 const s=await state()
 assert(Math.abs(s.display.angle)>.24)
 await page.mouse.up()
 if(returnToCenter){await tick(2160);await tick(200);await tick(1556);await tick(400)}
}
try{
 await click('book');await spin('trout',.32,.049)
 await click('specimen:shark');assert.equal((await state()).display.visible,false)
 await click('locate:2');assert.equal((await state()).selected,3)
 await spin('pearl',.195,-.092)
 await press('Escape');assert.equal((await state()).selected,'shark')
 await click('specimen:sunfin')
 await click('skins');await click('skin:3')
 await spin('aurora',-.313,.16)
 await press('Escape');assert.equal((await state()).selected,'sunfin')
 await press('Escape');await click('map')
 await click('stage:5');await spin('white',.372,.07)
 await click('stage:3');await spin('jelly',.183,.106)
 await click('stage:0');await spin('grouper',.278,.12)
 await press('Enter');assert.equal((await state()).mode,'play')
 check()
}finally{await close()}
