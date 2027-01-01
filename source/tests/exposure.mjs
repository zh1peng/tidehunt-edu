// ROI comparison on Playwright's fixed 1280 × 720 initial and equipped views.
// This checks specular headroom on the same mid-dorsal region, not an estimate
// of overall exposure from the number of saturated pixels in the whole frame.
import sharp from 'sharp'
import {writeFile} from 'node:fs/promises'
const folders=process.argv.slice(2)
const measurements=[]
for(const folder of folders){
  for(const file of ['home','completed-home']){
    const image=sharp('output/'+folder+'/'+file+'.png')
    const meta=await image.metadata()
    const k=meta.width/1280
    const {data}=await image.extract({left:Math.round(798*k),top:Math.round(281*k),width:Math.round(192*k),height:Math.round(76*k)}).removeAlpha().raw().toBuffer({resolveWithObject:true})
    let red=0,green=0,blue=0,total=0,over=0,white=0
    const levels=[]
    for(let i=0;i<data.length;i+=3){
      const r=data[i],g=data[i+1],b=data[i+2]
      red+=r>=254;green+=g>=254;blue+=b>=254
      over+=Math.max(r,g,b)>=254
      white+=Math.min(r,g,b)>=245
      levels.push(.2126*r+.7152*g+.0722*b)
      total++
    }
    levels.sort((a,b)=>a-b)
    const rate=v=>+(100*v/total).toFixed(3)
    const lum=v=>+levels[Math.floor((total-1)*v)].toFixed(2)
    measurements.push({folder,file,red:rate(red),green:rate(green),blue:rate(blue),any:rate(over),white:rate(white),median:lum(.5),p95:lum(.95)})
  }
}
console.table(measurements)
if(folders.length)await writeFile('output/'+folders.at(-1)+'/exposure.json',JSON.stringify(measurements,null,2))

