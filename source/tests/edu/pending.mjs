import {openGame} from '../browser.mjs'
import {controls,findSeed} from './navigation.mjs'
import assert from 'node:assert/strict'
const [tag='pending',id='share-6',dims='390x844',gap='335']=process.argv.slice(2)
const [width,height]=dims.split('x').map(Number)
const {seed,trip,card}=findSeed(id,true)
const source=process.argv.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const env=await openGame('edu-'+tag+'-'+dims+'-'+id+'-'+gap,{url:source,seed,gpu:true,offline:true,touch:true,width,height})
const {page,tick,state,check,write,close}=env
const {tap,buoy,stepUntil,capture,focused}=controls(env)
const s=card.steps[0]
const path=s.required.map((_,i)=>i%s.houses)
const audit=[]
try{
  await tap('mute')
  await focused(trip)
  assert.equal((await state()).school.id,id)
  const checkStock=async n=>{
    const found=(await state()).school
    assert.deepEqual([...found.taken,...(found.focus!=null?[found.focus]:[]),...found.queued],path.slice(0,n))
    const t=await page.evaluate(()=>{
      const sum=(query)=>[...document.querySelectorAll(query)].reduce((a,b)=>a+Number(b.textContent.replace('＋','')),0)
      const count=query=>document.querySelectorAll(query).length
      const box=e=>{const {x,y,width,height}=e.getBoundingClientRect();return {x,y,width,height}}
      const markers=[...document.querySelectorAll('.delivery-waiting')]
      return {given:sum('.delivery b'),promised:sum('.delivery-waiting'),made:count('.to-share .assigned'),
        stock:count('.to-share i:not(.assigned)'),bag:count('.pearl-carrier:not([hidden]) i'),waiting:count('.to-share i.assigned:not(.in-transit)'),
        caption:document.querySelector('.help-bar span').textContent,
        labels:markers.map(box)}
    })
    audit.push({n,...t})
    assert.equal(t.given+t.stock+t.waiting+t.bag,s.total)
    assert.equal(t.made,t.promised)
    assert.equal(t.promised,found.inTransit)
    assert.equal(t.stock,found.unassigned)
    assert.equal(t.stock,s.total-s.carry*n)
    for(const m of t.labels)assert.ok(m.x>=0&&m.x+m.width<=width+.5&&m.y+m.height<=height+.5)
  }
  for(const [i,j] of path.entries()){
    await buoy(j)
    await tick(Number(gap))
    await checkStock(i+1)
    if(i===Math.floor(path.length/2))await capture('half')
  }
  await capture('last')
  if((await state()).school.inTransit){
    await tap('help-edu')
    assert.equal((await state()).school.assisted,false)
    await tick(427);await capture('wait')
  }
  await stepUntil(r=>r.school.status==='through',30000,255)
  await checkStock(path.length)
  await tick(382);await capture('delivered')
  await stepUntil(r=>r.school.part===1)
  for(const j of card.steps[1].required)await buoy(j)
  await stepUntil(r=>r.school.status==='win')
  assert.equal((await state()).school.attemptsToRetry,0)
  check()
  console.log('OK',id,dims,gap,s.total,audit.length)
}finally{
  await write('checks',audit)
  await close()
}
