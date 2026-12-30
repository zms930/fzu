import {navigate} from "./navigate"
import {finger, bounds} from "./wide"
import {companions} from "./Live"
import {Stories} from "./Stories"
import React, { useEffect, useRef, useState } from "react";
type Position = { x: number; z: number; yaw: number; ride: boolean };
let base: HTMLCanvasElement | undefined,
  project: (x: number, z: number) => number[];
const stops=new Map([["gate-35","福大东门"],["w938330355","晋江楼"],["w938330356","图书馆"],["f60","行政南楼"],["w1386307884","福友阁"],["w981986715","风雨操场"]])
type Mark={x:number,z:number,n:string,id?:string,p?:number[][],aliases?:string}
const swingId="wangshu-swing"
const quick=[swingId,"w665613197",...stops.keys()]
function normalize(name:string){
  return name.trim().replace(/\s/g,"").replace(/不三不四湖|忘舒湖/g,"望舒湖").replace("晋降","晋江")
}
let places:Mark[]=[],unproject:(x:number,y:number)=>Mark
let landmarks:{id:string,x:number,z:number,p:number[][]}[]=[]
function distance(x:number,z:number,b:typeof landmarks[number]){
 let best=Math.hypot(x-b.x,z-b.z)
 b.p.forEach(([a,c],i)=>{
   const [u,v]=b.p[(i+1)%b.p.length],dx=u-a,dz=v-c
   const t=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz||1)))
   best=Math.min(best,Math.hypot(x-a-dx*t,z-c-dz*t))
 })
 return best
}
export function prepareMap(d: any, bs: any[]) {
  if (typeof document === "undefined" || !document.createElement || base)
    return;
  const c = document.createElement("canvas");
  c.width = c.height = 640;
  const g = c.getContext("2d")!;
  if (typeof g?.beginPath !== "function") return;
  base = c;landmarks=bs.filter(b=>stops.has(b.id));
  const points = d.land.flat(2),
    xs = points.map((v: number[]) => v[0]),
    zs = points.map((v: number[]) => v[1]);
  const x = Math.min(...xs),
    z = Math.min(...zs),
    w = Math.max(...xs) - x,
    h = Math.max(...zs) - z,
    k = 578 / Math.max(w, h);
  project = (a, b) => [
    320 + (a - x - w * 0.5) * k,
    320 + (b - z - h * 0.5) * k,
  ];
  places=bs.filter(b=>b.n&&Number.isFinite(b.x)&&Number.isFinite(b.z))
  unproject=(u,v)=>({x:(u-320)/k+x+w/2,z:(v-320)/k+z+h/2,n:"我的标点"})
  g.fillStyle = "#11383c";
  g.fillRect(0, 0, 640, 640);
  function poly(rings: number[][][], color: string) {
    g.beginPath();
    for (const r of rings) {
      r.forEach(([a, b], i) => {
        const [X, Y] = project(a, b);
        if (i === 0) g.moveTo(X, Y);
        else g.lineTo(X, Y);
      });
      g.closePath();
    }
    g.fillStyle = color;
    g.fill("evenodd");
  }
  for (const [key, c] of [
    ["land", "#83b58c"],
    ["water", "#287b98"],
    ["roads", "#fcf2cf"],["walk","#e2dac5"],
    ["plaza", "#dad8b4"],
  ])
    for (const rings of d[key]) poly(rings, c);
  for (const b of bs) if (b.p?.length > 2) poly([b.p], "#486964");
  g.font = "bold 27px sans-serif";
  g.fillStyle = "white";
  g.fillText("N ↑", 22, 42);
}
export function RoamMap() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [big, toggle] = useState(false);
  const [spawn,setSpawn]=useState(false)
  const [target,mark]=useState<Mark>(),[query,search]=useState(""),[guide,hint]=useState("")
  const term=normalize(query)
  const matches=term?places.filter(b=>normalize([b.n,stops.get(b.id||""),b.aliases].join(" ")).includes(term)):
    quick.map(id=>places.find(b=>b.id===id)).filter((b):b is Mark=>!!b)
  const swing=places.find(b=>b.id===swingId)
  function spawnHere(b:Mark){
    window.dispatchEvent(new CustomEvent("roam-spawn",{detail:{...b,exact:!b.id}}))
    setSpawn(false);mark(undefined);hint("");search("");toggle(false);update([])
  }
  function choose(b?:Mark){
    if(spawn&&b)return spawnHere(b)
    setSpawn(false);mark(b);hint("");search("");toggle(false);update([])}
  const [route,setRoute]=useState(false),[line,caption]=useState(""),[toast,stamp]=useState("")
  const visited=useRef(new Set<string>((localStorage.getItem("fzu:tour40")||"").split(",").filter(id=>stops.has(id))))
  const until=useRef(0)
  const [highlight,focusPeer]=useState("")
  const [friends,update]=useState<{name:string,tint:string,where:string}[]>([])
  const book=useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    function locate(e: Event) {
      const v = (e as CustomEvent<Position>).detail;
      if (!ctx || !base || !v) return;
      const [X, Y] = project(v.x, v.z);
      ctx.drawImage(base, 0, 0);
      if(target){
        const path=navigate(v.x,v.z,target.x,target.z)
        if(!path.length)hint("请回到主路或重新标点")
        else{
        const [tx,tz]=path[Math.min(14,path.length-1)]
        const [u,w]=project(...path[path.length-1] as [number,number])
        const a=v.yaw-Math.atan2(tx-v.x,tz-v.z)
        let d=0
        ctx.save();ctx.beginPath()
        path.forEach(([x,z],i)=>{
          const [px,py]=project(x,z)
          if(i===0)ctx.moveTo(px,py)
          else {ctx.lineTo(px,py);d+=Math.hypot(x-path[i-1][0],z-path[i-1][1])}
        })
        hint(d<8?"已到路边":["↑","↗","→","↘","↓","↙","←","↖"][(Math.round(a*4/Math.PI)+16)%8]+" "+Math.ceil(d)+" 米")
        ctx.strokeStyle="#123c46";ctx.lineWidth=big?9:17;ctx.stroke()
        ctx.strokeStyle="#ffde61";ctx.lineWidth=big?5:10;ctx.setLineDash([13,7]);ctx.stroke()
        ctx.setLineDash([]);ctx.beginPath();ctx.arc(u,w,big?11:24,0,Math.PI*2)
        ctx.fillStyle="#ffcb38";ctx.fill();ctx.strokeStyle="#123c46";ctx.stroke();ctx.restore()
        }
      }
      if(route){
        const seen=visited.current
        let nearest="",bearing="",remaining=Infinity
        for(const b of landmarks){
          const [px,py]=project(b.x,b.z),d=distance(v.x,v.z,b)
          const name=stops.get(b.id)!
          if(!seen.has(b.id)&&d<=30){
            seen.add(b.id);localStorage.setItem("fzu:tour40",[...seen].join(","))
            stamp("盖章成功 · "+name);until.current=performance.now()+2300
          }
          if(!seen.has(b.id)&&d<remaining){remaining=d;nearest=name
            const angle=v.yaw-Math.atan2(b.x-v.x,b.z-v.z)
            bearing=["↑","↗","→","↘","↓","↙","←","↖"][((Math.round(angle*4/Math.PI)%8)+8)%8]}
          ctx.beginPath();ctx.arc(px,py,big?12:20,0,Math.PI*2)
          ctx.fillStyle=seen.has(b.id)?"#096547":"#ffb81c";ctx.fill()
          ctx.lineWidth=4;ctx.strokeStyle="white";ctx.stroke()
          if(big){
            ctx.font="bold 23px sans-serif";ctx.textAlign="center"
            ctx.strokeStyle="#103638";ctx.lineWidth=6
            const lx=px+(name==="行政南楼"?-32:name==="福友阁"?30:0)
            const ly=py+(name==="福友阁"||name==="福大东门"?40:-23)
            ctx.strokeText(name,lx,ly);ctx.fillStyle="white";ctx.fillText(name,lx,ly)
          }
        }
        if(performance.now()>until.current)stamp("")
        caption(nearest?seen.size+"/6 · "+bearing+" "+nearest+" "+Math.ceil(remaining)+"m":"集齐六章 · 已解锁青叶车贴")
      }
      {
        const rows=companions(v.x,v.z).map(q=>{
          const [px,py]=project(q.x,q.z)
          const tint=q.tint??"#b71127"
          const angle=v.yaw-Math.atan2(q.x-v.x,q.z-v.z)
          const dir=["↑","↗","→","↘","↓","↙","←","↖"][((Math.round(angle*4/Math.PI)%8)+8)%8]
          ctx.beginPath();ctx.arc(px,py,big?10:15,0,Math.PI*2)
          ctx.fillStyle=tint;ctx.strokeStyle="#ffffff";ctx.lineWidth=4;ctx.fill();ctx.stroke()
          if(big&&q.name===highlight){
            ctx.beginPath();ctx.arc(px,py,25,0,Math.PI*2);ctx.lineWidth=7;ctx.strokeStyle="#003e45";ctx.stroke()
            ctx.lineWidth=4;ctx.strokeStyle="#ffe257";ctx.stroke()
          }
          return {name:q.name,tint,where:q.distance<3?"就在身边":dir+" "+q.distance+" 米"}
        })
        if(big)update(old=>JSON.stringify(old)===JSON.stringify(rows)?old:rows)
      }
      if(big&&swing){
        const [sx,sy]=project(swing.x,swing.z)
        ctx.save()
        ctx.fillStyle="#073a36";ctx.strokeStyle="#ffdf85";ctx.lineWidth=4
        ctx.beginPath();ctx.arc(sx,sy,12,0,Math.PI*2);ctx.fill();ctx.stroke()
        ctx.fillRect(sx+16,sy-20,82,39);ctx.fillStyle="#ffe49c";ctx.font="bold 26px sans-serif";ctx.textAlign="left"
        ctx.fillText("秋千",sx+28,sy+9);ctx.restore()
      }
      ctx.save();
      ctx.translate(X, Y);
      ctx.rotate(-v.yaw);if(big)ctx.scale(.63,.63);
      ctx.beginPath();
      ctx.moveTo(0, 36);
      ctx.lineTo(-23, -23);
      ctx.lineTo(0, -13);
      ctx.lineTo(23, -23);
      ctx.closePath();
      ctx.lineWidth = 9;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      ctx.fillStyle = "#ff5127";
      ctx.fill();
      ctx.restore();
    }
    window.addEventListener("fzu-presence", locate);
    return () => window.removeEventListener("fzu-presence", locate);
  }, [route,big,target,highlight]);
  return (<>
    {big&&<><div className="atlasShade" onClick={()=>{setSpawn(false);toggle(false)}}/>
      <section className="atlasSearch" onKeyDown={e=>{e.stopPropagation();if(e.key==="Escape"){setSpawn(false);toggle(false)}if(e.key==="Enter"&&!e.nativeEvent.isComposing&&e.target instanceof HTMLInputElement&&term&&matches.length){e.preventDefault();choose(matches[0])}}}>
      <button onClick={()=>{setSpawn(false);toggle(false)}}>返回漫游 ×</button>
      <strong>{spawn?"选择出生地":"全校地图"}</strong>
      {swing&&!term&&<button className="quickSwing" onClick={()=>spawnHere(swing)}>{spawn?"在秋千旁出生":"直接到秋千"}</button>}
      <button style={{background:spawn?"#986122":"#08766a"}} aria-pressed={spawn} onClick={()=>setSpawn(!spawn)}>{spawn?"改为导航":"选择出生点"}</button>
      <small>{spawn?"点地图或地点，出生在安全位置":"点图标记 · 沿路引导至附近"}</small>
      <input type="search" placeholder={spawn?"搜出生地，如秋千":"搜索建筑或地点"} value={query} onChange={e=>search(e.target.value)}/>
      {target&&<button onClick={()=>choose()}>清除标点</button>}
      {matches.length===0&&<span>没有匹配的地点</span>}
      {matches.map(b=><button key={b.id} onClick={()=>choose(b)}>{stops.get(b.id||"")||b.n}</button>)}
      </section></>}
    {target&&!big&&<button className="atlasGuide" onClick={()=>toggle(true)}>{stops.get(target.id||"")||target.n} · {guide} <small>沿路</small></button>}
    <button
      className={"roamMap" + (big ? " enlarged" : "")}
      aria-label="全景小地图"
      aria-expanded={big}
      onClick={e=>{
        if(big&&ref.current&&e.target===ref.current&&e.detail){
          const r=bounds(ref.current),q=finger(e)
          const u=640*(q.x-r.left)/r.width,v=640*(q.y-r.top)/r.height
          if(swing){
            const [sx,sy]=project(swing.x,swing.z)
            if(Math.hypot(u-sx,v-sy)<22||(u>=sx+12&&u<=sx+102&&Math.abs(v-sy)<=23))return choose(swing)
          }
          choose(unproject(u,v))
        }else{update([]);setSpawn(false);search("");toggle(!big)}
      }}
    >
      <canvas ref={ref} width={640} height={640} />
      {big&&friends.length>0&&<span className="partyList"><small>全校同伴 · {friends.length} 人 · 点名字定位</small>
        {friends.map(f=><span key={f.name} data-selected={highlight===f.name} onClick={e=>{e.stopPropagation();focusPeer(highlight===f.name?"":f.name)}}><i style={{background:f.tint}}/><b>{f.name}</b>{f.where}</span>)}
      </span>}
    </button>
    <button className="tourToggle" aria-pressed={route} onClick={()=>setRoute(!route)}>{route?"结束集章":"校园集章"}</button>
    {route&&<button className="tourStatus" onClick={()=>book.current?.showModal()}>{toast||line}<small>{visited.current.size<6?"靠近 30 米盖章 · 点此翻阅故事册":"点此翻阅六站故事册"}</small></button>}
    <dialog className="stampBook" ref={book} aria-label="旗山故事册">
      <button aria-label="收起故事册" onClick={()=>book.current?.close()}>×</button>
      <small>福州大学 · 旗山校区</small>
      <h2>旗山故事册　{visited.current.size}/6</h2>
      <p>到过的地方，点开就能读故事，也可以写下你的回忆。</p>
      <div>{[...stops].map(([id,name],i)=><div key={id} className={visited.current.has(id)?"inked":""}>
        <b>{visited.current.has(id)?"已盖章":"0"+(i+1)}</b>
        {visited.current.has(id)?<Stories id={id} name={name} tour/>:<span>{name}</span>}
      </div>)}</div>
      <p>集齐六章，解锁福大跑酷青叶车贴。集章进度和私人回忆仅在本机保存，署名发布的故事对所有人可见。</p>
    </dialog>
    </>);
}
