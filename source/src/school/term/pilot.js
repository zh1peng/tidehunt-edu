import {stage,lesson,range,shuffle} from '../cards.js'
import {directions} from '../numbers.js'
import {stations} from '../language.js'
import {rnd} from '../../catalog.js'

// Each map is part of the exercise identity. Neither seed, aspect ratio,
// difficulty, nor a later replay changes its geography.
export const pilotCount=96
const places=Object.entries({...stations,狮子鱼:'lion'})
const turn=d=>(d+2)%4
const way=d=>directions[d].name
const order=[
  ['go','who','copy'],['go','copy','who'],['who','copy','go'],
  ['who','go','copy'],['copy','go','who'],['copy','who','go']
]
export function compassStep(start,d){
  const {dx,dy}=directions[d]
  const x=start%3+dx,y=Math.floor(start/3)+dy
  return x<0||x>2||y<0||y>2?-1:y*3+x
}
// For a same/opposite comparison, *both* destinations must be present.
// At a corner the child could identify the right stop without ever
// considering whether the direction should stay the same.
const walks=[]
function visit(path,dirs){
  if(dirs.length===3){
    if(new Set(path).size>=3)walks.push({path,dirs})
    return
  }
  for(let d=0;d<4;d++){
    const next=compassStep(path.at(-1),d)
    if(next>=0)visit([...path,next],[...dirs,d])
  }
}
for(let i=0;i<9;i++)visit([i],[])
function route(v){
  const rand=rnd(1825607+v*397)
  const types=order[Math.floor(v/4)%6]
  const compare=types.indexOf('copy')
  const opposite=!!(v&1),axis=(v>>1)&1
  const allowed=walks.filter(({path,dirs})=>dirs[compare]%2===axis&&
    compassStep(path[compare],turn(dirs[compare]))>=0&&
    (new Set(path).size===3)===(v%5===2))
  const draw=a=>a[Math.floor(a.length*rand())]
  const {path,dirs}=draw(allowed)
  const layout=shuffle(places,rand)
  const d=opposite?turn(dirs[compare]):dirs[compare],here=path[compare]
  // The comparison is made on a parallel row or column, never along
  // the very segment a child has to find.
  const from=draw(range(9).filter(x=>compassStep(x,d)>=0&&
    (axis?Math.floor(x/3)!==Math.floor(here/3):x%3!==here%3)))
  return {types,opposite,axis,path,dirs,layout,example:[from,compassStep(from,d)]}
}
const orientation='上北，下南，左西，右东。'
export const pilotReminder='从小旗出发，点紧挨着的一站。'
const reverse=d=>d%2?'东和西，方向相反。':'南和北，方向相反。'
function bearingLeg(map,i){
  const {path,dirs,layout,opposite,types,example}=map
  const name=index=>layout[index][0]
  const role=types[i],start=path[i],dest=path[i+1],d=dirs[i]
  const a=name(start),b=name(dest)
  const title='从'+a+'出发',guide='从小旗出发，只游一格。'
  const help='从'+a+'向'+way(d)+'游，到'+b+'。'
  const answer=['向'+way(d)+'。','去找'+b+'。']
  const base={role,start,dest,d,a,b,title,guide,help}
  if(role==='go'){
    const cue='往'+way(d)+'游一格。'
    const retry='看北箭头。地图上方是北。'
    return {...base,cue,voice:[title+'。',cue],helpVoice:[orientation,...answer],
      retry,retryVoice:[orientation],response:'按图辨方向'}
  }
  if(role==='who'){
    const cue=a+'在谁的'+way(turn(d))+'边？'
    const tip=reverse(d)
    const retry='从'+a+'找另一站，方向要反过来。'
    return {...base,title:'只找紧挨着的一站',cue,voice:[cue,'只找紧挨着的一站。'],helpVoice:[tip,...answer],
      retry,retryVoice:[cue,tip],response:'调换参照物'}
  }
  const [p,q]=example,origin=name(p),toward=name(q)
  const cue='和'+origin+'到'+toward+'的方向'+(opposite?'相反':'相同')+'。'
  const inspect='先看从'+origin+'到'+toward+'的方向。'
  const follow=opposite?'往相反的方向游一格。':'往相同的方向游一格。'
  const prep=opposite?[reverse(d)]:['方向相同，照着游。']
  return {...base,cue,example,opposite,voice:[title+'。',inspect,follow],
    retry:'先看'+origin+'到'+toward+'，再'+(opposite?'反过来游。':'照着游。'),
    retryVoice:[inspect,follow],helpVoice:[...prep,...answer],
    response:opposite?'比较反方向':'比较同方向'}
}
export function pilot(g){
  const v=g.variant,m=route(v),legs=[0,1,2].map(i=>bearingLeg(m,i))
  const {path,dirs,layout,opposite,axis}=m
  const first=legs[0]
  const s=stage('seamap',first.title,first.cue,first.help,layout.map(([label,art])=>({label,art})),
    path.slice(1),{order:true,reuse:true,response:first.response,pilot:true,legs,start:path[0],
      voice:first.voice,helpVoice:first.helpVoice,retryVoice:first.retryVoice})
  const line=legs.map(l=>way(l.d)).join(' → ')
  const solution=path.map(index=>layout[index][0]).join(' → ')
  const names=layout.map(a=>a[0]),rows=[0,3,6].map(i=>names.slice(i,i+3).join('、'))
  return lesson(g,'海图领航',solution,[s],{concept:axis*2+Number(opposite),instance:dirs.join(''),
    context:Math.floor(v/4)%6,reviewValue:path.join('.'),why:line,
    brief:'上方是北。地图从上到下三行分别是 '+rows.join(' / ')+'。从'+names[path[0]]+'出发，每次走一格。'+
      legs.map(l=>l.role==='who'?'你现在这一站，在相邻哪一站的'+way(turn(l.d))+'边？':l.cue).join(''),
    parentAnswer:legs.map(l=>l.help).join(''),successVoice:['航线连通啦！',...dirs.map(d=>'向'+way(d)+'。')]})
}

