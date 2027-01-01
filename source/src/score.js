// Shared by the live mix and score timing tests. The jellyfish game
// remains fully playable while the audio context is suspended or disabled.
export const period=2.7
export const beatWindow=2.09
export const strongBeat=2.66
export const raceLength=26*period
export const repeatFrom={apex:4.715,laurel:0}
export function soundtrack(w){
  if(!w)return 'harbor'
  if(w.level===5&&!w.endless){
    if(w.done?.won)return 'laurel'
    if(w.boss||w.trial)return 'apex'
  }
  if(w.trial)return 'race'
  return w.cfg.song
}
export const wrap=(t,length)=>((t%length)+length)%length
export function musicTime(w,lag=0){
  return wrap(w.clock-(w.ready||0)+(strongBeat-beatWindow)+lag,raceLength)
}
export function errorTime(song,expected){
  return wrap(song-expected+raceLength/2,raceLength)-raceLength/2
}
export const keys=['harbor','reef','trench','hunt','race','apex','laurel']

