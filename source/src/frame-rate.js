// Resolution changes reallocate multiple WebGL targets. Lower the pixel
// load quickly under pressure, and only try more detail after sustained
// headroom. A failed increase gets a long cooldown to prevent oscillation.
export class FrameRate {
  constructor(){
    this.fps=0
    this.reset()
  }
  reset(){
    this.scale=1
    this.stable=0
    this.elapsed=0
    this.count=0
    this.debt=0
    this.previousRaise=Infinity
  }
  sample(delta,dynamic){
    if(delta<=0||!Number.isFinite(delta)||delta>=.2)return false
    this.count++
    this.elapsed+=delta
    if(this.elapsed<2.6)return false
    const dt=this.elapsed
    this.fps=Math.round(this.count/dt)
    this.elapsed=this.count=0
    const last=this.scale
    if(!dynamic)return false
    this.previousRaise+=dt
    this.debt=Math.max(0,this.debt-dt)
    if(this.fps<45){
      if(this.previousRaise<7.9)this.debt=37
      this.scale=Math.max(.62,last-.14)
      this.stable=0
    }else if(this.fps>=56&&last<1){
      this.stable+=dt
      if(this.stable>=7.76&&this.debt===0){
        this.scale=Math.min(1,Math.round((last+.07)*100)/100)
        this.previousRaise=0
        this.stable=0
      }
    }else this.stable=0
    return this.scale!==last
  }
}
