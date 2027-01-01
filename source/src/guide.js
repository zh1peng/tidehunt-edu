import {plate,nav,heading} from './showroom.js'
import {jewel,strikeClock} from './insignia.js'
import {cmd,icon,link,gold} from './icons.js'
import {two} from './catalog.js'

export const chapters=[
 {title:'游动捕食',short:'捕食',en:'First hunt',level:0,mark:['crest','catch'],
 shots:['游向比你小的鱼','张口捕食','成长后，捕获更大的猎物'],
 text:(touch,pad)=>[
   ['crest','金色箭头标记你',pad?'左摇杆控制方向，轻推可以微调位置。按菜单键暂停，按 B 返回。':touch?'用一根手指滑动，拖得越远，游得越快。松开手指就会减速。':'移动鼠标控制游向。也可按住 WASD 或方向键，松开就会减速。'],
   ['catch','从鱼嘴靠近','嘴边的小鱼会被自动吸入。吃满成长条，就能反过来捕食之前的天敌。'],
   ['life','看清大小','比你大的鱼咬中你会扣一颗心。受到攻击后短暂无敌，趁机拉开距离。']
 ]},
 {title:'冲刺闪避',short:'闪避',en:'Perfect dodge',level:1,mark:['crest','alert'],
 shots:['红色三角标记天敌','切出红色冲锋路线','完美闪避　+500'],
 text:(touch,pad)=>[
   ['comet','向游动方向冲刺',pad?'按 A 或右扳机，向游动方向冲刺。等右下角的圆环转满后，可再次冲刺。':touch?'先用左手推向目标，再用右手点冲刺键。也可以用第二根手指轻点水面。':'单击鼠标左键，或按空格冲刺。右下角的圆环转满后可再次冲刺。'],
   ['alert','留意鱼嘴','红线是进攻路线。绕到天敌背后，或垂直冲出它的路径。'],
   ['aegis','把握最后一刻','将被咬中时冲刺可触发完美闪避，获得 500 分、延续连猎，并加快冲刺恢复。']
 ]},
 {title:'连猎狂潮',short:'连猎',en:'Feeding frenzy',level:1,mark:['crest','flash','lotus'],
 shots:['连吃小鱼，积攒狂潮','金色星芒重置冲刺','狂潮爆发　得分翻倍'],
 text:()=>[
   ['surge','连续捕食','在左上方连猎计时条耗尽前吃到下一条鱼。追着成群小鱼游，分数涨得更快。'],
   ['flash','寻找特殊标记','吃到金色星芒标记的鱼，立刻重置冲刺。绿色十字恢复一颗心。'],
   ['echo','蓄满狂潮','左下方狂潮条蓄满后，附近的小鱼会被吸向鱼嘴，捕食得分翻倍。']
 ]},
 {title:'海底秘宝',short:'秘宝',en:'Hidden treasures',level:3,mark:['crest','pearl','alert'],
 shots:['粉色伞盖会放电','转为蓝色时，靠近发光处','采集星辉，冲刺已恢复'],
 text:()=>[
   ['pearl','沉船湾','收集三颗珍珠，长到三阶。金光出现后，赶在贝壳第一次合上前取走黑珍珠。'],
   ['catch','荧潮幽谷','避开粉色水母，变蓝再采集。取得三次荧光并长到三阶后，再追两只星辉水母。'],
   ['comet','熔火裂谷','等喷口完全喷发，从侧面冲刺穿过热泉。完整穿越能获得额外分数并延续连猎。']
 ]},
 {title:'白鲨决战',short:'决战',en:'Counterstrike',level:5,mark:['crest','alert','strike'],
 shots:['留在冲锋路线外','扑空后会露出尾部弱点','咬住金色弱点　反击'],
 text:()=>[
   ['alert','诱导冲锋','长到四阶引出白鲨之王。等红色水道锁定后切出路线，让它扑空。'],
   ['catch','反击鱼尾','金圈出现时，游向白鲨尾部的弱点。用嘴碰到金圈，成功反击会重置冲刺。'],
   ['aegis','提防折返','白鲨只剩最后一格生命时会连续冲锋。等第二次扑空，再追上去完成第三次反击。']
 ]},
 {title:'无尽迁徙',short:'无尽',en:'Endless tides',level:2,mark:['crest','lotus'],
 shots:['优先追逐密集的鱼群','持续进食补充饱食度','游向下一片海域'],
 text:()=>[
   ['life','不要饿着','饱食度会不断降低。优先吃成群的小鱼，饱食度耗尽会对你造成伤害。'],
   ['surge','跨越浪潮','四阶后吃满迁徙条，或捕食 3 条大鱼后迁徙。每波恢复一颗心，补满饱食度。'],
   ['crest','搭配进化','首波升三阶时开始进化。选满三项能力后，每过两波，可替换其中一项。']
 ]}
]
export function lessonText(touch,page,pad=false){
  return chapters[page].text(touch,pad).map(([sig,verb,text])=>`<div class="lesson-step">${jewel(sig)}<div><h4>${verb}</h4><p>${text}</p></div></div>`).join('')
}
export function guide(touch,page=0,pad=false){
  const item=chapters[page],end=page===chapters.length-1
  const tabs=chapters.map(({short},i)=>`<button data-do="lesson:${i}" aria-pressed="${i===page}"><b>${two(i+1)}</b>${short}</button>`).join('')
  const steps=lessonText(touch,page,pad)
  const signs=item.mark.map(sig=>`<div class="lesson-pin ${sig}">${sig==='strike'?strikeClock:jewel(sig)}</div>`).join('')
  const hub=nav('lessons','HOW TO PLAY','玩法指南',link('close','知道了','check','dismiss'))
  return plate('lessons',hub,`
    <div class="lesson">
      <div class="lesson-copy">${heading(two(page+1),item.en,item.title)}<div class="lesson-body">${steps}</div></div>
      <div class="lesson-scene">
        <div class="tank" role="img" aria-label="${item.title}演示">
          <div class="lesson-path"></div>${signs}
        </div>
        <div class="lesson-line">${item.shots[0]}</div>
      </div>
    </div>
    <div class="lesson-footer">
     <nav aria-label="选择章节" class="lesson-dock">${tabs}</nav>
     <div class="lesson-arrows">
        ${cmd('previous','上一节','arrow','round rewind')}
        ${gold(end?'close':'following',end?'完成':'下一节',end?'check':'arrow','passage')}
     </div>
    </div>`)
}
export function lessonFocus(page,skin){
  return {kind:'guide',page,shots:chapters[page].shots,level:chapters[page].level,skin,shot:-1,time:0,slot:null,yaw:0,roll:0}
}
