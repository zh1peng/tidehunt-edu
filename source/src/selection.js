import {mutations,mutationIds} from './evolution.js'
import {icon} from './icons.js'
import {nav,plate} from './showroom.js'
import {num,two} from './catalog.js'
import {jewel,horizon} from './insignia.js'

const pointers=Array.from({length:36},(_,i)=>{
  const l=i%9===0?7:i%3===0?4:1.97
  return `<path d="M0 -54v${l}" transform="rotate(${10*i})" stroke-width="${l>3?1.37:.86}" opacity="${l>3?.9:.62}"/>`
}).join('')
const stars=Array.from({length:4},(_,i)=>`<g transform="rotate(${45+i*90})">
  <path d="M0 -49q2 4 4 6-2 1-4 5l-4-5Z" fill="url(#brass)" stroke="#523712" stroke-width=".4"/>
  <path d="M0 -49v6h-4Z" fill="#fff8d4"/></g>`).join('')
const scallop=Array.from({length:14},(_,i)=>`<path d="M-7-32 0-23 7-32 0-35Z" transform="rotate(${i*360/14})" fill="none" stroke="currentColor" stroke-opacity=".23" stroke-width=".86"/>`).join('')
export function precious(id){
  const m=mutations[id]
  return `<span class="talon" aria-hidden="true">
    <svg viewBox="-64 -64 128 128" fill="none" class="brace">
      <circle r="53" stroke="currentColor" stroke-width=".5" opacity=".38"/>
      <g stroke="url(#ivory)">${pointers}</g>
      <circle r="44" stroke="#000e1c" stroke-width="9"/>
      <circle r="44" stroke="url(#brass)" stroke-width="4.2"/>
      <circle r="45.5" stroke="url(#ivory)" stroke-width="1"/>
      <circle r="41.8" stroke="currentColor" stroke-width="1.1"/>
      <circle r="38" stroke="currentColor" stroke-width=".53" opacity=".87"/>
      ${stars}${scallop}
      <path d="M-33 0a33 33 0 0 1 66 0" stroke="#fff5ca" opacity=".35" stroke-width=".86"/>
      <path d="M0-62 4-55 0-47-4-55Z" fill="url(#brass)" stroke="url(#ivory)" stroke-width=".86"/>
      <path d="M0 63 4 55 0 49-4 55Z" fill="url(#brass)" stroke="url(#ivory)" stroke-width=".86"/>
    </svg>${jewel(m.sig)}
  </span>`
}
export function loadout(w,details=false){
 const e=w.evo
 if(!e||!e.active.length)return ''
 if(details){
   const total=Object.values(e.hits).reduce((a,b)=>a+b,0)
   return `<button class="loadout log" data-do="traits">
     <span class="archive-marks">${e.active.map(id=>jewel(mutations[id].sig)).join('')}</span>
     <span>进化记录</span><small>触发 <b>${num(total)}</b> 次</small>${icon('arrow')}
   </button>`
 }
 const row=e.active.map(id=>{
   const m=mutations[id]
   return `<span style="--gem:${m.hue}" title="${m.intro}">${jewel(m.sig)}${m.name}</span>`
 }).join('')
 return `<div class="loadout">${row}</div>`
}
export function choice(w,tools){
  const e=w.evo,o=e.pending
  const cards=o.keys.map((id,i)=>{
    const m=mutations[id]
    const prior=mutations[e.active[i]]
    const replace=o.replace?'替换 '+jewel(prior.sig)+prior.name:m.tag
    return `<button class="mutation" style="--gem:${m.hue};--stagger:${i*.066}s" data-do="evolve:${i}">
      <span class="jewel-case">${precious(id)}<kbd>${i+1}</kbd></span>
      <span class="trait-body">
       <strong>${m.name}</strong>
       <span class="category">${horizon}<span>${replace}</span>${horizon}</span>
       <span class="trait-text">${m.intro}</span>
       <small>${m.limit}</small>
      </span>
      ${icon('arrow','choose-it')}
    </button>`
  }).join('')
  const acquired=e.active.length
  const chapter='第 '+w.wave+' 波　/　'+w.cfg.name
  const line=o.replace?'换掉一项能力，或保留现有搭配':'三选一　·　本局持续生效'
  return `<section class="evolution" aria-labelledby="trait-heading">
    <header class="timeout-bar">
      <div class="chapter-call">${jewel('surge')}<span>${chapter}</span></div>
      <nav>${tools}</nav>
    </header>
    <div class="pick-trait">
      <div class="trait-title">
       <div class="honours">${horizon}<h2 id="trait-heading">${o.replace?'调整进化':'潮汐进化'}</h2>${horizon}</div>
       <p>${line}</p>
      </div>
      <div class="schools">${cards}</div>
    </div>
    <footer class="trait-foot">
      <div class="collection"><small>已进化 <b>${acquired} / 3</b></small>${loadout(w)}</div>
      ${o.replace?'<button data-do="evolve:3" class="link retain"><kbd>4</kbd>'+icon('check')+'<span>保留搭配</span></button>':'<span class="hold-note">'+icon('pause')+'选择时已暂停</span>'}
    </footer>
  </section>`
}

export function traitBook(w,selected){
  const e=w.evo
  const order=[...new Set([...e.active,...Object.keys(e.hits),...mutationIds])]
  const total=Object.values(e.hits).reduce((a,b)=>a+b,0)
  const m=mutations[selected]
  const label=id=>e.has(id)?'已装备':Object.hasOwn(e.hits,id)?'已替换':'未选择'
  const cards=order.map(id=>{
    const trait=mutations[id],owned=Object.hasOwn(e.hits,id)
    return `<button data-do="trait:${id}" aria-pressed="${id===selected}" class="folio-item ${owned?'':'untried'}" style="--gem:${trait.hue}">
      ${jewel(trait.sig)}<strong>${trait.name}</strong>
      <small>${label(id)}</small>
      <b>${owned?'× '+num(e.hits[id]):'—'}</b>
    </button>`
  }).join('')
  const count=e.hits[selected]||0,points=e.bonuses[selected]||0
  const type={seek:'额外补给',school:'引来银鳀',mend:'恢复生命',frenzy:'延长狂潮'}[selected]||'额外得分'
  const value={seek:8*count+'%',school:5*count+' 条',mend:count+' 颗心',frenzy:(count*1.2).toFixed(1)+' 秒'}[selected]||'+'+num(points)
  const info='<small>累计触发 </small><b>'+num(total)+'</b><small> 次</small>'
  return plate('lineage',nav('lineage','EVOLUTION','进化记录',info),`
    <div class="trait-ledger">
      <article class="trait-detail" style="--gem:${m.hue}">
        ${precious(selected)}
        <div class="trait-notes">
          <div class="trait-call"><h3>${m.name}</h3><span>${m.tag}　·　${label(selected)}</span></div>
          <p>${m.intro}</p>
          <small>${m.limit}</small>
          <div class="trait-rank"><span>触发 <b>${num(count)}</b> 次</span><span>${type} <b>${value}</b></span></div>
        </div>
      </article>
      <nav class="folio" aria-label="查看本局能力贡献">${cards}</nav>
    </div>`)
}
