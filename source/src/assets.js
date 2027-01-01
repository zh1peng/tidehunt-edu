import * as T from 'three'
import {fishKeys,reefs} from './catalog.js'
// A single object URL per resource also keeps full-size image data out of
// the DOM when the offline gallery and map are opened repeatedly.
const resolved = new Map()
export function src(path){
  if(resolved.has(path))return resolved.get(path)
  const uri=window.TIDE_FILES?.[path]
  if(!uri)return new URL('./media/'+path,document.baseURI).href
  const base=uri.indexOf(',')
  const mime=uri.slice(5,uri.indexOf(';'))
  const data=uri.slice(base+1)
  let bytes
  if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(data)
  else{
    const raw=atob(data)
    bytes=new Uint8Array(raw.length)
    for(let n=0;n<bytes.length;n++)bytes[n]=raw.charCodeAt(n)
  }
  const url=URL.createObjectURL(new Blob([bytes],{type:mime}))
  resolved.set(path,url)
  delete window.TIDE_FILES[path]
  return url
}
export const badgePic = i=>src('honors/'+i+'.webp')
export const picture = key=>src('fish/'+key+'.webp')
export const seaPic = id=>src('sea/'+id+'.webp')
const loader=new T.TextureLoader()
export async function loadMedia(onProgress){
  const images=new Map()
  const items=[
    ...fishKeys.map(k=>[k,picture(k)]),
    ...Array.from({length:12},(_,i)=>['die'+i,badgePic(i)]),
    ...reefs.map(({id})=>[id,seaPic(id)]),
    ...['jelly','shell','fan','weed','muzzle','shark-face'].map(k=>[k,picture(k)])
  ]
  let n=0
  await Promise.all(items.map(async([key,url])=>{
    const map=await loader.loadAsync(url)
    map.colorSpace=T.NoColorSpace
    map.anisotropy=2
    images.set(key,map)
    onProgress(++n/items.length)
  }))
  return images
}
