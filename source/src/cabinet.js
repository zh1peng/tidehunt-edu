import {badgePic} from './assets.js'
import {honors} from './accolades.js'
import {num,two} from './catalog.js'
import {cmd,icon} from './icons.js'
import {horizon} from './insignia.js'

const picture=i=>`<img src="${badgePic(i)}" alt="" draggable="false">`
export function caseLink(p){
  const {fresh,pinned}=honors(p)
  const mark=pinned?picture(pinned.id):icon('trophy')
  const best=num(Math.max(...p.high,p.endless))
  return `<button class="record log-link ${fresh.length?'new-mark':''}" data-do="cabinet" title="荣誉册 (J)" aria-label="荣誉册，最高分 ${best}${fresh.length?'，新获 '+fresh.length+' 枚':''}">
    <i>${mark}</i><span class="log-columns"><span>${pinned?.title||'荣誉册'}</span><span><small>最高分</small><b>${best}</b></span></span>${icon('arrow')}
  </button>`
}
export function curio(p,i){
  const a=honors(p).all[i]
  return {kind:'cabinet',id:i,level:5,key:'die'+i,unlocked:a.earned,
    orbit:0,lean:0,yaw:0,roll:0,drag:null,inspect:0,total:0,slot:null}
}
const arc=Array.from({length:72},(_,n)=>{
  const a=n*Math.PI/36
  const pos=d=>(50+d*Math.sin(a)).toFixed(2)+' '+(50+d*Math.cos(a)).toFixed(2)
  return 'M'+pos(n%6===0?44.2:46.1)+'L'+pos(47)
}).join('')
const rose=`<svg aria-hidden="true" class="ring-scale" viewBox="0 0 100 100">
  <g fill="none" stroke="currentColor"><circle r="48.6" cx="50" cy="50" stroke-width=".21"/>
  <circle r="50" cx="50" cy="50" stroke-width=".12"/>
  <path d="${arc}" stroke-width=".33"/></g>
  <path fill="currentColor" d="M50 -.8 51.12 1.4 50 4.8 48.88 1.4ZM50 100.8 51.12 98.6 50 95.2 48.88 98.6ZM-.8 50 1.4 51.12 4.8 50 1.4 48.88ZM100.8 50 98.6 51.12 95.2 50 98.6 48.88Z"/>
</svg>`
function slot(a,i){
  return `<button data-do="honor:${a.id}" aria-pressed="${a.id===i}" class="inlay ${a.earned?'unsealed':'sealed'} ${a.new?'new-mark':''}"
     aria-label="${a.title}，${a.worn?'已佩戴':a.earned?'已获得':'未获得'}">
    <i>${picture(a.id)}${a.earned?a.worn?icon('check'):'' :icon('lock')}</i>
    <span>${a.title}</span>
  </button>`
}
export function cabinet(p,i){
  const {all,count}=honors(p)
  const info=all[i]
  const best=Math.max(...p.high,p.endless)
  const captures=Object.values(p.eaten).reduce((n,v)=>n+v,0)
  const label=info.earned?info.worn?'取消佩戴':'佩戴勋章':info.location
  const section=info.earned?'pin:'+i:info.action
  const width=100*Math.min(1,info.best/info.needed)
  const status=info.earned?info.worn?'已佩戴':'已获得':'未获得'
  const stats=[['最高分',best],['最长连猎',p.bestChain],['累计捕食',captures]]
  return `<section class="panorama cabinet" aria-labelledby="cabinet-name">
    <header class="chart-head">
      ${cmd('close','返回主菜单','back','chart-back')}
      <div><h2 id="cabinet-name">荣誉册</h2><small>HONORS</small></div>
      <span class="keepsake">${icon('trophy')}<b>${count}</b><small> / 12</small></span>
    </header>
    <div class="collection">
      <article class="mount ${info.earned?'owned':''}">
        <div class="tank" aria-label="拖动旋转${info.title}勋章">${rose}</div>
        <div class="dedication">
          <small class="die-number">${horizon}<strong>Nº ${two(i+1)}</strong> ${info.en} ${horizon}</small>
          <h3>${info.title}</h3>
          <p>${info.goal}</p>
          <div class="runway">
            <span>${status}</span><div><i style="width:${width}%"></i></div>
            <b>${Math.min(info.needed,info.best)} <small>/ ${info.needed}</small></b>
          </div>
          <button class="engrave" data-do="${section}">${icon(info.earned?'trophy':info.action==='nearest'?'star':'compass')}<span>${label}</span>${icon('arrow')}</button>
        </div>
      </article>
      <div class="case-rack" aria-label="勋章">${all.map(a=>slot(a,i)).join('')}</div>
    </div>
    <footer class="career-totals">${stats.map(([key,value])=>`<span>${key}<b>${num(value)}</b></span>`).join('')}</footer>
  </section>`
}
