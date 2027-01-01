// Component layout sweep complements (never replaces) the real file journey.
// Run against every generated item or its longest representative, with an
// empty ledger. No hooks, extra code or test assets enter the game bundle.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {endSizes} from '../../src/school/term/catalogue.js'
import {makeCard} from '../../src/school/program.js'
const args=process.argv.slice(2)
const tag=args[0]||'layouts'
const views=(args[1]||'320x568,568x320,390x844,768x768,1280x720').split(',')
const folder=new URL('../../output/edu-'+tag+'/',import.meta.url)
const root=new URL('../../',import.meta.url)
await mkdir(folder,{recursive:true})
const shots=new URL('review.html',folder)
const {outputFiles}=await build({entryPoints:['tests/edu/term-harness.mjs'],write:false,bundle:true,format:'iife',minify:true})
const pageText=`<meta charset=utf-8><base href="${root.href}"><link rel="stylesheet" href="style.css">
<body class="study swimming steady"><main id="game"><div id="hud" class="reduced"></div></main><style>*{animation:none!important;transition:none!important}</style><script>${outputFiles[0].text.replaceAll('</script','<\\/script')}</script>`
await writeFile(shots,pageText)
const browser=await chromium.launch({headless:true})
const issues=[]
const rows=[],max=new Map(),all=args.includes('--all')
for(const hard of [true,false])for(const [k,n] of Object.entries(endSizes)){
 const only=args.find(a=>a.startsWith('--only='))?.slice(7).split(',')
 if(only&&!only.includes(k))continue
 for(let i=0;i<n;i++){
   const id=k+'-'+i,c=makeCard(id,hard,344)
   for(const [part,s] of c.steps.entries()){
     const key=[k,hard,part,s.kind,s.picks.length,s.slots||0].join('-')
     const row={id,hard,part}
     if(all)rows.push(row)
     else{
       const score=s.ask.length*.45+s.cue.length+s.picks.reduce((a,b)=>a+b.label.length,0)*.28
       if(!max.has(key)||max.get(key).score<score)max.set(key,{row,score})
     }
   }
 }
}
if(!all)rows.push(...[...max.values()].map(v=>v.row))
const ctx=await browser.newContext({offline:true,hasTouch:true})
const page=await ctx.newPage()
page.on('pageerror',e=>console.error('page error',String(e).slice(0,230)))
try{
  await page.goto(shots.href)
  await page.evaluate(()=>document.fonts.ready)
  for(const view of views){
    const [width,height]=view.split('x').map(Number)
    await page.setViewportSize({width,height})
    const results=[]
    for(let j=0;j<rows.length;j+=48)results.push(...await page.evaluate(({set,limit})=>window.scanGrid(set,limit),{set:rows.slice(j,j+48),limit:args.includes('--initial')}))
    const grouped={}
    for(const r of results){const k=r.row.id.split('-')[0]+'/'+r.mode+'/'+r.clash[0][0];grouped[k]=(grouped[k]||0)+1}
    console.log(view,rows.length,results.length,JSON.stringify(grouped).slice(0,850))
    await writeFile(new URL(view+'.json',folder),JSON.stringify(results,null,1))
    if(results.length&&args.includes('--photos')){
      const chosen=new Set()
      for(const r of results){
        const key=r.row.id.split('-')[0]+'-'+r.mode
        if(chosen.has(key)||chosen.size>22)continue
        chosen.add(key)
        await page.evaluate(t=>window.drawCase(t.row,t.mode),r)
        await page.screenshot({path:fileURLToPath(new URL(view+'-'+key+'.png',folder))})
      }
    }
    issues.push(...results)
  }
}finally{await browser.close()}
if(issues.length)process.exitCode=1

