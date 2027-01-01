import * as T from 'three'
import {rnd,mix,clamp} from './catalog.js'

// Periodic value noise. Texture filtering interpolates neighbouring cells,
// allowing the heavy part of the volume to be evaluated at startup.
export const smooth=t=>t*t*(3-2*t)
export function lattice(period,random){
  const n=period*period*period
  const corners=new Float32Array(n)
  for(let k=0;k<n;k++)corners[k]=random()
  return function sample(x,y,z){
    x*=period;y*=period;z*=period
    const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
    const tx=smooth(x-i),ty=smooth(y-j),tz=smooth(z-k)
    const x0=(i%period+period)%period,x1=(x0+1)%period
    const y0=((j%period+period)%period)*period,y1=(y0+period)%(period*period)
    const z0=((k%period+period)%period)*period*period,z1=(z0+period*period)%n
    const a=mix(corners[x0+y0+z0],corners[x1+y0+z0],tx)
    const b=mix(corners[x0+y1+z0],corners[x1+y1+z0],tx)
    const c=mix(corners[x0+y0+z1],corners[x1+y0+z1],tx)
    const d=mix(corners[x0+y1+z1],corners[x1+y1+z1],tx)
    return mix(mix(a,b,ty),mix(c,d,ty),tz)
  }
}
let shared
export function density(){
  if(shared)return shared
  const random=rnd(571420)
  const n=48,data=new Uint8Array(n*n*n*4)
  const a=lattice(5,random),b=lattice(11,random),c=lattice(23,random)
  const xMotion=lattice(6,random),yMotion=lattice(7,random)
  let i=0
  const convert=v=>Math.round(clamp(v)*255)
  for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let h=0;h<n;h++){
    const x=h/n,y=j/n,z=k/n
    const mid=b(x,y,z),fine=c(x,y,z)
    data[i++]=convert(.59*a(x,y,z)+.267*mid+.143*fine)
    data[i++]=convert(.774*xMotion(x,y,z)+.226*mid)
    data[i++]=convert(.81*yMotion(x,y,z)+.19*fine)
    data[i++]=convert(fine)
  }
  const texture=new T.Data3DTexture(data,n,n,n)
  texture.name='Mineral suspension'
  texture.format=T.RGBAFormat
  texture.wrapS=texture.wrapT=texture.wrapR=T.RepeatWrapping
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.generateMipmaps=false
  texture.unpackAlignment=1
  texture.needsUpdate=true
  shared=texture
  return texture
}

