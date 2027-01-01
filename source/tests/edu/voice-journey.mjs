// Listen to the program after interruption, using the real file and the game's audio mixer.
import {openGame} from '../browser.mjs'
import {controls} from './navigation.mjs'
import {recordMix,saveMix} from './output-bus.mjs'
import assert from 'node:assert/strict'
import {prepare} from '../../src/school/program.js'
import {readLedger} from '../../src/school/ledger.js'
import {endSubject} from '../../src/school/term/description.js'
const [tag='sequence',focus='construct',hint='平分给']=process.argv.slice(2)
let seed=0,card
for(let i=1;i<=3500;i++){
  const [q]=prepare(readLedger(),{term:true,challenge:true,focus,track:endSubject(focus)},i)
  if(q.steps[0].voice.join('').includes(hint)){seed=i;card=q;break}
}
assert.ok(seed,hint)
const app=await openGame('edu-'+tag,{seed,width:1240,height:720,init:recordMix,gpu:true,offline:true})
const {tap,eat,buoy,stepUntil,capture}=controls(app)
const {state,page,close,write,check,tick}=app
const checkpoints=[]
const mark=async name=>{
  const s=await state()
  assert.equal(s.narration.failed,false)
  const time=await page.evaluate(()=>window.capture.out.context.currentTime-window.capture.start)
  checkpoints.push({time,name,parts:s.narration.parts,id:s.school.id,n:s.school.completed})
}
async function listen(parts,name,repeat=false){
  await page.waitForFunction(a=>{
    const r=JSON.parse(render_game_to_text()).narration
    return r.speaking&&r.parts.length===a.length&&r.parts.every((x,i)=>x===a[i])
  },parts,{timeout:8000})
  await mark(name)
  if(repeat){
    await page.waitForTimeout(2970)
    await mark('interrupted')
    await tap('repeat-voice')
    await page.waitForTimeout(185)
    assert.deepEqual((await state()).narration.parts,parts)
    await mark('replay')
  }
  await page.waitForFunction(()=>!JSON.parse(render_game_to_text()).narration.speaking,null,{timeout:32000})
  await mark('end '+name)
}
try{
  await tap('term');await tick(360)
  await tap('term-focus:'+focus);await eat()
  assert.equal((await state()).school.id,card.id)
  for(const [n,st] of card.steps.entries()){
    await listen(st.voice,'part '+n,!n)
    await capture('part-'+n)
    const s=(await state()).school
    const indices=st.required.map(i=>s.sites.find(p=>p.label===st.picks[i].label).index)
    if(st.teams){
      for(const val of st.exchange.other[0])await buoy(s.sites.find(p=>p.label===String(val)).index)
      await stepUntil(t=>t.school.attemptsToRetry===1,18000)
      await listen([st.exchange.compare],'wrong team')
    }
    for(const j of indices)await buoy(j)
    await stepUntil(t=>['through','win'].includes(t.school.status),14000)
    if(n===card.steps.length-1)break
    await stepUntil(t=>t.school.part!==n,12000)
  }
  await listen(card.successVoice,'final')
  await capture('end')
  const requests=await saveMix(app)
  await write('listen',{seed,checkpoints,requests})
  console.log('Checked playback',seed,card.id,requests,checkpoints.length)
  check()
}catch(error){
  console.error('last',checkpoints.at(-1),(await state()).narration)
  await capture('stuck')
  throw error
}finally{await close()}

