import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {makeCard,sizes} from '../src/school/program.js'
import {endSizes,endPrompts} from '../src/school/term/catalogue.js'
import {alphabet} from '../src/school/lexicon.js'
import {keepsakes,storyVoice,gemVoice,modeVoice} from '../src/school/keepsakes.js'
import {directionLines,extraActions} from '../src/school/spoken.js'
const lines=new Map()
function add(items,skill){
  if(!items)return
  for(const text of items){
    if(!text||typeof text!=='string')throw Error(skill+' missing voice')
    const row=lines.get(text)||{text,file:createHash('sha256').update(text).digest('hex').slice(0,14),uses:[]}
    if(text.startsWith('='))row.reading=alphabet.find(a=>a.word===text.slice(1))?.reading
    if(text.startsWith('=')&&!row.reading)throw Error('Unknown word '+text)
    if(!row.uses.includes(skill))row.uses.push(skill)
    lines.set(text,row)
  }
}
add(directionLines,'navigation')
function addTopic(topic,n){
  for(let j=0;j<n;j++)for(const hard of [false,true]){
    const c=makeCard(topic+'-'+j,hard)
    for(const s of c.steps){
      add(s.voice,topic);add(s.helpVoice,topic);add(s.secondVoice,topic);add(s.nextVoice,topic);add(s.retryVoice,topic)
      for(const leg of s.legs||[]){add(leg.voice,topic);add(leg.helpVoice,topic);add(leg.retryVoice,topic)}
      for(const p of s.picks)if(p.recap)add([p.recap],topic)
      if(s.extraSpeech)add(s.extraSpeech,topic)
      if(s.observe)add([s.observe],topic)
      if(s.exchange)add([s.exchange.compare],topic)
      if(s.distinguish)add([s.distinguish],topic)
      if(s.meanings){add(s.meanings,topic);add(['想想第一句。','想想第二句。'],topic)}
    }
    // Examples are appended in unit order for stable listening sessions.
    add(c.example&&!c.term ? c.successVoice.filter(t=>t!==c.example) : c.successVoice,topic)
  }
}
const extensions=['resurvey','operation','returning']
for(const [topic,n] of Object.entries(sizes))if(!extensions.includes(topic))addTopic(topic,n)
for(const x of keepsakes)add([x.ask,x.talk],'treasure')
for(const c of alphabet)add(['@'+c.py,'='+c.word],'album')
for(const c of alphabet)add([c.example],'example')
for(const {index} of keepsakes){
  add(storyVoice(index),'harbor')
  for(const status of ['locked','wear','stored'])add(gemVoice(index,status),'keepsakes')
}
for(const parts of Object.values(modeVoice))add(parts,'subjects')
add(extraActions,'navigation')
for(const topic of extensions)addTopic(topic,sizes[topic])
await mkdir('output/voice',{recursive:true})
add(endPrompts,'end-season')
for(const [topic,n] of Object.entries(endSizes))addTopic(topic,n)
// Preserve listening numbers for unchanged cues, append newly authored
// material. Removed lines are never put back just to keep a number.
const order=JSON.parse(await readFile('tools/voice/order.json','utf8'))
const rows=[...new Set([...order,...lines.keys()])].filter(k=>lines.has(k)).map(k=>lines.get(k))
if(!process.argv.includes('--audit'))await writeFile('output/voice/lines.json',JSON.stringify(rows,null,2))
else{
  const {allSizes}=await import('../src/school/program.js')
  const {Run}=await import('../src/school/cards.js')
  const missed=new Map()
  let visits=0
  const check=(c,parts)=>{
    if(!parts)return
    for(const cue of parts){
      visits++
      if(!lines.has(cue))missed.set(cue,c.id)
    }
  }
  for(const [key,n] of Object.entries(allSizes))for(let i=0;i<n;i++)for(const hard of [true,false])for(const seed of [0,88,7051]){
    const c=makeCard(key+'-'+i,hard,seed)
    const run=new Run(c)
    for(const [j,s] of c.steps.entries()){
      run.part=j;run.begin()
      check(c,s.voice);check(c,s.nextVoice)
      if(s.cast){
        check(c,s.questions);check(c,s.castLines);check(c,s.keptTips)
        if(s.retelling)check(c,[s.retelling])
      }
      for(let offset=0;offset<s.required.length;offset++){
        run.taken=s.required.slice(0,offset)
        run.left=s.required.slice(offset)
        check(c,run.segment?.voice);check(c,run.guideVoice)
        for(let q=0;q<s.picks.length;q++)check(c,run.retryVoice(q))
      }
    }
    check(c,c.successVoice);check(c,c.retell)
  }
  console.log(visits,'cue references;',missed.size,'unplanned',JSON.stringify([...missed].slice(0,20)))
  if(missed.size)process.exitCode=1
  if(process.argv.includes('--bank')){
    const {cues}=await import('../src/school/voice-index.js')
    const absent=rows.filter(r=>!(r.text in cues)),unused=Object.keys(cues).filter(k=>!lines.has(k))
    const bytes=await readFile('media/voice/guide.bin')
    let end=0
    for(const [key,[start,len,duration]] of Object.entries(cues).sort((a,b)=>a[1][0]-b[1][0])){
      if(start!==end||len<100||duration<.1||!Number.isFinite(duration)||start+len>bytes.length)throw Error('Voice range '+key)
      end=start+len
    }
    console.log({absent:absent.length,extra:unused.length,bytes:end})
    if(end!==bytes.length||absent.length||unused.length)process.exitCode=1
  }
}
console.log('Voice cues',lines.size,[...lines.keys()].filter(t=>t.startsWith('@')).length,'isolated sounds')

