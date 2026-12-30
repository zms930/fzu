// A stream is local to one public/private space. Never send account IDs or message audiences.
export function newSpace(stream) {
  return {stream, peers:new Map(), messages:[], serial:0, rev:0, removed:[], floor:0}
}

const versions = new WeakMap()
export function removePeer(space,id) {
  const p=space.peers.get(id)
  if(!p)return
  space.peers.delete(id)
  space.removed.push([++space.rev,versions.get(p).key])
  if(space.removed.length>256)space.floor=space.removed.shift()[0]
}

export function recordPeer(space,id,p,outfit) {
  const prev=space.peers.get(id)
  const old=prev&&versions.get(prev)
  let v
  if(!prev || old.outfit!==outfit || prev.tint!==p.tint || prev.jetColor!==p.jetColor ||
      prev.seat!==p.seat || prev.epoch!==p.epoch) {
    const rev=++space.rev
    v={key:old?.key??rev,profile:rev,motion:rev,outfit}
  } else if(prev.x!==p.x || prev.z!==p.z || prev.yaw!==p.yaw || prev.ride!==p.ride ||
            prev.air!==p.air || prev.roof!==p.roof || prev.lean!==p.lean) {
    v={...old,motion:++space.rev}
  } else v=old
  versions.set(p,v)
  space.peers.set(id,p)
}

// Public names and appearances are sent only on arrival or change. Actions are transient and
// individually distance-filtered, so crossing the 50 m line also clears an old gesture.
export function updates(space,id,me,clock,cursor) {
  const {stream,rev,serial,messages}=space
  const key=versions.get(me).key
  const delta=cursor?.stream===stream && cursor.key===key &&
    Number.isSafeInteger(cursor.rev) && cursor.rev>=space.floor && cursor.rev<=rev &&
    Number.isSafeInteger(cursor.serial) && cursor.serial>=0 && cursor.serial<=serial
  const after=delta?cursor.rev:-1
  const others=[],moves=[],gone=[],gestures=[],chat=[]
  for(const q of space.peers.values()) {
    if(q===me)continue
    const v=versions.get(q)
    if(v.profile>after) {
      const {action,at,...info}=q
      others.push({key:v.key,...info})
    } else if(v.motion>after) {
      const row=[v.key,q.x,q.z,q.yaw,+q.ride]
      if(q.air||q.roof)row.push(q.air,q.roof,q.lean)
      moves.push(row)
    }
    if(q.action && clock-q.at<1100 && Math.hypot(q.x-me.x,q.z-me.z)<=50)
      gestures.push([v.key,q.action])
  }
  if(delta)for(let i=space.removed.length-1;i>=0;i--){
    const [rev,key]=space.removed[i]
    if(rev<=after)break
    gone.push(key)
  }
  for(let i=messages.length-1;i>=0&&chat.length<40;i--){
    const m=messages[i]
    if(delta&&m.id<=cursor.serial)break
    if(m.audience&&!m.audience.has(id))continue
    chat.push({id:m.id,name:m.name,text:m.text,channel:m.channel,age:clock-m.at})
  }
  return {cursor:{stream,key,rev,serial},delta,others,moves,gone,gestures,chat:chat.reverse(),
          oldest:messages[0]?.id??serial+1}
}

// Merge only against the snapshot whose cursor was actually sent. Never mutate React state.
export function applyUpdates(prev,frame) {
  if(!frame.cursor)return frame // older server
  const {delta,gone,moves,gestures,oldest,others,chat,...meta}=frame
  if(delta && (!prev?.cursor || prev.cursor.stream!==frame.cursor.stream ||
     prev.cursor.key!==frame.cursor.key || prev.name!==frame.name || prev.party!==frame.party))
    throw Error("正在重新同步同游空间")
  const peers=new Map()
  if(delta)for(const p of prev.others)peers.set(p.key,p.action?{...p,action:undefined}:p)
  for(const id of gone)peers.delete(id)
  for(const p of others)peers.set(p.key,p)
  for(const [key,x,z,yaw,ride,air=0,roof=0,lean=0] of moves){
    const p=peers.get(key)
    if(!p)throw Error("正在同步同伴位置")
    peers.set(key,{...p,x,z,yaw,ride:!!ride,air,roof,lean})
  }
  for(const [key,action] of gestures){
    if(peers.has(key))peers.set(key,{...peers.get(key),action})
  }
  if(peers.size+1!==frame.count)throw Error("正在同步同伴人数")
  const kept=delta?prev.chat.filter(m=>m.id>=oldest)
    .map(m=>({...m,age:m.age+Math.max(0,frame.clock-prev.clock)})):[]
  return {...meta,others:[...peers.values()],chat:kept.concat(chat).slice(-40)}
}
