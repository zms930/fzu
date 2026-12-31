import {send} from "./static.mjs"
import {upload} from "./inbox.mjs"
import {createServer as http} from 'node:http'
import {createServer as https} from 'node:https'
import {readFileSync} from 'node:fs'
import {createGame,connectionOptions} from './server.mjs'
const host=process.env.PUBLIC_HOST,origin='https://'+host
const pages=process.env.PAGES_ORIGIN || origin
const game=createGame({file:'/var/lib/qishan/players.sqlite',origins:[origin,pages],pages:pages===origin?null:pages})
http((q,r)=>{
 if(/^\/.well-known\/acme-challenge\/[a-zA-Z0-9_-]+$/.test(q.url))return send('/opt/qishan/certroot'+q.url,q,r)
 r.writeHead(308,{location:origin+'/'});r.end()
}).listen(80,'0.0.0.0')
const credential=k=>readFileSync(process.env.CREDENTIALS_DIRECTORY+'/'+k)
https({...connectionOptions,key:credential('key'),cert:credential('cert'),minVersion:'TLSv1.2'},(q,r)=>{
 if(q.headers.host!==host&&q.headers.host!==host+':443'){r.writeHead(421);r.end();return}
 if(q.url.startsWith('/api/') && q.headers.origin===pages){
  r.setHeader('Vary','Origin')
  r.setHeader('Access-Control-Allow-Origin',pages)
  r.setHeader('Access-Control-Allow-Credentials','true')
  if(q.method==='OPTIONS'){
   r.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST',
    'Access-Control-Allow-Headers':'Content-Type, X-Campus-Upload','Access-Control-Max-Age':'600'})
   r.end();return
  }
  // The isolated media worker validates its internal HTTPS origin.
  if(q.url==='/api/corrections')q.headers.origin=origin
 }
 if(q.url==='/api/corrections')return upload(q,r,origin,host)
 if(q.url.startsWith('/api/game/')){
  delete q.headers['x-real-ip'];game.emit('request',q,r);return
 }
 let path=q.url.split('?')[0];if(path==='/')path='/index.html'
 if(path==='/fzu-seal.png' && ['GET','HEAD'].includes(q.method)){
  r.setHeader('Access-Control-Allow-Origin',pages)
  return send('/opt/qishan/current/dist/fzu-seal.png',q,r)
 }
 if(!['GET','HEAD'].includes(q.method)||!/^\/(?:index\.html|(?:core|jinjiang)\.bin|(?:terrain|buildings)\.json|view-(?:0545|0546|0547|0941|0942)\.webp|gate-stone\.jpg|gym-interior-360\.jpg|logo\.png|assets\/index-[a-zA-Z0-9_-]+\.(?:css|js))$/.test(path)){r.writeHead(404);r.end();return}
 if(/\.(jpg|webp)$/.test(path))r.setHeader('Access-Control-Allow-Origin',pages)
 send('/opt/qishan/current/dist'+path,q,r)
}).listen(443,'0.0.0.0')
