import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import * as esbuild from 'esbuild'
const root=fileURLToPath(new URL('../',import.meta.url))
const port=Number(process.env.PORT||5186)
const map={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.bin':'application/octet-stream','.webp':'image/webp','.mp3':'audio/mpeg','.woff2':'font/woff2','.svg':'image/svg+xml','.wav':'audio/wav'}
const ctx=await esbuild.context({entryPoints:[resolve(root,'src/game.js')],target:'es2020',bundle:true,write:false,format:'iife',logLevel:'silent',sourcemap:'inline'})
createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost')
    const file=decodeURIComponent(url.pathname).slice(1)||'index.html'
    if(file==='favicon.ico'){res.writeHead(204).end();return}
    const path=resolve(root,file)
    const allow=['index.html','style.css','game.js','潮猎·学海奇航.html']
    if(!allow.includes(file)&&!path.startsWith(resolve(root,'media')+sep))throw Error('No file')
    const body=file==='game.js'?(await ctx.rebuild()).outputFiles[0].contents:await readFile(path)
    res.writeHead(200,{'Content-Type':map[extname(file)]||'text/plain','Cache-Control':file.startsWith('media/')?'public,max-age=60':'no-cache'})
    res.end(body)
  }catch(e){
    res.writeHead(404).end(String(e.message))
  }
}).listen(port,'127.0.0.1',()=>console.log('TIDEHUNT · http://127.0.0.1:'+port))

