import {clamp,mix} from '../catalog.js'
import {setTurn} from '../steering.js'

// A moving model of equal groups. The very same agents begin loose or
// grouped, swim during the current, then remain to check the result.
// The rings live in the HUD, projected from these same world coordinates.
function layout(w,n,k,mid){
  const rows=k>2?2:1,columns=Math.ceil(k/rows)
  const tall=w.width/w.height<.94
  const cell=Math.min(w.height*(tall?.091:.113),w.width*.83/(n*(columns+.66)),111)
  const step=(columns+.66)*cell
  const dx=cell,dy=cell*.62
  const points=[],nets=[]
  for(let g=0;g<n;g++){
    const x=w.width*.5+(g-(n-1)*.5)*step
    const y=w.height*mid
    const width=(columns+.268)*cell,height=(rows*.64+.34)*cell
    nets.push({x,y,width,height})
    for(let i=0;i<k;i++){
      const row=Math.floor(i/columns),on=Math.min(k-row*columns,columns)
      const xx=x+(i%columns-(on-1)/2)*dx
      const yy=y+(row-(rows-1)/2)*dy
      points.push({x:xx,y:yy,length:cell*.858})
    }
  }
  return {points,nets}
}
export function geometry(w){
  const {groups,size,divide}=w.currentStep.flow
  const mid=w.width/w.height<.94?.378:.366
  const single=layout(w,1,groups*size,mid),many=layout(w,groups,size,mid)
  return divide?{before:single,after:many}:{before:many,after:single}
}
export function startTide(w,remaining){
  const {fish,groups,size}=w.currentStep.flow
  const flock=remaining||[]
  if(remaining)w.fish.push(...remaining)
  else for(let j=0;j<groups*size;j++){
    const f=w.spawn(fish,w.width*.5,w.height*.38,1,{tagged:true,age:2,drifter:true})
    f.speed=26;f.vx=26
    flock.push(f)
  }
  return {flock,fraction:w.run.part?1:0,elapsed:0,frame:geometry(w)}
}
export function shiftTide(w,dt,fly){
  const tide=w.tide
  if(!tide)return
  if(w.run.part===0&&w.last==='through'){
    tide.elapsed+=dt
    const t=clamp(tide.elapsed/1.22)
    tide.fraction=t*t*(3-2*t)
  }
  const a=tide.frame.before.points,b=tide.frame.after.points
  const u=tide.fraction,arch=Math.sin(Math.PI*u)
  for(let j=0;j<tide.flock.length;j++){
    const f=tide.flock[j],l=a[j],r=b[j]
    const len=mix(l.length,r.length,u)
    const x=mix(l.x,r.x,u)+Math.cos(f.phase*.64)*len*.036
    const y=mix(l.y,r.y,u)+len*.027*Math.sin(f.phase)+((j%2)-.5)*arch*w.height*.057
    if(arch>.062&&Math.abs(r.x-l.x)>.2*len)setTurn(f,Math.sign(r.x-l.x))
    f.px=f.x;f.py=f.y;f.x=x;f.y=y;f.len=len
    f.pitch=.037*Math.sin(f.phase)+arch*.29*clamp((r.y-l.y)/len,-1,1)
    f.vx=f.dir*mix(25,141,arch)
    fly(f,dt)
  }
}
export function rings(tide,w){
  // Only after a wrong turn or an explicit hint. When asking for the
  // size of one group, accent one net. When asking for the number of
  // groups, make the groups countable one by one.
  const {form}=w.currentStep.flow
  const cue=w.run.part>0&&(w.run.show||w.last==='try')
  const row=(nets,cls)=>`<div class="net-row ${cls}">${nets.map((n,i)=>
    `<i class="${cue&&form===1&&!i?'count-this':cue&&form===2?'count-nets':''}" style="--rank:${i};left:${n.x/w.width*100}%;top:${n.y/w.height*100}%;width:${n.width/w.width*100}%;height:${n.height/w.height*100}%"></i>`
  ).join('')}</div>`
  return row(tide.frame.before.nets,'origin-net')+row(tide.frame.after.nets,'catch-net')
}

