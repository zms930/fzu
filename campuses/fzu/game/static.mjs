import {readFileSync,statSync} from "node:fs"
import {extname} from "node:path"
import {createHash} from "node:crypto"
import {brotliDecompressSync} from "node:zlib"

const headers={'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()'}
const mime={'.webp':'image/webp','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.bin':'application/octet-stream','.json':'application/json','.jpg':'image/jpeg','.png':'image/png'}

// Only serve paths allowlisted by serve.mjs. Cache bounded public assets, never API data.
const cache=new Map()
function load(file){
 const info=statSync(file,{throwIfNoEntry:false})
 if(!info?.isFile())return
 const key=[info.dev,info.ino,info.size,info.mtimeMs,info.ctimeMs].join("/")
 const hit=cache.get(file)
 if(hit?.key===key)return hit
 const body=readFileSync(file)
 const tag=createHash("sha256").update(body).digest("base64url")
 const entry={key,body,tag}
 if(/\.(bin|js|css|json)$/.test(file)){
   try{
     const br=readFileSync(file+".br")
     if(brotliDecompressSync(br,{maxOutputLength:body.length}).equals(body))entry.br=br
   }catch{/* A partial static release can always use the original. */}
 }
 if(cache.size>=40)cache.delete(cache.keys().next().value)
 if(body.length<=4*1024*1024)cache.set(file,entry)
 return entry
}
export function send(file,q,r){
 let asset
 try{asset=load(file)}catch{}
 if(!asset){r.writeHead(404);r.end();return}
 const br=asset.br&&(q.headers["accept-encoding"]||"").split(",").some(token=>{
   const m=/^\s*br\s*(?:;\s*q=([01](?:\.\d{0,3})?))?\s*$/i.exec(token)
   return m&&(m[1]===undefined||Number(m[1])>0)
 })
 const data=br?asset.br:asset.body
 const tag='W/"'+asset.tag+'"'
 const response={...headers,ETag:tag,Vary:"Accept-Encoding",
   "Cache-Control":/[\\/]assets[\\/]/.test(file)?"public,max-age=31536000,immutable":"no-cache",
   "Content-Type":mime[extname(file)]||"text/plain"}
 if((q.headers["if-none-match"]||"").split(",").some(s=>s.trim()===tag||s.trim()==="*")){
   r.writeHead(304,response)
   return r.end()
 }
 if(br)response["Content-Encoding"]="br"
 r.writeHead(200,{...response,"Content-Length":data.length})
 r.end(q.method==="HEAD"?undefined:data)
}
