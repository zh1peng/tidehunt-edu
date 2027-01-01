import {keepsakes,earned,storyVoice,gemVoice,gemStatus,modeVoice} from './keepsakes.js'
import {alphabet} from './lexicon.js'
import {homePort,subjectOf,topics,tracks} from './topics.js'
import {validID,reviewItems,practiceLevel} from './program.js'
import {assignSeat} from './term/places.js'
import {coast} from './term/planner.js'
import {bookOf,mirrorPrompt} from './term/mirror.js'
import {chartBy} from './term/routes.js'
import {isEnd,endSubject} from './term/description.js'
import {needs,labelOfGoal,recallRecord} from './term/profile.js'
import * as view from './views.js'

// Learning pages share the pause/resume stack with the original settings.
// A free hunt and a learning voyage never commit to each other's counters.
export class Harbor{
  constructor(ledger,reader,actions){
    this.ledger=ledger;this.reader=reader;this.actions=actions
    this.classic=false;this.tab='cn';this.family='cn'
    this.letter=0;this.unit=0;this.island=0;this.charm=0;this.spoil=false
    this.drill='construct';this.drillUnit=1
  }
  isPage(id){
    return ['term','courses','mirror','drill','chart','lab','album','parents','erase','how','treasures'].includes(id)
  }
  projected(d){return this.browseTrack?{...d,track:this.browseTrack}:d}
  render(id){
    const d=this.ledger.value
    switch(id){
      case 'term':return view.termPage(this.projected(d))
      case 'courses':return view.coursesPage(this.projected(d))
      case 'mirror':return view.comparePage(this.mirror,d)
      case 'drill':return view.drillPage(d,this.drill,this.drillUnit)
      case 'chart':return view.mapPage(d,this.island)
      case 'treasures':return view.cabinetPage(d,this.charm,this.spoil)
      case 'lab':return view.practice(d,this.tab,this.unit)
      case 'album':return view.albumView(d,this.letter)
      case 'parents':case 'erase':return view.parents(this.ledger,this.family,id==='erase')
      case 'how':return view.howPage(d)
      default:return ''
    }
  }
  act(key,v,w,mode,screen){
    // The classic skin picker and the learning collection have separate
    // controls. Only the return button crosses between the two rule sets.
    if(this.classic&&key!=='school')return false
    const {open,close,redraw,launch,reset,notice,drain,read}=this.actions
    const ledger=this.ledger
    const d=screen==='term'||screen==='courses'?this.projected(ledger.value):ledger.value
    const set=(k,v,toTop=false)=>{
      ledger.write(state=>{state[k]=v});redraw({toTop})
    }
    const track=v==='math'?'math':v==='cn'?'cn':'mix'
    const speak=(...parts)=>read(parts,false)
    const gem=(force=false)=>read(gemVoice(this.charm,gemStatus(ledger.value,this.charm)),force)
    const sail=(level,extra={})=>launch({track:d.track,level,challenge:d.challenge,focus:'',pick:'',review:false,unit:0,...extra})
    const exam=(who=d.track,focus='',extra={})=>sail(coast(d,who,focus),{term:true,challenge:d.termHard,track:who,focus,...extra})
    const single=(k,challenge=d.challenge,replaySeed)=>{
      if(!validID(k))return
      const focus=k.split('-')[0]
      sail(isEnd(focus)?coast(d,subjectOf(focus),focus):homePort(focus),{track:subjectOf(focus),focus,pick:k,challenge,replaySeed,...(isEnd(focus)?{term:true}:{}),
        unit:focus==='glyph'||focus==='words'?alphabet[+k.split('-')[1]].unit:0})
    }
    switch(key){
      case 'classic':case 'school':
        this.classic=key==='classic';reset();break
      case 'term-sail':exam();break
      case 'courses':
        if(screen!=='term')this.browseTrack=mode==='result'&&w?.itinerary?w.trip.track:null
        open('courses');speak('挑一条航线。点喇叭，听听要练什么。');break
      case 'mirror':{
        const selected=screen==='parents'&&chartBy(v)?d.stamps[v]?.stops:mode==='result'&&w?.school?w.turns:null
        if(!selected)break
        this.mirror=bookOf(selected)
        if(this.mirror.sheets.length===2){
          open('mirror')
          speak(mirrorPrompt)
        }
        break
      }
      case 'mirror-back':if(screen==='mirror')close();break
      case 'mirror-details':{
        if(screen!=='mirror')break
        const columns=document.querySelector('.twin-compass')
        columns?.scrollIntoView({block:'start'})
        if(document.activeElement?.matches(':focus-visible'))columns?.querySelector('button')?.focus({preventScroll:true})
        break
      }
      case 'mirror-hear':
      case 'mirror-answer':
      case 'mirror-turn':{
        if(screen!=='mirror'||!(v==='1'||v==='0'))break
        const j=+v,row=this.mirror.sheets[j]
        if(key==='mirror-hear')read(row.read,true)
        else if(key==='mirror-answer'&&this.mirror.show[j])read(row.reply,true)
        else if(key==='mirror-turn'){
          const keys=!!document.activeElement?.matches('[data-do^="mirror-turn:"]:focus-visible')
          this.mirror.show[j]=!this.mirror.show[j]
          redraw()
          const pane=document.querySelector('[data-twin="'+j+'"]')
          const pair=document.querySelector('.twin-summary')
          if(pair?.offsetHeight){
            pair.scrollIntoView({block:'start',inline:'nearest'})
            if(keys)pair.querySelector('button').focus({preventScroll:true})
          }else if(pane){
            if(keys)pane.querySelector('[data-do^="mirror-turn:"]').focus({preventScroll:true})
            const roll=pane.closest('.learning-roll')
            const target=pane.offsetHeight>roll.clientHeight?pane.querySelector('.proof-sheet'):pane
            target.scrollIntoView({block:'nearest',inline:'nearest'})
          }
          if(this.mirror.show[j])speak(...row.reply)
          else this.reader.stop()
        }
        break
      }
      case 'course-listen':{
        const c=chartBy(v)
        if(c)read([c.name+'。',c.brief],true)
        break
      }
      case 'course-play':{
        const c=chartBy(v)
        if(c)exam(c.track,'',{chart:v})
        break
      }
      case 'term':
        // Browsing the other shelf must not silently replace a family's
        // choice on the home page. Only an explicit subject tap persists.
        this.browseTrack=screen==='lab'&&v===this.tab?this.tab:screen==='courses'?this.browseTrack:null
        open('term');speak('选择一个你想练习的本领。');break
      case 'term-pace':set('termHard',!!+v);speak(+v?'自己闯。':'跟着学。');break
      case 'term-unit':if(+v>=1&&+v<=8)exam('cn','recover',{unit:+v});break
      case 'term-table':if([6,7,8,9].includes(+v))exam('math','',{table:+v});break
      case 'term-drill':
        if(isEnd(v)){
          this.drill=v;this.drillUnit=1;open('drill')
          speak('选择一个你想练习的本领。')
        }
        break
      case 'drill-unit':
        if(screen==='drill'&&this.drill==='recover'&&Number.isInteger(+v)&&+v>=1&&+v<=8){
          this.drillUnit=+v;redraw()
        }
        break
      case 'term-focus':
        if(isEnd(v))exam(endSubject(v),v)
        break
      // A deliberate, one-voyage check from a parent card does not
      // change the household's choice for ordinary practice.
      case 'term-once':
      case 'term-spaced':{
        const row=needs(d).find(t=>t.goal===v)
        const challenge=d.termHard||key==='term-once'
        if(row&&(!row.row.strict||challenge))exam(endSubject(row.skill),row.skill,{goal:v,spaced:true,challenge})
        else open('term')
        break
      }
      case 'term-goal':{
        if(v&&labelOfGoal(v)){const k=v.split('-')[0];exam(endSubject(k),k,{goal:v})}
        break
      }
      case 'term-weak':{
        const q=v?track:d.track
        const list=needs(d,q).slice(0,4)
        if(list.length)exam(q,'',{weak:true,challenge:d.termHard||list.some(t=>t.row.strict)})
        else notice('暂无需要再练的考点。')
        break
      }
      case 'undo':
        if(mode==='play'&&w?.school)w.undo()
        break
      case 'sail':sail(v==null?d.level:+v);break
      case 'chart':
        this.island=d.level;open('chart')
        speak('选一片喜欢的海。');break
      case 'island':
        this.island=+v;redraw();speak(...storyVoice(this.island));break
      case 'story-voice':read(storyVoice(this.island),true);break
      case 'gem-voice':gem(true);break
      case 'treasures':
        this.charm=v!=null&&keepsakes[+v]?+v:d.charm>=0?d.charm:d.collection[0]??this.island
        this.spoil=false;open('treasures');gem();break
      case 'gem':
        if(keepsakes[+v]){
          this.charm=+v;this.spoil=false;this.reader.stop();redraw();gem()
        }
        break
      case 'chat-clue':
        read([keepsakes[this.charm][this.spoil?'talk':'ask']],true);break
      case 'show-story':
        this.spoil=!this.spoil;redraw()
        speak(keepsakes[this.charm][this.spoil?'talk':'ask']);break
      case 'equip-gem':
        if(screen==='treasures'&&earned(d,this.charm)){
          const on=d.charm!==this.charm
          set('charm',on?this.charm:-1)
          if(on){this.reader.mixer.cue('beads',.48,.96);gem()}
          else this.reader.stop()
          notice(on?'带上了'+keepsakes[this.charm].color+'泡泡':'宝物已放回')
        }
        break
      case 'pace':
        set('challenge',!!+v);speak(+v?'自己试。':'一起游。');break
      case 'track-edu':
        if(Object.hasOwn(tracks,v)){this.browseTrack=null;set('track',v,true);speak(...modeVoice[v])}
        break
      case 'lab':
        this.tab=d.track==='math'?'math':'cn'
        this.unit=0;open('lab');break
      case 'labtab':this.tab=track;redraw({toTop:true});break
      case 'grade':this.unit=+v;redraw();break
      case 'focus':
        if(topics.includes(v)){
          const unit=screen==='lab'&&['glyph','words'].includes(v)?this.unit:0
          sail(homePort(v),{focus:v,track:subjectOf(v),unit})
        }
        break
      case 'review':{
        const list=reviewItems(d,{track})
        if(list.length)sail(practiceLevel(list),{track,review:true})
        else notice('完成任务后，回来复习。')
        break
      }
      case 'album':open('album');break
      case 'unit':this.letter=(+v-1)*24;redraw();this.reader.stop();break
      case 'letter':case 'say-char':case 'say-word':{
        const x=alphabet[+v]
        if(!x)return true
        if(key==='letter'){this.letter=+v;redraw()}
        const py='@'+x.py,word='='+x.word
        read(key==='letter'?[py,word]:[key==='say-char'?py:word],true)
        break
      }
      case 'say-example':if(alphabet[+v])read([alphabet[+v].example],true);break
      case 'one':single('glyph-'+v);break
      case 'parents':
        if(screen==='erase')close()
        else{this.family=d.track==='math'?'math':'cn';open('parents')}
        break
      case 'parenttab':this.family=track;redraw();break
      case 'erase':
        if(v==='yes'&&screen==='erase'){
          const ok=ledger.clear()
          this.letter=0;this.island=0;this.charm=0;this.spoil=false
          close();notice(ok?'学习记录已清空':'本页记录已清空，浏览器未允许删除本地记录。')
        }else if(screen==='parents')open('erase')
        break
      case 'recall':{
        const item=recallRecord(d,v)
        if(item)single(v,item.challenge,item.seed)
        break
      }
      case 'how':open('how');break
      case 'howread':read(view.howSounds[+v],true);break
      case 'speak-edu':
        this.reader.stop()
        set('speak',!d.speak)
        if(ledger.value.speak)read(['听一听。'],true)
        break
      case 'after':
        if(!w?.school)return true
        if(w.trip.term){
          const {track,focus,pick,goal,unit,table,chart}=w.trip
          if(chartBy(chart))exam(track,'',{chart})
          else if(w.trip.spaced)exam(track)
            else exam(track,pick?'':focus,{goal,unit,table})
          break
        }
        if(w.trip.focus||w.trip.review||w.level===5){
          reset();this.island=ledger.value.level;open('chart')
        }else sail(w.level+1,{track:w.trip.track,challenge:w.trip.challenge})
        break
      case 'seat':
        if(mode==='play'&&w?.school&&assignSeat(w,+v))drain()
        break
      case 'tell':
      case 'encore':
        if(mode==='play'&&w?.school&&w.performance){
          this.reader.stop()
          if(w.encore(key==='tell'))drain()
        }
        break
      case 'next-letter':
        if(mode==='play'&&w?.mailFlight&&w.wait){
          this.reader.stop()
          w.lingering=false;w.wait=.11;w.revision++
        }
        break
      case 'relight':
        if(mode==='play'&&w?.school&&w.relight())drain()
        break
      case 'linger':
        if(mode==='play'&&w?.school)w.linger()
        break
      case 'ruler-preview':
        if(mode==='play'&&w?.currentStep?.repair){w.select(w.currentStep.start);drain()}
        break
      case 'map-reminder':
        if(mode==='play'&&w?.school){w.mapReminder();drain()}
        break
      case 'buoy':case 'help-edu':case 'repeat-voice':
        if(mode!=='play'||!w?.school)return true
        if(key==='buoy')w.select(+v)
        else if(key==='help-edu')w.hint()
        else{
          if(w.mailFlight&&w.wait){
            w.mailFlight.at=w.clock
            w.lingering=true;w.revision++
          }
          if(w.lingering&&w.last==='win'&&w.currentStep?.fleet)w.recountAt=w.clock
          read(w.repeatLines,true)
        }
        drain()
        break
      default:return false
    }
    return true
  }
}
