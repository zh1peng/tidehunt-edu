// Build an offline, double-clickable game. No server, external fonts, fetches
// to third-party sites, service worker or preload permission are required.
import { build } from 'esbuild'
import {execFileSync} from 'node:child_process'
import { readFile,writeFile,mkdir,stat,rename } from 'node:fs/promises'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {cues} from '../src/school/voice-index.js'
import {keys as songs} from '../src/score.js'
import { fishKeys,reefs } from '../src/catalog.js'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
// esbuild caches a default working directory at import. Name the root
// explicitly when invoked from a different checkout or an archive.
const absWorkingDir=process.cwd()
const staged=process.argv.includes('--staged')
if(!staged||process.argv.includes('--verified')){
  execFileSync(process.execPath,['scripts/voice-list.mjs','--audit','--bank'],{cwd:absWorkingDir,stdio:'inherit'})
}
const read=name=>readFile(name,'utf8')
const types={'.bin':'application/octet-stream','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.wav':'audio/wav'}
const files=['title.webp','type/score.woff2','type/barlow.woff2','type/display.woff2',...['1','2','3'].map(n=>'type/taxonomy'+n+'.woff2'),
  ...[...fishKeys,'fan','weed','jelly','shell','muzzle','shark-face'].map(key=>'fish/'+key+'.webp'),
  ...reefs.map(area=>'sea/'+area.id+'.webp'),
  ...Array.from({length:12},(_,i)=>'honors/'+i+'.webp'),
  ...Array.from({length:6},(_,i)=>'treasures/'+i+'.webp'),
  ...(Object.keys(cues).length?['voice/guide.bin']:[]),
  ...['cues.wav','learning.wav','ambient.mp3',...songs.map(k=>k+'.mp3')].map(f=>'sound/'+f)]
const imageData={}
for(const file of files){
  const raw=await readFile('media/'+file)
  imageData[file]='data:'+types[extname(file)]+';base64,'+raw.toString('base64')
}
const js=await build({absWorkingDir,metafile:true,entryPoints:['src/game.js'],bundle:true,write:false,target:'es2020',format:'iife',minify:true,legalComments:'inline',charset:'utf8'})
if(!js.metafile.inputs['src/game.js']||!js.metafile.inputs['src/school/term/catalogue.js']||
  Object.keys(js.metafile.inputs).some(p=>p.startsWith('../')&&p.includes('/src/school/')))
  throw Error('Unexpected source path in game bundle')
let css=await read('style.css')
// The dev server handles these ordinary relative CSS imports. Keep the same
// cascade order when embedding the sheets in the offline edition.
for(const [rule,file] of css.matchAll(/^@import ['"]\.\/(media\/ui\/[a-z0-9-]+\.css)['"];$/gm)){
  const source=await read(file)
  css=css.replace(rule,()=>source)
}
if(/^@import/m.test(css))throw Error('An offline stylesheet is missing')
css=css.replace(/\.\/media\/([a-z0-9./-]+)/g,(_,key)=>{if(!imageData[key])throw Error(key);const uri=imageData[key];delete imageData[key];return uri})
const voiceNotice=await read('licenses/Voice-Notice.txt')+'\n'+await read('licenses/Apache-2.0.txt')
const license=voiceNotice+'\n'+(await Promise.all(['three','@fontsource/barlow','@fontsource/barlow-condensed','@fontsource/noto-serif-sc'].map(n=>read('node_modules/'+n+'/LICENSE')))).join('\n').replaceAll('--','—')
const output=process.argv.includes('--staged')?'output/release/candidate.html':'潮猎·学海奇航.html'
if(output.startsWith('output/'))await mkdir('output/release',{recursive:true})
// The release only decodes assets delivered inside the HTML. No data leaves
// the page, even when a browser with an Internet connection opens it.
const policy="default-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; connect-src blob:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:"
const html=(await read('index.html'))
  .replace('<meta charset="utf-8">','<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="'+policy+'">')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
  .replace('<script src="game.js"></script>',()=>'<script>window.TIDE_FILES='+JSON.stringify(imageData)+'</script>\n<script>'+js.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>\n<!--\n'+license+'\n-->')
const partial=output+'.build-'+process.pid
await writeFile(partial,html)
await rename(partial,output)
console.log('Built '+output+' · '+files.length+' assets · '+((await stat(output)).size/1048576).toFixed(2)+' MiB')

