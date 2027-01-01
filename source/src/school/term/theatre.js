import {lesson} from '../cards.js'
import {stations} from '../language.js'
import {assemble} from './assembly.js'

// Each cast has one role per actor. The letters in a role key give the
// owners in prop order. A, B, C are stage names, not positions on screen.
// Two sets of stage objects make it possible to verify a reading skill on
// genuinely different scenes, with changed roles and a new event order.
const troupes=[['灯','旗','鼓'],['铃','球','旗']]
export const verbs={灯:'点灯',旗:'举旗',鼓:'敲鼓',铃:'摇铃',球:'拍球'}
export const names=['蓝鱼','小红鱼','海葵鱼','金蝶鱼']
const scripts=[
 // Listen to the speaker, the listener and a third character.
 [
  ['A对B说：“你来举旗，我点灯。敲鼓就请C来吧！”','ABC'],
  ['B问A：“我敲鼓，你点灯，C举旗，好吗？”A点点头。','ACB'],
  ['A对B说：“C敲鼓。你能帮我照亮旗子吗？我要举旗。”','BAC'],
  ['C对A说：“旗子给我，鼓给你。B来点灯。”','BCA'],
  ['B对A说：“你举旗，我敲鼓。C说它愿意点灯。”','CAB'],
  ['A对C说：“我来敲鼓，你负责点灯。B呢？它举旗。”','CBA']
 ],[
  ['B对A说：“你摇铃，我拍球。C有力气，让它举旗吧！”','ABC'],
  ['A对C说：“球是给你的。我要摇铃，B来举旗。”','ACB'],
  ['C对B说：“铃铛交给你，我来举旗。A说它想拍球。”','BAC'],
  ['C问B：“你摇铃，我拍球，A举旗，可以吗？”B笑着点头。','BCA'],
  ['A对B说：“我拍球，你举旗。C在等它的小铃铛呢！”','CAB'],
  ['B对C说：“我想拍球。你来摇铃，A举旗。”','CBA']
 ],
 // Follow things that change hands. Only the final assignment matters.
 [
  ['C把灯交给A。B从A手里接过旗，鼓留给了C。','ABC'],
  ['A把旗交给C，把鼓交给B，自己留下了灯。','ACB'],
  ['A接过B递来的旗。C拿走了鼓。灯还在B手里。','BAC'],
  ['B把鼓送给A，自己留下灯。C从A手里接过了旗。','BCA'],
  ['A把灯递给C，把鼓送到B面前。旗留给了自己。','CAB'],
  ['B把鼓递给A。灯从A手里传到C手里，B拿着旗。','CBA']
 ],[
  ['B把铃铛给了A，把旗给了C，自己抱着球。','ABC'],
  ['C从B那里接过球。A拿到了铃铛。旗留在B手里。','ACB'],
  ['A把铃铛递给B。C接过B手里的旗。球归A。','BAC'],
  ['C接过A送来的球。B从C那里拿到铃铛。A留下旗。','BCA'],
  ['B拿着旗。A把铃铛传给C，自己接住B递来的球。','CAB'],
  ['A从C那里接过旗。C把球递给B，自己留下了铃铛。','CBA']
 ],
 // Infer a prop from its use, a missing role, or two constraints.
 [
  ['A负责照亮舞台。B和C各拿一件，敲鼓的不是B。','ABC'],
  ['A让黑黑的舞台亮了。B用小棒敲出咚咚声。剩下的给C。','ACB'],
  ['敲鼓的是C。A和B中，只有B负责照亮舞台。','BAC'],
  ['A拿着一对鼓槌。B和C都想举旗，后来B改去点灯。','BCA'],
  ['B敲鼓。C怕黑，拿了能发光的东西。还要请A帮忙。','CAB'],
  ['A用小棒敲出咚咚声。举旗的不是C。B也有一个节目。','CBA']
 ],[
  ['C让旗子高高飘起。B要的东西一拍就跳。还有A呢！','ABC'],
  ['B举旗。A和C都喜欢球，最后A选了能发出叮铃声的东西。','ACB'],
  ['B拿的东西一摇就响。A和C里，只有A会拍球。','BAC'],
  ['C要让球跳起来。B拿的东西会发出叮铃声。还剩A。','BCA'],
  ['A要的东西一拍就跳。B和C里，举旗的不是C。','CAB'],
  ['A举旗。C要的东西轻轻一摇就会响。B也有一个节目。','CBA']
 ]
]
const concepts=['我、你和它','东西到了谁手里','从线索猜道具']
const tips=[
 '先找谁在说话，再找它在对谁说。',
 '顺着动作看，最后谁拿着它？',
 '想想这件道具能做什么。'
]


// A cue may mention the ending first. Use the words in the script,
// never a mandatory "play as mentioned" template.
const runningOrders=[[
 ['灯旗鼓','等旗子举起来，鼓才响。举旗以前，灯已经亮了。','旗子举起来时，灯亮了吗？'],
 ['灯鼓旗','旗子最后才举起来。鼓响之前，灯光先照亮了舞台。','谁在鼓响以前就上场了？'],
 ['旗灯鼓','灯亮以前，旗子已经举起来了。等灯亮了，鼓才响。','灯亮的时候，什么已经举起来了？'],
 ['旗鼓灯','点灯要等鼓响过。敲鼓的伙伴在举旗的后面出场。','举旗和敲鼓，谁在前面？'],
 ['鼓灯旗','灯光亮了，旗子才举起来。灯亮之前，大家先听到了鼓声。','点灯的前面还有谁？'],
 ['鼓旗灯','旗子一举起来，灯就亮了。鼓声在举旗之前就响过了。','旗子举起来以前，大家听到了什么？'],
 ['灯旗鼓','鼓声一响，节目就结束了。旗子举起来时，灯早就亮了。','听到什么，节目就结束了？'],
 ['灯鼓旗','听到鼓声，举旗的伙伴才上台。点灯的伙伴在敲鼓的前面。','点灯和敲鼓，谁在前面？'],
 ['旗灯鼓','鼓声是最后一个信号。要等旗子举得高高的，才能点灯。','点灯的伙伴要等谁？'],
 ['旗鼓灯','鼓一响，舞台上的灯就亮了。鼓响以前，旗子早就举起来了。','什么事情在鼓响以前？'],
 ['鼓灯旗','举旗的伙伴说：“我要等灯亮了再来。”点灯的伙伴要等鼓声。','点灯的伙伴在等什么声音？'],
 ['鼓旗灯','灯在最后亮起来。举旗的伙伴要听到鼓声才上场。','举旗的伙伴听见什么才上场？']
],[
 ['铃球旗','拍球之前，铃声先响了。等球拍完，旗子才举起来。','拍球之前，什么响了？'],
 ['铃旗球','球最后才跳起来。铃声响过，举旗的伙伴才上台。','举旗的伙伴要先听到什么？'],
 ['球铃旗','旗子要等铃声响过才举起来。摇铃之前，有人拍了球。','摇铃以前，有人做什么？'],
 ['球旗铃','旗子举起来，铃声才响。球在举旗以前就跳起来了。','什么事比举旗更早？'],
 ['旗铃球','拍球的伙伴最后上场。铃声响起时，旗子早就举起来了。','摇铃的伙伴上场以前，谁先上了场？'],
 ['旗球铃','铃声在拍球以后才响。等旗子举起来，才能拍球。','拍球的伙伴要等谁？'],
 ['铃球旗','旗子一举起来，节目就结束了。拍球的伙伴要等铃声。','拍球的伙伴要先听到什么？'],
 ['铃旗球','看到旗子举起来，就开始拍球。旗子要等铃声响了才举。','铃声和举旗，哪个更早？'],
 ['球铃旗','刚拍完球，铃声就响了。等铃声停下来，才能举旗。','摇铃的伙伴紧跟在谁后面？'],
 ['球旗铃','摇铃的伙伴排在最后。拍球的伙伴比举旗的先上场。','谁一定排在最后？'],
 ['旗铃球','铃声一响，就能拍球。摇铃的伙伴要等旗子举起来。','摇铃的伙伴要等谁？'],
 ['旗球铃','铃声一响，演出就结束了。举旗的伙伴排在拍球的前面。','在拍球前面的是谁？']
]]
const orders=['012','021','102','120','201','210']
const actorIndex=[
 '012','230','301','123','132','203',
 '032','120','213','301','013','320',
 '231','103','312','021','210','130',
 '103','230','021','312','120','203',
 '320','102','013','231','032','201',
 '302','213','130','021','132','310'
]
// Send the props in varying orders. A correct delivery can correspond to
// any of the three places in the show. Neither part supplies the next key.
const packIndex=[3,5,4,2,1,0, 1,2,0,5,3,4, 5,3,1,4,0,2, 2,4,5,0,3,1, 4,1,3,5,2,0, 0,3,2,1,5,4]
const actIndex=[4,7,0,8,3,5, 2,7,5,0,10,3, 8,9,1,11,6,10, 9,11,6,8,1,4, 6,5,3,1,10,2, 5,8,9,4,0,1]
const speak=s=>s.replaceAll('：“','，').replaceAll(/[“”]/g,'')
const pass=prop=>'把'+prop+'送给谁？'
const next='每条鱼一上场就表演。请按顺序点它们。'
const go='每条鱼拿一件。看道具，点它的主人。'
export const retelling='说说谁在做什么。讲完一位，再点下一位。'
const rank='找出谁最先，谁最后。'
// One retained position means exactly two roles need to swap. Refer to
// the remaining action rather than asking for a locked actor again.
export const sortBack=['第一位对了。谁接着上场？','第二位对了。谁在它前面？','最后一位对了。谁先上场？']
const passBack=pack=>pack.map((p,i)=>p+'送对了。谁来'+verbs[pack[i===0?1:0]]+'？')
export const theatreCount=actorIndex.length
export function theatre(g){
  const v=g.variant,group=Math.floor(v/6),set=group%2,concept=Math.floor(group/2)
  const props=troupes[set]
  const cast=[...actorIndex[v]].map(i=>names[i])
  const [model,key]=scripts[group][v%6]
  const actor=x=>cast['ABC'.indexOf(x)]
  const role=Object.fromEntries(props.map((p,i)=>[p,actor(key[i])]))
  const action=p=>role[p]+verbs[p]
  const who=Object.fromEntries(props.map(p=>[role[p],p]))
  const pack=[...orders[packIndex[v]]].map(i=>props[i])
  const [program,plot,clue]=runningOrders[set][actIndex[v]]
  const order=[...program],scene=order.map(action)
  // Guided stories keep the same skill, with shorter clauses and an
  // explicit third role. Avoid crediting a list of names as inference.
  const simple=concept===2?props:[...orders[(v*5+3)%6]].map(i=>props[i])
  const [x,y,z]=simple
  const guided=[
    role[x]+'对'+role[y]+'说：“我'+verbs[x]+'，你'+verbs[y]+'。”'+action(z)+'。',
    role[y]+'把'+x+'交给'+role[x]+'，自己留下'+y+'。'+action(z)+'。',
    role[x]+(set?'拿的东西一摇就响。':'拿的东西能发光。')+action(y)+'，'+action(z)+'。'
  ]
  const story=g.hard?model.replace(/[ABC]/g,actor):guided[concept]
  const story2=g.hard?plot:'先'+verbs[order[0]]+'，再'+verbs[order[1]]+'，最后'+verbs[order[2]]+'。'
  const actors=g.mix(names.filter(label=>cast.includes(label))).map(label=>({label,art:stations[label]}))
  const cue=pack.map(pass),giveBack=passBack(pack)
  const hint=tips[concept]
  const retry=g.hard?clue:'先找最早上场的伙伴。'
  const roleLines=pack.map(action).map(x=>x+'。')
  const lines=scene.map(x=>x+'。')
  const parts=assemble('cast','分道具',story,hint,actors,[pack.map(p=>role[p])],{
    response:['分清说听','分清收送','推断道具'][concept],cast:true,restore:true,pack,
    voice:[go,speak(story),cue[0]],helpVoice:[hint],retry:hint,retryVoice:[hint],
    castLines:roleLines,questions:cue,keptTips:giveBack,extraSpeech:[...cue,...roleLines,...giveBack]})
  const show=assemble('cast','排出场顺序',story2,rank,actors,[order.map(p=>role[p])],{
    response:'出场先后',cast:true,ordering:true,restore:true,
    voice:[speak(story2),next],helpVoice:[rank],retry,retryVoice:[retry],
    castLines:lines,retelling,keptTips:sortBack,extraSpeech:[retelling,...sortBack]})
  const solution=scene.join('，')+'。'
  return lesson(g,'海底小剧场',solution,[parts,show],{
    concept,instance:v,context:set,conceptName:concepts[concept],reviewValue:names.indexOf(role[pack[0]])*16+names.indexOf(role[order[0]])*4+names.indexOf(role[order[2]]),
    compareAgain:[story2,program,pack.map(p=>role[p]).join(''),order.map(p=>role[p]).join('')],
    theatre:{role,who,props,order,pack,scene,cast},
    brief:story+'  每位伙伴拿一件。'+story2+' 谁先上场，谁最后？',
    parentAnswer:solution+'  '+retry,
    explain:solution,successVoice:lines
  })
}

