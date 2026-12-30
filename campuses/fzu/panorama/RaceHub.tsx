import React,{useState,useRef,useEffect} from "react"
import {Users, Flag, Infinity as Endless, Check, Crown, ArrowUpRight, Medal, ChevronRight, Timer, Trophy} from "lucide-react"
import {courses,type Course} from "./sprint.mjs"
import {request,type Standings} from "./Club"

export function formatTime(ms:number){
 return Math.floor(ms/60000)+":"+String(Math.floor(ms/1000)%60).padStart(2,"0")+"."+String(ms%1000).padStart(3,"0")
}

// Small, hand-drawn course emblems. The scene behind them is the live 3D camera.
function Landscape({id}:{id:string}){
 const lake=id==="lake",lib=id==="library"
 return <svg className="runLandscape" aria-hidden="true" viewBox="0 0 120 52" preserveAspectRatio="xMidYMax slice">
   <rect width="120" height="52" fill={lake?"#fd9a75":lib?"#879ae8":"#69cfd2"}/>
   <circle cx={lake?82:32} cy="23" r="15" fill="#fff6c7"/>
   <path fill="white" opacity=".58" d="M0 21h38l-6-3H22l-4-4H7l-4 4H0zm80-10h40V8h-18L96 5h-6z"/>
   <path fill={lake?"#b06369":lib?"#5057a1":"#257e88"} d="M0 36V25L14 18 28 24 46 17 61 32 76 27 96 13 120 26V47H0"/>
   <path fill={lake?"#5b445e":lib?"#2e416d":"#125266"} d="M0 52V26l4 1 4-6 5 5 5-3 7 5 4-1 5 6h49l7-6 7 2 5-7 5 2 4-5 9 4v29Z"/>
   {lake?<g fill="#583242">
    <path fill="#faca86" d="M0 37h120v15H0z"/><path d="M0 36h95l-9 3h-86zm54-3V12h2v21zm-15 0h32v3H39zm4-11h24v12H43z"/>
    <path fill="#faeabc" d="M46 24h4v9h-4zm7 0h4v9h-4zm7 0h4v9h-4z"/>
    {[0,1,2].map(i=><path key={i} transform={'translate(55 '+(11+i*6)+') scale('+(1+i*.25)+' 1)'} d="M-14 0Q-5 1 0-5Q5 1 14 0L11 4H-11Z"/>)}
    <path fill="#d67765" d="M25 40h55l-14 2H35zm14 4h29l-8 2H42zm60-2h21v5H91Z"/>
    <path fill="#583242" d="M0 38l28 5H0zm120-2-19 5h19zM55 3l1 7h-2z"/>
   </g>:lib?<g>
    <path fill="#dedff8" d="M25 21h18v-6h14v-5h7v5h13v6h18v18H25z"/>
    <path fill="#39416c" d="M31 24h58v12H31zM46 18h28v3H46z"/>
    {Array.from({length:10},(_,i)=><rect key={i} x={33+i*5.8} y="22" width="1.8" height="15" fill="#fff1b6"/>)}
    <path fill="#d3c7ef" d="M21 37h78l4 4H17Z"/><path fill="#777fb4" d="M48 41h24l15 11H33z"/>
   </g>:<g>
    <path fill="#7ca689" d="M10 35h100l10 17H0z"/><path fill="#e1d9bb" d="M44 36h32l18 16H26Z"/>
    <path fill="#293e49" d="M17 31h86v7H17zM36 26l6-7 31 2 9 7-1 10H37z"/>
    <text fill="#ffe393" fontSize="9" fontWeight="900" textAnchor="middle" x="59" y="33">福州大学</text>
    <path fill="#e1be82" d="M17 25h11v11H17zm75 0h11v11H92z"/>
   </g>}
 </svg>
}
export function objective(id:string){
 if(id==="lake")return {name:"湖畔飞羽",goal:6,short:"空中徽章",goalText:"单局在空中收集 6 枚徽章"}
 if(id==="library")return {name:"书香千米",goal:1000,short:"无碰撞",goalText:"前 1,000 米零碰撞"}
 return {name:"东门新星",goal:3,short:"精准连击",goalText:"单局精准过栏 3 连击"}
}
export function RouteMedal({id}:{id:string}){
 return <svg width="22" height="24" viewBox="0 0 30 32" aria-hidden="true">
   <path fill="#e17b43" d="M7 19h16l2 13-10-4-10 4z"/>
   <circle cx="15" cy="13" r="12" fill={id==="lake"?"#178291":id==="library"?"#7262bc":"#c3782e"} stroke="#ffe395" strokeWidth="2"/>
   <path fill="#fff0b1" d={id==="east"?"m15 4 2.5 5.5 6.5 1-5 4 1 6-5-3-5 3 1-6-5-4 6.5-1z":id==="lake"?"M6 21 20 6l4-1-2 6-6 2h5l-4 3h-5l-4 6z":"M6 7q5-1 8 2v11q-3-3-8-2zm10 2q3-3 8-2v11q-5-1-8 2z"}/>
 </svg>
}
type Props={stamps:string[],course:Course,setCourse:(c:Course)=>void,openRoom:()=>void,act:(key:string)=>void,pending:boolean,rival:number[],best:number,pb:number,cancelDuel:()=>void}
export function RaceHub({course,setCourse,openRoom,pending,act,rival,best,pb,cancelDuel,stamps}:Props){
 const finger=useRef(0)
 return <div className="startingDock">
  <div className="routeHeading">
    <strong>{rival.length?"好友约战":"福大跑酷"}</strong>
    <span>{rival.length?"目标 "+formatTime(rival[9]):course.caption}</span>
    <button disabled={pending} className="openFriends" onClick={openRoom}><Users size={14}/>好友拉力赛</button>
  </div>
  <div className="routeChoices" role="group" aria-label="选择赛道"
    onTouchStart={e=>finger.current=e.touches[0].clientX}
    onTouchEnd={e=>{
       const dx=e.changedTouches[0].clientX-finger.current
       if(!pending&&!rival.length&&Math.abs(dx)>38)setCourse(courses[(courses.indexOf(course)+(dx>0?-1:1)+courses.length)%courses.length])
    }}>
   {courses.map(c=><button key={c.id} aria-pressed={c===course} aria-label={c.name} disabled={pending||!!rival.length} onClick={()=>setCourse(c)}>
     <Landscape id={c.id}/><b>{c.name}</b><small>{c.level}</small>{c===course&&<i><Check size={12} strokeWidth={4}/></i>}
   </button>)}
  </div>
  {!rival.length&&<div className="missionCard" data-earned={stamps.includes(course.id)}>
    <RouteMedal id={course.id}/><b>{objective(course.id).name}</b>
    <span>{stamps.includes(course.id)?"已收藏":objective(course.id).goalText}</span>
    <small>{stamps.length} / {courses.length}</small>
  </div>}
  <div className="runModes">
   <button className="endless" disabled={pending} onClick={()=>rival.length?cancelDuel():act("start")}>
    <Endless size={26}/><span>{rival.length?"退出约战":"积分赛"}<small>{best?best.toLocaleString()+" 分":"一条命 · 无限跑"}</small></span><ChevronRight size={16}/>
   </button>
   <button className="timed" disabled={pending} onClick={()=>act("sprint")}>
    <Flag size={22} fill="currentColor"/><span>{pending?"准备中…":rival.length?"应战":"拉力赛"}<small>{pb?formatTime(pb):"10 公里 · 竞速"}</small></span><ChevronRight size={16}/>
   </button>
  </div>
 </div>
}

function Cup(){
 return <svg viewBox="0 0 160 118" aria-hidden="true" className="raceCup">
  <defs>
   <linearGradient id="cupGold"><stop stopColor="#cf7821"/><stop offset=".23" stopColor="#fff6bb"/><stop offset=".54" stopColor="#f9c94a"/><stop offset="1" stopColor="#dc7920"/></linearGradient>
   <linearGradient id="cupFoot" x2="0" y2="1"><stop stopColor="#477b80"/><stop offset="1" stopColor="#102b45"/></linearGradient>
  </defs>
  {[1,-1].map(n=><g key={n} transform={'translate(80 0) scale('+n+' 1)'}>
   <path fill="none" stroke="#ffda78" strokeWidth="5" d="M27 27h20Q46 52 17 55"/>
   <path fill="none" stroke="#ffc359" strokeWidth="1.4" d="M26 98Q63 88 64 45"/>
   {[0,1,2,3,4].map(i=><path key={i} fill="#fddd8c" transform={'rotate('+(-i*12)+' 23 54)'} d="M34 95q0-7 10-13q-2 10-10 13m2 0q5-5 14-2q-7 5-14 2"/>)}
  </g>)}
  <path fill="url(#cupGold)" d="M47 17h66q-2 42-28 48v13l12 6v6H63v-6l12-6V65Q49 59 47 17Z"/>
  <path fill="#fff2c5" d="M45 14h70l-2 7H47zM54 25h4l6 24-6-7z"/>
  <path fill="#965011" d="M80 26l4 8 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/>
  <path fill="#fff5b5" d="M80 27l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z"/>
  <path fill="url(#cupFoot)" stroke="#f9ce74" d="M57 87h46l6 18H51Z"/>
  <path fill="#fdd276" d="M67 92h26v7H67z"/>
  <path fill="#fffbd2" d="M121 8l2 8 7 2-7 2-2 8-2-8-7-2 7-2zM31 40l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>
 </svg>
}
export function Leaderboard({initial,timed,user,login}:{initial:Course,timed:boolean,user:string|undefined,login:()=>void}){
 const [route,choose]=useState(initial),[race,toggle]=useState(timed),[data,set]=useState<Standings>()
 const [error,fail]=useState(""),[retry,refresh]=useState(0)
 useEffect(()=>{
   let active=true
   fail("");set(undefined)
   request("standings?course="+route.id).then(v=>{if(active)set(v)}).catch(e=>{if(active)fail(e.message)})
   return ()=>{active=false}
 },[route,retry])
 const ranked=data?.course===route.id?data:undefined
 const rows=race?ranked?.board:ranked?.scores
 const index=rows?.findIndex(r=>r.name===user)??-1
 const best=race?ranked?.user?.best:ranked?.user?.bestScore
 const format=(n:number)=>race?formatTime(n):n.toLocaleString()+" 分"
 const value=(r:{ms:number}|{score:number})=>"ms" in r?r.ms:r.score
 const previous=rows?.[index>=1?index-1:49]
 return <div className="standings">
   <div className="rankBanner"><small>FZU　/　RANKING</small><h2>校园排行榜</h2><span>个人最佳 · 前 50 名</span><Cup/></div>
   <div className="rankTabs">{courses.map(c=><button key={c.id} onClick={()=>choose(c)} aria-pressed={route===c}>{c.name}</button>)}</div>
   <div className="rankTable">
    <div className="rankMode">{["积分赛","拉力赛"].map((v,i)=><button key={i} aria-pressed={race===!!i} onClick={()=>toggle(!!i)}>{i?<Timer size={16}/>:<Trophy size={16}/>}{v}</button>)}</div>
    <div className="rankLegend"><span>名次　　车手</span>{race?"10 公里用时":"最高积分"}</div>
    <div className="rankBody" key={route.id+race}>
    {!rows?.length?<div className="noRiders" role="status">
      <Medal size={38}/><strong>{error?"未能载入榜单":!ranked?"正在计分…":"等一位首席车手"}</strong>
      {error?<button onClick={()=>refresh(retry+1)}>重新加载</button>:<span>{ranked&&(race?"率先完成这条路线的 10 公里挑战":"在这条路线留下第一笔积分")}</span>}
    </div>:rows.map((r,i)=><div className="rankLine" key={r.name} data-me={user===r.name} data-place={i+1}>
      <i>{i===0?<Crown size={19} fill="currentColor"/>:i+1}</i>
      <strong>{r.name}</strong>{user===r.name&&<em>我</em>}<b>{format(value(r))}</b>
    </div>)}
    </div>
   </div>
   {user?<div className="rankAccount"><div><b>{!ranked?"我的成绩":index>=0?"第 "+(index+1)+" 名":best?"未进前 50":"尚未上榜"}</b>
    <small>{ranked&&index===0?"你正在领跑":best&&previous?"距"+(index>0?"上一名":"第 50 名")+" "+format(Math.abs(value(previous)-best)):user}</small></div>
   <strong>{best?format(best):"—"}</strong></div>:<div className="rankAccount"><span>使用账号参赛可记录成绩</span><button onClick={login}>登录 <ArrowUpRight size={15}/></button></div>}
 </div>
}
