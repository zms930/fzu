import {api} from "./api";
import type {Room} from './FriendRoom'
import {version} from './sprint.mjs'

export function roomInvite(){
  return /^#room=([A-HJ-NP-Z2-9]{6})$/i.exec(location.hash)?.[1].toUpperCase()??""
}
export function clearInvite(){
  if(roomInvite())history.replaceState(history.state,"",location.pathname+location.search)
}
const resumeKey='fzu:rally:resume'
type Saved={code:string,seat:string,expires:number,version:string}
export function forgetRoom(){
  try{sessionStorage.removeItem(resumeKey)}catch{}
}
export function savedRoom():Saved|null{
  try{
    const value=JSON.parse(sessionStorage.getItem(resumeKey)||'null')
    if(value?.version===version&&value.expires>Date.now()&&typeof value.seat==='string'&&
      typeof value.code==='string'&&value.code.length===6)return value
  }catch{}
  forgetRoom()
  return null
}
export class RoomLink {
  course="east"
  jetColor=0
  current:Room|null=null
  private since=new Map<string,number>()
  private savedAt=0
  private stopped=false
  private tail=Promise.resolve()
  constructor(private update:(v:Room)=>void,private exit:()=>void){}
  post=async (data:object):Promise<Room>=>{
    const r=this.current
    const res=await api('/api/game/room',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({version,course:this.course,jetColor:this.jetColor,code:r?.code,seat:r?.seat,...data,since:Object.fromEntries(this.since)}),
      signal:AbortSignal.timeout(4000)})
    const next=await res.json()
    if(!res.ok){
      if(res.status===404||res.status===401){
        if(!this.stopped && this.current===r){
          forgetRoom()
          if(r?.startAt)this.exit()
          else {
            this.current=null
            this.since.clear()
            this.savedAt=0
          }
        }
      }
      throw Object.assign(Error(next.error||'暂时无法加入'),{status:res.status})
    }
    if(next.left){forgetRoom();this.current=null;this.stopped=true;this.exit();return next}
    if(this.stopped)return next
    if(this.current&&next.revision<=this.current.revision)return this.current
    const phaseChanged=this.current?.phase!==next.phase
    this.current=next
    const now=Date.now()
    if(phaseChanged||now-this.savedAt>750){
      const racing=next.phase==="countdown"||next.phase==="racing"
      const ttl=racing?45000+Math.max(0,next.startAt-next.now):15000
      this.savedAt=now
      try{sessionStorage.setItem(resumeKey,JSON.stringify({
        version,code:next.code,seat:next.seat,expires:now+ttl
      }))}catch{}
    }
    this.update(next)
    for(const p of next.players)this.since.set(p.name,p.offset+p.inputs.length)
    return next
  }
  command=(command:string)=>{
    this.tail=this.tail.then(async()=>{
      if(this.stopped||!this.current)return
      const seq=this.current.ack+1
      for(let i=0;i<3&&!this.stopped;i++){
        try{await this.post({op:'input',command,seq});return}
        catch(e){if((e as any).status)return}
      }
    })
  }
  close(){
    forgetRoom()
    this.stopped=true
    const r=this.current
    if(r)void api('/api/game/room',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},
      body:JSON.stringify({op:'leave',seat:r.seat,code:r.code})}).catch(()=>{})
  }
}
