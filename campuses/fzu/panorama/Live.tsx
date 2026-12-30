import {api} from "./api";
import {applyUpdates} from "./Presence.mjs"
import {ShareCampus} from "./ShareCampus"
import {showJet} from "./Jetpack"
import {dress} from "./Wardrobe"
import {stroke,wake} from "./Swim"
import {actions,poseArm,type Action} from "./signals"
import {turned,bounds} from "./wide"
import React,{useEffect,useRef,useState} from "react"
import * as T from "three"
import {request} from "./Club"
import "./live.css"
type Pose={x:number,z:number,yaw:number,ride:boolean,air?:number,roof?:number,lean?:number,jetColor?:number}
type Peer=Pose&{items?:number[],seat?:number,epoch?:number,name:string,tint?:string,action?:Action}
type Msg={id:number,name:string,text:string,channel:string,age:number}
export type Snapshot={cursor?:unknown,party?:string,host?:string,seat:number,clock:number,epoch:number,name:string,count:number,others:Peer[],chat:Msg[]}
let snapshot:Snapshot|undefined
export function benchState(){
  const data=snapshot
  if(!data)return
  return {seat:data.seat,epoch:data.epoch,clock:data.clock,others:data.others.filter(q=>q.seat&&!muted.has(q.name))}
}
let muted=new Set<string>()
export function companions(x:number,z:number){
 return (snapshot?.others??[]).filter(q=>!muted.has(q.name)).map(q=>({
   ...q,distance:Math.round(Math.hypot(q.x-x,q.z-z))
 })).sort((a,b)=>a.distance-b.distance)
}
export function crowd(scene:T.Scene|T.Group,cam:T.Camera,root:T.Group,fox:T.Group,bike:T.Group,legs:T.Object3D[],arms:T.Object3D[],deck:(x:number,z:number)=>number|null|undefined,coat:T.MeshStandardMaterial,wet:(x:number,z:number)=>boolean){
 const models=new Map<string,{body:T.Group,tag:HTMLDivElement,side?:number,style:ReturnType<typeof dress>,jacket:T.MeshStandardMaterial}>()
 const point=new T.Vector3(),right=new T.Vector3()
 // Keep animated rigs nearby and batch the rest as visible position beacons.
 let beacons:T.InstancedMesh|undefined
 const matrix=new T.Matrix4(),color=new T.Color()
 const anchors=new Map<string,T.Vector3>()
 return (dt:number)=>{
  const [innerWidth,innerHeight]=turned()?[window.innerHeight,window.innerWidth]:[window.innerWidth,window.innerHeight]
  const previous=models.size;
  const data=root.visible?snapshot:undefined
  const all=data?.others.filter(p=>!p.seat&&!muted.has(p.name)).sort((a,b)=>Math.hypot(a.x-root.position.x,a.z-root.position.z)-Math.hypot(b.x-root.position.x,b.z-root.position.z))||[]
  const list=all.slice(0,18)
  const extra=all.length-list.length
  if(extra&&(!beacons||extra>beacons.instanceMatrix.count)){
    if(beacons){scene.remove(beacons);beacons.geometry.dispose();(beacons.material as T.Material).dispose();beacons.dispose()}
    beacons=new T.InstancedMesh(new T.SphereGeometry(1,10,6),new T.MeshBasicMaterial({fog:false}),Math.max(32,extra*2))
    beacons.frustumCulled=false;scene.add(beacons)
  }
  if(beacons){
    beacons.count=extra
    for(let i=0;i<extra;i++){
      const q=all[list.length+i],r=Math.max(.28,Math.hypot(q.x-root.position.x,q.z-root.position.z)*.006)
      beacons.setMatrixAt(i,matrix.makeScale(r,r,r).setPosition(q.x,(q.air||q.roof||.35)+1.8+r,q.z))
      beacons.setColorAt(i,color.set(q.tint||"#ffbe35"))
    }
    beacons.instanceMatrix.needsUpdate=true
    if(beacons.instanceColor)beacons.instanceColor.needsUpdate=true
  }
  for(const [id,m] of models)if(!list.some(q=>q.name===id)){
   scene.remove(m.body);m.style.dispose();m.jacket.dispose();m.tag.remove();models.delete(id);anchors.delete(id)
  }
  // Keep display positions local. Never feed them into presence or stamp checks.
  right.setFromMatrixColumn(cam.matrixWorld,0);right.y=0;right.normalize()
  const spots=[root.position]
  const labels:{tag:HTMLElement,x:number,y:number,priority:number}[]=[]
  const panel=!!data&&!!document.querySelector(".livePanel,.stampBook[open],.roamMap.enlarged")
  function label(tag:HTMLElement,q:Peer,body:T.Group,self=false){
    const msg=data?.chat.slice().reverse().find(m=>m.name===q.name&&(m.channel==="near"||!!data.party)&&m.age<6000)
    point.copy(body.position);point.y+=(q.ride?2.45:1.96)*body.scale.y;point.project(cam)
    tag.hidden=panel||point.z>1||point.z< -1||Math.abs(point.x)>1||Math.abs(point.y)>1||(self&&!msg)
    if(tag.hidden)return
    const text=q.name+(q.action?" · "+actions[q.action]:msg?"："+msg.text:"");if(tag.textContent!==text)tag.textContent=text
    const narrow=!self&&msg&&innerWidth<640&&point.y<.22
    tag.style.maxWidth=narrow?"min(30vw, 156px)":""
    labels.push({tag,x:(point.x+1)*innerWidth/2,y:(1-point.y)*innerHeight/2,priority:self?2:msg?1:0})
  }
  const guide=document.getElementById("peerGuide")
  if(guide){
    const q=list[0]
    guide.hidden=panel||!q
    if(q&&!panel){
      const dx=q.x-root.position.x,dz=q.z-root.position.z
      const angle=Math.atan2(dx*right.x+dz*right.z,dx*right.z-dz*right.x)
      const dir="↑↗→↘↓↙←↖"[(Math.round(angle*4/Math.PI)+8)%8]
      const distance=Math.round(Math.hypot(dx,dz))
      const line=dir+" "+q.name+" · "+distance+" 米"
      if(guide.textContent!==line)guide.textContent=line
      guide.hidden=distance<3||distance<24&&Math.abs(angle)<.45
    }
  }
  const own=document.getElementById("myBubble")
  if(own&&!data)own.hidden=true
  if(own&&data)label(own,{name:data.name,ride:bike.visible,x:0,z:0,yaw:0},root,true)
  for(const q of list){
   let m=models.get(q.name)
   if(!m){
    const body=root.clone(),tag=document.createElement("div")
    body.children[root.children.indexOf(fox)].visible=true
    tag.className="campusBubble";document.body.appendChild(tag);scene.add(body)
    body.position.set(q.x,q.air||q.roof||(deck(q.x,q.z)??.35),q.z)
    const jacket=coat.clone()
    body.traverse(o=>{if(o instanceof T.Mesh&&o.material===coat)o.material=jacket})
    m={body,tag,jacket,style:dress(body.children[root.children.indexOf(fox)],body.children[root.children.indexOf(bike)])};models.set(q.name,m)
   }
   m.style.apply(q.items)
   m.jacket.color.set(q.tint??"#b71127")
   const {body,tag}=m,actor=body.children[root.children.indexOf(fox)],vehicle=body.children[root.children.indexOf(bike)]
   const anchor=anchors.get(q.name)??body.position.clone()
   anchors.set(q.name,anchor)
   const moving=Math.hypot(anchor.x-q.x,anchor.z-q.z)>.16
   anchor.lerp(point.set(q.x,q.air||q.roof||(deck(q.x,q.z)??.35),q.z),1-Math.exp(-dt*9))
   point.copy(anchor)
   // A rider behind us can fill the centre even when world positions differ.
   const lateral=(anchor.x-root.position.x)*right.x+(anchor.z-root.position.z)*right.z
   const behind=(anchor.z-root.position.z)*right.x-(anchor.x-root.position.x)*right.z
   const gap=q.ride||bike.visible?1.38:1.22
   const inSight=behind>0&&behind<cam.position.distanceTo(root.position)&&Math.abs(anchor.y-root.position.y)<1.8
   // Fit a foreground rider inside the available horizontal field of view.
   // Only adjust companions that would otherwise obscure the local player.
   const previous=(body.position.x-root.position.x)*right.x+(body.position.z-root.position.z)*right.z
   // The mount button stays under the right thumb. Prefer the clear side
   // only for riders directly in line, preserving intentional overtakes.
   const preferred=innerWidth<=720?-1:1
   const sign=Math.abs(lateral)>.75?Math.sign(lateral):
     m.side||(Math.abs(lateral)<.35?preferred:Math.sign(previous)||preferred)
   const depth=-point.copy(anchor).setY(anchor.y+1.3).applyMatrix4(cam.matrixWorldInverse).z
   const half=Math.max(0,depth/cam.projectionMatrix.elements[0])
   const crowded=(inSight||anchor.distanceToSquared(root.position)<gap*gap)&&Math.abs(lateral)<gap
   const fit=crowded?Math.min(1,half/2.15):1
   const separation=gap*fit
   const blend=1-Math.exp(-dt*16)
   body.scale.setScalar(T.MathUtils.lerp(body.scale.x,fit,blend))
   // Use the other free shoulder before sending anyone a second lane out.
   // Remember each rider's side across polling reorder and peer departure.
   let placed=false
   const offsets=crowded?[sign,-sign,2*sign,-2*sign]:[0,preferred,-preferred,2*preferred,-2*preferred]
   for(const slot of offsets){
     point.copy(anchor).addScaledVector(right,crowded?slot*separation-lateral:slot*gap)
     if(spots.some(s=>s.distanceToSquared(point)<separation**2-.001))continue
     m.side=crowded?Math.sign(slot):undefined
     placed=true
     break
   }
   if(!placed){body.visible=false;tag.hidden=true;continue}
   spots.push(point.clone())
   body.visible=fit>.36&&point.distanceToSquared(cam.position)>2.25
   if(!body.visible)tag.hidden=true
   body.position.lerp(point,blend)
   actor.rotation.set(q.lean??0,q.yaw,0,"YXZ");actor.position.y=q.ride?.53:0
   vehicle.visible=q.ride;vehicle.scale.setScalar(1);vehicle.rotation.copy(actor.rotation)
   legs.forEach((leg,i)=>{
    const l=actor.children[fox.children.indexOf(leg)],arm=actor.children[fox.children.indexOf(arms[i])]
    l.position.x=(i?1:-1)*(q.ride?.292:.155)
    l.rotation.x=q.air?(i?.28:.51):q.ride?-.97:moving?(i?1:-1)*.52*Math.sin(performance.now()*.014):0
    arm.rotation.z=poseArm(q.action,i,performance.now())
    arm.rotation.x=arm.rotation.z?0:q.ride?-1.38:-l.rotation.x*.7
   })
   showJet(actor,q.jetColor??0,!!q.air)
   const swim=!q.roof&&!q.air&&!q.ride&&wet(q.x,q.z)
   body.children[1].visible=!swim&&!q.air
   const waves=body.getObjectByName("pool-ripples")!
   waves.visible=swim
   if(swim){
     const t=performance.now()
     const joints=(items:T.Object3D[])=>items.map(o=>actor.children[fox.children.indexOf(o)])
     stroke(actor,joints(legs),joints(arms),t,moving)
     wake(waves,q.yaw,t,moving)
   }else if(!q.air)actor.rotation.order="XYZ"
   if(body.visible)label(tag,q,body)
  }
  if(labels.length){
    // Read layout together, then place the newest speech above name tags.
    const occupied=[...document.querySelectorAll<HTMLElement>(".liveBox,.roamMap,.walkbar,.mountBike,.tourToggle,.tourStatus")].map(bounds)
    // Leave room for the local rider's head when the companion is closer.
    point.copy(root.position);point.y+=bike.visible?2.41:1.92;point.project(cam)
    const faceX=(point.x+1)*innerWidth/2,faceY=(1-point.y)*innerHeight/2
    const radius=.7*innerWidth*cam.projectionMatrix.elements[0]/(2*Math.max(1,cam.position.distanceTo(root.position)))
    occupied.push(new DOMRect(faceX-radius,faceY+6,2*radius,2.5*radius))
    const measured=labels.sort((a,b)=>b.priority-a.priority).map(a=>({...a,w:a.tag.offsetWidth,h:a.tag.offsetHeight}))
    for(const {tag,x,y,w,h} of measured){
      const clamp=(u:number)=>Math.max(8,Math.min(innerWidth-w-8,u))
      let bottom=Math.min(y,innerHeight-12),left=clamp(x-w/2),found=false
      while(bottom>=h+8&&bottom>=y-172){
        const row=occupied.filter(r=>bottom>r.top-6&&bottom-h<r.bottom+6)
        const options=[left,...row.flatMap(r=>[r.left-6-w,r.right+6])]
        const best=options.filter(u=>u>=8&&u+w<=innerWidth-8&&Math.abs(u+w/2-x)<=w*.7+40&&
          row.every(r=>u+w<=r.left-5||u>=r.right+5)).sort((a,b)=>Math.abs(a+w/2-x)-Math.abs(b+w/2-x))[0]
        if(best!==undefined){left=best;found=true;break}
        if(!row.length)break
        bottom=Math.max(...row.map(r=>r.top))-6
      }
      if(!found){tag.hidden=true;continue}
      tag.style.left=left+w/2+"px";tag.style.top=bottom+"px"
      occupied.push(new DOMRect(left,bottom-h,w,h))
    }
  }
  return previous>0||models.size>0
 }
}
export function partyInvitation(){
 return /^#party=([A-HJ-NP-Z2-9]{10})$/i.exec(location.hash)?.[1].toUpperCase()??""
}
type Change={partyOp:"create"|"join"|"public",invite?:string}
export function Live({on,landscape}:{on:boolean,landscape:()=>Promise<void>}){
 const [rotateHelp,help]=useState(false)
 async function retryLandscape(){
   if(!document.body.classList.contains("sideways"))return
   await landscape()
   help(true)
 }
 const [open,show]=useState(false),[channel,select]=useState("near"),[drafts,setDrafts]=useState<Record<string,string>>({}),[error,warn]=useState(""),[data,set]=useState<Snapshot>(),[rev,redraw]=useState(0)
 const [invite,edit]=useState(partyInvitation)
 const [manage,menu]=useState(()=>!!partyInvitation())
 const [switching,wait]=useState(false),[problem,report]=useState("")
 const action=useRef<Change|null>(null),scope=useRef(""),hold=useRef(!!partyInvitation())
 const team=!!data?.party
 function switchTo(change:Change){
   if(action.current)return
   if(pending.current){warn("消息正在发送，请稍后再试");return}
   action.current=change;wait(true);report("");warn("")
   snapshot=undefined;set(undefined);setNearby(undefined);setDrafts({})
 }
 const box=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(partyInvitation())show(true)},[])
 useEffect(()=>{
   const el=box.current,v=window.visualViewport
   if(!el||!open||!v)return
   const fit=()=>{
     el.style.setProperty("--chatHeight",v.height+"px")
     el.style.setProperty("--chatTop",v.offsetTop+"px")
     el.toggleAttribute("data-compact",v.height<520)
   }
   fit()
   v.addEventListener("resize",fit);v.addEventListener("scroll",fit)
   return ()=>{
     v.removeEventListener("resize",fit);v.removeEventListener("scroll",fit)
     el.removeAttribute("data-compact")
     el.style.removeProperty("--chatHeight");el.style.removeProperty("--chatTop")
   }
 },[open])
 const [notice,announce]=useState(false)
 useEffect(()=>{
   if(!on)return
   announce(!hold.current)
   const timer=setTimeout(()=>announce(false),3600)
   return ()=>clearTimeout(timer)
 },[on])
 const [count,countOnline]=useState<number>()
 useEffect(()=>{
   if(on)return
   let live=true
   function tick(){if(!document.hidden)api("/api/game/online",{cache:"no-store"}).then(r=>r.json()).then(v=>{if(live)countOnline(v.count)}).catch(()=>{if(live)countOnline(undefined)})}
   tick();const t=setInterval(tick,6000)
   return ()=>{live=false;clearInterval(t)}
 },[on])
 const [nearby,setNearby]=useState<number>()
 const line=drafts[channel]??""
 const type=(value:string)=>setDrafts(old=>({...old,[channel]:value}))
 const pose=useRef<Pose|null>(null),pending=useRef<{text:string,channel:string}|null>(null),feed=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const receive=(e:Event)=>pose.current=(e as CustomEvent).detail
  window.addEventListener("fzu-presence",receive)
  return ()=>window.removeEventListener("fzu-presence",receive)
 },[])
 useEffect(()=>{
  if(!on)return
  let alive=true,timer=0,expiry=0,failures=0
  // Keep the last frame across brief outages, but never keep stale peers past the server TTL.
  function expire(){
   if(!alive)return
   snapshot=undefined;set(undefined);setNearby(undefined)
   if(scope.current&&!action.current){
     hold.current=true;menu(true);report("房间连接已中断，请重新加入");edit(scope.current)
     pending.current=null;setDrafts({})
   }
  }
  async function poll(){
   let delay=350
   const item=document.hidden?null:pending.current
   const change=action.current
   try{
    if(pose.current&&(!hold.current||change)){
     if(document.hidden)delay=2400
     const sent=pose.current
     const base=change?undefined:snapshot
     const frame=await request("live",{...sent,party:scope.current,sync:1,cursor:base?.cursor,...(change??item)})
     if(!alive)return
     if(hold.current&&!change){timer=window.setTimeout(poll,350);return}
     if(action.current!==change){timer=window.setTimeout(poll,0);return}
     let res:Snapshot
     try{res=applyUpdates(base,frame)}
     catch(e){snapshot=undefined;throw e}
     if(change){
       scope.current=res.party??""
       hold.current=false;action.current=null;wait(false);menu(change.partyOp==="create");edit("");announce(false)
       select(res.party?"world":"near")
       if(partyInvitation())history.replaceState(history.state,"",location.pathname+location.search)
     }
     if(item){pending.current=null;setDrafts(old=>old[item.channel]?.trim()===item.text?{...old,[item.channel]:""}:old)}
     setNearby(res.others.filter(q=>Math.hypot(q.x-sent.x,q.z-sent.z)<=50).length)
     set(snapshot=res);warn("");failures=0
     clearTimeout(expiry);expiry=window.setTimeout(expire,35000)
    }
   }catch(e){
    if(!alive)return
    if(action.current!==change){timer=window.setTimeout(poll,0);return}
    pending.current=null;setNearby(undefined)
    // Jitter prevents a crowd from reconnecting together. Never replay a chat or room operation.
    const limited=(e as {status?:number})?.status===429
    const baseDelay=limited?5000:failures===0&&!item&&!change&&e instanceof TypeError?350:1500
    delay=Math.min(6500,baseDelay*2**Math.min(failures++,2))+Math.random()*350
    if(change||e instanceof Error&&e.message.includes("同游状态已变化")){
      hold.current=true;action.current=null;wait(false);menu(true);show(true);announce(false)
      snapshot=undefined;set(undefined);setDrafts({})
      report(e instanceof Error?e.message:"连接失败，请重试")
      timer=window.setTimeout(poll,350);return
    }
    warn(e instanceof TypeError||e instanceof DOMException?"网络中断，正在重连…":e instanceof Error?e.message:"网络暂不可用")
   }
   if(alive)timer=window.setTimeout(poll,delay)
  }
  const leave=()=>{void api("/api/game/live",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({leave:true,party:scope.current}),keepalive:true}).catch(()=>{})}
  window.addEventListener("pagehide",leave)
  void poll()
  return ()=>{window.removeEventListener("pagehide",leave);alive=false;clearTimeout(timer);clearTimeout(expiry);snapshot=undefined;pending.current=null;void request("live",{leave:true,party:scope.current}).catch(()=>{})}
 },[on])
 useEffect(()=>{if(feed.current)feed.current.scrollTop=feed.current.scrollHeight},[open,channel,data?.chat.at(-1)?.id,rev])
 return <>
 {on&&notice&&!team&&!open&&<div className="onlineNotice">已自动同游 · 其他玩家可见昵称和游戏内位置</div>}
 {on&&<div hidden id="peerGuide"/>}
 {on&&<div hidden id="myBubble" className="campusBubble"/>}
 <div ref={box} className="liveBox">
 <button title={!team&&data?"同游 · "+data.count+" 人":undefined} onClick={()=>{if(!open&&on)void retryLandscape();show(!open)}}>{open?"收起聊天":team||hold.current?"私人房间":"同游"}</button>
 {open&&<div className="livePanel" onKeyDown={e=>e.stopPropagation()}>
 {!on?<><strong>游客漫游{count!==undefined?" · "+count+" 人同游":""}</strong><p>{partyInvitation()?"请先退出漫游，在首页登录后点「加入私人同游」，邀请码会自动填好。":"在全景首页登录后可创建私人房间。普通漫游会与全校同游。"}</p></>:<>
 <div className="keyboardTip">{rotateHelp?"若键盘仍竖屏，请开启系统自动旋转，横持手机。可点短句再发送。":"横屏聊天"}<button onClick={()=>void retryLandscape()}>重试横屏</button></div>
 <div className="partyBar">
  {team?<><b>私人房间 · {data?.count} 人</b><button onClick={()=>menu(!manage)}>{manage?"房间聊天":"邀请 / 退出"}</button></>:
   <><b>{data?data.count+" 人同游":"连接中…"}</b><button aria-pressed={manage} disabled={switching} onClick={()=>{if(!hold.current)menu(!manage)}}>私人房间</button></>}
 </div>
 {manage||switching?<div className="partyMenu">
 {switching?<p>正在切换同游空间…</p>:team?<><small>房主 · {data?.host}　请只把房间码发给好友</small>
 <strong>{data?.party}</strong><ShareCampus room={data?.party} party/>
 <p>{[data?.name,...(data?.others??[]).map(p=>p.name)].join(" · ")}</p>
 <button onClick={()=>switchTo({partyOp:"public"})}>退出房间，回公共校园</button></>:<>
 <small>开一张专属校园地图，邀请好友一起逛。房间内的玩家、聊天和秋千与公共校园分开。最后一人离开后房间关闭。</small>
 {!partyInvitation()&&<div className="partySizes"><button onClick={()=>switchTo({partyOp:"create"})}>创建私人房间</button></div>}
 <div className="partyJoin"><input aria-label="同游房间码" placeholder="输入 10 位房间码" maxLength={10} value={invite} onChange={e=>edit(e.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g,""))}/>
 <button disabled={invite.length!==10} onClick={()=>switchTo({partyOp:"join",invite})}>加入房间</button></div>
 {hold.current?<button onClick={()=>switchTo({partyOp:"public"})}>返回公共校园</button>:<button onClick={()=>menu(false)}>返回聊天</button>}
 </>}
 {problem&&<p role="alert">{problem}</p>}
 </div>:<>
 <div className="channels">{["near","world"].map((k,i)=><button key={k} aria-pressed={channel===k} onClick={()=>select(k)}>{i?team?"全房间":"世界":"附近 50 米"}</button>)}</div>
 <div className="liveAudience" role="status">{channel==="world"?team?"仅房间成员可见 · 距离不限":"全校可见，离得远也能看到":nearby===undefined?"正在确认附近人数…":nearby===0?"附近暂无其他人，走近后再发吧":`50 米内还有 ${nearby} 人 · 仅发送时在场的人可见`}</div>
 <div ref={feed} className="liveFeed">{data?.chat.filter(m=>m.channel===channel&&!muted.has(m.name)).map(m=><p key={m.id}><b>{m.name}：</b>{m.text} {m.name!==data.name&&<button onClick={()=>{muted.add(m.name);redraw(rev+1)}}>屏蔽</button>}</p>)}</div>
 {!line&&<div className="nearPrompts" aria-label={channel==="near"?"附近聊天草稿":"聊天草稿"}>
  {[["一起集章","一起去集章吗？你来挑第一站。"],["等一下","等我一下，我马上就到！"],["看荷花","去福友阁看荷花吗？"],["好呀","好呀！"],["在哪","你在哪儿？"],["到了","我到了！"]].map(([label,text])=>
   <button type="button" key={label} onClick={()=>type(text)}>{label}</button>)}
 </div>}
 <form onSubmit={e=>{e.preventDefault();if(line.trim()&&!pending.current)pending.current={text:line.trim(),channel}}}><input aria-label={channel==="near"?"发给附近 50 米内的玩家":team?"发给全房间":"发给全校"} enterKeyHint="send" maxLength={100} value={line} placeholder={channel==="near"?"附近说句话…":team?"发给全房间…":"发给全校…"} onChange={e=>type(e.target.value)}/><button disabled={!line.trim()}>发送</button></form>
 {muted.size>0&&<button onClick={()=>{muted.clear();redraw(rev+1)}}>恢复屏蔽的玩家</button>}</>}</>}
 {error&&<p>{error}</p>}</div>}</div></>
}