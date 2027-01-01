import {cmd,icon,gold,link} from './icons.js'
import {jewel,horizon} from './insignia.js'
import {nav,plate} from './showroom.js'
import {defaults} from './catalog.js'

const grades={
  calm:[5,'天敌游速放慢，适合熟悉海域'],
  normal:[3,'标准追击速度，成长至三阶时回血'],
  wild:[2,'天敌追击更快，成长时不回血']
}
export function rangePosition(el){
  const n=(Number(el.value)-Number(el.min))/(Number(el.max)-Number(el.min))
  el.style.setProperty('--filled',n*100+'%')
  el.nextElementSibling.value=el.value+'%'
}
export function resetControls(p,retainDifficulty){
  const clean=defaults()
  for(const k of ['music','sound','ambient','muted','quality','motion','mouse','marks'])p[k]=clean[k]
  if(!retainDifficulty)p.difficulty=clean.difficulty
}
const range=(id,label,value,min=0,max=100)=>{
  const v=Math.round(value)
  return `<label class="mix-row"><span>${label}</span>
   <input aria-label="${label}" id="${id}" type="range" min="${min}" max="${max}" value="${v}" data-opt="${id}" style="--filled:${(v-min)/(max-min)*100}%">
   <output for="${id}">${v}%</output></label>`
}
const header=(id,text,end='')=>`<h3 class="mix-label">${icon(id)}${text}${end}<i></i></h3>`
const wave=`<canvas aria-hidden="true" class="mix-vu" width="272" height="52"></canvas>`
export function settingsMenu(p,ingame,study=null){ 
  const [hp,note]=grades[p.difficulty]
  const options=(name,label,items,disabled=false)=>`<div class="switchboard" role="group" aria-label="${label}">${Object.entries(items).map(([id,text])=>
    `<button data-do="opt:${name}:${id}" ${disabled?'disabled':''} aria-pressed="${p[name]===id}">${text}</button>`).join('')}</div>`
  const toggle=(name,text)=>`<button role="switch" aria-checked="${p[name]}" data-do="toggle:${name}" class="toggle"><span>${text}</span><i></i></button>`
  const mute=link('mute',p.muted?'开启声音':'全部静音',p.muted?'mute':'audio','speaker')
  const head=nav('calibrate','SETTINGS',study?'探险设置':'自由狩猎设置',mute)
  const difficulty=study?`
      ${header(ingame?'lock':'compass','探险难度',ingame?'<small>回到海图可调整</small>':'')}
      <div class="switchboard" role="group" aria-label="探险难度">${['一起游','自己试'].map((label,i)=>
        `<button data-do="pace:${i}" ${ingame?'disabled':''} aria-pressed="${!!i===study.challenge}">${label}</button>`).join('')}</div>
      <div class="grade-note">${icon('bulb')}<p>${study.challenge?'线索多一点，试着自己想。':'先从少一点的选择开始。'} 随时可以点灯求助。</p></div>`:''
  return plate('calibrate',head,`
   <div class="mix-board">
     <div class="mix-bank">
      <div class="sound-desk">
       ${header('audio','声音',wave)}
       ${range('music','背景音乐',p.music)}
       ${range('ambient','海洋环境',p.ambient)}
       ${range('sound','动作音效',p.sound)}
      </div>
      <div class="pilot-desk">${study?header('audio','领读')+range('voice','领读音量',study.voice):header('mouse','控制')+range('mouse','跟随灵敏度',p.mouse*100,60,155)}</div>
     </div>
     <div class="mix-bank">
      <div class="sea-desk">
        ${study?difficulty:`${header(ingame?'lock':'compass','挑战难度',ingame?'<small>主菜单可调整</small>':'')}
        ${options('difficulty','挑战难度',{calm:'悠游',normal:'标准',wild:'狂海'},ingame)}
        <div class="grade-note"><span aria-label="${hp} 颗心">${jewel('life').repeat(hp)}</span><p>${note}</p></div>`}
      </div>
      <div class="lens-desk">
        ${header('wave','画面品质')}
        ${options('quality','画面品质',{auto:'自动',high:'精细',low:'流畅'})}
        <div class="toggles">${toggle('motion','镜头动效')}${study?`<button role="switch" aria-checked="${study.speak}" data-do="speak-edu" class="toggle"><span>自动领读</span><i></i></button>`:toggle('marks','危险标记')}</div>
      </div>
     </div>
   </div>
   <footer class="mix-finish">${link('defaults','恢复默认','restart')}<span>${ingame||study?horizon:link('log','航海档案','book','open-log')}</span>${gold('close','完成','check','passage')}</footer>`)
}

// Tap the actual master, downstream of the limiter. Disconnect the analyser
// outside Settings, where there is nothing on screen that needs FFT data.
export class Meter{
  mount(canvas,audio){
    if(!canvas&&this.input)this.input.disconnect(this.tap)
    if(!canvas){this.input=this.tap=this.ctx=null;return}
    if(!this.input&&audio.out){
      const a=audio.ctx.createAnalyser()
      a.fftSize=1024
      a.smoothingTimeConstant=.78
      this.data=new Uint8Array(a.frequencyBinCount)
      this.input=audio.out
      this.tap=a
      this.input.connect(a)
    }
    this.ctx=canvas.getContext('2d')
    this.render()
  }
  render(){
    const ctx=this.ctx
    if(!ctx)return
    this.tap?.getByteFrequencyData(this.data)
    const w=ctx.canvas.width,h=ctx.canvas.height
    ctx.clearRect(0,0,w,h)
    for(let i=0;i<34;i++){
      const value=(this.tap?this.data[Math.floor(Math.pow(1.18,i))]:0)/255
      const size=3+value*value*(h-4)
      ctx.fillStyle=value>.72?'#ffdea1':'#8df1ef'
      ctx.globalAlpha=.39+value*.61
      ctx.fillRect(i*8+2,(h-size)*.5,4,size)
    }
  }
}
