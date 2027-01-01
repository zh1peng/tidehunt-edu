// 60 Hz native screen grabs. Source offsets count 18-tick pointer decisions.
export const scenes={
  c1:[['shoal',1,30],['growth',112,18],['photo',167,0]],
  c2:[['forest',38,23],['photo',61,0]],
  c3:[['wreck',150,26],['photo',176,0]],
  c4:[['bloom',145,23],['photo',168,0]],
  c5:[['vents',277,21],['photo',298,0]],
  c6:[['arrival',470,45],['photo',515,0],['counter',575,25]],
  t2:[['rings',14,18]],t4:[['rhythm',58,18]],t5:[['ember',56,18]]
}
export const fps=60
export const order='opening shoal growth focus forest wreck bloom adapt trials rings rhythm ember vents arrival counter victory crown return'.split(' ')
const cards={opening:216,focus:162,adapt:147,trials:144,victory:253,crown:162,return:162}
const shots={}
for(const [key,leg] of Object.entries(scenes)){
  for(const [id,first,n] of leg)if(n>0)shots[id]={key,from:first*18,count:n*9}
}
let total=0
export const plan=order.map(id=>{
  const cut={id,frame:total,start:total/fps,...shots[id]}
  cut.count=cut.count||cards[id]
  total+=cut.count
  cut.end=total/fps
  return cut
})
export const frames=total
export const duration=total/fps

