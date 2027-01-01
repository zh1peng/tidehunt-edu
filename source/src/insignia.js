// Original, resolution-independent glass jewels, carved wave marks and
// instruments. Define their materials once even when a shoal fills the screen.
export const materials=`<svg class="insignia-library" aria-hidden="true" width="0" height="0" style="position:absolute;pointer-events:none"><defs>
  <linearGradient id="ivory" x1=".1" y1="0" x2=".55" y2="1">
    <stop stop-color="#fffef1"/><stop offset=".29" stop-color="#fff0ad"/>
    <stop offset=".68" stop-color="#ffce6a"/><stop offset="1" stop-color="#e3863a"/>
  </linearGradient>
  <linearGradient id="brass" x1=".13" y1="0" x2=".66" y2="1">
    <stop stop-color="#fffbd8"/><stop offset=".28" stop-color="#ffdc92"/><stop offset=".49" stop-color="#d48c41"/>
    <stop offset=".64" stop-color="#fff1b8"/><stop offset=".91" stop-color="#ce7a30"/><stop offset="1" stop-color="#ffed9e"/>
  </linearGradient>
  <linearGradient id="ice" x1="0" y1="0" x2=".47" y2="1">
    <stop stop-color="#ffffff"/><stop offset=".43" stop-color="#c1fffe"/><stop offset="1" stop-color="#58dfde"/>
  </linearGradient>
  <radialGradient id="ruby" cx=".34" cy=".19" r=".88">
    <stop stop-color="#ffb5a0"/><stop offset=".41" stop-color="#ff7869"/>
    <stop offset=".78" stop-color="#f13743"/><stop offset="1" stop-color="#b01d36"/>
  </radialGradient>
  <radialGradient id="glass" cx=".35" cy=".23" r=".88">
    <stop stop-color="#e4ffff"/><stop offset=".24" stop-color="#8bfde6"/>
    <stop offset=".76" stop-color="#08b2cd"/><stop offset="1" stop-color="#085992"/>
  </radialGradient>
  <radialGradient id="relic" cx=".33" cy=".23" r=".88">
    <stop stop-color="#fff"/><stop offset=".28" stop-color="#edcdff"/>
    <stop offset=".76" stop-color="#9d69ef"/><stop offset="1" stop-color="#5444ad"/>
  </radialGradient>
  <path id="heart-shape" d="M16 29C13.4 27.6 2 20.5 2 11.45 2 3.17 10.9.64 16 6.87 21.1.64 30 3.17 30 11.45 30 20.5 18.6 27.6 16 29Z"/>
  <symbol viewBox="0 0 32 32" id="art-life">
    <use href="#heart-shape" fill="#5a1726" stroke="#561e2a" stroke-width="2.6"/>
    <use href="#heart-shape" fill="url(#ruby)" stroke="#ffd6b1" stroke-width="1.33"/>
    <path d="M4.4 10.8C5 4.6 12.2 4 14.6 8.31 9.24 6.08 6.45 13.5 5.15 13.25Q4.11 13.1 4.4 10.8Z" fill="white" opacity=".77"/>
    <ellipse cx="23.65" cy="7.25" rx="2.23" ry="1.06" fill="#ffebcd" transform="rotate(32 23 7)"/>
    <path d="M6 18Q11 25 16.2 26.7C19.7 24.7 24.6 20.06 26 17.9Q19.8 24.4 15.5 24.4 10.48 23.6 6 18" fill="#ff9969" opacity=".85"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-hollow">
    <use href="#heart-shape" fill="#01162dd6" stroke="#d3edf687" stroke-width="1.38"/>
    <path d="M5 10.7q1.77-6.9 9.2-2.82-6 .21-9.2 2.82" fill="#c8ffff45"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-aegis">
    <path d="M3.7 6.3 16 2l12.3 4.3-.48 10.11Q26.6 24.1 16 30.4 5.38 24.1 4.18 16.41Z" fill="#184468" stroke="#d8ffff" stroke-width="1.7"/>
    <path d="M6.7 8.23 16 4.95l9.3 3.28-.47 8.31Q24 22.13 16 27 8 22.13 7.17 16.54Z" fill="url(#glass)"/>
    <path fill="#184468" opacity=".54" d="M16 5.3l9 3.11-9 3.83V27Q24.3 20.83 24.5 16.46Z"/>
    <path fill="white" d="m16 6.82 1.11 5.79 5.17 2.1-5.17 1.24L16 23l-1.11-7.05-5.17-1.24 5.17-2.1Z"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-comet">
    <path fill="url(#ice)" d="M1.9 12.83c6.3 1.96 13.1-7.74 23.69-7.43l-3.8 3.97 6.6 1.01C20.49 9.87 16.1 20.2 6 22.5l5.77-5.87L4 18.36l3.89-4.21Z"/>
    <path fill="url(#ice)" d="M25.1 14.12c-2.3 6-11 11.65-21.88 11.5 5.06-1.03 9.63-3.13 13.06-6.81 2.25-2.07 5.89-4.37 8.82-4.69Z"/>
    <path d="m22.9 6.7 6.86 3.35-1.71 6.39" fill="none" stroke="#faffff" stroke-width="2.69" stroke-linecap="round" stroke-linejoin="round"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-alert">
    <path d="M13.46 5.48q2.54-4.16 5.08 0l11.1 18.51q2 3.85-2.44 3.85H4.8q-4.44 0-2.44-3.85Z" stroke="#451e29" stroke-width="3.5"/>
    <path d="M13.46 5.48q2.54-4.16 5.08 0l11.1 18.51q2 3.85-2.44 3.85H4.8q-4.44 0-2.44-3.85Z" fill="url(#ruby)" stroke="#ffe3aa" stroke-width="1.37"/>
    <path fill="#461320" d="M13.1 10.44q2.9-1.46 5.8 0l-1.3 9h-3.2Z"/>
    <circle cx="16" cy="23.2" r="2.04" fill="#461320"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-school">
    <g stroke="#061e39" stroke-width="1.35" stroke-linejoin="round" fill="url(#ice)" paint-order="stroke">
      <path d="M4 8 9 9.5Q15 .2 23 4.7 19 13 10 12L6 16Q6.8 11 4 8Z"/>
      <path d="M1 18.6 6 20Q12 11 20 15 15 23 7 22.8L3 27Q4 22 1 18.6Z"/>
      <path d="M14 23.3 18 23Q21 14.1 31 13.8 29.8 22.6 20.4 25L17 31Q17.5 27 14 23.3Z"/>
    </g>
    <path fill="#e8fbff" d="M9 9.5Q15 .2 23 4.7 15 5.6 9 9.5ZM6 20Q12 11 20 15L6 20Zm12 3Q21 14.1 31 13.8 24 17.1 18 23Z"/>
    <path stroke="#0c3151" stroke-width="2" stroke-linecap="round" d="m18.82 6.13.01.02m-3.11 10.69.01.01m11.42.78.01.01"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-lancer">
    <path d="M2.6 21 11 18.7Q11.5 10 10.4 7L17 9Q22 3.8 30.5 3L28 11.9 23 10 26.1 15.1Q21.2 21.4 13.8 21.3L8.3 30.1 8.5 24Z" fill="url(#ivory)" stroke="#45220f" stroke-width="2.07" stroke-linejoin="round" paint-order="stroke"/>
    <path d="M11 18.7Q16 6 30.5 3 18 9.8 11 18.7" fill="#fff9e0"/>
    <path d="M12.1 21.5Q17 18.3 20.1 13.3L18.8 17l5.9-1q-4 6-12.6 5.5Z" fill="#f4893b"/>
    <circle cx="23.3" cy="7.46" r="1.63" fill="#5a2d05"/>
    <path d="m1.5 15.4 5.4-6.7M3 11l3-4M16 28.3l8.5-6.4M20 29.1l4.91-3.5" stroke="#ffd995" stroke-width="1.5" stroke-linecap="round"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-crest">
    <path d="M1.26 5.95Q9.17 7.4 16 11.2q6.83-3.8 14.74-5.25-8.88 8.52-14.74 20Q10.14 14.47 1.26 5.95Z" fill="url(#ivory)" stroke="#532f22" stroke-width="2.1" stroke-linejoin="round" paint-order="stroke"/>
    <path d="M3 7.35Q8.62 8.04 16 12.35q7.3-4.2 13-5Q21.45 11.6 16 17.3 10.46 11.6 3 7.35" fill="#ffffea"/>
    <path d="m16 17.3 12-9.11-8 8.11-4 8.67Z" fill="#e9a143"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-catch">
    <path d="M1.74 15.97 16 2.1l14.26 13.87L16 29.9Z" fill="#6e410dc9" stroke="#3c1b0c" stroke-width="3.44"/>
    <path d="M1.74 15.97 16 2.1l14.26 13.87L16 29.9Z" fill="none" stroke="url(#ivory)" stroke-width="2.7"/>
    <circle cx="16" cy="16" r="5.02" fill="url(#ivory)"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-flash">
    <path d="m16 1 4.64 9.09L30 8.04l-4.6 8.1 4.6 8-9.36-2.07L16 31l-4.64-8.93L2 24.14l4.6-8-4.6-8.1 9.36 2.05Z" fill="#603500" stroke="#3d2304" stroke-width="1.56"/>
    <path d="M16 1.7 19.7 11l8.1-1.7-5.8 6.84 5.8 6.63-8.1-1.7L16 30l-3.7-8.93-8.1 1.7 5.8-6.63L4.2 9.3l8.1 1.7Z" fill="url(#ivory)" stroke="#fff9cd" stroke-width="1.24"/>
    <path d="m16 8 3.1 7.95L16 24l-3.1-8.05Z" fill="#c46d21"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-pearl">
    <circle cx="16" cy="16" r="11" fill="url(#relic)" stroke="#fff8b3" stroke-width="1.9"/>
    <path fill="white" d="m10 2 1.31 7.12L18 11l-6.69 1.4L10 20l-1.35-7.6L1 11l7.65-1.88Z"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-surge">
    <path d="M2 22c8.32-2.49 7.37-13.64 15.76-16.04C22.2 4.63 29 6.9 29 13.5c-1.17-1.16-2.97-1.57-4.46-1.25-4.51.97-7.26 6.88-1.57 10l5.19 2.65c-12.97 3-17.8-1.11-26.16-2.9Z" stroke="#5e381e" stroke-width="1.52" fill="url(#ivory)"/>
    <path d="M2 21.6Q9.53 19 11.93 11.17C15.27 5.13 23.2 3.89 27 9.15c-5.78-2.84-9.02-1.13-11.73 2.88S9.44 20.11 2 21.6Z" fill="#fffde2"/>
    <path d="M6.2 23.17c3.75-.81 7.51-2.42 10.9-7.35-1.2 3.53-.33 6.1 3.39 8.52-4.59-.46-9.11-2-14.29-1.17Z" fill="#d66a30"/>
    <path d="M3 25.53q3.73-.91 11 .66-7.2-.26-11 1.88" fill="#ffe199"/>
    <circle cx="17.9" cy="3" r="1.15" fill="#fff2bc"/><circle cx="12.62" cy="4.08" r="1.36" fill="#ffd883"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-echo">
    <g stroke-width="3.6" stroke-linecap="round" fill="none" stroke="url(#relic)">
      <path d="M11.35 13.52a6 6 0 0 1 1.78-4.6l3.06-3.06a7.03 7.03 0 0 1 9.95 9.95l-3.06 3.06a6 6 0 0 1-4.6 1.78"/>
      <path d="M20.65 18.48a6 6 0 0 1-1.78 4.6l-3.06 3.06a7.03 7.03 0 0 1-9.95-9.95l3.06-3.06a6 6 0 0 1 4.6-1.78"/>
    </g>
    <path d="m11.01 20.99 9.98-9.98" fill="none" stroke="url(#ivory)" stroke-width="3.16" stroke-linecap="round"/>
    <path d="m5 1 .77 3.23L9 5l-3.23.77L5 9l-.77-3.23L1 5l3.23-.77ZM27 23l.77 3.23L31 27l-3.23.77L27 31l-.77-3.23L23 27l3.23-.77Z" fill="#fffaca"/>
  </symbol>
  <symbol viewBox="0 0 32 32" id="art-lotus">
    <path d="M7 5.2Q7 3 9.1 3h13.8Q25 3 25 5.2V8h2.9Q30 8 30 10V22q0 2-2.1 2H25v2.8q0 2.2-2.1 2.2H9.1Q7 29 7 26.8V24H4.1Q2 24 2 22V10q0-2 2.1-2H7Z" fill="#053c45" stroke="#c4ffe7"/>
    <path d="M12.58 5.82h6.84v6.74h6.9v6.89h-6.9v6.74h-6.84v-6.74h-6.9v-6.89h6.9Z" fill="#74ffd3"/>
  </symbol>
</defs></svg>`
export const jewel=(name,cls='')=>'<svg aria-hidden="true" class="jewel '+cls+'" viewBox="0 0 32 32"><use href="#art-'+name+'"/></svg>'


export const horizon=`<svg class="horizon" viewBox="0 0 78 20" aria-hidden="true">
 <path d="M1 10.5Q33.5 10.3 52 8.24t22.4 2q-5.21-2.26-20 0Q34.47 11.92 1 10.5Z" fill="url(#ivory)"/>
 <path d="M22 12.4q24.7.61 34-2.3-4.36 2.7-13.21 2.74l8 2c-7.68-1.02-15.65-1.27-28.79-2.44" fill="#ffcb7c" opacity=".76"/>
 <path d="m67.4 10 4.3-4 4.3 4-4.3 4Z" fill="url(#ivory)"/>
</svg>`
export const gildedStar=(lit=true,cls='')=>`<svg aria-hidden="true" class="nacre-star ${cls}${lit?' lit':''}" viewBox="0 0 48 48">
 <path fill="${lit?'url(#ivory)':'#073044'}" stroke="${lit?'#ffebad':'#5591a2'}" d="m24 2 6.7 13.7 15.3 2.55-11.08 10.68L37.4 44 24 36.97 10.6 44l2.48-15.07L2 18.25l15.3-2.55Z" stroke-width="2.24" stroke-linejoin="round"/>
 ${lit?`<path d="M24 2v23.3l-6.7-9.6ZM46 18.25 24 25.3l6.7-9.6ZM37.4 44 24 25.3l10.92 3.63ZM10.6 44 24 25.3v11.67ZM2 18.25l22 7.05-10.92 3.63Z" fill="#ff9e27" opacity=".75"/>
 <path d="M24 2v23.3l6.7-9.6ZM2 18.25l22 7.05-6.7-9.6Z" fill="#ffffdc"/>
 <path d="M17.55 16.9 24.1 4.49 30 16.81l12.66 1.83-12.93-.51L24 9.31 18.64 18l-13.41.73Z" fill="#fff6c1"/>`:''}
</svg>`
const tickedArc=(radius,count,angleStart,angleEnd)=>{
  let path='',major=''
  for(let i=0;i<=count;i++){
    const a=(angleStart+(angleEnd-angleStart)*i/count)*Math.PI/180
    const pillar=i%5===0
    const length=pillar?4.4:i%2===0?2.68:1.9
    const pos=n=>(50+n*Math.cos(a)).toFixed(2)+' '+(50+n*Math.sin(a)).toFixed(2)
    const points='M'+pos(radius)+'L'+pos(radius-length)
    if(pillar)major+=points
    else path+=points
  }
  return '<path d="'+path+'" stroke="#a4e2de" opacity=".7" stroke-width=".89"/><path d="'+major+'" stroke="url(#ivory)" stroke-width="1.58"/>'
}
export const instrument=`<svg viewBox="0 0 100 100" aria-hidden="true" class="instrument">
 <g fill="none">
   <path stroke="url(#brass)" stroke-width="1.6" stroke-linecap="round" d="M55.46 2.31 A48 48 0 0 1 97.7 44.6 M97.7 55.4A48 48 0 0 1 55.4 97.7 M44.61 97.7A48 48 0 0 1 2.3 55.4 M2.3 44.6A48 48 0 0 1 44.61 2.31"/>
   ${tickedArc(45.5,60,0,360)}
   <circle cx="50" cy="50" r="38.6" stroke="#002c36" stroke-width="4"/>
   <circle class="charge" cx="50" cy="50" r="38.6" stroke="url(#ice)" pathLength="100" stroke-width="3.6" stroke-linecap="round" transform="rotate(-90 50 50)"/>
 </g>
 <path d="M45.27 3.08 50 0l4.73 3.08L50 9.48ZM96.8 46l2.95 4-2.95 4-3.31-4ZM3.2 46 .25 50l2.95 4 3.31-4ZM45.27 96.91 50 100l4.73-3.09L50 93.1Z" fill="url(#ivory)"/>
</svg>`
export const gaugeFrame=`<svg viewBox="0 0 88 88" aria-hidden="true" class="gauge-frame">
 <circle cx="44" cy="44" r="39.9" stroke="#00263e" stroke-width="5" fill="#003353"/>
 <circle cx="44" cy="44" r="40.2" fill="none" stroke="url(#brass)" stroke-width="2.3"/>
 <circle cx="44" cy="44" r="35.61" fill="none" stroke="#84edef" stroke-opacity=".63" stroke-width=".65"/>
 <path d="M12.91 18.01Q25.33 2.09 44 2.18q19.67.23 31.78 16.83l-3.85-1.27Q60.17 4.71 44 5.16T15.83 17.44Zm1.08 54.18Q26.82 86.2 44 86.2t29.9-14.01q-13.66 10.96-29.9 10.96T13.99 72.19Z" fill="url(#brass)"/>
 <path d="m37.3 4.2 6.7-4 6.7 4-6.7 4Zm4 80.12 2.7-3.1 3.17 2.8L44 87.3Z" fill="url(#ivory)"/>
</svg>`
export const heroCrest=`<svg viewBox="0 0 64 64" aria-hidden="true" class="fish-crest">
  <path fill="url(#ivory)" d="M5.3 36.14C6.21 27.63 14.56 20.38 23.5 19c2-4.12 8.09-7.34 15.86-7.34-4.77 3.17-6.59 6.04-7.53 8 7.52.86 12.84 4.98 16.24 9.31 3.85-5.77 9.45-8.84 14.41-8.89-3.94 4.02-5.42 7.88-5.79 11.6.67 3.9 2.54 7.89 5.77 11.74-4.8-.32-10.7-3.87-14.29-9.01-4.73 4.97-10.68 8.45-19.58 9.5l-6.91 6.88.29-6.97c-5.89-.48-10.07-2.25-13.5-4.66 5.3 1.09 9.76-.29 12.45-2.22-5.62.52-10.78-.15-15.62-.8Z"/>
  <path d="M23 20c5.24 4.78 8.3 14.51-1.34 21.19M27.26 33c6.41-4.27 11.59-3.61 16.22-2.22-5.38-.28-9.27 4.6-13.81 5.99" fill="none" stroke="#0b5061" stroke-width="2.29" stroke-linecap="round"/>
  <circle cx="16.38" cy="29" r="3.16" fill="#064054"/><circle cx="15.26" cy="27.8" r=".84" fill="#fff8d5"/>
  <path fill="url(#ice)" d="M3 43.2q3.49 3.96 15.74 6.17L16 52q-10.4-1.88-13-8.8Zm23.5 9.66c11.5 6.9 26.49-3.83 33.67-7.31C44.03 49.31 36.33 54 30.51 50.26Z"/>
</svg>`


export const strikeClock=`<svg viewBox="0 0 84 84" class="strike-clock" fill="none" aria-hidden="true">
  <circle cx="42" cy="42" r="33.25" stroke="#280f09" stroke-opacity=".71" stroke-width="5"/>
  <circle cx="42" cy="42" r="33.25" stroke="#fff3a4" stroke-width="3.56" stroke-linecap="round"
    transform="rotate(-90 42 42)" pathLength="100" stroke-dasharray="100" class="strike-left"/>
  <g fill="url(#ivory)" stroke="#723312" stroke-width=".88">
    <path d="M.6 36.4 14 42 .6 47.6ZM83.4 36.4 70 42l13.4 5.6ZM36.4.6 42 14 47.6.6ZM36.4 83.4 42 70l5.6 13.4Z"/>
  </g>
  <g stroke="#fff9d5" stroke-width="1.15" opacity=".91">
    <path d="M17 34a26 26 0 0 1 17-17M50 17a26 26 0 0 1 17 17M67 50a26 26 0 0 1-17 17M34 67a26 26 0 0 1-17-17"/>
  </g>
</svg>`
export const bankArrow=`<svg class="banking" aria-hidden="true" viewBox="0 0 26 24">
  <path d="M2.5 4.5h11.8a7 7 0 1 1 0 14H5m4.5-5-5.5 5 5.5 4.5"
    fill="none" stroke="#ffcf82" stroke-linejoin="round" stroke-linecap="round" stroke-width="3"/>
</svg>`
export const dial=`<svg class="pin-count" aria-hidden="true" viewBox="0 0 44 44" fill="none">
 <circle cx="22" cy="22" r="19.5" stroke="#410f0d8f" stroke-width="3.1"/>
 <circle cx="22" cy="22" r="19.5" transform="rotate(-90 22 22)" pathLength="100" stroke-dasharray="100" stroke="#fff7c1" stroke-width="2.25" stroke-linecap="round"/>
</svg>`

