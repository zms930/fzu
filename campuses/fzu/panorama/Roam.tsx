import {Visits} from "./Visits"
import {photoTitle} from "./photoViews"
import {Studio} from "./Studio"
import {savedRoom,roomInvite,clearInvite} from "./RoomLink"
import {jets} from "./Jetpack"
import {request} from "./Club"
import {avatarNames,outfit,tops} from "./Wardrobe"
import {actions,type Action} from "./signals"
import {finger} from "./wide"
import {invitation} from "./Duel"
import {Live,partyInvitation} from "./Live";
import {RoamMap} from "./RoamMap"
import React, { useState, useEffect, useRef } from "react";
import { Ride } from "./Ride";
import { Eye, EyeOff, Maximize, Bike, Footprints, MessageSquareText, X } from "lucide-react";
import { campusVoices,readStories,type PublicStory } from "./Stories";
import "./roam.css";
type Entry = {
  id: string;
  name: string;
  text: string;
  author: string; character?:boolean;
  serial: number;
};
type Place = { id: string; n: string };
function load(scope: string) {
  try {
    return localStorage.getItem("fzu:air:" + scope) !== "off";
  } catch {
    return true;
  }
}
export function Roam({
  places,
  place,
  active,
  start,
  end,
  stick,
  color,
}: {
  places: Place[];
  place?: Place;
  active: boolean;
  start: (visit?:boolean) => void;
  end: () => void;
  stick: (u: number, v: number) => void;
  color: (c: string) => void;
}) {
  const [nearBench,near]=useState(false),[seated,seat]=useState(false),[full,notice]=useState(false)
  useEffect(()=>{
    const warn=()=>notice(true)
    window.addEventListener("bench-full",warn)
    return ()=>window.removeEventListener("bench-full",warn)
  },[])
  const [ride,setRide]=useState(false);
  useEffect(()=>{
    const receive=()=>{if(roomInvite()&&!active)setRide(true)}
    window.addEventListener("hashchange",receive)
    return ()=>window.removeEventListener("hashchange",receive)
  },[active])
  useEffect(()=>{
    if(!roomInvite()&&(!savedRoom() || (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming)?.type!=="reload"))return
    // Wait until the parent has installed the campus Three.js scene.
    const id=requestAnimationFrame(()=>setRide(true))
    return ()=>cancelAnimationFrame(id)
  },[])
  const [swimming,setSwimming]=useState(false)
  const [roof,onRoof]=useState(false),[ascending,rise]=useState(false),[height,altitude]=useState(0),[blocked,warn]=useState(false),[landing,land]=useState(false)
  const [jet,selectJet]=useState(0)
  const equipped=useRef(0)
  function paintJet(color:number,preview=false){
    selectJet(color)
    window.dispatchEvent(new CustomEvent("jet-color",{detail:{color,preview}}))
  }
  const [photo,nearPhoto]=useState("")
  const [viewer,viewPhoto]=useState("")
  useEffect(()=>{
    if(!active){viewPhoto("");return}
    const open=(e:Event)=>viewPhoto((e as CustomEvent<string>).detail)
    window.addEventListener("campus-photo",open)
    return ()=>window.removeEventListener("campus-photo",open)
  },[active])
  const [door,showDoor]=useState(""),[inside,setInside]=useState("")
  const [riding,setRiding]=useState(false)
  useEffect(()=>{
    const sync=(e:Event)=>{
      const v=(e as CustomEvent).detail
      nearPhoto(v?.photo||"");showDoor(v?.door||"");setInside(v?.indoor||"")
      holdEdge(!!v?.hoverHold);onRoof(!!v?.roof);rise(!!v?.ascending);altitude(Math.ceil(v?.air||0));warn(!!v?.blocked);land(!!v?.descending)
      setSwimming(!!v?.swim);setRiding(!!v?.ride);near(!!v&&Math.hypot(v.x-438,v.z-1595)<=22);seat(!!v?.sit)
    }
    window.addEventListener("fzu-presence",sync)
    return ()=>window.removeEventListener("fzu-presence",sync)
  },[])
  const scope = place ? "place" : "school";
  const [enabled, set] = useState(() => ({
    place: load("place"),
    school: load("school"),
  }));
  const [playing, show] = useState<Entry[]>([]),
    [version, refresh] = useState(0);
  const [tint,paint]=useState("#b71127")
  const [items,wear]=useState(()=>outfit(null)),[changing,stage]=useState(false),[account,owner]=useState<string|null>(null)
  const [saved,record]=useState<number[]>(()=>outfit(null)),[error,fail]=useState(""),[busy,wait]=useState(false)
  const override=useRef("")
  function preview(items:number[],tint=overlay(items)){
    wear(items);paint(tint)
    window.dispatchEvent(new CustomEvent("roam-style",{detail:{items,tint}}))
  }
  function overlay(items:number[]){return override.current||tops[items[1]]}
  useEffect(()=>{
    if(!active)return
    let live=true
    stage(false);fail("");owner(null);override.current=""
    const guest=()=>{try{return outfit(JSON.parse(localStorage.getItem("fzu:fox")||"null"))}catch{return outfit(null)}}
    function apply(user?:{name:string,outfit:number[]}){
      if(!live)return
      const look=user?outfit(user.outfit):guest()
      let color=0
      try{color=Number(localStorage.getItem("fzu:jet:"+(user?.name||"")))}catch{}
      equipped.current=jets[color]?color:0;paintJet(equipped.current)
      owner(user?.name||"");record(look);preview(look)
    }
    request("state").then(s=>apply(s.user)).catch(()=>apply())
    return ()=>{live=false}
  },[active])
  useEffect(()=>{
    if(active)window.dispatchEvent(new CustomEvent("roam-studio",{detail:changing}))
  },[active,changing])
  async function save(){
    wait(true)
    try{
      if(account)await request("outfit",{outfit:items})
      else localStorage.setItem("fzu:fox",JSON.stringify(items))
      localStorage.setItem("fzu:jet:"+(account||""),String(jet));equipped.current=jet
      record(items);stage(false);fail("")
    }catch(e){fail(e instanceof Error?e.message:"暂时无法保存")}
    finally{wait(false)}
  }
  const pad=useRef<HTMLDivElement>(null)
  const origin=useRef<{id:number,x:number,y:number}|null>(null)
  function toggle(on: boolean) {
    set((v) => ({ ...v, [scope]: on }));
    try {
      localStorage.setItem("fzu:air:" + scope, on ? "on" : "off");
    } catch {}
  }
  useEffect(() => {
    function update() {
      refresh((a) => a + 1);
    }
    function enable() {
      toggle(true);
      update();
    }
    window.addEventListener("story-change", update);
    window.addEventListener("story-play", enable);
    return () => {
      window.removeEventListener("story-change", update);
      window.removeEventListener("story-play", enable);
    };
  }, [scope]);
  const [published,feed]=useState<PublicStory[]>([])
  const [loadedScope,loaded]=useState<string|null>(null)
  useEffect(()=>{
    if(!enabled[scope]||active||ride)return
    let live=true,loading=false
    const update=async()=>{
      if(document.hidden||loading)return
      loading=true
      try{
        const {items}=await readStories(place?.id)
        if(live)feed(old=>old.length===items.length&&old.every((x,i)=>x.id===items[i].id)?old:items)
      }catch{if(live)feed([])}finally{loading=false;if(live)loaded(place?.id??"school")}
    }
    void update()
    const timer=window.setInterval(update,30000)
    document.addEventListener("visibilitychange",update)
    return ()=>{live=false;clearInterval(timer);document.removeEventListener("visibilitychange",update)}
  },[scope,place?.id,active,ride,enabled[scope],version])
  useEffect(() => {
    show([]);
    if (!enabled[scope] || active || ride || loadedScope!==(place?.id??"school")) return;
    const all: Entry[] = [],voices:Entry[]=[]
    const list=place?[place]:[...places,{id:"library-stairs",n:"图书馆日晷侧台阶"},{id:"library-entry",n:"图书馆博学厅入口"},{id:"library-clock",n:"图书馆钟塔"}]
    for(const {id,n} of list){
      const name=n.split("（")[0]
      for(const s of published)if(s.place===id)all.push({...s,id,name,serial:0})
      for(const s of campusVoices(id))voices.push({...s,id,name,serial:0})
    }
    if(!all.length)all.push(...voices)
    let seq = 0,
      pool: Entry[] = [],
      previous: Entry | undefined;
    function draw() {
      if (!pool.length) pool = all.slice();
      let i = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && pool[i] === previous) i = (i + 1) % pool.length;
      previous = pool.splice(i, 1)[0];
      return { ...previous, serial: seq++ };
    }
    if (!all.length) return;
    show([draw()]);
    const timer = setInterval(
      () => {
        if (document.hidden || document.querySelector("dialog[open]")) return;
        const next = draw();
        show((prev) => [...prev.slice(-1), next]);
      },
      all.length === 1 ? 12000 : 5600,
    );
    return () => clearInterval(timer);
  }, [scope, place?.id, active, ride, enabled[scope], version, published, loadedScope]);
  useEffect(() => {
    if (!active) return;
    const exit = (e: KeyboardEvent) => {
      if(e.key!=="Escape"||e.repeat||document.querySelector("dialog[open]"))return
      if(document.body.classList.contains("inHall"))window.dispatchEvent(new Event("roam-interior"))
      else end()
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [active, end]);
  const gaze=useRef<{id:number,x:number,y:number}|null>(null)
  const [railHint,hintRail]=useState(false)
  useEffect(()=>{
    if(!active)return
    let timer=0
    const warn=()=>{
      hintRail(true);clearTimeout(timer)
      timer=window.setTimeout(()=>hintRail(false),2200)
    }
    window.addEventListener("roam-rail-blocked",warn)
    return ()=>{window.removeEventListener("roam-rail-blocked",warn);clearTimeout(timer);hintRail(false)}
  },[active])
  const [clean,clearScreen]=useState(false),[isFull,setFull]=useState(false)
  const [edgeHeld,holdEdge]=useState(false)
  const owned=useRef(false),inRoam=useRef(false)
  const locked=useRef(false)
  useEffect(()=>{
    if(active||ride)return
    const visit=()=>{start(true);void expand()}
    window.addEventListener("atlas-visit",visit)
    return ()=>window.removeEventListener("atlas-visit",visit)
  },[active,ride,start])
  async function expand(){
    if(document.fullscreenEnabled&&!document.fullscreenElement){
      try{
        await document.documentElement.requestFullscreen({navigationUI:"hide"})
        if(!inRoam.current){await document.exitFullscreen();return}
        owned.current=true
      }catch{/* Some installed browsers allow orientation lock without fullscreen. */}
    }
    const orientation=screen.orientation as ScreenOrientation & {lock?:(s:string)=>Promise<void>}
    if(!navigator.maxTouchPoints||!orientation?.lock)return
    try{
      await orientation.lock("landscape")
      if(inRoam.current)locked.current=true
      else orientation.unlock()
    }catch{/* Keep the rotated controls and offer keyboard-free replies. */}
  }
  useEffect(()=>{
    document.body.classList.toggle("scenery",active&&clean)
    return ()=>document.body.classList.remove("scenery")
  },[active,clean])
  const axis=useRef("")
  const gesture=useRef({timer:0,mode:"",pick:"" as Action|""})
  const [wheel,select]=useState<Action|""|null>(null)
  const [emote,showAction]=useState<Action|"">("")
  const expiry=useRef(0)
  useEffect(()=>()=>clearTimeout(expiry.current),[])
  function finishLook(e:React.PointerEvent){
    if(gaze.current?.id!==e.pointerId)return
    const g=gesture.current
    const key=g.mode==="tap"?"wave":g.pick
    if(key){
      window.dispatchEvent(new CustomEvent("roam-express",{detail:key}))
      showAction(key);clearTimeout(expiry.current)
      expiry.current=window.setTimeout(()=>showAction(""),2100)
    }
    stopLook()
  }
  function stopLook(){
    clearTimeout(gesture.current.timer);select(null)
    gaze.current=null
    window.dispatchEvent(new CustomEvent("roam-look",{detail:null}))
  }
  React.useLayoutEffect(()=>{
    if(!active)return
    const reset=()=>{release();stopLook();showAction("")}
    function layout(){
      reset()
      const touch=navigator.maxTouchPoints>0||matchMedia("(pointer:coarse)").matches
      const split=touch
      document.body.classList.toggle("splitPlay",split)
      document.body.classList.toggle("sideways",split&&innerHeight>innerWidth)
      window.dispatchEvent(new Event("wide-change"))
    }
    inRoam.current=true
    const syncFull=()=>{
      setFull(!!document.fullscreenElement)
      if(!document.fullscreenElement)owned.current=false
      layout()
    }
    syncFull()
    document.addEventListener("fullscreenchange",syncFull)
    window.addEventListener("resize",layout)
    window.addEventListener("blur",reset)
    return ()=>{
      reset()
      window.removeEventListener("resize",layout)
      window.removeEventListener("blur",reset)
      inRoam.current=false;clearScreen(false)
      document.removeEventListener("fullscreenchange",syncFull)
      if(locked.current){try{screen.orientation?.unlock()}catch{};locked.current=false}
      if(owned.current&&document.fullscreenElement){
        void document.exitFullscreen().catch(()=>{})
      }
      owned.current=false
      document.body.classList.remove("sideways","splitPlay")
      window.dispatchEvent(new Event("wide-change"))
    }
  },[active])
  function move(e:React.PointerEvent<HTMLDivElement>){
    const a=origin.current
    if(!a||a.id!==e.pointerId)return
    const pos=finger(e),x=pos.x-a.x,y=pos.y-a.y
    const radius=Math.max(48,Math.hypot(x,y))
    if(riding){
      const steer=Math.sign(x)*Math.pow(Math.min(1,Math.max(0,Math.abs(x)-7)/66),1.35)
      stick(steer,Math.max(-1,Math.min(.45,-.74+y/78)))
    }else stick(x/radius,y/radius)
    e.currentTarget.style.setProperty("--dragX",Math.max(-48,Math.min(48,x))+"px")
    e.currentTarget.style.setProperty("--dragY",Math.max(-48,Math.min(48,y))+"px")
  }
  function endPointer(e:React.PointerEvent<HTMLDivElement>){
    if(e.pointerId===origin.current?.id)release()
  }
  function release(){
    origin.current=null;stick(0,0);pad.current?.removeAttribute("data-held")
  }
  useEffect(()=>{
    if(!active)return
    release()
    window.addEventListener("blur",release)
    document.addEventListener("visibilitychange",release)
    return ()=>{window.removeEventListener("blur",release);document.removeEventListener("visibilitychange",release);release()}
  },[active,riding])
  return (
    <>
      {!active && (
        <div className="roamBtns">
          <button
            aria-pressed={enabled[scope]}
            onClick={() => toggle(!enabled[scope])}
          >
            <MessageSquareText size={15} />
            {place?"地点故事":"校园故事"} · {enabled[scope]?"开":"关"}
          </button>
          <button title="登录后自动同游，其他玩家可见昵称和游戏内位置" onClick={()=>{start();void expand()}}>
            <Footprints size={16} />
            {partyInvitation()?"加入私人同游":"逛校园"}
          </button>
          <button className="rideEntry" onClick={()=>setRide(true)}><Bike size={16}/>{invitation().length?"同学约战":"福大跑酷"}</button>
        </div>
      )}
      {ride && <Ride close={()=>{clearInvite();setRide(false)}}/>}
      {!active && enabled[scope] && (
        <div className={"airFlow " + (place ? "local" : "")}>
          {playing.map((item, k) => (
            <div
              className="airMsg"
              style={{ top: (item.serial % 2) * 42 }}
              key={item.serial + item.id + item.text}
            >
              <b>
                {item.name} · {item.author}{item.character&&<em>（校园角色）</em>}：
              </b>
              {Array.from(item.text).slice(0, 42).join("")}
              {Array.from(item.text).length > 42 ? "…" : ""}
            </div>
          ))}
          {!playing.length && place && loadedScope===place.id && (
            <span className="noStory">这里还没有故事</span>
          )}
        </div>
      )}
      {active && (
        <>
          <Live on={!!account} landscape={expand}/>{!inside&&<RoamMap/>}
          {viewer&&<Visits key={viewer} id={viewer} name={photoTitle(viewer)} onExit={()=>viewPhoto("")}/>}
          {(door||photo)&&!clean&&!changing&&<button className="doorAction" onClick={()=>window.dispatchEvent(new Event("roam-interior"))}>
            {photo?<><span>{photoTitle(photo)}　›</span><small>360° 实拍 · 拖动环顾</small></>:<>
            <span>{inside?"↩ 返回校园":"走进 "+door+"  ›"}</span>
            <small>{inside?(door===inside?door:door+" · "+inside)+" · ":""}室内示意 · 待实景核实</small></>}
          </button>}
          {!swimming&&!roof&&!height&&nearBench&&!riding&&<button className="benchAction" aria-pressed={seated} onClick={()=>{notice(false);window.dispatchEvent(new Event("bench"))}}>{seated?"离开秋千":full?"座位已满 · 重试":"坐上秋千"}</button>}
          <button hidden={!!inside||seated||swimming||!!height||roof} className="mountBike" aria-live="polite" onClick={()=>window.dispatchEvent(new Event("fzu-toggle-ride"))}>
            {riding?<Footprints size={18}/>:<Bike size={18}/>}{riding?"下车步行":railHint?"离栏杆远点":"骑电动车"}
          </button>
          <div className="walkTools" hidden={seated||!!inside}>
            {!riding&&!swimming&&<button className="jetAction" aria-label={height?"降落":"飞行背包"} disabled={landing||ascending} onClick={()=>window.dispatchEvent(new Event("jet-toggle"))}>{height?(landing?"降落中":ascending?"升空中":"降落")+" · "+height+" m":"飞行背包"}</button>}
            {!height&&!riding&&!swimming&&<>
            <button onPointerDown={e=>{e.preventDefault();window.dispatchEvent(new Event("roam-jump"))}} onClick={e=>{if(!e.detail)window.dispatchEvent(new Event("roam-jump"))}}>跳跃</button>
            </>}
          </div>
          <div className="walkbar">
            <button className="closetOpen" hidden={!!inside} disabled={account===null||busy} onClick={()=>{
              if(changing){preview(saved,tops[saved[1]]);paintJet(equipped.current)}
              override.current="";stage(!changing);fail("")
            }}>{avatarNames[items[4]]} · 换装</button>
            {["#b71127", "#06756b", "#ffb327"].map((c, i) => (
              <button
                key={c}
                title={["红色外套", "青色外套", "黄色外套"][i]}
                aria-pressed={tint === c}
                style={{ background: c }}
                onClick={() => {
                  override.current=c;paint(c);
                  color(c);
                }}
              />
            ))}
            <button onClick={end}>
              <X size={15} />
              退出漫游
            </button>
          </div>
          {changing&&<section className="roamCloset">
            <Studio outfit={items} wear={v=>{override.current="";preview(v)}} busy={busy} jet={jet} paintJet={v=>paintJet(v,true)}/>
            {error&&<small role="alert">{error}</small>}
            <footer><button disabled={busy} onClick={()=>{preview(saved);paintJet(equipped.current);stage(false)}}>取消</button>
            <button disabled={busy} onClick={save}>{busy?"保存中…":account?"保存到账号":"保存到此设备"}</button></footer>
          </section>}
          <div className="viewSwitch">
            {!clean&&!isFull&&document.fullscreenEnabled&&<button aria-label="全屏" title="全屏" onClick={expand}><Maximize size={18}/></button>}
            <button aria-label={clean?"恢复界面":"清屏"} title={clean?"恢复界面":"清屏看景"} aria-pressed={clean} onClick={()=>clearScreen(!clean)}>{clean?<Eye size={19}/>:<EyeOff size={19}/>}</button>
          </div>
          <div className="lookZone" aria-label="拖动观察四周" onContextMenu={e=>e.preventDefault()}
            onPointerDown={e=>{
              if(gaze.current||e.button!==0)return
              e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId)
              gaze.current={id:e.pointerId,...finger(e)}
              const g=gesture.current
              axis.current="";g.mode=height||clean?"view":"tap";g.pick=""
              if(g.mode==="tap")g.timer=window.setTimeout(()=>{g.mode="wheel";select("")},380)
              window.dispatchEvent(new CustomEvent("roam-look",{detail:{x:0,y:0}}))
            }}
            onPointerMove={e=>{
              const a=gaze.current
              if(!a||a.id!==e.pointerId)return
              const pos=finger(e),g=gesture.current
              const dx=pos.x-a.x,dy=pos.y-a.y,d=Math.hypot(dx,dy)
              if(g.mode==="wheel"){
                g.pick=d<22?"":Math.abs(dx)>Math.abs(dy)?dx<0?"cheer":"wave":dy<0?"heart":"join"
                select(g.pick);return
              }
              if((g.mode==="tap"||g.mode==="view")&&d<7)return
              if(height&&!axis.current)axis.current=Math.abs(dx)>Math.abs(dy)?"turn":"climb"
              clearTimeout(g.timer);g.mode="pan"
              window.dispatchEvent(new CustomEvent("roam-look",{detail:{x:axis.current==="climb"?0:dx,y:axis.current==="turn"?0:dy}}))
              gaze.current={id:e.pointerId,...pos}
            }}
            onPointerUp={finishLook} onLostPointerCapture={e=>{if(gaze.current?.id===e.pointerId)stopLook()}}/>
          {ascending&&!clean&&<div className="flightCall" data-color={jet} role="status">
            <span>福大人能飞！</span>
            {["left","right"].map(side=><svg key={side} aria-hidden="true" viewBox="0 0 40 42" className={side}>
              <path fill="#fffdf0" stroke="#fffdf0" strokeWidth="3" strokeLinejoin="round" d="M38 18Q19 17 3 7Q3 17 14 21L9 21Q10 28 23 30L18 31Q24 39 38 33Z"/>
              <path fill="#ffb42f" d="M38 19Q20 18 5 10Q10 20 33 24L13 23Q17 29 34 29L23 32Q30 36 38 32Z"/>
              <path fill="#ffe17d" d="M38 19Q20 18 5 10Q11 17 38 23Z"/>
              <path fill="#ffda60" stroke="white" strokeWidth="1.3" d="M24 1Q25 7 31 8Q25 9 24 15Q23 9 17 8Q23 7 24 1Z"/>
            </svg>)}
          </div>}
          {wheel!==null?<div className="expressionWheel">
            <b>{wheel?actions[wheel]:"回中取消"}</b>
            {Object.entries(actions).map(([key,name])=><span key={key} className={key} data-pick={wheel===key}>{name}</span>)}
          </div>:emote?<div className="expressionNote">{actions[emote]}</div>:null}
          <div ref={pad} className="driveZone" aria-label={riding?"按住骑车，左右拖动转弯":"下半屏拖动行走"}
            onPointerDown={e=>{
              if(e.button!==0||origin.current)return
              e.preventDefault()
              const el=e.currentTarget
              el.setPointerCapture(e.pointerId)
              const pos=finger(e);origin.current={id:e.pointerId,...pos}
              el.style.setProperty("--touchX",pos.x+"px")
              el.style.setProperty("--touchY",pos.y+"px")
              el.dataset.held="1";move(e)
            }}
            onContextMenu={e=>e.preventDefault()}
            onPointerMove={move}
            onPointerUp={endPointer}
            onPointerCancel={endPointer} onLostPointerCapture={endPointer}><i/></div>
          <div className="walkHint"><span className="dualHint">{inside?"走到出口或点返回校园":height?(blocked?"前方受阻 · 可手动升高或退回":edgeHeld?"已悬停 · 松开摇杆再移动":"右手上下升降 · 左右环绕"):roof?"屋边可停留 · 继续推住半秒悬停":seated?"拖动环绕 · 360°":swimming?"游泳中 · 左手划水 · 靠岸后步行":riding?"左手按住骑行 · 左右转弯 · 右手看景":"左手移动 · 右手看景 · 轻点挥手 · 长按选动作"}</span><span className="singleHint">{inside?"走到出口或点返回校园":height?(blocked?"前方受阻 · 可手动升高或退回":edgeHeld?"已悬停 · 松开方向键再移动":"E 上升 · Q 下降 · 拖动环绕"):roof?"屋边可停留 · 继续推住半秒悬停":seated?"拖动环绕 · 360°":swimming?"游泳中 · 靠岸后步行":riding?"下半屏按住骑行 · 左右转弯 · 松手刹车":"下半屏拖动行走 · 上半屏滑动看景"}</span></div>
        </>
      )}
    </>
  );
}
