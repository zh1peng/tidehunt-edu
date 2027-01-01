import {launchFleet} from '../../src/school/term/formation.js'
import {Dive} from '../../src/school/dive.js'
import {newShow} from '../../src/school/term/show.js'
import {DiveHUD} from '../../src/school/dive-hud.js'
import {fieldHeight} from '../../src/catalog.js'
import {readLedger} from '../../src/school/ledger.js'
import {homePort,subjectOf} from '../../src/school/topics.js'
let hud
window.drawCase=({id,hard,part},mode='start')=>{
  const k=id.split('-')[0]
  const height=fieldHeight(innerWidth,innerHeight),width=height*innerWidth/innerHeight
  const trip={level:homePort(k),track:subjectOf(k),focus:k,pick:id,challenge:hard,term:true,replaySeed:344}
  const w=new Dive({trip,data:readLedger(),width,height,seed:11008,skin:0})
  w.cards[0].scheduled=true
  w.cards.push(...Array(5).fill(w.cards[0]))
  w.total=6
  w.openCard()
  const r=w.run
  for(let i=0;i<part;i++){
    while(r.left.length)r.reach(r.possible()[0])
    r.next();w.populate()
  }
  if(mode==='help')w.hint()
  if(r.step.legs&&mode.startsWith('leg')){
    for(let j=0;j<Number(mode.at(-1));j++)r.reach(r.possible()[0])
    if(mode.includes('retry')){r.wrong=0;w.notice=r.segment.retry;w.last='try'}
  }
  if(mode==='draft'&&r.step.mail){
    const s=r.step
    s.required.slice(0,-1).forEach(i=>r.reach(i))
  }
  if(mode==='rewrite'&&r.step.mail){
    const s=r.step
    const wrong=s.required.slice()
    const spare=s.picks.findIndex(p=>!wrong.includes(p.id))
    if(s.mail==='format')wrong.splice(3,2,wrong[4],wrong[3])
    else if(s.mail==='roles')wrong.reverse()
    else wrong[0]=spare
    let info
    for(const slot of wrong)info=r.reach(slot)
    if(info.ok)throw new Error('Failed to exercise a correction')
    w.notice=info.detail;w.last='try'
  }
  if(mode==='trial'&&r.step.recipes){
    r.trial=r.step.required.slice();w.notice=r.step.retry;w.last='try'
    if(r.step.cast){
      r.trial.reverse()
      r.trial.slice().forEach(k=>r.reach(k))
      w.notice=r.step.keptTips[1]
    }
  }
  if(mode==='win'||mode.startsWith('tell-')||mode.startsWith('act-')){
    while(r.left.length)r.reach(r.possible()[0])
    if(r.step.fleet){launchFleet(w,w.sites[r.step.required[0]]);w.clock+=3.1}
    if(r.step.lightCount&&r.card.decision===2)w.lampChoice=r.card.context
    w.last='win';w.summaryLine=r.card.solution
    if(r.step.cast&&r.done){
      newShow(w)
      if(mode.startsWith('tell-'))for(let i=0;i<=Number(mode.at(-1));i++)w.encore(true)
      const at=mode.startsWith('act-')?Number(mode.at(-1)):0
      w.clock+=w.performance.parts[at].start+.43
    }
  }
  w.align(0)
  hud?.dispose()
  hud=new DiveHUD(w,{motion:false,muted:true},true,false,{audible:false,volume:0})
  hud.render(w)
  return w
}
const test=()=>{
  const rects=[...document.querySelectorAll('.buoy-proof,.strand-title,.order-deck button,.pilot-rose,.pilot-rose i,.pilot-rose b,.pilot-flag,.fleet-glass,.actor-name,.act-order,.test-lamp,.tell-story,.chart-name,.voyage-mile,.learn-tools,.is-term[data-skill=note] .repeat-voice,.lesson-voice,.sea-aid,.help-bar,.buoy>.token-face,.parcel-clutch,.buoy-compass b,.survey-log,.learn-actions,.fish-growth,.map-north')].filter(e=>e.getClientRects().length)
  const box=e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height].map(Math.round)}
  if(rects.length<5)throw Error('Missing real HUD elements '+rects.length)
  const found=[]
  for(const cell of document.querySelectorAll('.relative-aid em,.relative-aid b,.three-clues span')){
    if(cell.scrollWidth>cell.clientWidth+2)found.push(['bar-overflow',cell.textContent,box(cell),cell.scrollWidth])
  }
  // Sample the label and the actual fish, including its lower body.
  // A disabled neighbour may consume taps but never those for this fish.
  for(const el of document.querySelectorAll('.is-term[data-mail=format] .buoy')){
    if(!el.offsetHeight)continue
    const r=el.getBoundingClientRect()
    for(const q of [.18,.71,.84]){
       const hit=document.elementFromPoint(r.left+r.width*.5,r.top+q*r.height)?.closest('button')
       if(hit!==el)found.push(['fish-tap',el.dataset.do,q,box(el),hit?.dataset.do])
    }
  }
  const letter=document.querySelector('.mail-paper')
  if(letter){
    const zone=letter.getBoundingClientRect()
    const rows=[...letter.querySelectorAll('.paper-line')]
    const line=rows.map(el=>el.getBoundingClientRect())
    const center=r=>(r.left+r.right)*.5
    if(line.length!==5||Math.abs(center(line[0])-center(zone))>2||
      getComputedStyle(rows[0]).textAlign!=='center'||line[3].left<=line[1].left||
      Math.abs(center(line[3])-center(line[4]))>2||Math.abs(line[4].right-line[1].right)>2||
      parseFloat(getComputedStyle(rows[2]).textIndent)<parseFloat(getComputedStyle(rows[2]).fontSize)*2-.2)
      found.push(['paper-alignment',rows.map(box)])
    rows.forEach((el,j)=>{
      if((j&&line[j].top<line[j-1].bottom-.75)||line[j].bottom>zone.bottom+1||line[j].right>zone.right||el.scrollWidth>el.clientWidth+1)
        found.push(['paper-line',j,el.innerText,box(el),box(letter)])
    })
  }
  const bar=document.querySelector('.relative-aid em')
  if(bar){
    const a=bar.previousElementSibling.getBoundingClientRect().width,b=bar.getBoundingClientRect().width
    const ratios=bar.parentElement.style.gridTemplateColumns.match(/\d+(?=fr)/g).map(Number)
    if(Math.abs(a/(a+b)-ratios[0]/(ratios[0]+ratios[1]))>.01)found.push(['bar-proportion',a,b,ratios])
  }
  for(const [i,a] of rects.entries()){
    const [x,y,w,h]=box(a)
    const name=a.className||a.parentElement.className
    if(x<0||x+w>innerWidth||y<0||y+h>innerHeight)found.push(['edge-'+name,a.textContent,box(a)])
    for(const b of rects.slice(i+1)){
      if(a.contains(b)||b.contains(a))continue
      const [l,t,m,n]=box(b)
      const cw=Math.min(x+w,l+m)-Math.max(x,l)
      const ch=Math.min(y+h,t+n)-Math.max(y,t)
      if(cw>3&&ch>3)found.push([name+'+'+(b.className||b.parentElement.className),a.textContent,box(a),b.textContent,box(b),cw,ch])
    }
  }
  return found
}
window.scanGrid=(set,limit)=>{
 const failed=[]
 for(const row of set)for(const mode of limit?['start']:['start','help','trial','win',
    ...row.id.startsWith('note-')?['draft','rewrite']:row.id.startsWith('timing-')||row.id.startsWith('theatre-')&&row.part===1?['act-1','act-2','tell-0','tell-1','tell-2']:
       row.id.startsWith('pilot-')?['leg-1','leg-2','leg-retry-0','leg-retry-1','leg-retry-2']:
       row.id.startsWith('atlas-')?['leg-1','leg-retry-0','leg-retry-1']:[]]){
  const w=window.drawCase(row,mode)
  if(mode==='trial'&&!w.run.step.recipes||mode==='win'&&!w.run.done)continue
  const clash=test()
  if(clash.length)failed.push({row,mode,clash})
 }
 return failed
}

