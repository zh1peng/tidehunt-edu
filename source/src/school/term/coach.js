import {targetStep} from './step-label.js'
import {endSubject} from './description.js'
import {details,recallRecord,practiceWords} from './profile.js'
import {makeCard} from '../program.js'

// Brief paper, object or conversation prompts. No recording and no
// self-assessment dialogue is ever treated as a successful game action.
const coach={
  workshop:'用同样的 8 和 2 讲两个故事。8 颗平均放进 2 只贝壳，和 8 颗每只装 2 颗，算出的 4 分别指什么？请孩子摆给你看。',
  construct:'让孩子画圈分鱼，在圈旁写每群几条。遮住一个数，问空位是总数、份数，还是每份数。',
  choice:'摆出两堆不同数量的豆子，再摆几堆一样多的。都问一共多少，请孩子解释每个数。',
  split:'先把物品平分到几个杯子里，再拿出其中一杯继续分。问第二次分的是多少。',
  neighbours:'写一行相邻的乘法算式，遮住一格。请孩子从左、右两边各想一次。',
  within:'把积木先按颜色分。只拿其中一色，再按形状分。让孩子说出两类合起来有多少。',
  units:'请孩子比画一厘米和一米，再估一估桌子有多高。最后一起量一量。',
  pieces:'几排一样多，最后一排少一些。请孩子圈出整排，再说补齐后为什么要减。',
  missing:'同一句乘法口诀能帮你写出哪些乘法、除法算式？遮住不同的位置，请孩子说出怎么验算。',
  balance:'把两边的得数分别写下来再比较。也可以问，哪一边多了一个几？',
  turnabout:'在纸上只写条件。请孩子指着两个数说一说这道算式能问什么，换一个问题后再把原来不用的数圈出来。',
  lanterns:'拿纸片当灯、豆子当珍珠，每条鱼画一个圈。让两种办法都点亮同样多的灯，数一数每种办法总共要几颗豆子。',
  spans:'把两根纸条错开放在尺上。先读两端再比长度，问孩子需要补哪一根。把短的从另一刻度开始补齐。',
  broken:'把纸条的一头对准直尺上的 3，让孩子指出两端，数一数中间有几格。',
  atlas:'画出北箭头，让孩子把三个地点摆一摆。再交换一句话里的两个地点，走法变了吗？',
  pilot:'画三行三列，放九件不同的东西，标上北。先找一个东西东边的邻居，再问它在谁的东边。换条路，用手比一比两次走的方向。',
  shoaldata:'用笔给题目问到的两行做记号。问每格代表几条鱼，再讨论求总数还是求相差多少。',
  soundcase:'把两个词分别说给孩子听。换一个句子，请孩子写出同音字，再讲讲意思有什么不同。',
  polycase:'请孩子把同一个字放到不同词里读一读，换句话解释每个词。读音需要家人当面听。',
  recover:'读出词语，让孩子在纸上写一遍，再用这个词说一句自己的话。可以用课本核对字形。',
  register:'拿一本纸质字典，让孩子找到这个字的部首、部外笔画和词义。页码以手中的字典为准。',
  signal:'一句话先平静地说一遍，再换成想知道答案的口气读一遍。问孩子，写下来时哪里要变？最后在纸上写好标点。',
  timing:'拿三种小物件当演员。请孩子读完一小句就摆一摆，再把“先举旗，再敲鼓”说成“敲鼓以前，要先举旗”。',
  theatre:'请孩子用三件玩具表演故事，把“我”和“你”换成鱼的名字，说清谁做了什么。再换一个开头复述。',
  note:'请孩子在纸上另写一张留言条。换一个见面时间和地点，读给家人听。看看别人能否按这张条找到你。游戏只记录选择和排序，字迹与独立写作需要另看。',
  post:'请分角色读一遍，边说边传一支笔。换个人先说，想一想我、你各指谁。再从送的人和收的人分别说起。',
  passage:'遮住选项。先让孩子讲讲发生了什么，再问，哪一句让你这样想？',
  wordfit:'请孩子把补好的句子读通顺，再把两个字调换一下，说说哪里不合适。'
}
const specific={
  出场先后:'找出“先、再、最后”或“以前、才、等”这些词。用三张纸条排一排，问孩子哪件事得等另一件事做完。',
  推断道具:'把三样东西画下来。请孩子说说哪一句能猜到它的用处。确定一件，就给它画个圈。',
  沿格移动:'在方格纸上圈一个点。请孩子指出横着、竖着紧挨它的四个点。再看看斜着的、隔一格的点，为什么这一步走不到？',
  调换参照物:'把两样东西左右摆好。先问谁在谁的东边，再换个开头说出同一件事。哪两个方向要交换？',
  比较同方向:'拿两支笔摆成相同的朝向，笔尖指向哪里？把一支笔平移到另一行，再说说方向有没有变。',
  比较反方向:'用铅笔画两支朝向相反的箭头，说说它们分别指向哪边。再试试另一对方向。',
  上下绳顺序:'把两根绳标上“上”和“下”，先读标签，再把长度分别写在旁边。两段都量对了，还要检查各自写在哪一格。',
  数位:'请孩子分别指出十位、个位，再把这个数读一遍。可以用几捆十根的小棒试一试。',
  取一队的数量:'先平均分到几个盘子里。拿开其余的盘子，只看刚才选的一盘。第二次分的珍珠有几颗？',
  选错鱼队:'先用纸盖住不问的那一队，读出题目要的两个条件。再交换红队和蓝队的任务，看算式会怎么改。',
  按题意编队:'画 4 条鱼，把 24 颗珍珠平均分给它们。再画一遍，这回每条运 4 颗。两次都是 24 除以 4，得出的 6 分别表示什么？',
  取数:'一边读题一边画图。问每个数在图上哪里，哪些数和这个问题有关。',
  被除数:'请孩子圈出要分的全部，再说清楚是每份多少，还是分成几份。',
  解释结果:'把刚才求出的数和单位说完整。请孩子指给你看，这个数说的是哪一份、哪几份，还是全部。',
  数部首笔画:'用笔把部首单独写出来，边写边数。留意有没有转弯但没有提笔的一画。',
  数余笔:'用手盖住部首，让孩子只数余下部分的笔画。试着在纸上写出来。',
  查检字表:'在部首检字表里先找字，再顺着同一行找到页码。别把部外笔画数当成页码。',
  连词成句:'请孩子把词块抄在纸上，用送礼和收礼两种开头，分别拼成完整的句子，再读通顺。',
  句中定音:'请孩子把四个短句读给你听，说一说选中的两处是什么意思，另外两处怎么读。',
  词义线索:'问孩子哪句话能说明这个意思。如果换掉那句话，原来的解释还合适吗？'
}
export function adviceFor({row,skill}){
  if(skill==='note'){
    // The journal, debrief and coaching note share one primary error.
    // Keep the remaining causes in the local journal for later practice.
    const primary=targetStep(row)
    if(['称呼和署名','称呼','署名'].includes(primary))return '用两个玩偶演一遍。让其中一个给另一个留言，再互换身份。请孩子说出称呼跟着谁变、右下角应该签谁的名字。'
    if(primary==='写条时间')
      return '请孩子把“下午”和“5月3日”两张纸片排成留言条的时间。能否先说日期，再说时段？如果只是顺序颠倒，不必重复教日期。'
    const calendar=details(row.anchor||row.again)?.calendar
    if(primary==='写条时段'&&calendar==='start')
      return '已经找对日期。昨天晚上开始准备，今天中午写留言，名字下面要写哪个时段？把中午换成下午再说一次。'
    if(primary==='写条日期'&&calendar==='same')
      return '今天上午留言，今天下午见面。请孩子指着日历说出这两件事各发生在哪一天。日期相同，哪个时段才写在名字下面？'
    if(primary.startsWith('写条')&&calendar==='start')
      return '先把“昨天就开始准备了”和“今天才写留言”读给孩子听。准备的时间和写留言的时间，哪一个写在名字下面？再把两句话倒过来讲。'
    if(primary==='写条时段')
      return '日期保持不变。先说“上午留言，下午见面”，再换成“中午留言，下午见面”。请孩子把两次写留言的时段分别放到日期后面。'
    if(primary==='写条日期'&&calendar==='cross')
      return '请孩子读一读“4 月 30 日下午写留言，5 月 1 日上午见面”。不用推算。让孩子分别指一指，哪一天要去，哪一天写的？'
    if(primary.startsWith('写条'))return '在纸上画两张日历。今天下午留言，明早去公园见面。哪一天写在正文的约定里，哪一天写在名字下面？'
    if(primary==='留言条格式')return '拿一张空白纸，请孩子写一张新的留言条。先看标题、称呼和正文，再看右下的署名与时间。姓名只需在时间上方，不要求两个右边缘相齐。'
    if(primary==='携带物品')return '摆出三样东西，请孩子拿出留言里现在要带的那一样。把旧安排放在后面说，再让孩子选一次。'
    if(primary==='约定时间')return '圈出正文里约好见面的时间。把“明早”改成“明晚”，请孩子说说见面时间变了，写条的时间要不要改。'
    if(primary==='见面地点')return '在纸上画出两个地点，请孩子把小鱼放在约好见面的地方。换一个地点，再问一遍。'
    if(primary==='改约线索')return '读完约定后，只改动一个条件。请孩子划掉旧安排，说说哪些没变，再把新约定转告家人。'
  }
  if(skill==='workshop'){
    const k=details(row.anchor||row.again)?.concept
    if(row.fields.includes('单位')&&k===6)return '拿 3 只碗，每只放 2 颗豆子。请孩子圈出所有碗里的豆子，再指一指算式里的 2、3 和 6 分别表示什么。'
    if(row.fields.includes('单位'))return '用 9 颗豆子摆成 3 排，每排 3 颗。先圈一排的豆子，再数一共几排。同样是 3，这两次指的是什么？'
    if(row.fields.includes('找错部分')){
      if(k===3)return '原来有 3 颗蓝珠子，又收到 3 颗黄珠子。现在有 6 颗。请孩子只圈原来的，并说说另外 3 颗从哪里来。'
      if(k===10)return '手里有 6 颗豆子，送给你 3 颗。请孩子指出还剩的 3 颗，再说说另外 3 颗去了哪里。'
      if(k===12)return '两只碗各放 6 颗豆子，每只拿走 3 颗。请孩子圈出一只碗里剩下的。拿出来的和另一只碗里的要算吗？'
      if(k===5)return '一排放 6 颗，另一排比它少 3 颗。左边对齐，请孩子先圈出少的那一排，再指一指多的那 3 颗在哪里。'
      return '上排放 6 颗，下排放 3 颗。上下对齐，一颗对一颗。请孩子只圈上排没有配对的 3 颗。'
    }
    if(row.fields.includes('解释结果'))return '先遮住算式。让孩子用豆子和小碗摆出来，指一指答的是全部、多出来的、每碗的，还是碗的个数。'
    if(k===2||k===3||k===9||k===10)return '画“原来、发生了什么、现在”三格。知道现在有 8 颗，用刚收到 2 颗和刚送出 2 颗分别倒着摆，看看原来各有几颗。'
    if(k===4||k===5)return '把两排豆子左边对齐。先说谁多谁少，再把知道的数量标在图上，说说要求哪一排。'
    if(k===0||k===1)return '同样两排，先指给我看哪部分是合起来的，再指哪段是相差的，最后交换提问。'
    return coach.workshop
  }
  if(skill==='timing'){
    if(row.fields.includes('谁在等谁'))return '请孩子指出谁还不能上场，要等谁做完什么。用手指从先出现的信号，慢慢移到等待信号的演员。'
    if(row.fields.includes('推断顺序'))return '拿三件小物品，先摆最确定的一位。剩下的两件谁先谁后？请孩子指出原话，用“比……早”或“比……晚”说清理由。'
    return '圈出“以前”或“以后”紧挨着的动作，先找比较的起点。再问孩子，另一件事放在它前面还是后面？'
  }
  if(skill==='theatre'&&row.fields.includes('出场先后')&&!row.fields.includes('分清收送'))
    return '先把道具放在三位演员面前。读到“等到……才……”时，请孩子指一指谁在等、谁先上场。可以单练“谁先上场”。'
  if(skill==='theatre'&&row.fields.includes('分清收送'))
    return '一件一件追着道具读。先是谁拿着，交给了谁，最后在谁手里？可以拿三样小东西边说边演。'
  if(skill==='atlas'&&row.fields.includes('按图辨方向')&&row.fields.includes('调换参照物'))
    return '画三行三列，标上北。先从小鱼向东走一格，再问“小鱼在谁的东边”。请孩子指出这两次分别要到哪一格。'
  if(skill==='construct'){
    if((row.pairFrom||details(row.anchor)?.compareOperands)&&row.fields.includes('选运算'))
      return '试试只换单位和问题。2 条鱼每条运 8 颗，一共几颗？8 颗由 2 条鱼平分，每条几颗？请孩子摆一摆，说说为什么。'
    for(const name of ['选错鱼队','按题意编队','被除数'])if(row.fields.includes(name))return specific[name]
  }
  if(skill==='neighbours'&&details(row.anchor)?.concept===1)
    return '写一列相邻的乘法算式，盖住中间一格。从上、下各想一次。问同一列里，相邻两格的得数相差几。'
  for(const field of row.fields)if(Object.hasOwn(specific,field))return specific[field]
  return coach[skill]
}
export function questionFor(card){
  if(card.brief)return card.brief
  const s=card.steps[0]
  const main=[s.cue,s.ask].filter(Boolean)
  if(card.example)return '读词补句　'+s.cue
  if(card.entryRef)return '海底小字典查「'+card.entryRef.letter+'」。找部首，数部首和部外笔画。再查页码和「'+card.entryRef.word+'」的意思。'
  if(card.diagram)main.unshift('各群条数　'+card.diagram.join('、'))
  if(s.dataRows)main.unshift(s.dataRows.map(({label,n})=>label+n+'条').join('、'))
  if(s.scale&&s.scale.metre==null){
    const {left,right,form}=s.scale
    main[0]=(form===0?'刻度 '+left+' 到 '+right+'。':'金点在刻度 '+(form===1?left:right)+'。'+s.cue)
  }
  if(s.matrix){
    const {a,b,horizontal,holes}=s.matrix
    const [x,y]=holes[1]
    const where=horizontal?y<1?'左':'右':x<1?'上':'下'
    return '行首 '+[a-1,a,a+1].join('、')+'，列头 '+[b-1,b,b+1].join('、')+'。先补中间格，再补它'+where+'面相邻的一格。'
  }
  if(card.skill==='within'){
    const set=card.steps[2].subgroup.map(f=>f.heading===1?'→':'←').join(' ')
    return s.cue+'。'+set+'　'+card.steps[2].cue
  }
  if(s.parcels){
    const second=card.steps[3]
    main[0]=card.steps[0].cue
    if(!card.hard)main.push(second.cue)
    main.push(second.ask)
  }
  if(s.inference&&card.steps.length>1||card.skill==='passage'&&s.definition)main.push(card.steps.at(-1).ask)
  if(card.skill==='balance')main.push('再算 '+card.steps.at(-1).cue)
  return main.join('　')
}
export function answerFor(card){
  if(card.entryRef){
    const {letter,rad,strokes,rest,page}=card.entryRef
    return '「'+rad+'」部 '+card.steps[1].radCount+' 画。'+letter+' 去掉 '+rad+'，余下「'+rest+'」'+strokes+' 画。海底小字典第 '+page+' 页。'+card.solution+'。'
  }
  if(card.annotated)return card.annotated.map(p=>p.text+'（'+p.py+'）').join('　')+(card.extraSounds?' 。再找「'+card.chosenSounds.join('」「')+'」。四句分别读作　'+card.steps[1].picks.map(p=>p.label+'（'+card.extraSounds.find(x=>x.text===p.label).py+'）').join('　'):'')
  if(card.skill==='neighbours')return card.solution+'。'+card.why
  if(card.skill==='pieces')return card.proof.map(x=>x+'＝'+card.answer).join('　或　')
  if(card.convoy||card.theatre)return card.parentAnswer
  if(card.skill==='construct')return card.solution+'。'+card.meaning+'。'+card.why
  if(card.skill==='passage'&&card.steps.length>1)return card.solution+'。'+card.why
  if(card.example)return card.word+'（'+card.reading+'）。'+card.example
  if(card.skill==='soundcase')return card.explain
  if(card.skill==='lanterns'){
    const pack=card.plans.find(v=>v.lamps>1)
    return pack.label+'需要 '+pack.n+'÷'+pack.lamps+'＝'+pack.fish+' 条鱼。'+card.solution
  }
  return card.parentAnswer||card.solution
}
export function parentClue(t,d){
  const key=t.row.anchor,m=recallRecord(d,key)
  if(!m||!details(key))return ''
  const card=makeCard(key,m.challenge,m.seed)
  const loaded=answerFor(card)
  const clue=questionFor(card)
  const words=practiceWords(t.row)
  return `<details class="parent-note"><summary>难点回顾和陪练建议</summary>
    <div class="parent-example">${words.length?'<b>换句再辨　'+words.join('、')+'</b>':''}<span>${clue}</span>
      <span>答案参考　<b>${loaded}</b></span>
      <button type="button" data-do="recall:${key}">重做这一题</button></div>
    <p><b>${endSubject(t.skill)==='math'?'动手试一试':'一起说一说'}</b>　${adviceFor(t)}</p>
  </details>`
}

