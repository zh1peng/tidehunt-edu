import {icon,link,gold} from './icons.js'
import {reefs,num,two} from './catalog.js'
import {marks,combine,backupText,restoreText,maxFileSize} from './log.js'
import {honors} from './accolades.js'
import {nav,plate,constellation,ribbon} from './showroom.js'
import {seaPic,picture} from './assets.js'
import {lead} from './exhibit.js'
import {rankFor} from './trials.js'

const totals=p=>{
  const a=marks(p)
  const races=p.trials.filter((t,i)=>rankFor(i,t.best)===3).length
  return [['通关星',a.stars,18],['发现鱼种',a.species,21],['试炼金牌',races,6],['勋章',honors(p).count,12]]
}
export function voyageLog(p,incoming,canSave=true){
  const next=incoming?combine(p,incoming):p
  const last=totals(p)
  const summary=totals(next).map(([label,value,limit],i)=>{
    const older=last[i][1]
    return `<div class="folio-mark"><small>${label}</small><strong>${value}<span> / ${limit}</span></strong>${older<value?'<i>+'+(value-older)+'</i>':''}</div>`
  }).join('')
  const slips=reefs.map((sea,i)=>{
    const lit=next.medals[i][0]
    const photographed=next.career.photo&1<<i
    const faster=next.fast[i]&&(!p.fast[i]||p.fast[i]>next.fast[i])
    const add=faster||next.high[i]>p.high[i]||next.trials[i].best>p.trials[i].best||
       (photographed&&!(p.career.photo&1<<i))||next.medals[i].some((v,j)=>v&&!p.medals[i][j])
    return `<li class="folio-sea ${lit?'lit':''} ${add?'added':''}" style="--site:url('${seaPic(sea.id)}')">
        <div><i>${two(i+1)}</i>${photographed?icon('camera'):''}</div>
        <img class="folio-species" alt="" draggable="false" src="${picture(lead[i])}">
        <b>${sea.name}</b>${constellation(next.medals[i])}
      </li>`
  }).join('')
  const copy=incoming?'合并会保留双方的收藏和最佳成绩。同一鱼种的捕获数取较大值。':
    '仅用于教育版自由狩猎。备份包含海域、图鉴、试炼、无尽纪录和勋章。照片文件与设备设置单独保留。'
  const buttons=incoming?link('cancel-log','取消','back')+gold('join-log','确认合并','check','passage'):
    link('import-log','导入备份','import')+gold('export-log','导出备份','export','passage')
  const head=nav('log','EXPEDITION LOG','航海档案',icon(canSave?'book':'alert')+
    '<span>'+(canSave?'本地存档':'暂存于本页')+'</span>')
  return plate('log',head,`<article class="charted-log" aria-live="polite">
    <div class="folio-caption">${ribbon(incoming?'合并预览':'我的航程')}
      <span>最高分<b>${num(marks(next).record)}</b></span>
    </div>
    <ol class="folio-chart">${slips}</ol>
    <section class="folio-sums">${summary}</section>
    <div class="folio-notes">
      <p>${copy}</p>
      <div>${buttons}</div>
    </div>
    <input type="file" hidden id="logfile" accept=".json,application/json">
  </article>`)
}
export function downloadLog(p){
  const time=new Date()
  const date=[time.getFullYear(),two(time.getMonth()+1),two(time.getDate())].join('-')
  const url=URL.createObjectURL(new Blob([backupText(p,time)],{type:'application/json'}))
  const a=document.createElement('a')
  a.download='学海奇航-自由狩猎档案-'+date+'.json'
  a.href=url
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),7000)
}
export async function loadLog(file){
  if(!file||file.size>maxFileSize)throw Error('size')
  return restoreText(await file.text())
}
