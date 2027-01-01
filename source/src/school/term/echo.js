import {stage} from '../cards.js'

// A second decision after the three words. The player hears a syllable,
// not any candidate reading, and brings together two fish in either order.
// Every row holds four fresh contexts for each of the two sounds, in the
// same order as manySounds. Avoid the extra meaning of 折 in 折腾 here.
export const echoWords=[
  [['小船漂远了','树叶漂过来','木板漂在海上','小舟随水漂'],['裙子很漂亮','写得真漂亮','花纹真漂亮','漂亮的尾巴']],
  [['小船向前行','沿着河岸行走','准备出行','坐船去旅行'],['排成一行','写下两行诗','柳树排成行','一行大雁']],
  [['小苗长高了','小鱼长胖了','新叶长出来','我当上队长'],['细长的尾巴','绳子有多长','路还很长','很长的小溪']],
  [['数一数帆船','数清了小鱼','数着小石子','一起数灯笼'],['写出得数','一个大数','鱼的数量','船上的人数']],
  [['我折纸船','把信纸对折','折一只纸鹤','把纸折起来'],['细竹竿折了','小树被压折了','船桨折了','扁担压折了']],
  [['我背着书包','背起小书包','爸爸背我爬山','把妹妹背回家'],['纸的背面','我会背古诗','靠在椅背上','后背湿了']],
  [['把书还给我','按时还伞','借了要归还','请还我画笔'],['还有两条船','风还在吹','我还想再看','天还没亮']],
  [['大家都很快乐','乐得跳起来','快乐地游着','今天真欢乐'],['听一首乐曲','一起奏乐','小小音乐家','乐队来了']],
  [['留个空位','我今天有空','找一块空地','请空出一格'],['蓝色的天空','这是个空盒子','空气很清新','空中有白云']],
  [['浪花冲上来','冲向终点','大水冲走树叶','向前冲呀'],['冲我点点头','冲着我招手','大门冲着海','冲我笑了笑']]
]
// A context reappears twice across four *different* samples of a
// particular reading. Each of the four pairs shares at most one target.
const pairs=[[0,1],[2,3],[0,2],[1,3]]
const species=['anthias','clown','tang','butterfly']
export function echo(g,n,row){
  const v=g.variant%8,sound=[0,1,1,0,1,0,0,1][v]
  const pair=Math.floor(v/2)
  const letter=row[0][1],py=row[sound][2]
  const groups=echoWords[n].map((list,j)=>pairs[j===sound?pair:(pair+(v%2?3:1))%4].map(i=>list[i]))
  const matches=groups[sound]
  const others=groups[1-sound]
  const art=g.mix(species)
  const options=g.mix([...matches,...others]).map((label,j)=>({label,art:art[j]}))
  const samples=groups.flatMap((list,j)=>list.map(text=>({text,letter,py:row[j][2]})))
  const voice=['听这个音。','@'+py,'找到读这个音的两条鱼。']
  const helpVoice=['听一听这两句话。',...matches.map(text=>text+'。')]
  const s=stage('path','找两条读音相同的鱼','「'+letter+'」读 '+py,'先找到「'+matches[0]+'」。',options,matches,{
    mark:letter,echo:true,nextVoice:['还差一条鱼，再听这个音。','@'+py],response:'句中定音',inference:true,voice,helpVoice,
    retry:'先看这句话在说什么。想想这个字的读音。',retryVoice:['想想每句话的意思，再听一遍。','@'+py]
  })
  return {s,samples,voice:matches.map(t=>t+'。'),matches,py,target:sound}
}

