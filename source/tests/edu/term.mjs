// Follow a real child-facing route in an empty, disconnected browser.
// The only simulation helper advances time. All content is reached by tapping.
import {openGame} from '../browser.mjs'
import {controls} from './navigation.mjs'
import {makeCard} from '../../src/school/program.js'
import {charts,chartGroups} from '../../src/school/term/routes.js'
import assert from 'node:assert/strict'
const args=process.argv.slice(2)
const [tag='termwalk',target='normal',view='1280x720',seed='7123']=args
const url=args.includes('--staged')?new URL('../../output/release/candidate.html',import.meta.url).href:undefined
const [width,height]=view.split('x').map(Number)
const env=await openGame('edu-'+tag,{url,gpu:true,offline:true,seed:+seed||null,touch:true,width,height})
const {page,button,tick,state,write,check,close,shot}=env
const {tap,eat,stepUntil,capture,buoy}=controls(env)
const labels=[]
let previous='',flagged=null
const readLocal=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tidehunt.school.practice.v1')||'{}'))
const log=async name=>{
  const snap=await state()
  const metrics=await page.evaluate(()=>{
    const box=e=>{const{x,y,width:w,height:h}=e.getBoundingClientRect();return [x,y,w,h].map(Math.round)}
    const showing=e=>!e.hidden&&e.getClientRects().length
    const rects=[...document.querySelectorAll('.buoy-proof,.strand-title,.order-deck button,.lesson-voice,.sea-aid,.help-bar,.pilot-rose,.pilot-rose i,.pilot-rose b,.pilot-flag,.fleet-glass,.fleet-count,.actor-name,.act-order,.test-lamp,.tell-story,.chart-name,.buoy>.token-face,.learn-actions')].filter(showing)
    const clash=[]
    for(const [i,a] of rects.entries()){
      const [x,y,w,h]=box(a)
      if(x<0||x+w>innerWidth||y<0||y+h>innerHeight)clash.push(['edge',a.className,a.textContent,box(a)])
      for(const b of rects.slice(i+1)){
        if(a.contains(b)||b.contains(a))continue
        const [l,t,m,n]=box(b)
        if(Math.min(x+w,l+m)-Math.max(x,l)>4&&Math.min(y+h,t+n)-Math.max(y,t)>4)
          clash.push(['clash',a.className,a.textContent,box(a),b.className,b.textContent,box(b)])
      }
    }
    return {clash,rects:rects.map(e=>[e.className,e.textContent,box(e)])}
  })
  labels.push({name,id:snap.school?.id,metrics})
  if(metrics.clash.length)console.warn(name,JSON.stringify(metrics.clash).slice(0,560))
  if(!args.includes('--quick')||metrics.clash.length)await capture(name)
  check()
}
try{
  await tick(710)
  await log('home')
  if(args.includes('--quiet')){
    await tap('term');await tap('speak-edu');await tap('close')
  }
  for(const aim of target.split(',')){
    if(aim==='revisit'){
      assert.ok(flagged)
      await tap('term-spaced:'+flagged.goal)
    }else if(aim.startsWith('chart-')){
      const path=aim.slice(6)
      await tap('courses');await tick(420)
      if(args.includes('--guided'))await tap('term-pace:0')
      if(args.includes('--subject')){
        const subject=charts[path].track
        await tap('track-edu:'+subject);await tick(180)
        const visible=await page.locator('.course-main').evaluateAll(nodes=>nodes.map(n=>n.dataset.do.split(':')[1]))
        assert.deepEqual(visible,subject==='mix'?Object.keys(charts):chartGroups[subject])
      }
      await log('courses')
      if(!args.includes('--quiet')){await tap('course-listen:'+path);await tick(100)}
      await tap('course-play:'+path)
      await tick(570)
      const live=await state()
      assert.equal(live.school.trip.chart,path)
      assert.equal(live.school.trip.track,charts[path].track)
      assert.equal(live.school.trip.challenge,!args.includes('--guided'))
      await log('chart-'+path+'-launch')
    }else if(aim==='normal')await tap('term-sail')
    else if(aim==='weak')await tap('term-weak')
    else{
      await tap('term');await tick(480)
      if(!previous)await log('term')
      if(args.includes('--guided'))await tap('term-pace:0')
      await tap('term-focus:'+aim)
    }
    await eat()
    await tick(1480)
    let x=await state(),last=0
    for(let turn=0;turn<30;turn++){
      x=await state()
      if(x.school.leg==='gift')break
      if(x.school.leg==='free'){await eat();await tick(960);x=await state()}
      const s=x.school,name=s.id+'-'+s.part
      await log(name)
      previous=s.id
      const card=makeCard(s.id,s.trip.challenge,14),st=card.steps[s.part]
      const ideal=st.recipes?.at(args.includes('--reverse')?-1:0)||st.required
      const indices=ideal.map(i=>{
        const q=st.picks[i]
        if(st.kind==='census'){
          const subset=s.sites.filter(t=>t.key===q.key&&t.direction===q.heading)
          return subset[st.picks.slice(0,i).filter(a=>a.key===q.key&&a.heading===q.heading).length]?.index
        }
        return s.sites.find(t=>t.label===q.label)?.index
      })
      // Census identities have physical headings and are not resampled
      // across observations. Read species and direction directly.
      if(st.kind==='census'){
        indices.length=0
        const idx=s.sites.filter(t=>t.key===(st.nested?st.sample:st.topic)&&(!st.nested||t.direction===st.topic))
        indices.push(...idx.map(t=>t.index))
      }
      if(args.includes('--undo')&&st.recipes&&indices.length>=2){
        await buoy(indices[0]);await tap('undo');await tick(620)
        assert.deepEqual((await state()).school.taken,[])
      }
      if(aim==='revisit'&&s.scheduled&&card.goal===flagged.goal&&!s.part){
        const next=st.required.map(i=>st.picks[i].label)
        assert.ok(next.includes(flagged.letter))
        assert.notEqual(s.id,flagged.id)
        assert.ok(!st.voice.slice(1).some(v=>flagged.clues.includes(v)))
        console.log('new sentences',flagged.id,flagged.letter,s.id,next)
      }
      if(args.includes('--letter')&&aim==='soundcase'&&!s.completed&&!s.part){
        const target=st.picks[st.required[0]].label
        flagged={id:s.id,goal:card.goal,letter:target,clues:st.voice.slice(1)}
      }
      if((args.includes('--miss')&&s.completed<2||args.includes('--letter')&&aim==='soundcase'&&!s.completed)&&!s.part&&st.recipes){
        const changed=[...indices]
        const alt=s.sites.filter(t=>t.index!==indices[0]&&(st.kind!=='formula'||!isNaN(+t.label)))
        changed[0]=alt[0].index
        for(const j of changed)await buoy(j)
        await stepUntil(y=>y.school.attemptsToRetry>0,13000,160)
        await tick(370)
        await log(name+'-again')
      }
      if(st.teams&&args.includes('--other-team')){
        const wrong=st.exchange.other[0]
        const prior=(await state()).school.attemptsToRetry
        const wrongPath=wrong.map(label=>s.sites.find(x=>x.label===String(label)).index)
        for(const j of wrongPath)await buoy(j)
        await stepUntil(q=>q.school.attemptsToRetry===prior+1,15000,140)
        await tick(400)
        const now=(await state()).school
        assert.ok(now.fields.includes('取数')&&now.fields.includes('选错鱼队'))
        assert.ok(now.message.includes(st.exchange.compare),JSON.stringify(now.message))
        await log(name+'-other-team')
      }
      if(st.kind==='fleet'&&args.includes('--fleet')){
        const [x1,y1]=[Math.round(width*.49),Math.round(height*(width/height<.96?.525:.54))]
        const before=await readLocal()
        await page.touchscreen.tap(x1,y1)
        await tick(1760)
        let empty=(await state()).school
        assert.equal(empty.attemptsToRetry,s.attemptsToRetry,'tap in the channel was mistaken for an answer')
        assert.equal(empty.completed,s.completed)
        assert.equal(empty.focus,null)
        await page.mouse.move(x1,y1);await page.mouse.down()
        await page.mouse.move(s.sites[0].x,s.sites[0].y,{steps:4})
        await tick(1160);await page.mouse.up();await tick(920)
        empty=(await state()).school
        assert.equal(empty.attemptsToRetry,s.attemptsToRetry,'drag from open water crossed an answer')
        assert.equal(empty.completed,s.completed)
        assert.deepEqual(await readLocal(),before)
        const other=s.sites.find(t=>t.index!==indices[0])
        const prior=s.attemptsToRetry
        await buoy(other.index)
        await stepUntil(q=>q.school.attemptsToRetry===prior+1,12000,135)
        await tick(540)
        const now=(await state()).school
        assert.equal(now.completed,s.completed)
        assert.equal(now.sites.filter(p=>p.gone).length,0)
        assert.ok(now.fields.includes(st.response),JSON.stringify(now.fields))
        await log(name+'-swapped')
      }
      if(st.paired&&args.includes('--flip')&&indices[0]!==indices[1]){
        for(const k of indices.slice().reverse())await buoy(k)
        await stepUntil(y=>y.school.attemptsToRetry>0,13000,160)
        await tick(590)
        assert.ok((await state()).school.fields.includes('上下绳顺序'))
        await log(name+'-flipped')
      }
      if(st.exchange&&args.includes('--sign')){
        const bad=indices.slice()
        const different=st.picks.find(x=>x.role==='op'&&x.label!==st.exchange.op)
        bad[1]=s.sites.find(t=>t.label===different.label).index
        for(const k of bad)await buoy(k)
        await stepUntil(y=>y.school.attemptsToRetry>0,13000,160)
        await tick(520)
        const kept=(await state()).school.kept
        assert.equal(kept[0],bad[0])
        assert.equal(kept[2],bad[2])
        assert.equal(kept[1],null)
        await log(name+'-two-correct')
      }
      if(st.repair&&args.includes('--tape')){
        const mark=await button('ruler-preview').boundingBox()
        const hit=await page.evaluate(b=>document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)?.closest('[data-do]')?.dataset.do,mark)
        assert.equal(hit,'ruler-preview',JSON.stringify(mark))
        await tap('ruler-preview')
        await tick(520)
        assert.equal((await state()).school.tapeMark,st.start)
        await log(name+'-measure')
        const dir=st.west?-1:1
        await buoy(st.start+dir)
        await tick(360)
        await tap('undo')
        await tick(140)
        assert.equal((await state()).school.tapeMark,undefined)
        await buoy(st.start)
        for(let dist=1;dist<=st.len;dist++){
          await buoy(st.start+dir*dist)
          await tick(260)
          const tracked=(await state()).school
          assert.equal(tracked.tapeMark,st.start+dir*dist)
          assert.equal(tracked.attemptsToRetry,s.attemptsToRetry)
        }
        await log(name+'-mark')
        console.log('counted',st.start,'to',st.end,hit)
      }
      if(st.cast&&args.includes('--theatre')){
        const finger=[indices[2],indices[1],indices[0]]
        const before=s.attemptsToRetry
        const saved=(await readLocal()).total
        await buoy(finger[0]);await buoy(finger[0]);await tick(240)
        const taken=(await state()).school
        assert.ok(taken.taken.length+taken.queued.length+(taken.focus==null?0:1)<=1)
        await buoy(finger[1]);await buoy(finger[2])
        await stepUntil(q=>q.school.attemptsToRetry===before+1,12000,157)
        await tick(650)
        const again=(await state()).school
        assert.equal(again.kept[1],indices[1])
        assert.equal(again.message,st.keptTips[1])
        assert.equal((await readLocal()).total,saved)
        assert.equal(await page.locator('.actor-name.fixed-role').count(),1)
        await log(name+'-repair')
      }
      if(st.mail&&args.includes('--mail-repeat')){
        const id=indices[0],el=button('buoy:'+id),old=await readLocal()
        const box=await el.locator('.token-face').boundingBox()
        const hit=()=>page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
        await hit()
        await tick(81)
        await hit()
        await stepUntil(x=>x.school.taken.length===1,7800,120)
        await tick(960)
        const once=(await state()).school
        assert.deepEqual(once.taken,[id])
        assert.deepEqual(once.queued,[])
        assert.equal(once.focus,null)
        assert.equal(once.attemptsToRetry,s.attemptsToRetry)
        assert.deepEqual(once.fields,s.fields)
        assert.equal(await el.isDisabled(),true)
        await log(name+'-double')
        await page.keyboard.press('Backspace')
        await tick(385)
        assert.deepEqual((await state()).school.taken,[])
        assert.equal(await el.isEnabled(),true)
        assert.deepEqual(await readLocal(),old)
      }
      if(st.mail&&args.includes('--mail-fix')){
        const opts=[...indices],before=s.attemptsToRetry,base=await readLocal()
        if(st.mail==='roles')opts.reverse()
        if(st.mail==='body'){
          const other=st.old||card.mail.alternatives.find(a=>s.sites.some(t=>t.label===a))
          const replacement=s.sites.find(t=>t.label===other).index
          const k=card.mail.alternatives.indexOf(other)
          opts[opts.indexOf(s.sites.find(t=>t.label===st.requested[k]).index)]=replacement
        }
        if(st.mail==='time')opts[0]=s.sites.find(t=>t.label===card.mail.tomorrow).index
        if(st.mail==='format'){
          if(args.includes('--mail-repeat'))[opts[1],opts[3]]=[opts[3],opts[1]]
          else opts.splice(3,2,indices[4],indices[3])
        }
        for(const j of opts)await buoy(j)
        await stepUntil(q=>q.school.attemptsToRetry===before+1,16700,150)
        await tick(472)
        const bad=(await state()).school
        const retained=(bad.kept||[]).filter(x=>x!=null)
        const size={roles:0,body:2,time:1,format:3}[st.mail]
        assert.equal(retained.length,size,bad.message)
        assert.ok(retained.every(i=>indices.includes(i)))
        for(const j of retained)assert.ok(await button('buoy:'+j).isDisabled())
        if(st.mail==='format'&&args.includes('--mail-repeat')){
           const b=await button('buoy:'+indices[2]).locator('.token-face').boundingBox()
           await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
           await tick(1640)
           const check=(await state()).school
           assert.deepEqual(check.kept,bad.kept)
           assert.deepEqual(check.taken,bad.taken)
           assert.equal(check.attemptsToRetry,bad.attemptsToRetry)
           assert.equal(check.focus,null)
        }
        assert.deepEqual(await readLocal(),base)
        await log(name+'-repair')
      }
      const previousAnswer=(await state()).school.kept
      const missing=indices.filter((v,i)=>st.mail==='body'?!previousAnswer?.includes(v):previousAnswer?.[i]==null)
      if(st.board&&args.includes('--proof')){
        const before=s.attemptsToRetry
        const send=st.board.send
        const dom=await page.locator('.buoy-proof').evaluateAll(buttons=>buttons.map(el=>{
          const {left,top,width,height}=el.getBoundingClientRect()
          return {id:el.dataset.do,x:left+width/2,y:top+height/2}
        }))
        assert.deepEqual(dom,[...dom].sort((a,b)=>Math.abs(a.y-b.y)>2?a.y-b.y:a.x-b.x))
        await page.keyboard.press('Tab')
        assert.equal(await page.evaluate(()=>document.activeElement?.dataset.do),dom[0].id)
        await page.keyboard.press('Tab')
        assert.equal(await page.evaluate(()=>document.activeElement?.dataset.do),dom[1].id)
        await page.keyboard.press('Shift+Tab')
        assert.equal(await page.evaluate(()=>document.activeElement?.dataset.do),dom[0].id)
        for(const value of ['1',String(send+1)])await page.keyboard.press(value)
        await tick(2180)
        const afterKeys=(await state()).school
        assert.deepEqual(afterKeys.taken,[],'unmarked numeric answer hotkey')
        assert.equal(afterKeys.attemptsToRetry,before)
        if(!s.completed&&s.id==='workshop-144'){
          await page.keyboard.press('ArrowLeft');await tick(117)
          const focus=()=>page.evaluate(()=>document.activeElement?.dataset.do)
          assert.equal(await focus(),'buoy:0')
          await page.keyboard.press('Enter')
          await stepUntil(q=>q.school.taken.length===1,5600)
          await tick(370)
          await page.keyboard.press('ArrowRight')
          assert.equal(await focus(),'buoy:1')
          await page.keyboard.press('Enter')
          await stepUntil(q=>q.school.taken.length===2,5600)
          await tick(370)
          await log(name+'-keyboard')
          await buoy(send)
          await stepUntil(q=>q.school.attemptsToRetry>before,7500)
          await tick(316)
          const now=(await state()).school
          assert.ok(now.message.includes('再点贝壳'),now.message)
          await log(name+'-mixed')
          await buoy(0)
          await stepUntil(y=>y.school.taken.length===1,6800)
          assert.deepEqual((await state()).school.taken,[1])
          await buoy(send)
        }else{
          for(const [j,id] of indices.entries()){
            const tag=button('buoy:'+id).locator('.strand-title.joins-strand')
            if(await tag.count()){
              await tag.tap()
              await stepUntil(y=>y.school.taken.includes(id),6700)
              await log(name+'-label'+j)
            }else await buoy(id)
          }
        }
      }else if(st.orderSlots&&args.includes('--places')){
        const free=[2,0,1].filter(j=>previousAnswer?.[j]==null)
        assert.equal(await page.locator('.order-deck button').count(),3)
        for(const [l,pos] of free.entries()){
          const go='seat:'+pos
          await tap(go)
          await tick(125)
          assert.equal(await button(go).getAttribute('aria-pressed'),'true')
          const q=(await state()).school
          assert.equal(q.spoken.at(-1),st.questions[pos])
          assert.ok(await page.locator('.lesson-goal strong').innerText().then(t=>t.includes(['谁先来？','谁第二？','谁最后？'][pos])))
          await log(name+'-seat'+pos)
          const id=indices[pos]
          if(!l){
            await buoy(id)
            await stepUntil(t=>t.school.taken.includes(id),8000,147)
            await tick(350)
            assert.equal(await page.locator('[data-do="buoy:'+id+'"] .act-order').innerText(),String(pos+1))
            await tap('undo')
            await tick(527)
            assert.equal((await state()).school.taken.includes(id),false)
          }
          await buoy(id)
          await stepUntil(t=>t.school.taken.includes(id),8000,147)
          if(l<free.length-1)await tick(440)
        }
      }else if(st.legs&&args.includes('--legs')){
        let misses=0
        for(const [step,dest] of indices.entries()){
          const live=(await state()).school
          const branch=st.legs[step]
          assert.equal(live.taken.length,step)
          assert.ok(branch.voice.every(cue=>live.spoken.includes(cue)))
          if(s.trip.challenge)assert.equal(live.sites.filter(p=>p.helped).length,0)
          if(st.atlas)assert.equal(await page.locator('.chart-atlas .charted-place').count(),step+1)
          const alt=live.sites.find(t=>t.index!==dest&&t.index!==branch.start)
          assert.ok(alt)
          await buoy(alt.index)
          misses++
          await stepUntil(y=>y.school.attemptsToRetry===misses,12000,130)
          await tick(385)
          const outside=st.pilot&&Math.abs(Math.floor(alt.index/3)-Math.floor(branch.start/3))+Math.abs(alt.index%3-branch.start%3)!==1
          assert.ok((await state()).school.fields.includes(outside?'沿格移动':branch.response))
          await log(name+'-miss-'+step)
          await buoy(dest)
          await stepUntil(y=>y.school.taken.length>step,11000,140)
          if(step+1<indices.length){
            await tick(790)
            await log(name+'-sail-'+(step+1))
          }
        }
      }else for(const [rank,j] of missing.entries()){
        assert.ok(j>=0,name+' missing target')
        if(st.mail==='format'&&args.includes('--mail-hit')){
          const live=await state()
          const fish=live.school.sites.find(p=>p.index===j)
          const px=Math.round(fish.x/live.width*width),py=Math.round(fish.y/live.height*height)
          const samples=await page.evaluate(()=>{
            const nodes=[...document.querySelectorAll('.is-term[data-mail=format] .buoy')].filter(b=>b.offsetHeight)
            return nodes.map(el=>{
              const r=el.getBoundingClientRect()
              const x=Math.round((r.left+r.right)/2)
              const pts=[.18,.7,.83].map(q=>[x,Math.round(r.top+q*r.height)])
              return {id:el.dataset.do,box:[r.x,r.y,r.width,r.height].map(Math.round),hit:pts.map(([a,b])=>document.elementFromPoint(a,b)?.closest('button')?.dataset.do)}
            })
          })
          assert.equal(samples.length,5)
          for(const entry of samples)assert.ok(entry.hit.every(k=>k===entry.id),'overlapping touch regions '+JSON.stringify(samples))
          const expected='buoy:'+j
          const hit=await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('button')?.dataset.do,[px,py])
          assert.equal(hit,expected,JSON.stringify({px,py,label:fish.label,samples}))
          await page.touchscreen.tap(px,py)
          console.log('mesh tap',name,px,py,fish.label,hit)
          if(rank<missing.length-1){
            await stepUntil(s=>s.school.taken.includes(j),7000,80)
            await tick(315)
          }
        }else await buoy(j)
        if(st.pilot){
          const item=rank
          await stepUntil(q=>q.school.taken.length>item,13000,130)
          if(item<indices.length-1)await tick(460)
        }else if(args.includes('--slow')||st.kind==='compass')await tick(st.kind==='compass'?1180:230)
      }
      const arrived=await stepUntil(t=>t.school.sequence!==s.sequence||['through','win'].includes(t.school.status),15800,225)
      assert.strictEqual(arrived.school.sequence,s.sequence,'step missed '+name)
      await tick(st.kind==='lamp'?2050:st.kind==='fleet'?1430:260)
      if(st.mail==='format'&&args.includes('--mail')){
        const book=card.mail,report=arrived.school.mailBoat
        assert.equal(report.to,book.to)
        assert.equal(report.art,st.picks[st.required[1]].art)
        assert.equal(report.item,book.item)
        const start=await readLocal()
        await tick(806);await log(name+'-boat')
        await tick(2150);await log(name+'-land')
        const display=await page.locator('.mail-paper').evaluate(el=>{
           const style=s=>getComputedStyle(el.querySelector(s))
           const area=s=>el.querySelector(s).getBoundingClientRect()
           const rows=Array.from(el.querySelectorAll('.paper-line'))
           return {rows:rows.map(s=>s.innerText),y:rows.map(s=>s.getBoundingClientRect().top),head:style('.mail-head').textAlign,
             indent:parseFloat(style('.mail-body').textIndent)/parseFloat(style('.mail-body').fontSize),
             sign:area('.mail-sign').right-area('.mail-to').right,spacing:area('.mail-sign').left-area('.mail-to').left}
        })
        assert.deepEqual(display.rows,book.rows)
        assert.equal(display.head,'center')
        assert.ok(display.indent>1.95&&display.indent<2.15)
        assert.ok(display.spacing>6&&Math.abs(display.sign)<1.5)
        assert.ok(display.y.slice(1).every((y,j)=>y>display.y[j]+5),JSON.stringify(display))
        await tap('linger');await tick(620)
        assert.equal((await state()).school.lingering,true)
        if(!args.includes('--quiet')){
           await tap('repeat-voice');await tick(2459)
           assert.deepEqual((await state()).school.spoken,card.successVoice)
        }
        assert.deepEqual(await readLocal(),start)
        await tap('next-letter')
      }
      if(st.cast&&st.ordering&&args.includes('--theatre')){
        const check=(await state()).school
        assert.deepEqual(check.actions[s.part],card.successVoice.map((v,i)=>st.picks[st.required[i]].label))
        const start=await readLocal()
        assert.ok(check.status==='win'&&check.performance)
        assert.equal(await page.locator('.actor-name').count(),3)
        assert.equal(await page.locator('.act-order').count(),3)
        assert.ok(await button('encore').isVisible())
        await log(name+'-first')
        await tap('linger');await tick(8210)
        const end=(await state()).school
        assert.equal(end.lingering,true)
        const music=card.theatre.order.map(p=>p==='球'?2:1)
        assert.deepEqual(end.performance.beats,music)
        await tap('encore')
        await tick(460)
        assert.equal((await state()).school.performance.actor,indices[0])
        await log(name+'-encore')
        for(let rank=1;rank<3;rank++){
          await stepUntil(t=>t.school.performance?.actor===indices[rank],4800,95)
          await tick(412)
          assert.equal(await page.locator('.buoy-cast.solo').count(),1)
          await log(name+'-part'+(rank+1))
        }
        await tick(2720)
        assert.deepEqual((await state()).school.performance.beats,music)
        assert.deepEqual(await readLocal(),start,'replay changed the journal')
        for(let n=0;n<4;n++){
          await tap('tell');await tick(1310)
          const role=n%3,manual=(await state()).school
          assert.equal(manual.performance.telling,role)
          assert.equal(manual.performance.actor,indices[role])
          assert.equal(manual.lingering,true)
          assert.deepEqual(manual.spoken,[card.successVoice[role]])
          assert.ok(!(await page.locator('.lesson-cue').innerText()).includes(st.picks[st.required[role]].label))
          await log(name+'-tell'+n)
        }
        await tap('encore');await tick(320)
        assert.equal((await state()).school.performance.telling,null)
        assert.deepEqual(await readLocal(),start)
        await tap('linger')
      }
      if(st.pilot&&arrived.school.status==='win'){
        const trail=[st.start,...indices]
        const actual=await page.locator('.pilot-map .sail-arrow').evaluateAll(a=>a.map(item=>item.dataset.link))
        assert.deepEqual(actual,indices.map((to,j)=>trail[j]+'-'+to))
        if(indices[0]===indices[2]){
          const visited=page.locator('.pilot-flag').filter({hasText:'1·3'})
          assert.equal(await visited.isVisible(),true)
        }
      }
      if(st.kind==='fleet'&&args.includes('--hold')){
        await tap('linger');await tick(6040)
        const now=(await state()).school
        assert.equal(now.lingering,true)
        const rect=await page.locator('.fleet-operation,.fleet-proof').evaluateAll(nn=>nn.map(n=>n.getBoundingClientRect().toJSON()))
        assert.ok(rect[1].y>=rect[0].bottom-2)
        const info=page.locator('.fleet-demo')
        assert.equal(await info.isVisible(),true)
        const {groups,each,total}=st.fleet
        const label=card.concept===0?groups+' 条鱼共运 '+total+' 颗':card.concept===1?'每条 '+each+' 颗':'一共 '+groups+' 条鱼'
        assert.equal(await info.locator('strong').innerText(),label)
        assert.equal(await info.locator('i.on').count(),card.concept===1?each:card.concept===2?groups:0)
        await log(name+'-hold')
        await tap('linger')
      }
      if(!args.includes('--quick')||arrived.school.status==='win'&&args.includes('--win'))await log(name+'-done')
      if(args.includes('--relight')&&st.kind==='lamp'&&card.decision===2){
        const before=(await state()).school
        const record=()=>page.evaluate(()=>localStorage.getItem('tidehunt.school.practice.v1'))
        const saved=await record()
        await tap('relight')
        await tick(2830)
        assert.equal((await state()).school.lampChoice,1-before.lampChoice)
        assert.equal((await state()).school.lingering,true)
        await log(name+'-other')
        await tap('relight')
        await tick(7430)
        assert.equal((await state()).school.lampChoice,before.lampChoice)
        assert.equal(await record(),saved)
        await tap('linger')
      }
      await stepUntil(y=>y.school.sequence!==s.sequence,16000,400)
      await tick(450)
      const done=(await state()).school
      if(done.completed!==last&&done.status!=='through'){last=done.completed;console.log(tag,last,s.id,arrived.school.status)}
      if(args.includes('--one')&&last)break
    }
    if(args.includes('--one')){
      await tap('pause');await tap('home');await tick(420);continue
    }
    for(let i=0;i<5;i++){
      x=await state()
      if(x.mode!=='play'||x.school.status==='finish')break
      if(args.includes('--dock'))await capture('approach-'+aim+'-'+i)
      const goal=x.school.sites[0]
      if(!goal)break
      await buoy(goal.index)
      await stepUntil(q=>q.mode!=='play'||q.school.status==='finish'||q.school.caught>x.school.caught,10000)
      await tick(930)
      if(args.includes('--dock')&&(await state()).school?.status==='finish')await capture('lit-'+aim)
    }
    await stepUntil(q=>q.mode==='result',12000)
    await log('result-'+aim)
    if(args.includes('--mirror')){
      const baseline=await readLocal()
      assert.ok(await button('mirror').isVisible())
      await tap('mirror');await tick(520)
      await log('twins')
      const turn=async i=>{
        if(args.includes('--tab-reveal')){
          for(let k=0;k<30;k++){
            await page.keyboard.press('Tab')
            if(await button('mirror-turn:'+i).evaluate(b=>b===document.activeElement))break
          }
          assert.ok(await button('mirror-turn:'+i).evaluate(b=>b===document.activeElement))
          await page.keyboard.press('Enter')
          const key=await page.evaluate(()=>document.activeElement?.dataset?.do)
          assert.ok(key==='mirror-turn:'+i||key==='mirror-details','focus after reveal '+key)
        }else await tap('mirror-turn:'+i)
        await tick(468)
        await log('twin-'+i)
        assert.equal(await page.locator('[data-twin="'+i+'"] .revealed-proof').count(),1)
        const lit=await page.locator('[data-twin="'+i+'"] .twin-row .glow').count()
        assert.ok(lit>0)
      }
      await turn(0)
      await turn(1)
      if(await button('mirror-details').isVisible()){
        const together=await page.locator('.twin-summary').evaluate(panel=>{
          const {top,bottom}=panel.closest('.learning-roll').getBoundingClientRect()
          const results=[...panel.querySelectorAll('article')].map(a=>{
            const b=a.getBoundingClientRect()
            return {answer:a.textContent,visible:b.top>=top-2&&b.bottom<=bottom+2,top:b.top,bottom:b.bottom}
          })
          return {top,bottom,results}
        })
        assert.ok(together.results.length===2&&together.results.every(r=>r.visible),JSON.stringify(together))
        await tap('mirror-details');await tick(432)
        await log('return-to-stories')
      }
      await tap('mirror-answer:0')
      await tap('mirror-hear:1')
      await tap('mirror-turn:0');await tick(365)
      assert.equal(await page.locator('[data-twin="0"] .revealed-proof').count(),0)
      await tap('mirror-back');await tick(615)
      assert.equal((await state()).mode,'result')
      assert.deepEqual(await readLocal(),baseline)
      await log('after-twins')
    }
    if(args.includes('--rotate')){
      const cycle=['568x320','640x360','720x420','480x320','844x390','320x568']
      for(const dims of cycle){
        const [width,height]=dims.split('x').map(Number)
        await page.setViewportSize({width,height})
        await tick(420)
        await capture('result-'+aim+'-'+dims)
        const checks=await page.locator('.edu-keepsake,.dive-result button,.reflection p,.next-goal span').evaluateAll(all=>all.map(e=>{
          const {top,right,bottom,left}=e.getBoundingClientRect()
          return {top,right,bottom,left,label:e.className}
        }))
        for(const item of checks){
          assert.ok(item.top>=-1&&item.bottom<=height+1&&item.left>=-1&&item.right<=width+1,
            dims+' '+JSON.stringify(item))
        }
      }
      await page.setViewportSize({width,height})
    }
    if(aim.startsWith('chart-')){
      const path=aim.slice(6),saved=await readLocal(),row=saved.stamps?.[path]
      assert.ok(row&&row.trips>0,JSON.stringify(row))
      assert.equal(row.hard,!args.includes('--guided'))
      assert.equal(row.stops.length,last)
      assert.equal(await button('after').innerText().then(x=>x.trim()),'再走这条线')
      if(args.includes('--again')){
        await tap('after');await tick(810)
        assert.equal((await state()).school.trip.chart,path)
        assert.equal((await readLocal()).stamps[path].trips,row.trips)
        await tap('pause')
      }
    }
    if(args.includes('--letter')&&aim==='soundcase'){
      const old=(await readLocal()).goals[flagged.goal]
      assert.equal(old.anchor,flagged.id)
      assert.deepEqual(old.words,[[flagged.id,0]])
      assert.ok(await button('term-spaced:'+flagged.goal).isVisible())
      await tap('home');await tick(430)
      await page.reload({waitUntil:'domcontentloaded'});await env.wait()
      await tap('parents');await tick(478)
      const note=page.locator('.parent-note').first()
      await note.locator('summary').tap()
      await note.evaluate(x=>x.scrollIntoView({block:'center',behavior:'instant'}))
      await tick(274)
      await log('letter-note')
      assert.ok((await note.innerText()).includes('换句再辨　'+flagged.letter))
      await tap('close')
      await tap('term')
    }else{
      if(aim==='revisit')assert.equal((await readLocal()).goals[flagged.goal].checks,1)
      await tap('home')
    }
    await tick(430)
  }
  await tap('parents');await tick(300);await log('records')
  if(target.startsWith('chart-')){
    const path=target.split(',')[0].slice(6)
    const block=page.locator('details.voyage-note[data-stamp="'+path+'"]')
    await block.locator('summary').tap()
    await tick(460)
    await block.evaluate(t=>t.scrollIntoView({block:'center'}))
    await log('stamp')
    assert.ok(await block.locator('li').count()>=4)
    if(args.includes('--mirror')){
      const snapshot=await readLocal()
      const key=target.split(',')[0].slice(6)
      // The six-stop log can be taller than a short phone. Playwright
      // scrolls off-screen controls automatically before a tap. Check the
      // reading position at the time the visible button is actually tapped.
      const link=button('mirror:'+key)
      const start=await link.evaluate(el=>{
        const list=el.closest('.learning-roll')
        const before=list.scrollTop
        el.scrollIntoView({block:'center',behavior:'instant'})
        const b=el.getBoundingClientRect()
        return {before,x:b.x+b.width/2,y:b.y+b.height/2,scroll:list.scrollTop}
      })
      const oldPosition=start.scroll
      assert.equal(await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.closest('button')?.dataset.do,start),'mirror:'+key)
      await page.touchscreen.tap(start.x,start.y)
      await tick(592);await log('parent-mirror')
      assert.equal(await page.locator('.mirror-scroll').evaluate(el=>el.scrollTop),0)
      await tap('mirror-turn:1')
      await tick(270)
      assert.ok(await button('mirror-answer:1').isVisible())
      await tap('close');await tick(352)
      assert.ok(await page.locator('.parents-page').isVisible())
      assert.ok(await block.evaluate(el=>el.open),'leaving the comparison closed the parent section')
      const after=await page.locator('.parents-page .learning-roll').evaluate(el=>el.scrollTop)
      console.log('parent scroll before navigation / at tap / on return',start.before,oldPosition,after)
      assert.ok(Math.abs(oldPosition-after)<=1)
      await log('back-to-stamp')
      assert.deepEqual(await readLocal(),snapshot)
    }
  }
  check()
  console.log('OK',tag,labels.length,'layout issues',labels.filter(x=>x.metrics.clash.length).length)
}catch(e){console.error('previous',previous,env.errors.join('|'));await capture('stuck');throw e}
finally{await write('observations',labels);await close()}

