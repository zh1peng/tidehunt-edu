import { fishKeys,fishes,playerLengths,reefs,skins,getStars,num,time,preciseTime,two,unlocked,trialLimit } from './catalog.js'
import { cmd,icon,gold } from './icons.js'
import { picture,seaPic } from './assets.js'
import { jewel,horizon,gildedStar } from './insignia.js'
import { occupation,reefOf } from './exhibit.js'

export const heroNumber=key=>two(fishKeys.indexOf(key)+1)
const totals=p=>gildedStar(true)+'<b>'+getStars(p)+'</b><small>/ 18</small>'
export const nav=(id,en,zh,info)=>`<header class="chart-head">
  ${cmd('close','返回','back','chart-back')}
  <div><h2 id="${id}Heading">${zh}</h2><small>${en}</small></div>
  <output class="keepsake">${info}</output>
</header>`
export const plate=(id,head,body,decor='')=>`<section class="panorama ${id}" role="dialog" aria-modal="true" aria-labelledby="${id}Heading" ${decor}>${head}${body}</section>`
const reticle=`<svg class="bearing" aria-hidden="true" viewBox="0 0 120 24"><path d="M1 12h91l5 4 4-4h14m-18-4 4 4-4 4-4-4Z" stroke="url(#ivory)" fill="none"/><path fill="url(#ivory)" d="M42 12q29 .2 49-1l3 1-3 1Z"/><circle cx="116" cy="12" r="1.9" fill="#fff2ba"/></svg>`
export const ribbon=content=>`<span class="ribbon">${horizon}<span>${content}</span>${horizon}</span>`
const scene=(key,caption)=>`<div class="ocean-window">
  <div class="tank" aria-label="${key}，拖动查看不同角度" role="img"></div>
  ${caption}
</div>`
export const constellation=row=>`<span class="constellation" aria-label="已得 ${row.filter(Boolean).length} 星">${row.map(lit=>gildedStar(lit)).join('')}</span>`
export const heading=(index,en,name)=>`<div class="chart-label"><b>${index}</b>${reticle}<span>${en}</span></div>
  <h3 class="calligraphy">${name}</h3>`
export const questRow=(text,lit,cls='')=>`<div class="quest ${lit?'passed':''} ${cls}">${gildedStar(lit)}<span>${text}</span></div>`
export function stages(p,i,height=720){
  const max=unlocked(p),area=reefs[i],locked=i>max
  const row=p.medals[i],played=p.high[i]>0
  const goals=['通过海域',time(trialLimit(i,height))+' 内通关',area.secondary]
  const deck=reefs.map((r,j)=>`<button class="province ${j>max?'sealed':''} ${j===i?'chosen':''}"
     style="--view:url('${seaPic(r.id)}');--glint:${r.color}" data-do="stage:${j}" aria-pressed="${i===j}">
     <span class="inlet"></span><b>${two(j+1)}</b>${j>max?icon('lock'):p.career?.photo&1<<j?icon('camera','captured'):''}
     <span class="province-name">${r.name}</span>${constellation(p.medals[j])}
   </button>`).join('')
  return plate('voyage',nav('voyage','EXPLORATION','海域选择',totals(p)),
  `<div class="voyage-main">
    <article class="voyage-info" aria-live="polite">
      ${heading(two(i+1),area.en,area.name)}
      <p class="voyage-story">${area.info}</p>
      <div class="quest-list">${goals.map((s,j)=>questRow(s,row[j])).join('')}</div>
      <div class="embark">
       ${locked?gold('stage:'+max,'返回当前海域','compass','port outlined'):gold('go:'+i,'进入海域','play','port')}
       ${locked?`<p class="needs">${icon('lock')}<span>通过<wbr><nobr>「${reefs[i-1].name}」</nobr>解锁</span></p>`:
        played?`<div class="logbook"><span>${icon('trophy')}${num(p.high[i])}</span>${p.fast[i]?`<span>${icon('time')}${preciseTime(p.fast[i])}</span>`:''}</div>`:''}
      </div>
    </article>
    ${scene(occupation[i],`<div class="species-tag">${ribbon(occupation[i])}<small>水深 <b>${area.depth}</b> m</small></div>`)}
  </div>
  <nav class="voyage-chart" aria-label="选择海域">${deck}</nav>`,`style="--sea:${area.color}"`)
}


const locator=(i,description)=>`<button class="see-reef" data-do="locate:${i}">${icon('compass')}<span>${description}</span>${icon('arrow')}</button>`
const turnHint=`<span class="turn-hint"><svg viewBox="0 0 44 28" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M30.5 8.5c6.25 1.02 10.3 3.42 10.3 6.34 0 4-8.03 7.06-18.8 7.06S3.2 18.84 3.2 14.84 11.23 7.79 22 7.79M17.6 3.23 22 7.8l-5.1 4.35"/></svg>拖动观察</span>`
export function fieldBook(p,k){
  const known=p.found.includes(k),f=fishes[k],hero=k==='sunfin'
  const total=p.found.length,reef=k==='shark'&&known?5:reefOf(k)
  const region=hero?'全海域':reefs[reef].name
  const tier=1+playerLengths.findIndex(len=>len>=f.len)
  const title=known?f.name:'未知鱼种',english=known?f.en:'Undiscovered'
  const note=known?f.note:'它曾在「'+region+'」出没。游到这片海域，亲眼遇见它就能解锁这页记录。'
  const details=known?(hero?[`成长 ${playerLengths.length} 阶`,skins[p.skin].name+' · '+skins[p.skin].power]:[
      tier?tier+' 阶可捕食':'巨型天敌',k==='shark'?'击败首领 '+num(p.eaten[k]||0)+' 次':'已捕获 '+num(p.eaten[k]||0)+' 条'
    ]):[]
  const tags=details.map(s=>`<span>${s}</span>`).join('<i></i>')
  const photos=fishKeys.map((key,n)=>{
    const unlocked=p.found.includes(key),active=key===k,label=unlocked?fishes[key].name:'未发现'
    return `<button class="contact ${n?'':'alfa'} ${active?'pinned':''} ${unlocked?'':'mystery'}"
    aria-label="${two(n+1)}　${label}" title="${two(n+1)}　${label}" data-do="specimen:${key}" aria-pressed="${active}">
    <img src="${picture(key)}" draggable="false" alt="">
    ${unlocked?'':icon('lock')}
    ${n===0?`<span>星斑鳃鲈</span><small>玩家鱼种</small>`:''}
    </button>`
  }).join('')
  return plate('archive',nav('archive','MARINE LIFE','鱼类图鉴',icon('fish')+'<b>'+total+'</b><small>/ '+fishKeys.length+'</small>'),`
    <div class="archive-body">
      <div class="portrait">
        ${scene(title,turnHint)}
        <article aria-live="polite" class="caption">
          ${heading('Nº '+heroNumber(k),english,title)}
          <p>${note}</p>
          <div class="tags">${tags}
            ${hero?`<button data-do="skins" class="see-reef">${icon('fish')}<span>我的鱼</span>${icon('arrow')}</button>`:locator(reef,region)}
          </div>
        </article>
      </div>
      <nav class="negatives" aria-label="选择鱼种">${photos}</nav>
    </div>`)
}
const skinsig=['surge','aegis','flash','echo']
// Engraved overlapping scales under glass. Avoid baking separate images for
// each skin so swatches, unlock panels and in-game power colours stay linked.
const scales=n=>`<svg viewBox="0 0 64 64" aria-hidden="true" class="scale-work">
 <defs>
  <pattern width="16" height="22" patternUnits="userSpaceOnUse" id="scales-${n}" patternTransform="rotate(52)">
   <path d="M0-4q.6 11 8 13.5Q15.4 7 16-4M-8 7q.6 11 8 13.5Q7.4 18 8 7M8 7q.6 11 8 13.5Q23.4 18 24 7"
      stroke="#00282e" stroke-opacity=".46" stroke-width="2.11" fill="none"/>
   <path d="M0-4q.6 9 8 11Q15.4 5 16-4M-8 7q.6 9 8 11Q7.4 16 8 7M8 7q.6 9 8 11Q23.4 16 24 7"
      stroke="#fff2b2" stroke-opacity=".73" stroke-width=".85" fill="none"/>
   <path d="M2 1q4 7 7 5M9.5 12q4 6 7 5M-6 12q4 6 7 5" stroke="white" stroke-opacity=".46" fill="none"/>
  </pattern>
 </defs>
 <circle cx="32" cy="32" r="32" fill="url(#scales-${n})"/>
</svg>`
export function wardrobe(p,i){
  const sel=skins[i],total=getStars(p),available=total>=sel.stars,worn=p.skin===i
  const keys=skins.map((s,n)=>`<button style="--gem:${s.color}" data-do="skin:${n}" aria-pressed="${n===i}" class="pigment ${n===i?'picked':''}">
    <span class="nacre">${scales(n)}${total<s.stars?icon('lock'):n===p.skin?icon('check'):''}</span>
    <span class="dye">${s.name}</span></button>`).join('')
  return plate('plumage',nav('plumage','APPEARANCE','我的鱼',totals(p)),`
   <div class="atelier">
     <article class="tailor" aria-live="polite">
       ${heading(two(i+1),sel.en,sel.name)}
       <div class="ability">
         <div class="ability-medal">${jewel(skinsig[i])}</div>
         <div><h4>${sel.power}</h4><p>${sel.desc}</p></div>
       </div>
       <div class="colourways">${keys}</div>
       ${available?gold(worn?'close':'wear:'+i,worn?'已装备':'装备外观','check','port'):
       `<div class="skin-lock">${icon('lock')}<span>还需 <b>${sel.stars-total}</b> 颗海星</span>${locator(unlocked(p),'选择海域')}</div>`}
     </article>
     ${scene('星斑鳃鲈',turnHint)}
   </div>`,`style="--dye:${sel.color}"`)
}
