import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {once} from 'node:events'
import {createGame} from './server.mjs'
const pages='https://demo.github.io', main='https://game.example'
const s=createGame({file:':memory:',origins:[main,pages],pages}).listen(0,'127.0.0.1')
await once(s,'listening')
try {
 const call=(path,origin,cookie='',data)=>fetch('http://127.0.0.1:'+s.address().port+'/api/game/'+path,{
   method:data?'POST':'GET',headers:{origin,cookie,'Content-Type':'application/json'},body:JSON.stringify(data)})
 const data={name:'PagesDemo',password:randomBytes(20).toString('hex')}
 const res=await call('register',pages,'',data)
 assert.equal(res.status,200)
 const set=res.headers.get('set-cookie')
 assert.match(set,/^__Host-fzu=[a-f0-9]{64}; Path=\/; Secure; HttpOnly; SameSite=None; Partitioned;/)
 const c=set.split(';')[0]
 assert.equal((await (await call('state',pages,c)).json()).user.name,data.name)
 for(const origin of [main,'https://outsider.example'])assert.equal((await (await call('state',origin,c)).json()).user,null)
 assert.equal((await call('logout',pages,c,{})).status,200)
 assert.equal((await (await call('state',pages,c)).json()).user,null)
 console.log('Isolated Pages session, origin separation and logout OK')
} finally {s.close()}
