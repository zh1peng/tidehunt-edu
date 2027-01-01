// A chart is a short, authored sequence of objectives, not a fixed set
// of answers. The subject, ocean art, marks and spoken brief are shared
// by the harbour, game HUD, reports and offline coverage list.
const A={skill:'workshop',mate:0}
const B={skill:'workshop',mate:1}
const forms=(skill,...allow)=>({skill,allow})
const way=(name,animal,sea,tag,brief,stops)=>({name,animal,sea,tag,brief,
  stops:stops.map(s=>typeof s==='string'?{skill:s}:s)})
const mix={
 look:way('看清条件','tang',2,'人物和数量','相同的数，换个问题。读故事时，也别把小鱼认错了。',
   ['soundcase',A,'post','construct','theatre',B]),
 trace:way('倒着想一想','lantern',5,'推断和反推','找故事里的线索。倒着想，还能找到出发的地方吗？',
   [forms('passage',1,3),forms('broken',1,2),'timing','pilot','register',forms('missing',1,2)])
}
const math={
 switch:way('同样的数怎么用','shell',2,'为什么这样算','题里的数没变。仔细听，这一回要算的是什么？',
   [A,'turnabout','construct',B]),
 steps:way('两步解决问题','mahi',4,'先算什么','先想好第一步算什么。分好一队，再带着这一队出发。',
   ['pieces','split',forms('lanterns',2,3),'turnabout']),
 tables:way('易混口诀','butterfly',1,'找乘数和除数','看看乘法表里的规律。会算得数，也要会找藏起来的数。',
   ['neighbours',forms('missing',0),'balance',forms('missing',1,2)]),
 rope:way('量长短，找端点','mackerel',3,'断尺和补绳','从别的刻度开始量。数一数中间有几格，再帮小鱼补好绳子。',
   [forms('broken',0),forms('units',0,2),'spans',forms('broken',1,2)]),
 counts:way('先分类，再读图表','anthias',0,'分类和比较','换一种分法。看清要比的是哪两群鱼，再数一数。',
   ['within',forms('shoaldata',1),'within',forms('shoaldata',0,2)]),
 map:way('换方向找路','marlin',1,'东南西北','认准北面。换一位伙伴带路，看看方向怎么变。',
   [forms('pilot',0,2),'atlas',forms('pilot',1,3),'atlas'])
}
const cn={
 letters:way('写张留言条','anthias',1,'称呼、约定和时间','谁给谁留言？留意约定有没有变。写条的时间，和见面的时间一样吗？',
   [forms('note',0),'signal','post',forms('note',1,2,3)]),
 sounds:way('听准音，认准字','clown',0,'同音字和多音字','听一听，放回句子读一读。声音相同，用的字也一样吗？',
   ['soundcase','polycase','wordfit','soundcase']),
 roles:way('谁先做了什么','lantern',4,'人物和顺序','看清谁在说话，谁收到礼物。最后，让小鱼上场演一演。',
   ['timing','post','signal','theatre']),
 book:way('从部首找到词','lion',2,'听词和查字典','听词语，找汉字。用部首查一查，再读懂词语的意思。',
   ['recover','register','wordfit','recover']),
 clues:way('读短文找根据','tuna',3,'阅读和推断','带着问题读故事。想一想，哪一句话能说明理由？',
   [forms('passage',1),'post',forms('passage',3),forms('passage',0,2)])
}
export const chartGroups={mix:Object.keys(mix),math:Object.keys(math),cn:Object.keys(cn)}
export const charts={...mix,...math,...cn}
for(const [track,keys] of Object.entries(chartGroups))for(const key of keys){
  charts[key].track=track
  charts[key].id=key
}
export const chartBy=key=>typeof key==='string'&&Object.hasOwn(charts,key)?charts[key]:null
export const chartScripts=[
  '挑一条航线。点喇叭，听听要练什么。','按顺序完成四个任务。','语文和数学轮流来，一共六个任务。',
  '再走这条航线，试试新的题目。',
  ...Object.values(charts).flatMap(c=>[c.name+'。',c.brief])
]

