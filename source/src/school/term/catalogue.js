import {note,noteCount,mailVoice} from './note.js'
import {chartScripts} from './routes.js'
import {workshop,shopSize,shopVoice} from './workshop.js'
import {timing,timingCount} from './timing.js'
import {pilot,pilotCount,pilotReminder} from './pilot.js'
import {signal,signalCount} from './signal.js'
import {theatre,theatreCount} from './theatre.js'
import {post,postCount} from './post.js'
import {arithmeticSizes,situation,irregular,gap,balance} from './arithmetic.js'
import {fieldSizes,broken,atlas,figures} from './fieldwork.js'
import {literacySizes,homophone,sayInOrder,decodeWord,pairFit} from './literacy.js'

import {relationSizes,splitPrompts,choice,twoSteps,neighbours,within,units} from './relations.js'
import {passageCount,passage} from './passage.js'
import {turnabout,relayCount,signTips} from './turnabout.js'
import {lanterns,lanternCount} from './lanterns.js'
import {spans,spanCount} from './measure.js'
import {library,register} from './dictionary.js'
export const endSizes={note:noteCount,workshop:shopSize,timing:timingCount,theatre:theatreCount,pilot:pilotCount,signal:signalCount,post:postCount,turnabout:relayCount,lanterns:lanternCount,spans:spanCount,register:library.length,passage:passageCount,...relationSizes,...arithmeticSizes,...fieldSizes,...literacySizes}
const generate={note,workshop,timing,theatre,pilot,signal,post,turnabout,lanterns,spans,passage,register,choice,split:twoSteps,neighbours,within,units,construct:situation,pieces:irregular,missing:gap,balance,
  broken,atlas,shoaldata:figures,soundcase:homophone,polycase:sayInOrder,
  recover:decodeWord,wordfit:pairFit}
export function endCard(g){
  const card=generate[g.skill](g)
  // Keep legacy single-school interpretation and new physical fleet
  // allocation separate. A fresh score in one cannot clear the other.
  // Chronology errors in preparation / appointment stories must not
  // replace each other if both were seen before the next practice trip.
  const goalIndex=(card.concept??0)+(card.convoy?3:card.mail?.calendar==='start'?4:0)
  return {...card,term:true,goal:card.skill+'-'+goalIndex}
}
export const endPrompts=[
 ...mailVoice,...shopVoice,...chartScripts,pilotReminder,...signTips,...splitPrompts,
 '换了句子，也答对了！','剩下的字，下次再练。','这道题答对了，过几题再试试。',
 '换个例子，再试一次。','两段长度都对了。先填上绳，再填下绳。',
 '直接点终点的刻度。','可以一格一格点。再点一次确定。',
 ...[...'两三四五六七八九'].flatMap(n=>['旁边还有'+n+'颗石子。','另有'+n+'条红鱼。']),
 '总数对了。看看图里，一整群有几条？',
 '自己闯。','跟着学。','期末闯关，先选你要练的本领。','听完词语，再按顺序点汉字。','做错时，亮着的字可以留下。',
 '有三群鱼，每群有六条。','先点数字三，再点乘号，最后点六。','得数是十八。先点一，再点八。',
 '选错了，点撤回。','慢慢想，想好了再游。',
 '先练别的本领，再回来试一试。','现在可以换道题，再试一次啦！','这次改对了。过几题，再自己试一次。','换了一道题，你也能自己完成了！','隔了一段时间，还记得怎么做！',
 '先想清楚，再按顺序找。选错了，可以点撤回。','先看清是哪一种鱼，再看它朝哪边。','把得数送到合适的地方。','看看另一边，还有几条？',
 '带小鱼穿过发光的拱门。','把珍珠送回宝箱。','把光送到灯塔。','跟着水流，穿过光圈。','找到海星，点亮整片海。','向前冲，追上大鱼！',
 '沿着光圈走，选好再碰最后一个。','刚刚学过。过几题，换道题再练。',
 '期末复习。先看问题，慢慢想。','选择一个你想练习的本领。','先抓小鱼，长大后去寻宝。',
 '先点数字，再点运算符号。','按顺序取数字。相同的数可以再点一次。','听词语，按顺序找字。',
 '这一题，换个方法再试试。','看看题目问的是什么。','再找一个数。','点一下撤回，就能再选一次。',
 '这一步要选一个数。','这一步要选运算符号。','从小旗出发，点一点旁边的光圈。','用这道新题，再练一次。'
]

