// Each medal is struck twice: a dark incuse silhouette just below its
// polished relief. The symbols are reused on the chart and in the ledger.
const colors=[
 ['#b7d6df','#628797','#29485d','#83a8be','#203c50','#324455'],
 ['#ffe6bf','#f6b274','#944934','#ffd4a4','#73331e','#482925'],
 ['#ffffff','#e4f7ff','#6488a3','#e4f8ff','#3a5365','#223849'],
 ['#fffed4','#ffdf74','#b36516','#fff8ac','#985118','#543012']
]
export const tones=['#93afbc','#ffb277','#cbeeff','#ffd27d']
const stops=c=>c.map((s,i)=>'<stop offset="'+[0,.21,.47,.64,.86,1][i]+'" stop-color="'+s+'"/>').join('')
const paint=(c,k)=>`
 <linearGradient id="disc${k}" x1=".28" y1="0" x2=".75" y2="1">${stops(c)}</linearGradient>
 <linearGradient id="rake${k}" x1=".94" y1=".27" x2=".02" y2=".82">${stops([c[2],c[3],c[1],c[0],c[2],c[3]])}</linearGradient>
 <radialGradient id="field${k}" cx=".38" cy=".17" r=".92">
   <stop stop-color="${c[1]}"/><stop offset=".58" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[5]}"/>
 </radialGradient>`
const glyphs=[
 '<path d="M-25-12-15-8Q-1-28 22-20 15-2-11-3L-22 7-19-4ZM25 10 16 7Q-3 23-23 19-12 2 11 2L21-6 19 4Z" fill-rule="evenodd"/>',
 '<path d="M-17-12A20 20 0 1 1-19 10L-14 9A15 15 0 1 0-12-10ZM-26-4-1-6-4-14 14-1-4 13-1 5-26 4-17 0Z" fill-rule="evenodd"/>',
 '<path d="M-3 18Q-34-6-19-13L-8 7Q-23-23-8-22L-2 4Q-10-25 0-25 11-24 2 4L8-22Q22-23 8 7L19-13Q34-6 3 18L10 21Q0 25-10 21Z"/><circle r="8.8" cy="9.1" stroke-width="2"/>',
 '<path d="M-23 2Q-22-22 0-24 22-22 23 2Q15-3 10 3 3-3-2 3-9-4-13 2-18-2-23 2ZM-17 5Q-9 9-13 16L-10 23Q-18 19-17 5ZM-6 4Q1 6-4 15L0 25Q-11 18-6 4ZM3 4Q10 3 8 14L14 23Q3 21 3 4ZM14 4Q19 6 17 10L21 15Q14 15 14 4Z"/>',
 '<path d="M-19 24Q-26 11-15 2L-16-18Q-6-4-12 7L-16 20ZM-6-22Q7-13 2-1L-7 11Q-12 1-7-6ZM11-20Q21-9 15 2L8 12Q4 1 12-8Z"/><circle cy="16" cx="7" r="9"/>',
 '<path d="M-26-14-13-8-5-11Q-6-20-11-25 3-22 6-13Q20-14 28-4L14-3 20 2 6 3Q2 17-13 23L-7 5-14-1-26 8-22-3Z"/><path d="M-3 19Q13 9 26 13 15 13-1 24Z"/>'
]
const edges=Array.from({length:84},(_,i)=>`<path d="M0-45v${i%7?2.2:3.1}" transform="rotate(${i*360/84})"/>`).join('')
const sprays=Array.from({length:8},(_,i)=>`<path d="M-2.1 32.6Q-5 25-9.24 25.37-8 30.42-2 33.4ZM-3.2 33.4Q-8.83 38-11.26 35.43-6.32 31.75-3.2 33.4Z" transform="rotate(${i*12.6})"/>`).join('')
const leaf=`<path fill="none" stroke-width="1.4" d="M0 33Q-40 29.66-30.5-11.7"/>${sprays}`
const relief=glyph=>`<g stroke-linejoin="round" stroke-width=".52">
 <g transform="translate(0 1.96)" fill="#321c19" stroke="#331e17">${glyph}</g>
 <g transform="translate(0 -.93)" fill="#fff8d3" stroke="#ffefc4">${glyph}</g>
 <g fill="inherit" stroke="inherit">${glyph}</g></g>`
const coin=k=>`<symbol id="coin${k}" viewBox="-52 -52 104 104">
 <circle r="49" cy="1.44" fill="${colors[k][5]}" stroke="#021d29" stroke-width="1.18"/>
 <circle r="48.5" fill="url(#disc${k})" stroke="url(#rake${k})" stroke-width="1.69"/>
 <circle r="45.8" fill="none" stroke="${colors[k][5]}" stroke-width="1.7"/>
 <g stroke-width="1.27" stroke="url(#rake${k})">${edges}</g>
 <circle r="41.2" fill="url(#field${k})" stroke="url(#rake${k})" stroke-width="2.17"/>
 <circle r="37.8" fill="none" stroke="${colors[k][5]}" stroke-width="1" opacity=".56"/>
 <g fill="url(#disc${k})" stroke="url(#rake${k})" stroke-linejoin="round" stroke-width=".35">
  <g>${leaf}</g><g transform="scale(-1 1)">${leaf}</g>
  <path d="M0 28.6 4 33.2 0 37-4 33.2ZM-9.4-33.24Q-3.12-32.9 0-37.86 3.12-32.9 9.4-33.24 2.12-30.64 0-26.4-2.12-30.64-9.4-33.24Z"/>
 </g>
</symbol>`
export const medalArt=`<svg aria-hidden="true" width="0" height="0" style="position:absolute"><defs>
${colors.map(paint).join('')}${colors.map((_,i)=>coin(i)).join('')}
${glyphs.map((g,i)=>'<symbol viewBox="-52 -52 104 104" id="badge'+i+'">'+relief(g)+'</symbol>').join('')}
</defs></svg>`
export function medal(i,k,cls=''){
  return `<svg class="medal ${cls} rank${k}" aria-hidden="true" viewBox="0 0 104 104">
    <use href="#coin${k}"/><use href="#badge${i}" fill="url(#rake${k})" stroke="url(#disc${k})"/>
    </svg>`
}
