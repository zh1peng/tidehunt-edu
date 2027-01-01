import {range} from '../cards.js'
import {picture} from '../../assets.js'
const times=(n,draw)=>range(n).map(draw).join('')
const gem=(n,delay=0)=>`<i class="pack-pearl" style="--cast:${delay+n*37}ms"></i>`
const cargo=(n,offset=0)=>`<span class="pack-stash">${times(n,i=>gem(i,offset))}</span>`
const animal=key=>`<img alt="" draggable="false" src="${picture(key)}">`
const pack=(body,stage)=>`<div class="sea-aid distribution is-${stage}">${body}</div>`

export function cargoBeads(each,index){
  return `<span class="parcel-clutch"><b>${index}</b>${cargo(each)}</span>`
}
export function manifest(r){
  const s=r.step,{amount,teams,each,k,cut,form}=s.parcels
  const highlight=+r.expressions[2]?.[0]-1
  const drawGroup=(i,n,full=false)=>`<span class="pack-team ${i===highlight?'chosen':''}">
    <b>${i+1}</b>${full?cargo(n,i*56):'<small>？</small>'}</span>`
  if(s.manifest==='lift')return ''
  if(s.manifest==='whole'){
    // Group by tens for countability, without revealing teams or quotients.
    const count=times(Math.ceil(amount/10),j=>`<span class="pack-ten">${times(Math.min(amount-10*j,10),v=>gem(v))}</span>`)
    return pack(`<span class="stock-image">${animal('shell')}<strong>${amount}</strong></span><div class="stockpile">${count}</div>`,'whole')
  }
  if(s.manifest==='teams'){
    const show=!r.left.length||r.show
    return pack(`<span class="team-caption">${amount} 颗</span><div class="ranked-packs">${times(teams,i=>drawGroup(i,each,show))}</div>`,show?'sorted':'teams')
  }
  // One identified team, exactly the same contents that the child chose
  // in the previous scene. On completion the same total becomes shares.
  const solved=r.done||r.show&&s.manifest==='share'
  const part=`<span class="parcel-picked">第 ${highlight+1} 队 ${solved?'<b>'+each+' 颗</b>':cargo(each)}</span>`
  let next=''
  if(form){
    next=solved?times(cut,i=>`<span class="split-destination">${animal('shell')}${cargo(k,i*114)}</span>`):
      `<span class="split-destination">${animal('shell')}<b>每只 ${k} 颗</b></span>`
  }else{
    next=times(k,i=>`<span class="split-destination">${animal('tang')}${solved?cargo(cut,i*112):'<small>？</small>'}</span>`)
  }
  return pack(part+'<span class="forward-grant">→</span>'+next,solved?'shared':'part')
}

