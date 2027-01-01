import {createRequire} from 'node:module'
import {readFile,writeFile,mkdir,readdir,lstat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'
const project=new URL('./source/',import.meta.url)
const root=fileURLToPath(project)
const {build}=createRequire(new URL('package.json',project))('esbuild')
const read=(p)=>readFile(new URL(p,project),'utf8')
const info=JSON.parse(await read('package.json'))
const edu=info.name==='tidehunt-school'
assert(['tidehunt','tidehunt-school'].includes(info.name))
const out=fileURLToPath(new URL('./docs/',import.meta.url))
const sha=b=>createHash('sha256').update(b).digest('hex')
const files=new Map()
const add=(p,b)=>{assert(!files.has(p)); files.set(p,b)}
const plugins=[]
if(edu){
  // Source checkout: reconstruct the offline-only bank from the shipped
  // blocks without requesting credentials, a network or an external model.
  const bankPath=path.join(root,'media/voice/guide.bin')
  let audio
  try{audio=await readFile(bankPath)}catch(e){
    if(e.code!=='ENOENT')throw e
    const dir=path.join(out,'media/voice')
    const keys=(await readdir(dir)).filter(n=>/^\d{9}-[0-9a-f]{12}\.bin$/.test(n)).sort()
    const chunks=[]
    let bytes=0
    for(const k of keys){
      const data=await readFile(path.join(dir,k))
      assert.equal(Number(k.slice(0,9)),bytes)
      assert.equal(sha(data).slice(0,12),k.slice(10,22))
      chunks.push(data);bytes+=data.length
    }
    audio=Buffer.concat(chunks)
  }
  assert.equal(sha(audio),'0333a278f0e7094518df703391cc15331f87298511e2cac13145c9201553ed63')
  await mkdir(path.dirname(bankPath),{recursive:true})
  try{await writeFile(bankPath,audio,{flag:'wx'})}catch(e){if(e.code!=='EEXIST')throw e}
  const {cues}=await import(new URL('src/school/voice-index.js',project))
  const blocks=[]
  let start=0,cursor=0
  function finish(){
    const part=audio.subarray(start,cursor)
    const key=String(start).padStart(9,'0')+'-'+sha(part).slice(0,12)+'.bin'
    blocks.push([start,key,part.length])
    add('media/voice/'+key,part)
    start=cursor
  }
  for(const [at,n] of Object.values(cues)){
    assert.equal(cursor,at);assert(n>0)
    if(cursor>start&&cursor-start+n>256*1024)finish()
    cursor+=n
  }
  assert.equal(cursor,audio.length);finish()
  console.log(Object.keys(cues).length,'cues in',blocks.length,'blocks')
  const original=await read('src/school/reader.js')
  const left=original.indexOf('    this.bytes??=fetch(')
  const right=original.indexOf('    this.cache.set(key,job)',left)
  assert(left>=0&&right>left)
  const replacement=`    const [base,len]=rec
    const [offset,file,size]=voiceBlocks.find(r=>base>=r[0]&&base+len<=r[0]+r[2])
    this.bankPages??=new Map()
    let data=this.bankPages.get(file)
    if(!data){
      data=fetch(src('voice/'+file)).then(async r=>{
        if(!r.ok)throw Error('Voice block '+r.status)
        const bytes=await r.arrayBuffer()
        if(bytes.byteLength!==size)throw Error('Incomplete voice block')
        return bytes
      })
      data.catch(()=>{if(this.bankPages.get(file)===data)this.bankPages.delete(file)})
    }
    this.bankPages.delete(file);this.bankPages.set(file,data)
    if(this.bankPages.size>12)this.bankPages.delete(this.bankPages.keys().next().value)
    const job=data.then(b=>this.mixer.ctx.decodeAudioData(b.slice(base-offset,base-offset+len)))
    job.catch(()=>{if(this.cache.get(key)===job)this.cache.delete(key)})
`
  let used=false
  plugins.push({name:'pages-voices',setup(b){
    b.onLoad({filter:/[\\/]school[\\/]reader\.js$/},args=>{
      used=true
      return {contents:'const voiceBlocks='+JSON.stringify(blocks)+'\n'+original.slice(0,left)+replacement+original.slice(right),loader:'js',resolveDir:path.dirname(args.path)}
    })
    b.onEnd(()=>{assert(used,'Reader adapter not applied')})
  }})
}
const js=(await build({absWorkingDir:root,entryPoints:['src/game.js'],target:'es2020',format:'iife',bundle:true,write:false,minify:true,charset:'utf8',legalComments:'inline',plugins})).outputFiles[0].contents
if(edu)assert(!Buffer.from(js).includes('voice/guide.bin'))
let css=await read('style.css')
for(const [line,file] of css.matchAll(/^@import ['"]\.\/(media\/ui\/[a-z0-9-]+\.css)['"];$/gm))
  {const rule=await read(file);css=css.replace(line,()=>rule)}
assert(!/^@import/m.test(css))
const {fishKeys,reefs}=await import(new URL('src/catalog.js',project))
const {keys}=await import(new URL('src/score.js',project))
const media=['title.webp',...['score','barlow','display','taxonomy1','taxonomy2','taxonomy3'].map(f=>'type/'+f+'.woff2'),
 ...[...fishKeys,'fan','weed','jelly','shell','muzzle','shark-face'].map(f=>'fish/'+f+'.webp'),
 ...reefs.map(r=>'sea/'+r.id+'.webp'),...Array.from({length:12},(_,i)=>'honors/'+i+'.webp'),
 ...['cues.wav','ambient.mp3',...keys.map(k=>k+'.mp3')].map(f=>'sound/'+f),
 ...(edu?['sound/learning.wav',...Array.from({length:6},(_,i)=>'treasures/'+i+'.webp')]:[])]
for(const f of media)add('media/'+f,await readFile(new URL('media/'+f,project)))
const copyright=['three','@fontsource/barlow','@fontsource/barlow-condensed','@fontsource/noto-serif-sc']
const notices=await Promise.all(copyright.map(async n=>n+'\n'+await read('node_modules/'+n+'/LICENSE')))
if(edu)notices.push(await read('licenses/Voice-Notice.txt'),await read('licenses/Apache-2.0.txt'))
notices.unshift(await read('../CODE-NOTICE.txt'),await read('../LICENSE'))
add('NOTICE.txt',notices.join('\n\n'))
const csp="default-src 'none'; base-uri 'none'; form-action 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob:; connect-src 'self' blob:"
const html=(await read('index.html')).replace('<meta charset="utf-8">',`<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="no-referrer">
<link rel="license" href="./NOTICE.txt">`)
  .replace('src="game.js"','src="./game.js?v='+sha(js).slice(0,12)+'"')
  .replace('href="style.css"','href="./style.css?v='+sha(css).slice(0,12)+'"')
add('index.html',html);add('game.js',js);add('style.css',css);add('.nojekyll','')
async function check(dir,prefix=''){
  const items=await readdir(dir,{withFileTypes:true})
  for(const item of items){
    const name=prefix+item.name
    assert(!item.isSymbolicLink()&&item.name!=='.git','Unsafe output path '+name)
    if(item.isDirectory())await check(path.join(dir,item.name),name+'/')
    else assert(files.has(name),'Unexpected file in docs: '+name)
  }
}
await mkdir(out,{recursive:true})
assert(!(await lstat(out)).isSymbolicLink())
await check(out)
for(const [name,b] of files){
  const target=path.resolve(out,name)
  assert(target.startsWith(out)&&Buffer.byteLength(b)<50*1024*1024)
  await mkdir(path.dirname(target),{recursive:true});await writeFile(target,b)
}
console.log(info.name,info.version,files.size,'static files,',Array.from(files.values()).reduce((n,b)=>n+Buffer.byteLength(b),0),'bytes')

