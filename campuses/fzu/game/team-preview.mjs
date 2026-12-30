// The launcher sets the panorama cwd. Preview a local build with disposable game state.
import { build, preview } from 'vite'
import { createGame } from './server.mjs'
import {copyFileSync,existsSync} from 'node:fs'
const [role,rawPort]=process.argv.slice(2)
const port=Number(rawPort)
if(!/^0[1-8]$/.test(role)||port!==8510+Number(role))throw Error('Use tools/team.mjs')
const host='127.0.0.'+Number(role),origin='http://'+host+':'+port
const outDir='../work/team'+role+'/preview'
await build({mode:'publicdemo',build:{outDir,emptyOutDir:true},logLevel:'error'})
if(existsSync(outDir+'/basketball360.jpg'))copyFileSync(outDir+'/basketball360.jpg',outDir+'/gym-interior-360.jpg')
const game=createGame({file:':memory:',origins:[origin]})
const server=await preview({configFile:false,build:{outDir},preview:{host,port,strictPort:true,open:false},
 plugins:[{name:'team-local-only',configurePreviewServer(s){
   s.middlewares.use((req,res,next)=>{
     if(req.url.startsWith('/api/game/')){
       delete req.headers['x-real-ip']
       return game.emit('request',req,res)
     }
     if(req.url.startsWith('/api/')){
       res.writeHead(503,{'Content-Type':'application/json; charset=utf-8'})
       return res.end(JSON.stringify({error:'本机演示未接投稿服务，不会发送文件'}))
     }
     next()
   })
   s.httpServer.on('close',()=>game.close())
 }}]})
console.log('Local preview',origin,'(in-memory game, no uploads)')
if(process.env.TEAM_PREFLIGHT==='1'){
  try{
    const [home,state,blocked]=await Promise.all([fetch(origin),fetch(origin+'/api/game/state'),fetch(origin+'/api/corrections',{method:'POST'})])
    if(!home.ok||!(await home.text()).includes('/assets/')||!state.ok||(await state.json()).user!==null||blocked.status!==503)
      throw Error('preview self-test failed')
    console.log('PASS',origin)
  }finally{await server.close()}
}
