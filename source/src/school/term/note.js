import {repair} from './note-feedback.js'
import {lesson} from '../cards.js'
import {number} from '../numbers.js'
import {stations} from '../language.js'
import {assemble} from './assembly.js'

// Stories use imaginary characters and in-world dates. No wall clock,
// free text, photos, handwriting or recorded speech are ever consulted.
export const postGoals=['谁给谁留言','约定的时间变了','见面地点变了','要带的东西变了']
export const noteCount=192
const names=['小红鱼','蓝鱼','海葵鱼','金蝶鱼']
const places=['石桥下','海草旁','石洞口','珊瑚旁']
const supplies=['小灯','小旗','皮球','小鼓']
const dates=[[5,3],[6,8],[4,6],[9,2],[3,7],[7,4]]
const monthEnds=[[5,31],[6,30],[4,30],[9,30],[3,31],[7,31]]
const written=text=>text.replace(/\d+/g,n=>number(+n)).replace(/：“/g,'，').replace(/[“”]/g,'')
const periods=['上午','中午','下午','晚上']
const invitations=['明早','明晚','今天下午','今晚']
const moment=['上午','晚上','下午','晚上']
const patterns=['next','start','same','cross']
const dayMark=(month,day)=>month+'月'+day+'日'
// Each triple selects a calendar pattern, the time of writing, then
// which event is mentioned first. Balance each of the four objectives
// separately; every case has two distinctly different transfer stories
// even if all three requested details and the writing period were missed.
const calendarPlan=[
 '200 030 321 111 330 130 201 001 121 030 321 200 011 311 020 120 101 211 210 330 021 300 130 211',
 '121 210 011 201 301 000 131 030 110 320 200 331 330 100 311 021 030 201 121 211 210 330 021 120',
 '330 030 321 001 210 111 201 020 310 130 101 211 021 200 200 331 321 300 011 030 120 121 211 130',
 '301 101 320 031 000 020 131 331 110 211 201 210 210 320 201 131 031 030 320 311 120 120 011 200'
].flatMap(line=>line.split(' '))
const sixOrders=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]
const tip={
 roles:'写给谁，就在开头称呼谁。写留言的人，在右下角写自己的名字。',body:'什么时候，在哪里，带什么？每样找一个。',
 time:'写留言条的时间，记在自己名字的下面。',format:'先写标题和称呼，再写事情。最后是名字和时间。'
}
// Separate syntax, roles, calendar and changed instruction. Every actor
// appears on both sides of each role; dates do not need to be calculated.
function roles(a,b,c,n,hard){
 if(!hard)return n%2?b+'不在家。'+a+'给它写留言条。':a+'要给'+b+'写一张留言条。'
 return [
   a+'去找'+b+'，它不在家。'+a+'只好留言。',
   b+'不在家，来找它的'+a+'写了张留言条。',
   b+'不在。'+a+'对'+c+'说：“我给它留言。”',
   c+'问'+a+'：“你要给'+b+'留言吗？”'+a+'点点头。'
 ][n]
}
function arrangement(o,hard){
 const {change,when,where,item,old,back}=o
 if(change===0)return back?where+'见面。请你'+when+'带上'+item+'来。':when+'带上'+item+'，到'+where+'见面。'
 if(!hard)return [
   '','本来约在'+old+'，改到'+when+'。带上'+item+'，到'+where+'见面。',
   '不去'+old+'，改在'+where+'。'+when+'带上'+item+'来。',
   '不带'+old+'，改带'+item+'。'+when+'在'+where+'见。'
 ][change]
 return [
   '',
   back?'改在'+when+'见，原定的'+old+'不算了。带'+item+'来'+where+'。':
        '原定'+old+'，改到'+when+'。在'+where+'见，带上'+item+'。',
   back?when+'到'+where+'见，不去原先说的'+old+'了。带'+item+'。':
        '本来在'+old+'见，改到'+where+'。'+when+'带上'+item+'来。',
   back?when+'在'+where+'见。改带'+item+'，原来的'+old+'不用带。':
        when+'在'+where+'见。原来说带'+old+'，现在改带'+item+'。'
 ][change]
}
export function mailStory(v,hard){
 const base=v%96,paired=v>=96
 const change=Math.floor(base/24),i=base%24,row=i%12,back=i>=12
 const sender=(row+change)%4,offset=1+Math.floor(row/4)
 const from=names[sender],to=names[(sender+offset)%4]
 const others=names.filter(n=>n!==from&&n!==to)
 const side=others[+back]
 const sit=(i+Math.floor(row/4)+change+2*+back)%4
 const people=roles(from,to,side,sit,hard)
 // Keep the times and relationships stable across difficulty levels so
 // an earlier visit can still be matched to the correct family of errors.
 const [style,slot,flip]=calendarPlan[base]
 const pattern=patterns[style]
 const same=pattern==='same',cross=pattern==='cross'
 // Same story, complementary clock evidence. In one version writing
 // precedes the appointment. In the other, preparation precedes writing.
 // Their shared sample ID prevents either version verifying the other.
 const start=(pattern==='start')!==paired
 const calendar=start?'start':same?'same':cross?'cross':'next'
 const at=(row+Math.floor(row/4)+change*2+3*+back)%dates.length
 const [month,day]=(cross?monthEnds:dates)[at]
 const date=dayMark(month,day),tomorrow=cross?dayMark(month+1,1):dayMark(month,day+1)
 const yesterday=dayMark(month,day-1)
 const pm=(Math.floor(row/2)+change+ +back)%2
 const timeIndex=(same?2:0)+pm
 const when=invitations[timeIndex],otherTime=invitations[timeIndex^1]
 const meet=moment[timeIndex]
 const period=!start&&periods[slot]===meet?periods[(+slot+1)%4]:periods[slot]
 const otherPeriod=start?periods[(periods.indexOf(period)+1+row%3)%4]:meet
 const appointment=(same?date:tomorrow)+meet
 const otherDate=start?yesterday:same?date:tomorrow
 const early=start||!cross&&(Math.floor(row/3)+change+ +back)%2===0
 const foil=early?yesterday:cross?dayMark(month+1,2):dayMark(month,day+2)
 const site=(row+Math.floor(row/4)*2+change+ +back)%4
 const what=(Math.floor(row/3)+2*(row%2)+3*change+2*+back)%4
 const where=places[site],item=supplies[what]
 const otherPlace=places[(site+1+Math.floor(row/4))%4]
 const otherThing=supplies[(what+1+(row%3))%4]
 const requested=[when,where,item],alternatives=[otherTime,otherPlace,otherThing]
 const old=alternatives[change-1]
 const plan=arrangement({when,where,item,old,change,back},hard)
 const clockLines=['这张留言条是'+date+period+'写的。',start?
    otherDate+otherPeriod+'就开始准备了。':'约在'+appointment+'见面。']
 if((+flip===1)!==paired)clockLines.reverse()
 const clock=clockLines.join('')
 const body=when+'，请带上'+item+'，到'+where+'和我见面。'
 const sentAt=date+period
 const rows=['留言条',to+'：',body,from,sentAt]
 const proof=rows.map((line,k)=>k===2?'　　'+line:line).join('\n')
 return {from,to,others,side,people,change,back,when,where,item,old,requested,alternatives,plan,clock,clockLines,date,tomorrow,period,pattern,base,otherPeriod,otherDate,foil,calendar,sentAt,appointment,body,rows,proof,sit}
}
// All the following messages can be encountered without turning on hints.
// Keep them in the audio index even when the default test path is correct.
export const mailVoice=[...Object.values(repair),...Object.values(tip)]
const phase=(part,response,guide,voice,help,extra={})=>({
 mail:part,response,guide,voice:voice.map(written),helpVoice:[help],retry:help,retryVoice:[help],...extra
})
const fish=label=>({label,art:stations[label]})
export function note(g){
 const o=mailStory(g.variant,g.hard)
 const {from,to,side,people,date,period,tomorrow,clock,requested,alternatives,change}=o
 const crew=g.mix(g.hard?names:[from,to,side])
 const hear='先找看留言的伙伴，再找写留言的伙伴。'
 const rolesHelp=tip.roles
 const a=assemble('path','先称呼谁？谁署名？',people,rolesHelp,crew.map(fish),[[to,from]],
    phase('roles','称呼和署名','先找看留言的，再找写留言的。',[people,hear],rolesHelp,{restore:true,slotsText:['称呼','署名']}))
 const others=g.hard?alternatives:[alternatives[change?change-1:g.variant%3]]
 const cards=g.mix([...requested,...others]).map(label=>({label,category:Math.max(requested.indexOf(label),alternatives.indexOf(label))}))
 const paths=sixOrders.map(order=>order.map(j=>requested[j]))
 const b=assemble('retrieve','带回三条线索',o.plan,tip.body,cards,paths,
   phase('body','提取留言要点','时间、地点、东西，顺序不限。',[o.plan,'时间、地点、东西，各找一个。顺序都可以。'],tip.body,
    {requested,old:o.old}))
 // Both periods in the story are present on the fish. Neither the first
 // time mentioned nor the earliest day is always the time of writing.
 const spokenPeriods=[period,o.otherPeriod]
 const extra=periods.filter(p=>!spokenPeriods.includes(p))
 const stamps=g.mix([date,tomorrow,o.foil,...spokenPeriods,...(g.hard?[extra[g.variant%2]]:[])])
 const c=assemble('retrieve','写条的日期和时段',clock,tip.time,stamps,[[date,period]],
   phase('time','写条时间','先找日期，再找时段。',[...o.clockLines,'请写清楚，是哪一天，什么时段写的留言条。'],tip.time,
     {restore:true,calendar:o.calendar,slotsText:['日期','时段']}))
 const layout=['留言条',to,'正文',from,date]
 const d=assemble('retrieve','从上到下排好留言条',from+'写给'+to+'。',tip.format,
    g.mix(layout).map(word=>word===date?{label:date,period}:fish(word)),[layout],
    phase('format','留言条格式','从第一行开始。正文就是要说的事。',['按从上到下的顺序，拼好留言条。正文就是要说的事。'],tip.format,{restore:true}))
 const title=postGoals[change]
 const explanation='称呼是'+to+'，署名是'+from+'。约在'+(o.calendar==='start'?o.when:o.appointment)+'见，右下写'+o.sentAt+'。'
 const reply=['留言条。',to+'，'+o.body,from+'。',written(o.sentAt)+'。']
 return lesson(g,title,o.proof,[a,b,c,d],{
    concept:change,instance:g.variant%24,context:o.sit,mail:o,successVoice:reply,
    reviewValue:[from,to,...requested,o.sentAt].join('·'),
    brief:[people,o.plan,clock,'找称呼和署名，取齐约定的三项内容，按写条时间排好留言条。'].join('　'),
    explain:explanation,parentAnswer:o.rows.join('　')+'　'+explanation
 })
}
