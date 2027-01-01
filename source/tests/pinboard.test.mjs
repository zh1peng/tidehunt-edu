import test from 'node:test'
import assert from 'node:assert/strict'
import {Pinboard} from '../src/pinboard.js'
import {Hunt,STEP} from '../src/hunt.js'
import {fieldHeight,playerLengths} from '../src/catalog.js'

const crest={x:380,y:244,w:24,h:21}
const empty={box:{},nodes:{},offset:0}
const fish=(id,key,x,y,len)=>({id,key,x,y,len,dir:1,pitch:0,turn:0})
function basin(){
  const shark=fish(1,'shark',416,300,304)
  return {clock:1,width:1280,height:720,player:fish(0,'sunfin',380,294,94),
      fish:[shark],hazards:[]}
}
test('the shark warning stays off the shield, player crest and a safe blue jelly',()=>{
 const view=new Pinboard(),w=basin()
 w.hazards=[{type:'jelly',x:416,y:222,available:true}]
 view.begin(w,1,empty,crest)
 const marker=view.position(w.fish[0])
 assert.notEqual(marker.at,0)
 assert.ok(Math.abs(marker.x-416)>48||marker.y>306)
 assert.ok(Math.hypot(marker.x-380,marker.y-244)>35)
 const sticky=marker.at
 w.hazards[0].x+=1;w.clock+=.016
 view.begin(w,1,empty,crest)
 assert.equal(view.position(w.fish[0]).at,sticky)
})
test('two threats in one water column receive two distinct readable anchors',()=>{
 const view=new Pinboard(),w=basin()
 w.fish.push(fish(2,'marlin',377,224,218))
 view.begin(w,1,empty,crest)
 const a=view.position(w.fish[0]),b=view.position(w.fish[1])
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>30)
 assert.ok(Math.abs(a.x-377)>90||Math.abs(a.y-224)>47)
})
test('no offscreen or nonnumeric mark across rotated schools and turning predators',()=>{
 for(const [width,height] of [[320,568],[844,390],[1280,720],[3440,1440]]){
   const tall=fieldHeight(width,height),s=height/tall,b=new Pinboard()
   for(let level=0;level<6;level++){
     const w=new Hunt({level,height:tall,width:width/s,seed:6181,difficulty:'calm'})
     for(let j=0;j<36;j++){
       for(let i=0;i<26;i++)w.step(STEP,{x:Math.cos(j),y:Math.sin(j)})
       w.pop()
       b.begin(w,s,empty,crest)
       for(const f of w.fish){
         if(f.x<0||f.x>w.width||f.len<playerLengths[0])continue
         const p=b.position(f,j%4===0)
         assert.ok(p.x>=p.r&&p.x<=width-p.r)
         assert.ok(p.y>=p.r&&p.y<=height-p.r)
         assert.ok(Number.isFinite(p.cost))
       }
     }
   }
 }
})
