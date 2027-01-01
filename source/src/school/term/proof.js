// Tangible quantity selection. Children may explore, undo and even
// draw an inconsistent model. Only the seal submits it. The unfinished
// model lives on this dive only and is never saved.
const has=(a,v)=>a.includes(v)
function edits(s,lit){
  let best,smallest=Infinity
  for(const expected of s.board.regions){
    const remove=lit.filter(x=>!has(expected,x))
    const add=expected.filter(x=>!has(lit,x))
    const cost=remove.length+add.length
    if(cost<smallest){
      best={remove,add}
      smallest=cost
    }
  }
  return best
}
export function lightsToChange(s,lit){
  const {remove,add}=edits(s,lit)
  return [...remove,...add,s.board.send]
}
export function litTotals(s,lit){
  let shells=0,pearls=0
  for(const id of lit){
    const p=s.picks[id]
    if(p.kind==='clam')shells++
    if(p.kind==='pearl')pearls+=p.count
  }
  return {shells,pearls}
}
function mismatch(s,lit){
  const {shells,pearls}=litTotals(s,lit)
  if(s.unitAfter==='只'&&pearls)return '要找贝壳。再点珠串，关掉它。'
  if(s.unitAfter==='颗'&&shells)return '要找珍珠。再点贝壳，关掉它。'
  if((shells||pearls)===s.answer)return '你找到的数量对了。再看图里哪一部分才是要找的。'
  if(s.board.regions.length>1&&pearls>s.answer)return '只看一只就够了。'
  return s.retry
}
export function lightHint(r){
  if(r.left[0]===r.step.board.send)return '都选好了吗？点送出。'
  if(r.taken.includes(r.left[0]))return '点一下亮着的这处，取消选择。'
  return r.step.help
}
export function toggle(r,i){
  const ix=r.taken.indexOf(i)
  if(ix===-1)r.taken.push(i)
  else r.taken.splice(ix,1)
  r.left=lightsToChange(r.step,r.taken)
  r.trial=null
  r.wrong=-1
}
export function stepLight(r,i){
  const s=r.step
  if(i!==s.board.send){
    toggle(r,i)
    r.changes??=[]
    r.changes.push(i)
    if(r.changes.length>48)r.changes.shift()
    r.last=i
    return {ok:true,complete:false,lit:has(r.taken,i)}
  }
  if(!r.taken.length)return {ok:false,empty:true,detail:'先点亮你想送的，再点送出。'}
  const {add,remove}=edits(s,r.taken)
  if(add.length||remove.length){
    r.incorrect('解释结果')
    const detail=mismatch(s,r.taken)
    const {pearls,shells}=litTotals(s,r.taken)
    if(pearls&&s.unitAfter==='只'||shells&&s.unitAfter==='颗')r.supported.add('单位')
    if(!shells&&s.unitAfter==='颗'&&pearls===s.answer)r.supported.add('找错部分')
    r.trial=r.taken.slice()
    r.last=null
    if(r.slips>=3)r.hint()
    return {ok:false,detail}
  }
  r.trial=null
  r.left=[]
  r.last=i
  r.actions.push(...r.taken,i)
  r.done=r.part+1===r.card.steps.length
  return {ok:true,complete:true,done:r.done}
}
export function undoLight(r){
  if(!r.changes?.length||r.done||!r.left.length)return false
  toggle(r,r.changes.pop())
  r.last=r.changes.at(-1)??null
  return true
}
export function lightRetry(r){
  return [r.trial?mismatch(r.step,r.trial):'先点亮你想送的，再点送出。']
}

