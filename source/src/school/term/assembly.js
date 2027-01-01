import {stage,range} from '../cards.js'

// The diver assembles a complete expression, number or reading before it is
// checked. No correctness oracle on each digit. The child can call back a
// queued piece or undo a collected piece. Inputs are fixed authored tokens.
export function assemble(kind,ask,cue,help,tiles,answers,options){
  const picks=tiles.map(p=>typeof p==='object'?p:{label:String(p)})
  const labels=picks.map(p=>p.label)
  const codes=answers.map(list=>list.map(x=>labels.indexOf(String(x))))
  if(new Set(labels).size!==labels.length||!codes[0]?.length||
      codes.some(a=>a.length!==codes[0].length||a.some(n=>n<0)))throw Error('Invalid routes '+cue)
  return stage(kind,ask,cue,help,picks,codes[0],{
    order:true,reuse:true,slots:codes[0].length,recipes:codes,...options
  })
}
export function numberDive(ask,cue,answer,unit,opts){
  if(!Number.isInteger(answer)||answer<0||answer>100)throw Error('Out-of-range quantity '+answer)
  return assemble('numeral',ask,cue,opts.help,range(10),[[...String(answer)]],{
    response:'计算',guide:'按从左到右的顺序取数字。',unitAfter:unit,answer,
    helpVoice:['想一想，再算一次。'],retry:'先想好得数，再从左往右点。',...opts
  })
}
export function writeMath(g,ask,cue,numbers,operators,answers,opts){
  const numbersOut=g.mix([...new Set(numbers)]).map(value=>({label:String(value),role:'value'}))
  const op=g.mix(operators).map(label=>({label,role:'op'}))
  return assemble('formula',ask,cue,opts.help,[...numbersOut,...op],answers,{
    response:'列式',guide:'先选数，再选符号和数。',helpVoice:['想想知道什么，要找什么。'],...opts
  })
}
