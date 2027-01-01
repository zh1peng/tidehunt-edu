// Find fully enclosed background islands, a symptom of disconnected skin
// projections. Only for the magenta-matte renders produced by closeups.mjs.
import sharp from 'sharp'
import {readdir,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

export async function islands(path){
  const {data,info:{width:w,height:h}}=await sharp(path).removeAlpha().raw().toBuffer({resolveWithObject:true})
  const mask=new Uint8Array(w*h)
  for(let i=0;i<w*h;i++){
    const x=i*3
    mask[i]=+(data[x]>=228&&data[x+2]>=207&&data[x+1]<47)
  }
  assert(mask[0],'Magenta matte required')
  const stack=new Int32Array(w*h),err=[]
  let top=0
  function visit(i){
    if(mask[i]){mask[i]=0;stack[top++]=i}
  }
  for(let p=0;p<w*h;p++)if(mask[p]){
    visit(p)
    let edge=false,n=0,x0=w,x1=0,y0=h,y1=0
    while(top){
      const j=stack[--top],x=j%w,y=Math.floor(j/w)
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)
      if(!x||x===w-1||!y||y===h-1)edge=true
      n++
      if(x)visit(j-1)
      if(x<w-1)visit(j+1)
      if(y)visit(j-w)
      if(y<h-1)visit(j+w)
    }
    if(!edge&&n>1)err.push({pixels:n,left:x0,right:x1,top:y0,bottom:y1})
  }
  err.sort((a,b)=>b.pixels-a.pixels)
  return err
}
for(const folder of process.argv.slice(2)){
  const root='output/'+folder+'/'
  const counts={},report={}
  for(const file of (await readdir(root)).filter(f=>f.endsWith('.png'))){
    const err=await islands(root+file)
    counts[file]={total:err.reduce((s,r)=>s+r.pixels,0),max:err[0]?.pixels??0,
      where:err[0]?[err[0].left,err[0].top,err[0].right,err[0].bottom].join(','):''}
    report[file]=err
  }
  await writeFile(root+'seams.json',JSON.stringify(report,null,2))
  console.log(folder)
  console.table(counts)
  if(process.env.TOLERANCE){
    const tolerance=+process.env.TOLERANCE
    assert(Object.values(counts).every(c=>c.max<=tolerance))
  }
}

