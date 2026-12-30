import React,{useRef,useLayoutEffect,useState} from "react"
import * as T from "three"
import {ChevronLeft,ChevronRight,Rotate3d,Check,Shirt,Glasses,Palette,Bike,Crown,Backpack,Scissors,Star,Headphones,Flower2,Slash,AudioLines,Heart,Wind,Minus} from "lucide-react"
import type {race} from "./race"
import {cast,slots} from "./catalog.mjs"
import {expression} from "./Companions"
import {jets,showJet} from "./Jetpack"
import "./studio.css"

function axis(e:{clientX:number,clientY:number}){
 return document.body.classList.contains("sideways")?e.clientY:e.clientX
}
const categories=[3,6,7,1,2,0,5]
const icons=[Palette,Shirt,Scissors,Crown,Star,Bike,Glasses,Star,Backpack]
function Token({name,fallback:Icon}:{name:string,fallback:typeof Star}){
 const Glyph:Record<string,typeof Star>={"不戴":Slash,"夜航套组":AudioLines,"墨镜":Glasses,"耳机":Headphones,"小花":Flower2,"丝绒结":Heart,"极光领":Wind,"简约":Minus}
 const glyph:Record<string,React.ReactNode>={
  "星轨光环":<><ellipse cx="16" cy="14" rx="14" ry="6" fill="none" stroke="#ffe085" strokeWidth="2" transform="rotate(-12 16 14)"/><path fill="#fff2bf" d="M23 0l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/></>,
  "青柠芽":<><path stroke="#68c464" strokeWidth="3" d="M16 24V11"/><path fill="#bdea67" d="M16 16Q1 17 1 5Q15 4 16 16Q16 2 31 2Q30 17 16 16"/></>,
  "莓莓花环":<g>{[0,1,2,3,4].map(j=><circle key={j} cx={5+j*5.5} cy={11+Math.sin(j*.8)*5} r="4.7" fill={j%2?"#ff719e":"#fff2df"} stroke="#fbba6e"/>)}</g>,
  "冰川风镜":<><rect x="1" y="7" width="30" height="15" rx="7" fill="#073653"/><rect x="3" y="9" width="26" height="10" rx="5" fill="#40cce5"/><path stroke="#fff" strokeWidth="2" d="M13 10l-5 8m9-8-5 8"/></>,
  "桃心贴":<path fill="#ff6683" d="M16 25C-15 5 10-4 16 9C22-4 47 5 16 25"/>,
  "海风水手":<><path fill="#3966b6" stroke="#fff5d2" strokeWidth="2" d="M2 4l14 8 14-8-2 9-12 5-12-5Z"/><path fill="#ff5963" d="M16 12l6 14-6-4-6 4Z"/></>,
  "星夜披肩":<><path fill="#a691ff" d="M8 4h16l8 19-16-4-16 4Z"/><circle cx="16" cy="13" r="5" fill="#4ffde2" stroke="#ffd47d" strokeWidth="2"/></>,
  "雏菊项链":<><path stroke="#ffefc2" fill="none" strokeWidth="3" strokeDasharray="3 1" d="M2 5q14 28 28 0"/><circle fill="#ffcf55" cx="16" cy="18" r="5" stroke="#fff" strokeWidth="3"/></>,
  "星冠":<><path fill="#f7b43e" d="M2 6l8 6 6-10 6 10 8-6-4 17H6Z"/><path fill="#fff0ac" d="M5 18H27V21H5Z"/><path fill="#ff476c" d="M16 9l4 5-4 5-4-5Z"/></>,
  "樱桃结":<><path fill="#ef426d" d="M16 12Q-1-6 2 14T16 16Q32 31 30 13T16 12"/><circle cx="16" cy="14" r="4" fill="#ffe09a"/></>,
  "云朵贝雷":<><ellipse cx="16" cy="18" rx="12" ry="5" fill="#674bab"/><ellipse cx="16" cy="13" rx="15" ry="8" fill="#b29aff" transform="rotate(-9 16 13)"/><path fill="#fff3ba" d="M9 8l2 4 4 1-4 2-2 4-1-4-4-2 4-1Z"/></>,
  "金丝镜":<g stroke="#ffd482" fill="none" strokeWidth="2"><circle cx="8" cy="14" r="7"/><circle cx="24" cy="14" r="7"/><path d="M15 14h2"/></g>,
  "流星贴":<path fill="#ffe495" d="M13 2l3 9 10 3-10 3-3 9-3-9-10-3 10-3ZM26 1l1 4 5 1-5 2-1 4-2-4-4-2 4-1Z"/>,
  "莓果围巾":<><rect x="6" y="9" width="8" height="18" rx="3" fill="#bf2046"/><rect x="2" y="4" width="28" height="11" rx="5" fill="#fd5172"/><path stroke="#ffddaa" strokeWidth="2" d="M6 22h8"/></>,
  "月光铃":<><path fill="none" stroke="#50deb9" strokeWidth="4" d="M1 4Q16 23 31 4"/><circle cx="16" cy="17" r="9" fill="#ffd878"/><path stroke="#995c31" strokeWidth="2" d="M8 19h16"/></>,
  "鸭舌帽":<><path fill="#167874" d="M3 18Q4 5 15 5T27 18Z"/><path fill="#144658" d="M3 18H27L31 22H12Z"/><path fill="#ffe194" d="M18 10l3 3-3 3-3-3Z"/></>,
  "针织帽":<><circle cx="16" cy="6" r="4" fill="#f4c47a"/><path fill="#c44862" d="M4 21Q5 7 16 7T28 21Z"/><rect x="3" y="18" width="26" height="7" rx="3" fill="#812b46"/></>,
  "发带":<><path fill="#ff795f" d="M2 12Q16 17 30 12V19Q16 24 2 19Z"/><circle fill="#ffcb63" cx="23" cy="16" r="3"/></>
 }
 const Symbol=Glyph[name]??Icon
 return glyph[name]?<svg width="28" height="26" viewBox="0 0 32 28">{glyph[name]}</svg>:<Symbol size={23} color={name==="小花"||name==="丝绒结"?"#cf5672":undefined}/>
}
type Props={studio?:React.RefObject<ReturnType<typeof race>|null>,outfit:number[],wear:(look:number[])=>void,busy:boolean,jet?:number,paintJet?:(v:number)=>void}
export function Studio({studio,outfit,wear,busy,jet,paintJet}:Props){
 const [tab,select]=useState(3)
 const canvas=useRef<HTMLCanvasElement>(null),angle=useRef(0),start=useRef(0)
 const refresh=useRef<(id:number,tab:number,color?:number)=>void>(()=>{})
 const id=outfit[4],profile=cast[id],isBike=tab===5
 const choosePiece=(j:number)=>{
   if(isBike)angle.current=0
   if(tab===jetSlot)paintJet?.(j)
   else wear(outfit.map((v,i)=>i===tab?j:v))
 }
 const jetSlot=slots.length
 const options=tab===jetSlot?jets.map(name=>({name})):slots[tab].items
 function next(d:number){
   if(!busy)wear(outfit.map((x,i)=>i===4?(id+d+cast.length)%cast.length:x))
 }
 useLayoutEffect(()=>{
  const el=canvas.current!
  const renderer=new T.WebGLRenderer({canvas:el,alpha:true,antialias:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-2,2,1.4,-1.4,.1,40)
  cam.position.set(0,2.05,9);cam.lookAt(0,1.13,0)
  const key=new T.DirectionalLight(0xfff2df,2.13);key.position.set(3,6,4)
  const rim=new T.DirectionalLight(0xd6faff,2.15);rim.position.set(-3,2,-3)
  scene.add(new T.HemisphereLight(0xfffaff,0xe8d9ff,1.8),key,rim)
  const podium=new T.Mesh(new T.CylinderGeometry(1,1.04,.094,64),new T.MeshStandardMaterial({color:0x34628b,roughness:.35}))
  podium.position.y=-.055;scene.add(podium)
  const rings=[.97,.76].map((radius,i)=>{
    const ring=new T.Mesh(new T.TorusGeometry(radius,i?.005:.014,6,96),new T.MeshBasicMaterial({color:i?0x8cf4ff:0xffdb92}))
    ring.rotation.x=Math.PI/2;ring.position.y=.05;podium.add(ring);return ring
  })
  let model:T.Group|undefined,pose:ReturnType<typeof expression>,index=0,vehicle=false,last=0,frame=0
  const reduced=matchMedia("(prefers-reduced-motion: reduce)")
  function resize(){
   const w=el.clientWidth,h=el.clientHeight
   if(!w||!h)return
   renderer.setSize(w,h,false)
   const span=vehicle?Math.max(1.10,1.39*h/w):Math.max(cast[index].rig===1?1.4:1.245,1.05*h/w)
   cam.top=span;cam.bottom=-span;cam.right=span*w/h;cam.left=-cam.right;cam.updateProjectionMatrix()
  }
  function draw(ms:number){
   frame=requestAnimationFrame(draw)
   if(!model||ms-last<32||document.hidden)return
   last=ms
   const person=model.children[0],t=reduced.matches?0:ms/1000
   const wave=pose(t,index),rig=cast[index].rig
   const bounce=Math.max(0,wave)
   person.scale.y=1+wave*[.012,.022,.019,.015][rig]
   person.position.y=(studio ? .49 : 0)+[0,.063*bounce**4,0,.035*bounce*bounce][rig]
   person.rotation.z=[.035*wave,.016*wave,.026*wave,.049*wave][rig]
   model.rotation.y=angle.current
   renderer.render(scene,cam)
  }
  const ro=new ResizeObserver(resize);ro.observe(el)
  refresh.current=(i,k,color)=>{
   if(model)scene.remove(model)
   model=studio?.current?.portrait()
   if(!studio)window.dispatchEvent(new CustomEvent("wardrobe-copy",{detail:{set:(g:T.Group)=>{model=g}}}))
   if(!model)return
   index=i;vehicle=k===5
   const [person,bike]=model.children
   person.position.x=vehicle?-.83:0;person.position.z=0
   if(!studio)showJet(person,color??0,false,k===jetSlot)
   person.visible=!vehicle
   bike.visible=vehicle
   if(vehicle){
     // The world scooter scales to zero on dismount. Preview only a fresh,
     // full-sized clone, centered on its own axle line and without the rider.
     bike.scale.setScalar(1)
     bike.position.set(0,0,0)
     bike.rotation.set(0,studio?-1.22:1.92,0)
     const bounds=new T.Box3().setFromObject(bike)
     bike.position.y=-bounds.min.y+.006
   }
   const radius=vehicle?1.22:.86
   podium.scale.set(radius,1,radius)
   cam.position.y=vehicle?2.27:2.05
   cam.lookAt(0,vehicle?.79:cast[i].rig===1?1.13:1.04,0)
   pose=expression(person)
   scene.add(model);resize()
  }
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);start.current=axis(e)}
  el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId)){angle.current+=(axis(e)-start.current)*Math.PI*2/Math.max(220,el.clientWidth*.87);start.current=axis(e)}}
  frame=requestAnimationFrame(draw)
  return ()=>{cancelAnimationFrame(frame);ro.disconnect();rings.forEach(r=>{r.material.dispose();r.geometry.dispose()});podium.geometry.dispose();podium.material.dispose();renderer.dispose();renderer.forceContextLoss()}
 },[])
 useLayoutEffect(()=>{angle.current=tab===jetSlot?Math.PI:0},[tab,id])
 useLayoutEffect(()=>{studio?.current?.wear(outfit);refresh.current(id,tab,jet)},[outfit.join(","),tab,jet])
 return <div className="atelier" data-bike={isBike}>
  <div className="mirror">
   <div className="identity">{isBike?<><small>✦　座驾　/　配色　✦</small><strong>{options[outfit[5]].name}</strong></>:<><small>✦　{profile.kind}　·　{String(id+1).padStart(2,"0")}　✦</small><strong>{profile.name}</strong></>}</div>
   <canvas ref={canvas} aria-label={isBike?"拖动旋转座驾":"拖动旋转角色"}/>
   {isBike?<div className="switcher vehicleSwitch">
    <button disabled={busy} aria-label="上一辆" onClick={()=>choosePiece((outfit[5]+options.length-1)%options.length)}><ChevronLeft/></button>
    <div className="swipeCast">拖动查看整车 <b>{options.map((v,i)=><i key={v.name} className={i===outfit[5]?"lit":""}/>)}</b><small onClick={()=>angle.current=0}><Rotate3d size={14}/> 点击回到侧面</small></div>
    <button disabled={busy} aria-label="下一辆" onClick={()=>choosePiece((outfit[5]+1)%options.length)}><ChevronRight/></button>
   </div>:<div className="switcher">
    <button disabled={busy} aria-label="上一个角色" onClick={()=>next(-1)}><ChevronLeft/></button>
    <div className="swipeCast" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);start.current=axis(e)}} onPointerUp={e=>{const d=axis(e)-start.current;if(Math.abs(d)>25)next(d<0?1:-1)}}>
    左右滑动换角色 <b>{cast.map((c,k)=><i key={c.name} className={k===id?"lit":""}/>)}</b><small><Rotate3d size={14}/> 拖动模型旋转</small></div>
    <button disabled={busy} aria-label="下一个角色" onClick={()=>next(1)}><ChevronRight/></button>
   </div>}
  </div>
  <div className="rack">
   <div className="atelierTitle">星光衣橱 <small>QISHAN　/　STUDIO</small></div>
   <div className="categories">{[...categories,...(paintJet?[jetSlot]:[])].map(i=>{
     const Icon=icons[i]??Star
     return <button key={i} aria-pressed={tab===i} onClick={()=>select(i)}><Icon size={18}/>{slots[i]?.title??"背包"}</button>
   })}</div>
   <div className="pieces" key={tab}>{options.map((o:{name:string,color?:number},j)=>{
    const on=(tab===jetSlot?jet:outfit[tab])===j,Icon=icons[tab]??Star
    return <button disabled={busy} key={j} aria-pressed={on} onClick={()=>choosePiece(j)}>
     {isBike&&o.color?<svg width="58" height="34" viewBox="0 0 84 46" aria-hidden="true">
       {[17,66].map(x=><g key={x}><circle cx={x} cy="34" r="10" fill="#101c32"/><circle cx={x} cy="34" r="6" fill="#bbcbdc"/><circle cx={x} cy="34" r="3" fill="#344459"/></g>)}
       <path fill={"#"+o.color.toString(16).padStart(6,"0")} stroke="#fff9" d="M6 30Q6 16 20 16H32Q37 16 39 29H52Q57 27 52 7L60 5Q70 16 62 26L60 33H26Q15 22 6 30Z"/>
       <path fill="#132135" d="M10 17Q9 12 18 12H36Q41 13 36 17Z"/><path stroke="#faeabb" strokeWidth="2" d="M18 21H30M57 6L50 5"/>
       <circle cx="62" cy="9" r="4" fill="#ffe897"/>
     </svg>:o.color?<i style={{background:"#"+o.color.toString(16).padStart(6,"0")}}/>:<Token name={o.name} fallback={Icon}/>}
     <span>{o.name}</span>{on&&<Check size={14}/>}</button>
   })}</div>
   {tab===jetSlot&&<small>背包配色保存在此设备</small>}
  </div>
 </div>
}
