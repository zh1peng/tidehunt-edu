// Keep the long-form story and the compact comparison independently useful.
// No resident browser profile, no instrumentation in the distributed game.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {shopID,pairs} from '../../src/school/term/workshop.js'
import {pairings} from '../../src/school/term/bench.js'
const [tag='check-pairs',views='320x480,360x540,390x844,480x320,568x320,667x375,844x390,768x768,1280x720']=process.argv.slice(2)
const root=new URL('../../',import.meta.url),folder=new URL('output/edu-'+tag+'/',root)
await mkdir(folder,{recursive:true})
const source=`import {comparePage,coursesPage,schoolHome} from './src/school/views.js'
import {bookOf} from './src/school/term/mirror.js'
import {readLedger,mark} from './src/school/ledger.js'
import {termKeys} from './src/school/term/description.js'
import {family} from './src/school/term/profile.js'
const data=readLedger(),box=document.querySelector('#modal')
const practice=n=>{
 const log=readLedger()
 const all=[...termKeys('cn'),...termKeys('math')].flatMap(family)
 for(const t of all){
    if(Object.keys(log.goals).length>=n)break
    if(log.goals[t.goal])continue
    mark(log,t.id,'retry',undefined,true,1001,[])
 }
 return log
}
const records=[data,practice(1),practice(105),practice(450)]
const q=(e,s)=>e.querySelector(s)
const b=e=>e.getBoundingClientRect()
const clash=(e,f)=>{
  const a=b(e),r=b(f)
  return Math.min(a.right,r.right)-Math.max(a.left,r.left)>1&&Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top)>1
}
window.drawPair=(ids)=>{
 const book=bookOf(ids.map(id=>({id})))
 book.show.fill(true)
 box.innerHTML=comparePage(book,data)
 const summary=q(box,'.twin-summary')
 const win=summary.offsetHeight?summary:q(box,'.twin-compass')
 win.scrollIntoView({block:'start',inline:'nearest'})
 const roll=q(box,'.mirror-scroll')
 const {top,bottom}=b(roll)
 const errors=[]
 if(roll.scrollWidth>roll.clientWidth+1)errors.push(['overflow',roll.scrollWidth,roll.clientWidth])
 for(const a of win.querySelectorAll('article')){
    const first=q(a,'.twin-pearls')
    const end=summary===win?q(a,'strong'):q(a,'.revealed-proof>span')
    if(b(first).top<top-1||b(end).bottom>bottom+1)errors.push(['offscreen',b(first).top-top,b(end).bottom-bottom])
    for(const x of a.querySelectorAll('.twin-row')){
       // The small raised tick deliberately overhangs the highlighted
       // strand. It must have room inside the card (padding is variable).
       if(b(x).left<b(a).left||b(x).left+x.scrollWidth>b(a).right-1)errors.push(['row',x.scrollWidth-x.clientWidth])
       const dots=Array.from(x.querySelectorAll('i'))
       if(dots.some(e=>b(e).width<5))errors.push(['dot too small'])
    }
 }
 return errors
}
window.layouts=(k)=>{
 const data=records[k],errors=[]
 box.innerHTML=''
 const host=q(document,'#layer')
 host.innerHTML=schoolHome({muted:false,full:false},{value:data})
 const list=Array.from(host.querySelectorAll('.term-links button'))
 for(const [i,item] of list.entries()){
    const r=b(item)
    if(item.scrollWidth>item.clientWidth+1||r.left<0||r.right>innerWidth+1||r.bottom>innerHeight)errors.push(['home clipping',item.textContent,r.x,r.right])
    if(i&&clash(list[i-1],item))errors.push(['home clash',i])
 }
 return errors
}
window.chartList=()=>{
 const results=[]
 q(document,'#layer').innerHTML=''
 box.innerHTML=coursesPage(records[3])
 const scroll=q(box,'.course-scroll')
 for(const course of box.querySelectorAll('.course')){
   const main=q(course,'.course-main'),r=b(main)
   const listen=q(course,'.course-audio')
   const title=q(main,'strong')
   for(const e of main.querySelectorAll('strong,.course-small,.course-status')){
     if(clash(listen,e))results.push([title.textContent,e.textContent,'voice clash'])
     if(b(e).right>r.right||b(e).bottom>r.bottom||main.scrollWidth-main.clientWidth>2)results.push([title.textContent,'cut-off'])
   }
 }
 if(scroll.scrollWidth>scroll.clientWidth+1)results.push(['course scroll'])
 return results
}
`
const bundle=await build({stdin:{contents:source,resolveDir:fileURLToPath(root)},write:false,bundle:true,format:'iife',minify:true})
const html=new URL('check.html',folder)
await writeFile(html,`<meta charset=utf-8><base href="${root.href}"><link rel="stylesheet" href="style.css">
<body class="study steady"><main id="game"><div id="layer"></div><div id="modal"></div></main>
<style>*{transition:none!important;animation:none!important;scroll-behavior:auto!important}body{background:#072437}</style><script>${bundle.outputFiles[0].text.replaceAll('</script','<\\/script')}</script>`)
const tasks=[]
for(const [a,b] of pairings)for(const index of pairs.keys())for(const i of [0,1])
 tasks.push([shopID(index,a,i),shopID(index,b,i)])
const browser=await chromium.launch({headless:true})
const issues=[]
try{
 const page=await browser.newPage({offline:true,hasTouch:true})
 page.on('pageerror',e=>console.warn(e.message))
 await page.goto(html.href)
 await page.evaluate(()=>document.fonts.ready)
 for(const dims of views.split(',')){
   const [width,height]=dims.split('x').map(Number)
   await page.setViewportSize({width,height})
   const body=async name=>page.screenshot({path:fileURLToPath(new URL(dims+'-'+name+'.png',folder))})
   const before=issues.length
   for(const i of [0,1,2]){
     const errors=await page.evaluate(v=>window.layouts(v),i)
     if(errors.length)issues.push({dims,k:'home-'+i,errors})
     if(i===2)await body('full')
   }
   const m=await page.evaluate(()=>window.chartList())
   if(m.length)issues.push({dims,k:'charts',errors:m})
   await body('charts')
   const cases=await page.evaluate(list=>list.map(ids=>({ids,errors:window.drawPair(ids)})).filter(t=>t.errors.length),tasks)
   for(const c of cases)issues.push({dims,k:'pair',...c})
   for(const [label,ids] of [['long',cases[0]?.ids||tasks[0]],['groups',tasks.find(t=>t[0]===shopID(3,7,0))||tasks[84]]]){
      await page.evaluate(v=>window.drawPair(v),ids)
      await body(label)
   }
   console.log(dims,issues.length-before,JSON.stringify(issues.slice(before,before+1)).slice(0,295))
 }
}finally{await browser.close()}
await writeFile(new URL('issues.json',folder),JSON.stringify(issues))
if(issues.length)process.exitCode=1
