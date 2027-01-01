import assert from 'node:assert/strict'
import test from 'node:test'
import {chapters} from '../src/guide.js'
import {storyboard} from '../src/lesson-film.js'
import {fishKeys} from '../src/catalog.js'

test('projected training tracks keep the entire scene and all captions finite',()=>{
 for(const [page,chapter] of chapters.entries()){
   const shown=new Set()
   for(let i=0;i<6*120;i++){
     const t=i/120,frame=storyboard(page,t)
     assert.equal(frame.fish[0].key,'sunfin')
     assert.equal(frame.pins.length,chapter.mark.length)
     shown.add(frame.shot)
     for(const p of frame.fish){
       assert.ok(fishKeys.includes(p.key))
       assert.ok(p.len>0&&p.len<.7)
       assert.ok(p.alpha>=0&&p.alpha<=1)
       if(p.alpha>.56)assert.ok(p.x>=-.1&&p.x<=1.16)
       assert.ok(Math.abs(p.y)<.22)
     }
     for(const p of frame.pins){
       assert.ok(Number.isFinite(p.a)&&p.a>=0&&p.a<=1)
       assert.ok(p.y>-.3&&p.y<.33)
     }
   }
   assert.equal(shown.size,chapter.shots.length)
 }
})
test('lesson warnings leave the hero visible, and place the counter at the real shark tail offset',()=>{
 for(let t=.3;t<5.8;t+=1/120){
   const dodge=storyboard(1,t)
   if(dodge.path.a>.08)assert.ok(dodge.path.x>dodge.fish[0].x+.099)
   const boss=storyboard(4,t)
   const tail=boss.pins[2],shark=boss.fish.at(-1)
   assert.ok(Math.abs(shark.x+shark.len*.315-tail.x)<.001)
 }
})
test('lesson crest, mouth and edible target meet at the bite frame',()=>{
 const [hero,fish]=storyboard(0,2.27).fish
 assert.ok(Math.abs((hero.x+hero.len*.45)-fish.x)<.051)
})
