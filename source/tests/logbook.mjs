// Download a genuine first-reef save and merge it on a blank second device.
// Neither session edits browser state except via regular game controls.
import {openGame} from './classic.mjs'
import {playback} from './playback.mjs'
import {route} from './route.mjs'
import {SAVE} from '../src/catalog.js'
import {restoreText} from '../src/log.js'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const label=process.argv[2]||'journal'
const a=await openGame(label+'/origin',{dpr:.8})
const path=a.folder+'shell.json'
let catches=0
const bank=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE)
try{
  const {page,click,press,tick,check,shot,state}=a
  await click('play')
  const reef=route(0,80357,0)
  const advance=playback(page)
  await advance(reef.path.slice(0,71))
  const midway=await bank(page)
  assert.ok(midway.bestChain>0)
  await press('Escape')
  assert.equal((await state()).mode,'pause')
  const pause=await bank(page)
  assert.ok(Object.values(pause.eaten).reduce((s,v)=>s+v,0)>0)
  await click('resume')
  // Additional pause clears the input but the next real pointer event continues the route.
  for(let i=71;i<reef.path.length;i+=29)await advance(reef.path.slice(i,i+29))
  await tick(2350)
  assert.equal((await state()).mode,'result')
  assert.equal((await state()).stars,3)
  await click('home')
  await click('settings');await click('log')
  await shot('export')
  const [file]=await Promise.all([page.waitForEvent('download'),click('export-log')])
  assert.match(file.suggestedFilename(),/^潮猎-航海档案.*\.json$/)
  await file.saveAs(path)
  const saved=restoreText(await readFile(path,'utf8'))
  const profile=await bank(page)
  assert.deepEqual(saved.eaten,profile.eaten)
  catches=Object.values(profile.eaten).reduce((s,v)=>s+v,0)
  await press('Escape');assert.equal((await state()).screen,'settings')
  check()
} finally{await a.close()}

const b=await openGame(label+'/recipient',{touch:true,width:390,height:844})
try{
  const {page,click,state,press,shot,wait,check}=b
  await click('settings')
  await click('opt:difficulty:calm')
  await click('mute')
  await click('log')
  await shot('empty')
  const send=async(file=path)=>{
    const [picker]=await Promise.all([page.waitForEvent('filechooser'),click('import-log')])
    await picker.setFiles(file)
    if(typeof file==='string')await page.waitForSelector('[data-do="join-log"]')
  }
  await send({name:'unknown.json',mimeType:'application/json',buffer:Buffer.from('{"format":"wrong"}')})
  await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('无法读取'))
  assert.equal((await state()).stars,0)
  await send()
  await shot('plan')
  assert.equal((await state()).stars,0)
  await press('Escape')
  assert.equal((await state()).screen,'log')
  assert.equal((await state()).stars,0)
  for(let i=0;i<2;i++){
    await send();await click('join-log')
    const merged=await bank(page)
    assert.equal(merged.difficulty,'calm')
    assert.equal(merged.muted,true)
    assert.equal((await state()).stars,3)
    assert.equal(Object.values(merged.eaten).reduce((s,v)=>s+v,0),catches)
  }
  await shot('merged')
  await page.reload();await wait()
  const s=await state()
  assert.equal(s.unlocked,2)
  assert.equal(s.stars,3)
  assert.equal(s.muted,true)
  assert.equal(s.difficulty,'calm')
  await click('cabinet')
  assert.ok((await state()).honors.earned.includes('珊瑚新秀'))
  check()
  console.log('Log transfer, cancellation, invalid file, settings preservation, repeated import, reload and cabinet passed',{catches})
}finally{await b.close()}
