import {request} from "node:http"
const clients=new Map()
// The production media worker has a single conversion slot. Keep incoming bodies
// paused until it is available instead of buffering video data in Node.
const queue=[]
let active=false
function dispatch(){
  if(active||!queue.length)return
  const next=queue.shift()
  next()
}
export function upload(q,r,origin,host,socketPath="/run/qishan-inbox/post.sock"){
  const fail=code=>{
    if(r.headersSent)return r.destroy()
    if(r.destroyed)return
    if(code===429||code===503)r.setHeader("Retry-After","30")
    r.writeHead(code,{"Connection":"close","Cache-Control":"no-store"})
    r.end()
  }
  if(q.method!=="POST"||q.headers.origin!==origin||q.headers["x-campus-upload"]!=="fzu")return fail(403)
  const length=Number(q.headers["content-length"])
  if(!Number.isSafeInteger(length)||length<=0||length>122*1024**2)return fail(413)
  const type=q.headers["content-type"]||""
  if(!/^multipart\/form-data;\s*boundary=/i.test(type))return fail(415)
  const ip=q.socket.remoteAddress,now=Date.now()
  for(const [key,v] of clients)if(v.until<=now)clients.delete(key)
  if(clients.size>4000)return fail(429)
  const row=clients.get(ip)||{count:0,until:now+600000}
  clients.set(ip,row)
  if(row.count>=12)return fail(429)
  if(queue.length>=11)return fail(503)
  row.count++
  const timeout=setTimeout(()=>{cancel();fail(503)},45000)
  function cancel(){
    clearTimeout(timeout)
    r.off("close",cancel)
    const i=queue.indexOf(start)
    if(i>=0)queue.splice(i,1)
  }
  function start(){
    cancel()
    if(r.destroyed||q.aborted){dispatch();return}
    active=true
    const upstream=request({socketPath,path:"/api/corrections",method:"POST",agent:false,
      headers:{host,origin,"x-campus-upload":"fzu","content-length":length,"content-type":type}},res=>{
        if(r.destroyed){res.resume();return}
        r.writeHead(res.statusCode,{"Content-Type":res.statusCode===201?"application/json":"text/plain","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"})
        res.on("error",()=>r.destroy()).pipe(r)
      })
    upstream.setTimeout(490000,()=>upstream.destroy())
    upstream.on("error",()=>fail(503))
    upstream.once("close",()=>{active=false;dispatch()})
    r.once("close",()=>{if(!upstream.writableFinished)upstream.destroy()})
    q.pipe(upstream)
  }
  r.once("close",cancel)
  queue.push(start)
  dispatch()
}
