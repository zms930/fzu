import {courses} from './sprint.mjs'
import {ShareCampus} from "./ShareCampus"
import {savedRoom,forgetRoom,roomInvite,clearInvite} from "./RoomLink"
import React,{useEffect,useRef,useState} from 'react'
import './friendRoom.css'

export type Player={jetColor:number,offset:number,inputs:[number,string][],name:string,self:boolean,host:boolean,ready:boolean,items:number[],connected:boolean,
  meters:number,lane:number,x:number,jump:number,slide:number,flight:number,landing:number,
  done:boolean,tick:number,ms:number}
export type Room={course:string,revision:number,code:string,seat:string,phase:'lobby'|'countdown'|'racing'|'finished',
  now:number,startAt:number,players:Player[],ack:number}
type Motion=Pick<Player,'meters'|'jump'|'slide'|'flight'|'landing'>
type Props={selected:string,peerFrame?:(name:string)=>Motion|undefined,cancel:()=>void,version:string,post:(data:object)=>Promise<Room>,onSnapshot?:(r:Room|null)=>void}
export function FriendRoom({selected,peerFrame,cancel,version,post,onSnapshot}:Props){
 const [room,set]=useState<Room|null>(null),[error,warn]=useState(''),[code,edit]=useState(roomInvite)
 const [pending,busy]=useState(false)
 const resume=useRef(savedRoom())
 const current=useRef<Room|null>(null),lock=useRef(false),active=useRef(true)
 const me=room?.players.find(p=>p.self)
 const polling=useRef(false),revision=useRef(0)
 const lobby=room?.phase==='lobby'
 async function send(op:string,extra={}){
   const poll=op==='poll'
   if(lock.current||(poll&&polling.current))return
   if(poll)polling.current=true
   else {lock.current=true;revision.current++;busy(true)}
   const stamp=revision.current
   const r=current.current
   try{
     const next=await post({op,version,code:r?.code??code,seat:r?.seat,...extra})
     if(!active.current||stamp!==revision.current)return
     resume.current=null
     clearInvite()
     current.current=op==='leave'?null:next
     set(current.current);onSnapshot?.(current.current);warn('')
   }catch(e){
     if(!active.current||stamp!==revision.current)return
     const status=(e as {status?:number}).status
     if(status===404&&op==='join')clearInvite()
     if(status===404||status===401){
       resume.current=null
       current.current=null;set(null);onSnapshot?.(null)
     }
     warn(poll&&!status?'网络中断，正在重连…':e instanceof Error?e.message:'连接中断，请重试')
   }finally{
     if(poll)polling.current=false
     else {lock.current=false;if(active.current)busy(false)}
   }
 }
 const invoke=useRef(send);invoke.current=send
 useEffect(()=>{
   active.current=true
   const recover=()=>{
     const old=resume.current
     if(!old)return
     if(old.expires<=Date.now()){
       resume.current=null;forgetRoom();warn('座位已超时，请重新加入房间')
       return
     }
     void invoke.current('poll',{code:old.code,seat:old.seat})
   }
   recover()
   let last=0
   const timer=setInterval(()=>{
     const r=current.current
     if(!r){
       if(resume.current&&performance.now()-last>1000){last=performance.now();recover()}
       return
     }
     if((!r.startAt&&performance.now()-last<550))return
     last=performance.now()
     void invoke.current('poll')
   },110)
   return ()=>{clearInterval(timer);active.current=false}
 },[])
 if(room?.startAt&&!me?.done)return <div className="roomRace">
   {room.phase==='countdown'&&<b>同步发车 · {Math.ceil((room.startAt-room.now)/1000)}</b>}
   {room.players.length===1&&<span>好友已退出，仍可完赛</span>}
   {room.players.filter(p=>!p.self).map(p=>{
     const f=peerFrame?.(p.name)??p
     const action=f.flight?'飞翼 ':f.landing?'着陆 ':f.jump?'跳跃 ':f.slide?'下滑 ':''
     const info=!p.connected?'重连中':p.done?'已完赛':action+Math.floor(f.meters)+'m'
     return <span key={p.name}>{p.name} · {info}</span>
   })}
   {error&&<b>正在重连</b>}
 </div>
 return <div className="roomLobby"><section className="friendRoom" aria-label="好友拉力赛">
 <small>FZU　 /　 10 KM　·　{room?courses.find(c=>c.id===room.course)?.name:roomInvite()?"受邀参赛":selected}</small>
 <h2>好友拉力赛</h2>
 {!room&&resume.current?<p role="status">正在回到好友赛…</p>:!room?<><p>{roomInvite()?"加入后跟随房主选择的赛道。":"在「"+selected+"」与好友一起骑十公里。"}好友赛单独排名。</p>
 {roomInvite()&&code===roomInvite()&&<p className="joinHint">已填入好友的房间码，点「加入」即可进房。</p>}
 {!roomInvite()&&<button disabled={pending} onClick={()=>send('create')}>创建房间</button>}
 <form onSubmit={e=>{e.preventDefault();if(code.length===6)void send('join')}}>
 <input aria-label="六位房间码" placeholder="输入房间码" value={code} autoComplete="off" maxLength={6}
 onChange={e=>edit(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g,''))}/>
 <button disabled={pending||code.length!==6}>加入</button></form></>:
 <>
 <div className="friendCode">房间码 <strong>{room.code}</strong></div>
 {lobby&&<ShareCampus room={room.code}/>}
 <p className="friendTrack">{courses.find(c=>c.id===room.course)?.name} · 10 公里</p>
 <p role="status">{lobby?'等大家准备好，房主就能发车':room.phase==='countdown'?
 '距离发车 '+Math.ceil((room.startAt-room.now)/1000)+' 秒':room.phase==='finished'?'全员完赛':'你已冲线，等待好友完赛'}</p>
 {[...room.players].sort((a,b)=>b.meters-a.meters||a.ms-b.ms).map(p=>
 <div className="friendRow" key={p.name}><span>{p.host?'房主 · ':''}{p.name}{p.self?'（我）':''}</span>
 <b>{!p.connected?'重连中':lobby?p.ready?'已准备':'等待中':p.done?(p.ms/1000).toFixed(2)+' 秒':Math.floor(p.meters)+' 米'}</b></div>)}
 {lobby&&<button disabled={pending} onClick={()=>send('ready',{ready:!me?.ready})}>{me?.ready?'取消准备':'准备好了'}</button>}
 {lobby&&me?.host&&<button disabled={pending||room.players.length<2||!room.players.every(p=>p.ready&&p.connected)} onClick={()=>send('start')}>一起发车</button>}
 <button className="leaveRoom" disabled={pending} onClick={()=>send('leave')}>退出房间</button>
 </>}
 {error&&<p role="alert">{error}</p>}
 {!room&&<button className="leaveRoom" disabled={pending} onClick={()=>{clearInvite();cancel()}}>返回选图</button>}
 </section></div>
}
