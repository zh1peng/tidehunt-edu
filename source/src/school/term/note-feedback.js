export const repair={
 mixed:'开头的称呼，写对方的名字。署名写自己的名字。',to:'谁要看到这张留言条？',from:'留言条是谁写的？',
 changed:'约定改了，想一想现在应该怎么做。',when:'再听听，约好了什么时候见？',where:'伙伴应该在哪里见面？',
 item:'伙伴出门要带什么？',double:'时间、地点和东西，每样只取一个。',
 flipped:'先写日期，再写一天里的什么时候。',date:'写留言那天是几月几日？别写成见面的日期。',
 start:'先准备，再写留言。找写下留言的那一天。',same:'要见面和写留言都在同一天，再看看几月几日。',
 period:'日期找对了。再找一找，写留言的时候，是一天里的什么时候？',
 first:'第一行先写标题，说明这是一张留言条。',greet:'在标题下面，先写给谁看。',
 body:'称呼的下一行，空两格写要说的事。',sign:'正文写完了，在右下角写自己的名字。',last:'在名字的下面写上留言的时间。'
}
export function mailFeedback(s,indices){
 const labels=indices.map(i=>s.picks[i].label)
 const goal=s.required.map(i=>s.picks[i].label)
 const wrong=labels.findIndex((x,i)=>x!==goal[i])
 const answer=(k,field)=>({text:repair[k],field})
 if(s.mail==='roles'){
   if(labels[0]===goal[1]&&labels[1]===goal[0])return answer('mixed','称呼和署名')
   return wrong===0?answer('to','称呼'):answer('from','署名')
 }
 if(s.mail==='body'){
   const missed=s.requested.findIndex(x=>!labels.includes(x))
   const field=['约定时间','见面地点','携带物品'][missed]
   if(new Set(indices.map(n=>s.picks[n].category)).size<3)return answer('double',field)
   if(s.old&&labels.includes(s.old))return {text:repair.changed,field:['约定时间','见面地点','携带物品'][s.picks[indices[labels.indexOf(s.old)]].category],errorType:'改约线索'}
   return answer(['when','where','item'][missed],field)
 }
 if(s.mail==='time'){
    if(!labels[0].includes('月'))return answer('flipped','写条时间')
    return wrong===0?answer(['same','start'].includes(s.calendar)?s.calendar:'date','写条日期'):answer('period','写条时段')
 }
 return answer(['first','greet','body','sign','last'][wrong],'留言条格式')
}
// The three instructions may be collected in any order. A truthful
// fragment only needs to be brought back once, even after duplicate taps.
export function keepMessage(r,indices){
 const s=r.step,list=[...new Set(indices)].filter(i=>s.requested.includes(s.picks[i].label))
 r.kept=list.slice()
}

