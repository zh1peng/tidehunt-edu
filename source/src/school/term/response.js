import {mailFeedback,keepMessage} from './note-feedback.js'
import {confirmOrder} from './places.js'
export function optionsAfter(step,taken){
  return step.recipes.filter(route=>taken.every((v,i)=>v===route[i]))
}
export function feedbackFor(step,indices){
  if(step.mail)return mailFeedback(step,indices)
  const tokens=indices.map(i=>step.picks[i].label)
  if(step.cast){
    const held=indices.findIndex((x,i)=>step.required[i]===x)
    return {text:step.keptTips[held]||step.retry,field:step.response}
  }
  if(step.retell){
    const [first,action,y,z]=tokens,{a,b}=step.retell
    if(first===b&&action.startsWith('把')&&y==='送给'&&z===a||
       first===a&&action==='接过'&&y===b&&z.startsWith('送的'))
      return {text:'谁送给谁？这一次把两位伙伴说反啦。',field:'分清收送'}
    if(first!==a&&first!==b)return {text:'这件事和哪两位伙伴有关？先说一位的名字。',field:'连词成句'}
    return {text:step.retry,field:'连词成句'}
  }
  if(step.kind==='formula'){
    if(step.model?.tail&&tokens[1]==='×'&&['＋','－'].includes(tokens[3])){
      const {size,groups,tail}=step.model
      const found=Number(tokens[0])*Number(tokens[2])+(tokens[3]==='＋'?1:-1)*Number(tokens[4])
      if(found===size*groups+tail)return {text:'总数对了。看看图里，一整群有几条？',field:'取数',matchTotal:true}
    }
    if(step.exchange){
      // Both the old expression (including reversed factors) and a
      // plausible expression for the other colour can be correct maths
      // and still answer the wrong question.
      const {other:choices,op,compare,reason,reverseTip}=step.exchange
      const [a,,b]=indices
      if(tokens[1]!==op&&step.recipes.some(path=>path[0]===a&&path[2]===b))
        return {text:reason,field:'选运算',fixSign:true,changedQuestion:true}
      if(step.recipes.some(path=>path[0]===b&&path[2]===a))
        return {text:reverseTip,field:tokens[1]!==op?'选运算':'取数',errorType:step.teams?'被除数':undefined,changedQuestion:true}
      if(choices.some(expr=>expr.every((v,j)=>tokens[j]===String(v))))
        return {text:compare,field:op===tokens[1]?'取数':'选运算',errorType:step.teams?'选错鱼队':undefined,changedQuestion:true}
    }
    const signs=tokens.filter((_,i)=>i%2)
    const sameSigns=step.recipes.filter(path=>signs.every((t,i)=>step.picks[path[2*i+1]].label===t))
    // In the second division the dividend is now *one* team. Correcting
    // the child to "put the total first" would endorse using the old total.
    if(step.manifest==='whole'&&tokens[1]==='÷'&&+tokens[0]===step.parcels.amount&&+tokens[2]===step.parcels.k)
      return {text:step.distinguish,field:'取数',teamSize:true}
    if(step.manifest==='part'){
      const {amount,each,teams,k}=step.parcels
      const [p,,q]=tokens
      if([+p,+q].includes(amount))
        return {text:'现在只分这一队。数一数盘里的珍珠。',field:'取一队的数量'}
      if(teams!==each&&[+p,+q].includes(teams))
        return {text:'队数已经用过。看这一队里有几颗。',field:'取一队的数量'}
      if(sameSigns.length&&+p!==each)
        return {text:'这次先放一队的珍珠数。',field:'被除数'}
      if(sameSigns.length&&+q!==k)
        return {text:step.help,field:'取数'}
    }
    if(!sameSigns.length)return {text:step.retry,field:'选运算'}
    if(signs[0]==='÷'&&tokens[0]!==step.picks[step.required[0]].label)
      return {text:'先放总数，再用它去除以已知的数。',field:'被除数'}
    return {text:step.numericTip||'运算选对了。再找一找该用的数。',field:'取数'}
  }
  if(step.paired){
    if(indices[1]===step.required[0]&&indices[0]===step.required[1])
      return {text:step.flip,field:'上下绳顺序',flipped:true}
    const j=indices[0]===step.required[0]?1:0
    return {text:step.notes[j],field:j?'量下绳':'量上绳'}
  }
  if(step.kind==='numeral'&&tokens.length===2&&tokens.slice().reverse().join('')===String(step.answer))
    return {text:'两个数位换了位置。先十位，再个位。',field:'数位'}
  return {text:step.retry||step.help,field:step.response||'理解'}
}
// Word/reading tasks keep the correct positions from a *submitted*
// response. A keystroke is not evaluated while it is in transit. Kept
// positions are not tasks for the input queue, undo or guided swimming.
function rest(r){
  const route=optionsAfter(r.step,r.taken)[0]||r.step.required
  r.left=route.filter((_,i)=>i>=r.taken.length&&r.kept[i]==null)
}
function keepAtPrefix(r,sequence){
  while(sequence.length<r.step.slots&&r.kept[sequence.length]!=null)sequence.push(r.kept[sequence.length])
}
export function canUndo(r){
  if(r?.step.board)return !!(r.changes?.length&&!r.done&&r.left.length)
  return !!(r?.step.recipes&&r.left.length&&!r.done&&r.taken.some((_,i)=>r.kept[i]==null))
}
export function reachAssembly(r,i){
  let s=r.step
  if(s.kind==='formula'){
    const op=r.taken.length%2===1
    if((s.picks[i].role==='op')!==op)return {ok:false,hesitate:true,detail:op?'这一步要选运算符号。':'这一步要选一个数。'}
  }
  // Guidance is already visible. Keep the highlighted actor usable
  // even if a different fish arrives first. An unguided cast is still
  // judged as a whole and gets no feedback from an individual move.
  if((s.cast||s.mail)&&r.show&&!r.possible().includes(i))
    return {ok:false,detail:r.guidance}
  let submitted=[...r.taken,i]
  keepAtPrefix(r,submitted)
  if(s.orderSlots){submitted=confirmOrder(r,submitted);s=r.step}
  const matches=optionsAfter(s,submitted)
  const complete=submitted.length===s.slots
  // Two equal boxes really can be added. Acknowledge this alternative
  // and offer a rewrite with both givens without logging a misconception.
  if(complete&&!matches.length&&s.shop===6&&s.picks[s.required[2]].label==='2'&&
      submitted[0]===s.required[0]&&submitted[2]===s.required[0]&&s.picks[submitted[1]].label==='＋'){
    r.trial=null;r.taken=[];r.kept=[]
    rest(r)
    return {ok:false,rewrite:true,detail:'这样加也能算对。试试两个数各用一次。'}
  }
  if(complete&&!matches.length){
    let {text,field,fixSign,flipped,errorType}=feedbackFor(s,submitted)
    r.incorrect(field)
    if(errorType)r.supported.add(errorType)
    if(s.mail==='time')s.required.forEach((v,j)=>{
      // A date and period placed backwards are a sequencing slip. Count
      // a content error only when the correct piece is actually absent.
      if(!submitted.includes(v))r.supported.add(j?'写条时段':'写条日期')
    })
    if(s.mail==='body')s.required.forEach((v,j)=>{
      if(!submitted.includes(v))r.supported.add(['约定时间','见面地点','携带物品'][j])
    })
    if(s.clozeSound)submitted.forEach((x,j)=>{
      if(x!==s.required[j])r.supported.add(j?'第二空':'第一空')
    })
    r.trial=submitted
    r.taken=[]
    if(s.mail==='body'){
      keepMessage(r,submitted)
      keepAtPrefix(r,r.taken)
    }else if(fixSign){
      r.kept[0]=submitted[0];r.kept[2]=submitted[2]
      keepAtPrefix(r,r.taken)
    }else if(s.recipes.length===1&&(s.kind==='retrieve'&&!s.retell||s.kind==='phonics'||s.restore)){
      for(const [j,x] of submitted.entries())if(x===s.required[j])r.kept[j]=x
      const missed=submitted.findIndex((x,j)=>x!==s.required[j])
      if(flipped){
        text=s.flip
      }else if(s.paired){
        const [a,b]=s.bars[missed]
        const value=Number(s.picks[submitted[missed]].label)
        text=(missed?'下':'上')+'绳，'+(value===b?'右端刻度还要减去左端刻度。':value===b-a+1?'数间隔，别把起点也算进去。':'看看两端的刻度。')
      }else if(s.mail){
        // The targeted hint names this exact position in the note.
      }else if(s.notes)text='第 '+(missed+1)+' 处，'+s.notes[missed]
      else if(s.clozeSound){
        const same=s.sameSound.includes(s.picks[submitted[missed]].label)
        text='第 '+(missed+1)+' 空，'+(same?s.meanings[missed]:'要读 '+s.clozeSound+'，再听一次。')
      }
      else if(r.kept.length&&s.phonetics)text='想一想，第 '+(missed+1)+' 个字怎么写？'
      else if(!s.cast&&r.kept.length)text='第 '+(missed+1)+' 处，再想想。'
      keepAtPrefix(r,r.taken)
    }
    rest(r)
    r.wrong=-1
    if(r.slips>=3)r.hint()
    return {ok:false,detail:text}
  }
  r.trial=null
  r.taken=submitted
  rest(r)
  r.last=i;r.wrong=-1
  if(complete){
    r.actions.push(...submitted)
    r.expressions[r.part]=submitted.map(n=>s.picks[n].label)
    if(r.part+1===r.card.steps.length)r.done=true
  }
  return {ok:true,complete,done:r.done}
}
export function trimWrongPrefix(r){
  while(r.taken.length&&!optionsAfter(r.step,r.taken).length)r.taken.pop()
  keepAtPrefix(r,r.taken)
  rest(r)
  r.trial=null
}
export function undo(r){
  if(!canUndo(r))return false
  while(r.taken.length&&r.kept[r.taken.length-1]!=null)r.taken.pop()
  r.taken.pop()
  keepAtPrefix(r,r.taken)
  rest(r)
  r.last=r.taken.at(-1)??null
  return true
}

