import {validLook} from "../panorama/catalog.mjs"
import {randomInt,randomUUID} from 'node:crypto'
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const code=()=>Array.from({length:6},()=>alphabet[randomInt(alphabet.length)]).join('')
function requireThat(ok,message,status=400){
  if(!ok) throw Object.assign(new Error(message),{status})
}
const unavailable='房间不存在或已结束'
const shadeOf=v=>Number.isInteger(v)&&v>=0&&v<5?v:0
const outfitOf=user=>{
  const a=typeof user.outfit==='string'?JSON.parse(user.outfit):user.outfit
  return validLook(a)?[...a,...Array(Math.max(0,6-a.length)).fill(0)]:Array(6).fill(0)
}

// One instance per game service. user comes exclusively from the authenticated session.
export function createRooms(engine,{now=Date.now,capacity=6,maxRooms=256}={}){
  const {sprint,hz,goal,version,commands}=engine
  const rooms=new Map(),membership=new Map()
  function drop(room,id){
    room.members.delete(id)
    membership.delete(id)
    if(!room.members.size)rooms.delete(room.code)
    else if(room.host===id)room.host=room.members.keys().next().value
  }
  let nextSweep=Infinity
  function sweep(t=now()){
    if(t<nextSweep)return
    nextSweep=Infinity
    for(const room of rooms.values()){
      for(const [id,p] of room.members){
        // Keep disconnected racers recoverable without counting the countdown as silence.
        // Lobby and finished rooms still release idle seats after 15 seconds.
        const racing=room.startAt&&!room.ended
        const last=racing?Math.max(room.startAt,p.seen):p.seen
        const expiry=Math.min(room.expires,last+(racing?45000:15000))
        if(t>=expiry)drop(room,id)
        else nextSweep=Math.min(nextSweep,expiry)
      }
    }
  }
  function advance(room,t){
    if(!room.startAt || t<room.startAt)return
    const tick=Math.floor((t-room.startAt)*hz/1000)
    for(const p of room.members.values()){
      if(p.done)continue
      for(let i=p.sim.state().t;i<tick;i++){
        p.sim.step()
        if(p.sim.state().meters>=goal){p.done=true;break}
      }
    }
    if(!room.ended && [...room.members.values()].every(p=>p.done)){
      room.ended=true
      nextSweep=t
      room.expires=t+60000
    }
  }
  function handle(user,data){
    requireThat(Number.isSafeInteger(user?.id)&&typeof user.name==='string','请先登录',401)
    requireThat(data&&typeof data==='object','请求无效')
    const t=now(),id=user.id,{op}=data
    sweep(t)
    let room=membership.get(id)
    if(op==='create'||op==='join'){
      requireThat(data.version===version,'请刷新到相同比赛版本',409)
      requireThat(!room,'请先退出原房间',409)
      if(op==='create'){
        requireThat(rooms.size<maxRooms,'房间已满，请稍后重试',503)
        let key=code()
        while(rooms.has(key))key=code()
        const course=data.course??"east"
        requireThat(engine.courses.some(c=>c.id===course),"赛道不存在",400)
        room={code:key,course,host:id,revision:0,members:new Map(),startAt:0,expires:t+600000}
        rooms.set(key,room)
      }else{
        const key=typeof data.code==='string'?data.code.trim().toUpperCase():''
        room=rooms.get(key)
        requireThat(room&&!room.startAt&&room.members.size<capacity,unavailable,404)
      }
      room.members.set(id,{name:user.name,seen:t,seat:randomUUID(),ready:false,seq:0,jetColor:shadeOf(data.jetColor),items:outfitOf(user)})
      membership.set(id,room)
      nextSweep=Math.min(nextSweep,t+15000)
    }else{
      requireThat(room&&room.code===data.code&&room.members.get(id).seat===data.seat,unavailable,404)
      if(op==='leave'){drop(room,id);return {left:true}}
      const p=room.members.get(id)
      if(op==='ready'){
        requireThat(!room.startAt&&typeof data.ready==='boolean','准备状态无效',409)
        p.ready=data.ready
        p.items=outfitOf(user)
        p.jetColor=shadeOf(data.jetColor)
      }else if(op==='start'){
        requireThat(room.host===id,'仅房主可发车',403)
        requireThat(!room.startAt&&room.members.size>=2&&[...room.members.values()].every(m=>m.ready&&t-m.seen<5000),'请等待全部车手准备',409)
        for(const m of room.members.values())m.sim=sprint("",room.course)
        room.startAt=t+6000
        room.expires=room.startAt+900000
      }else if(op==='input'){
        requireThat(room.startAt&&t>=room.startAt,'尚未发车',409)
        requireThat(commands.includes(data.command)&&Number.isSafeInteger(data.seq)&&data.seq>0,'动作无效')
        requireThat(data.seq<=p.seq+1,'请按顺序发送动作',409)
        advance(room,t)
        if(data.seq===p.seq+1&&!p.done){p.sim.input(data.command);p.seq=data.seq}
      }else requireThat(op==='poll','未知房间操作')
      p.seen=t
    }
    advance(room,t)
    const me=room.members.get(id)
    const players=Array.from(room.members,([uid,m])=>{
      const s=m.sim?.state()
      const cursor=data.since?.[m.name]
      const inputs=m.sim?.inputs??[]
      const offset=Number.isSafeInteger(cursor)&&cursor>=0&&cursor<=inputs.length?cursor:0
      return {offset,inputs:inputs.slice(offset).map(pair=>[...pair]),self:uid===id,host:uid===room.host,name:m.name,jetColor:m.jetColor,items:[...m.items],ready:m.ready,
        connected:t-m.seen<5000,done:!!m.done,tick:s?.t??0,meters:s?.meters??0,
        lane:s?.lane??0,x:s?.x??0,jump:s?.jump??0,slide:s?.slide??0,
        boost:s?.boost??0,slow:s?.slow??0,giant:s?.giant??0,magnet:s?.magnet??0,
        flight:s?.flight??0,landing:s?.landing??s?.landingTick??-1,ms:s?.ms??0}
    })
    return {course:room.course,revision:++room.revision,code:room.code,version,seat:me.seat,ack:me.seq,now:t,startAt:room.startAt,
      phase:room.ended?'finished':!room.startAt?'lobby':t<room.startAt?'countdown':'racing',players}
  }
  return {handle,sweep}
}
