import {openGame} from '../browser.mjs'
import {controls} from './navigation.mjs'
import {details} from '../../src/school/term/profile.js'
import {endFields} from '../../src/school/term/description.js'
import {pointsFor} from '../../src/school/term/drill.js'
import assert from 'node:assert/strict'

const args=process.argv.slice(2)
const [label='details',sizes='390x844,1280x720']=args
const url=args.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const host=await openGame('edu-'+label,{url,gpu:true,offline:true,touch:true,seed:null})
const {page,button,tick,state,check,write,close,errors}=host
const {tap,capture,eat}=controls(host)
const report=[]
const verify=async(step)=>{
  const result=await page.evaluate(()=>{
    const box=e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height].map(Math.round)}
    const items=[...document.querySelectorAll('.learning-wrap button, .drill-tally,.term-lede')].filter(e=>e.getClientRects().length)
    const issues=[]
    for(const [i,item] of items.entries()){
      const [x,y,w,h]=box(item)
      if(x<0||x+w>innerWidth+1||item.scrollWidth>item.clientWidth+3)issues.push(['outside',item.dataset.do,box(item),item.scrollWidth,item.clientWidth])
      if(/^(term-drill|term-focus|term-goal|drill-unit)/.test(item.dataset.do)&&(w<44||h<44))issues.push(['small',item.dataset.do,w,h])
      for(const b of items.slice(i+1)){
        const [l,t,m,n]=box(b)
        if(Math.min(x+w,l+m)-Math.max(x,l)>3&&Math.min(y+h,t+n)-Math.max(y,t)>3)issues.push(['overlap',item.dataset.do,b.dataset.do])
      }
    }
    const roll=document.querySelector('.learning-roll')
    if(roll.scrollWidth>roll.clientWidth+2)issues.push(['scroll',roll.scrollWidth,roll.clientWidth])
    if(roll.clientHeight<82)issues.push(['height',roll.clientHeight])
    return {count:items.length,issues}
  })
  report.push({step,...result})
  if(result.issues.length)console.log(step,result.issues.slice(0,3))
  check()
}
try{
  await tick(770)
  await tap('term');await tick(490)
  const available=await page.locator('[data-do^="term-drill:"]').evaluateAll(nodes=>nodes.map(n=>n.dataset.do.split(':')[1]))
  assert.equal(available.length,Object.keys(endFields).filter(k=>pointsFor(k).length>1).length)
  for(const size of sizes.split(',')){
    const [width,height]=size.split('x').map(Number)
    await page.setViewportSize({width,height})
    await tick(510)
    await page.locator('.term-scroll').evaluate(n=>n.scrollTop=0)
    await capture(size+'-term')
    await verify(size+'-term')
    for(const key of args.includes('--all')?available:['turnabout','recover','soundcase','polycase','post','spans']){
      const b=button('term-drill:'+key)
      await b.scrollIntoViewIfNeeded()
      const scroll=await page.locator('.term-scroll').evaluate(n=>n.scrollTop)
      await tap('term-drill:'+key);await tick(400)
      const byWord=key==='recover'
      const list=pointsFor(key)
      const ids=await page.locator('[data-do^="term-goal:"]').evaluateAll(nodes=>nodes.map(n=>n.dataset.do.slice(10)))
      assert.deepEqual(ids,list.filter(p=>!byWord||p.unit===1).map(p=>p.goal))
      await verify(size+'-'+key)
      if(byWord){
        await tap('drill-unit:8')
        await tick(230)
        assert.ok(await button('term-goal:recover-191').count())
      }
      if(['turnabout','recover','soundcase','polycase','spans'].includes(key))await capture(size+'-'+key)
      if(key==='turnabout'){
        await tap('term-pace:0');await tap('term-pace:1');await tick(130)
      }
      await tap('close');await tick(150)
      const now=await page.locator('.term-scroll').evaluate(n=>n.scrollTop)
      if(Math.abs(scroll-now)>4)report.push({step:key+' return',issues:[['scroll',scroll,now]]})
      check()
    }
  }
  await tap('term-drill:turnabout')
  await tap('term-goal:turnabout-5')
  await eat();await tick(980)
  const s=(await state()).school
  assert.equal(details(s.id).goal,'turnabout-5')
  assert.equal(s.total,4)
  assert.equal(s.trip.challenge,true)
  await capture('targeted-start')
  check()
  const bad=report.filter(r=>r.issues.length)
  console.log('fine goals',available.length,'screens',report.length,'issues',bad.length)
  assert.equal(bad.length,0)
} catch(e){console.error(errors);throw e}
finally{await write('drill-audit',report);await close()}
