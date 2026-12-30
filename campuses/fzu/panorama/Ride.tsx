import {audioEnabled,raceAudio} from "./RaceAudio"
import {roomInvite} from "./RoomLink"
import {validLook} from "./catalog.mjs"
import {BookOpen, X, Trophy, Flag, ArrowLeftRight, ArrowUp, ArrowDown} from "lucide-react"
import {FriendRoom} from "./FriendRoom"
import {RoomLink,savedRoom,forgetRoom} from "./RoomLink"
import {Invite,invitation,gap,invitedCourse} from "./Duel"
import { Club, request, type Standings } from "./Club";
import { courses,version,goal,type Course } from "./sprint.mjs";
import React, { useRef, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { race, type Phase } from "./race";
import "./ride.css";
import "./raceHub.css"
import {RaceHub,formatTime,objective,RouteMedal} from "./RaceHub"
export function Ride({ close }: { close: () => void }) {
  const [course,choose]=useState(invitedCourse)
  const route=useRef(course)
  const keyFor=(mode:string)=>"fzu:run5:"+route.current.id+":"+mode
  const [bonus,reward]=useState(0)
  const [progress,advance]=useState(0)
  const [stamps,collect]=useState<string[]>(()=>{
    try{return courses.map(c=>c.id).filter(id=>localStorage.getItem("fzu:badge81:"+id)==="1")}catch{return []}
  })
  const mission=objective(course.id)
  const complete=stamps.includes(course.id)
  useEffect(()=>{
    if(progress<mission.goal||complete)return
    collect(ids=>[...ids,course.id])
    try{localStorage.setItem("fzu:badge81:"+course.id,"1")}catch{}
  },[progress,course.id,complete])
  const lastBest=useRef(0)
  const guide=useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLDivElement>(null),
    game = useRef<ReturnType<typeof race> | null>(null),
    point = useRef<number[]>([]);
  const [{ p, m, c, msg }, set] = useState<{
    p: Phase;
    m: number;
    c: number;
    msg: string;
  }>({ p: "ready", m: 0, c: 0, msg: "" });
  const [personal,remember]=useState(()=>Number(localStorage.getItem("fzu:combo40"))||0)
  const [skill,judge]=useState({combo:0,record:0,verdict:""})
  const [meter,dial]=useState({velocity:0,effect:"",seconds:0});
  const [best, save] = useState(() => {
    try {
      return Number(localStorage.getItem(keyFor("score"))) || 0;
    } catch {
      return 0;
    }
  });
  const [voice, sound] = useState(audioEnabled)
  const [mixer]=useState(raceAudio)
  const [rival,challenge]=useState(invitation)
  const [splits,updateSplits]=useState<number[]>([])
  const [timed, mode] = useState(false);
  const [stats, report] = useState({ ms: 0, miss: 0 });
  const [pb, record] = useState(
    () => Number(localStorage.getItem(keyFor("time"))) || 0,
  );
  const [state, change] = useState<Standings>({
    user: null,
    board: [],scores:[],
    version,
  });
  const [notice, notify] = useState(""),
    [pending, wait] = useState(false);
  const [outfit, wear] = useState<number[]>(() => {
    try {
      const o = JSON.parse(localStorage.getItem("fzu:fox") || "null");
      if (
        validLook(o)
      )
        return o;
    } catch {}
    return [0, 0, 0, 0];
  });
  const track=useRef(version),ticks=useRef(0),ticket = useRef(""),
    result = useRef<[number, string][]>([]),
    busy = useRef(false);
  const time=formatTime
  function setCourse(c:Course){
    advance(0);route.current=c;choose(c);game.current?.selectCourse(c.id)
    save(Number(localStorage.getItem(keyFor("score")))||0)
    record(Number(localStorage.getItem(keyFor("time")))||0)
    notify("")
  }
  const sync = async () => {
    if (!ticket.current) return;
    wait(true);
    notify("正在核对成绩…");
    try {
      const next = await request("finish", {
        version:track.current,ticks:ticks.current,
        id: ticket.current,
        log: result.current,
      });
      ticket.current = "";
      change(next);
      notify("成绩已记录 · 个人最佳 " + (track.current===route.current.rally?time(next.user.best):next.user.bestScore+" 分"));
    } catch (e) {
      notify(e instanceof Error ? e.message : "成绩尚未同步");
    } finally {
      wait(false);
    }
  };
  const link=useRef<RoomLink|null>(null)
  const [friends,showRoom]=useState(false)
  const [inviteLogin,promptLogin]=useState(false)
  useEffect(()=>{
    if(p==="ready"&&state.user&&(roomInvite()||inviteLogin)&&!link.current){promptLogin(false);enterRoom(state.user.name)}
  },[state.user?.name,p])
  function openRoom(){
    mixer.unlock()
    if(!state.user){
      if(!window.isSecureContext){notify("好友赛需要安全连接");return}
      promptLogin(true);return
    }
    enterRoom()
  }
  function enterRoom(owner=""){
    if(link.current)return
    notify("")
    challenge([])
    const session=new RoomLink(snapshot=>{
      if(snapshot.course!==route.current.id)setCourse(courses.find(c=>c.id===snapshot.course)??courses[0])
      if(snapshot.startAt){
        mode(true)
        game.current?.room(snapshot,session.command)
      }
    },()=>{if(link.current===session)close()})
    try{session.jetColor=Number(localStorage.getItem("fzu:jet:"+(state.user?.name??owner)))}catch{}
    session.course=route.current.id
    link.current=session
    showRoom(true)
  }
  const act = async (key: string) => {
    mixer.unlock();mixer.input(key)
    if(link.current){game.current?.action(key);return}
    if (key === "start" || key === "sprint") {
      if (busy.current || pending) return;
      ticket.current = "";
      notify("");
      track.current=key==="sprint"?route.current.rally:route.current.points;
      if (state.user) {
        busy.current = true;
        wait(true);
        try {
          ticket.current = (await request("start", { version:track.current })).id;
        } catch (e) {
          notify(e instanceof Error ? e.message : "无法开始比赛");
          return;
        } finally {
          busy.current = false;
          wait(false);
        }
      }
      advance(0)
      lastBest.current=key==="sprint"?pb:best
      mode(key === "sprint");
    }
    if(key==="lobby"){
      if(rival.length)history.replaceState(null,"",location.pathname+location.search)
      notify("");challenge([]);ticket.current=""
    }
    game.current?.action(key,ticket.current);
  };
  useEffect(() => {
    game.current?.wear(outfit,state.user?.name);
  }, [outfit,state.user?.name]);
  const actRef=useRef(act);actRef.current=act;
  function swipe(e: React.PointerEvent<HTMLDivElement>) {
    const [id, x, y] = point.current;
    if (e.pointerId !== id) return;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    point.current = [];
    act(
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? "right"
          : "left"
        : dy > 0
          ? "down"
          : "up",
    );
  }
  const target = timed
    ? goal
    : m < 100
      ? 100
      : m < 250
        ? 250
        : m < 500
          ? 500
          : 500 * (Math.floor(m / 500) + 1);
  const start = timed
    ? 0
    : target === 100
      ? 0
      : target === 250
        ? 100
        : target === 500
          ? 250
          : target - 500;
  useEffect(() => {
    const root = document.querySelector("main");
    const previous = document.activeElement as HTMLElement | null;
    if (root) root.inert = true;
    const touch=canvas.current!;
    const prevent=(e:TouchEvent)=>{if(e.cancelable)e.preventDefault()};
    touch.addEventListener("touchmove",prevent,{passive:false});
    touch.focus({preventScroll:true});

    let old = "";
    game.current = race(
      canvas.current!,
      (p, m, c, msg, ms, miss,velocity,effect,seconds,combo,recordRun,verdict,km,added,airCoins) => {
        const state = [p, m, c, msg,velocity,effect,seconds,combo,recordRun,verdict,airCoins,miss].join();
        if (state === old) return;
        old = state;
        mixer.sync(p,c,combo,effect,miss)
        reward(added);set({ p, m, c, msg });
        if(!link.current&&p==="play"){
          const id=route.current.id
          const earned=id==="east"?recordRun:id==="lake"?airCoins:miss?0:m
          advance(previous=>Math.max(previous,Math.min(objective(id).goal,earned)))
        }
        updateSplits(prev=>prev.length===km.length?prev:km.slice())
        judge({combo,record:recordRun,verdict})
        if(!link.current&&recordRun>Number(localStorage.getItem("fzu:combo40")||0)){localStorage.setItem("fzu:combo40",String(recordRun));remember(recordRun)}
        report({ ms, miss });dial({velocity,effect,seconds});
        if (!link.current && p === "finish")
          record((old) => {
            const n = old ? Math.min(old, ms) : ms;
            try {
              localStorage.setItem(keyFor("time"), String(n));
            } catch {}
            return n;
          });
        if (p === "over")
          save((b) => {
            const n = Math.max(b, m + c * 5+added);
            try {
              localStorage.setItem(keyFor("score"), String(n));
            } catch {}
            return n;
          });
      },
      (log,t) => {ticks.current=t;
        result.current = log;
        void sync();
      },
    );
    game.current.selectCourse(route.current.id)
    game.current.wear(outfit,state.user?.name);
    let mounted = true;
    request("state")
      .then((next) => {
        if (mounted) {
          change(next);
          if (next.user) {
            wear(next.user.outfit)
            if(savedRoom())enterRoom(next.user.name)
          }else {forgetRoom();promptLogin(!!roomInvite())}
        }
      })
      .catch(() => {});
    function key(e: KeyboardEvent) {
      if (
        document.querySelector(".clubLayer,.roomLobby") ||
        e.target instanceof HTMLInputElement
      )
        return;

      const k: Record<string, string> = {
        KeyA: "left",
        KeyD: "right",
        KeyW: "up",
        KeyS: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        ArrowUp: "up",
        ArrowDown: "down",
        KeyP: "pause",
        Escape: "pause",
        Enter: "start",
        Space: "up",
      };
      if (
        e.target instanceof HTMLButtonElement &&
        (e.code === "Enter" || e.code === "Space")
      )
        return;
      if (guide.current?.open) return;
      if (k[e.code]) {
        if (
          e.code === "Enter" &&
          game.current &&
          document.querySelector(
            '.ride[data-phase="play"],.ride[data-phase="pause"]',
          )
        )
          return;
        e.preventDefault();
        e.stopPropagation();
        if (!e.repeat) actRef.current(k[e.code]);
      }
    }
    window.addEventListener("keydown", key, true);
    return () => {
      touch.removeEventListener("touchmove",prevent);
      link.current?.close()
      link.current=null
      mounted = false;
      window.removeEventListener("keydown", key, true);
      mixer.dispose()
      game.current?.dispose();
      game.current = null;
      if (root) root.inert = false;
      previous?.focus();
    };
  }, []);
  const score=m+c*5+bonus
  const improvement=timed?lastBest.current-stats.ms:score-lastBest.current
  const difference=timed?(Math.abs(improvement)/1000).toFixed(3)+" 秒":Math.abs(improvement).toLocaleString()+" 分"
  const personalResult=lastBest.current===0?"本机首个成绩":improvement>0?"刷新本机纪录　"+(timed?"快了 ":"+")+difference:improvement===0?"追平本机纪录":"距本机纪录还差 "+difference
  return createPortal(
    <div
      className="ride"
      data-phase={p}
      role="region"
      aria-label="福大跑酷"

    >
      <div
        className="rideInput"
        onContextMenu={e=>e.preventDefault()}
        ref={canvas}
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          e.preventDefault();
          point.current = [e.pointerId, e.clientX, e.clientY];
          if (e.currentTarget.hasPointerCapture(e.pointerId) || e.isTrusted)
            e.currentTarget.setPointerCapture(e.pointerId);
        }}
        tabIndex={-1}
        onPointerMove={swipe}
        onPointerUp={(e) => {
          swipe(e);
          if (point.current[0] === e.pointerId) point.current = [];
        }}
        onPointerCancel={e => {
          if(point.current[0]===e.pointerId)point.current = [];
        }}
      />
      {friends&&link.current&&<FriendRoom selected={course.name} version={version} post={link.current.post} peerFrame={game.current?.peerFrame}
        cancel={()=>{link.current?.close();link.current=null;showRoom(false)}}/>}
      <div className="rideTop">
        <button onClick={close}>‹ 校园</button>
        {p==="ready"&&!friends?<button className="guideOpen" onClick={()=>guide.current?.showModal()}><BookOpen size={16}/>游戏说明</button>:<strong>
          {timed?m+" m":m+c*5+bonus+" 分"}　<span>◆ {c}</span>
        </strong>}
        <dialog className="raceGuide" ref={guide} aria-label="游戏说明">
          <button aria-label="关闭说明" onClick={()=>guide.current?.close()}><X size={19}/></button>
          <small>福大跑酷　/　{course.name}</small>
          <h2>第一步，避开保安</h2>
          <section><span><ArrowLeftRight/>左右滑换道</span><span><ArrowUp/>上滑跳跃</span><span><ArrowDown/>下滑低头</span></section>
          <p>单指滑动，电脑用方向键。碰到红栏前约 0.4 秒跳、蓝杆前约 0.4 秒滑，争取精准连击。连续 3 次可解锁金翼车贴。</p>
          <h3><Trophy size={17}/>积分赛</h3><p>一条命，越跑越快。每米 1 分。徽章每枚 5 分。精准过栏奖励 25 分，连击每次再加 25 分，单次最高 125 分。</p>
          <h3><Flag size={17}/>拉力赛</h3><p>每张图单独排名，10 公里用时越短越好。正常骑行时精准过栏可短暂提速，撞障碍减速 2 秒。好友赛单独比名次。</p>
          <h3><RouteMedal id={course.id}/>赛道纪念章</h3><p>{mission.name} · {mission.goalText}。单人模式下完成，收藏在这台设备上。</p>
          <p className="guideBonus">磁铁吸徽章，巨人短暂无敌。捡到金色飞翼可飞行 8 秒，落地后有 1.5 秒保护。</p>
          <button onClick={()=>guide.current?.close()}>知道了</button>
        </dialog>
        {friends?<b>好友赛</b>:p === "play" || p === "pause" ? (
          <button onClick={() => act("pause")}>
            {p === "pause" ? "继续" : "暂停"}
          </button>
        ) : p === "ready" ? (
          <button onClick={() => {mixer.set(!voice);sound(!voice)}} aria-pressed={voice}>
            声音 {voice ? "开" : "关"}
          </button>
        ) : (
          <b>{timed?"已完赛":"最佳 "+Math.max(best,score)}</b>
        )}
      </div>
      {p==="play"&&msg.startsWith("东门入场")&&<div role="status" className="entryCoach">
        <div className="laneGuide" aria-hidden="true">{[-1,0,1].map(n=><i key={n} className={msg==="东门入场"+n?"chosen":""}>{n===0?"×":n<0?"‹":"›"}</i>)}</div>
        <strong>{msg==="东门入场0"?"左右滑动，避开中间的保安":msg==="东门入场-1"?"已选左道 · 这边有徽章":"已选右道 · 前方畅通"}</strong>
        <small>↑ 上滑跳红栏　↓ 下滑躲蓝杆</small>
      </div>}
      {p === "play" && !msg.startsWith("东门入场") && (
        <>
          {(skill.combo>0||skill.verdict)&&<div className="perfectTag">{skill.verdict||"连击"} {skill.combo>0?"× "+skill.combo:""}{skill.verdict==="精准"?(timed?(meter.velocity>40&&meter.effect===""?" · 提速":""):"  +"+25*Math.min(5,skill.combo)):""}</div>}
          <div className="driveMeter"><strong>{meter.velocity} <small>m/s</small></strong>
          {meter.effect&&meter.effect!=="巨人无敌"&&<span data-fx={meter.effect}>{meter.effect} · {meter.seconds}s</span>}
          {meter.effect==="巨人无敌"&&<div className="giantStatus" role="status"><b>巨人 · 无敌状态</b><strong>{meter.seconds} 秒</strong><i key={meter.seconds} style={{width:(meter.seconds/6*100)+"%"}}/></div>}</div>
          {!friends&&<div className="missionLive" data-earned={progress>=mission.goal}><RouteMedal id={course.id}/>{progress>=mission.goal?mission.name:mission.short+" "+progress+"/"+mission.goal}</div>}
          <div className="rideStage">
            {timed&&rival.length>0&&<div className="duelLead">{splits.length? splits.length+" km · "+gap(splits.at(-1)!-rival[splits.length-1]):"同学约战 · 每公里对表"}</div>}
            <span>
              {timed
                ? time(stats.ms)
                : target === 100
                  ? "新手挑战"
                  : target === 250
                    ? course.name
                    : target === 500
                      ? "节奏练习"
                      : m<1600?"连续变道":m<3200?"高速挑战":"极限耐力"}{" "}
              · {!timed?m+" / ":""}{target} 米
            </span>
            <i>
              <i
                style={{ width: (100 * (m - start)) / (target - start) + "%" }}
              />
            </i>
          </div>
        </>
      )}
      {p === "caught" && msg === "我的车！" && (
        <div className="foxHi myRide" role="status">
          啊，我的车！
        </div>
      )}
      {p==="caught"&&msg==="我的车！"&&<button className="skipCatch" onClick={()=>act("skip")}>跳过 ›</button>}
      {msg &&
        msg !== "我的车！" &&
        !msg.startsWith("东门入场") &&
        (p === "play" || p === "caught") && (
          <div
            role="status"
            className={"rideTip" + (msg.includes("现在")||msg==="↑  跳"||msg==="↓  滑" ? " go" : "")}
          >
            {p === "caught" && msg.startsWith("保安")
              ? "同学，车我先推走了！"
              : msg}
          </div>
        )}
      {(p === "ready" || p === "finish" || p === "over") && !friends && !pending && (
        <Club
          course={course} timed={timed}
          inviteLogin={inviteLogin} loginHandled={()=>promptLogin(false)}
          studio={game}
          state={state}
          change={change}
          outfit={outfit}
          wear={wear}
          notice={notice}
          notify={notify}
        />
      )}
      {p === "ready" && !friends && notice && (
        <div className="rideTip">{notice}</div>
      )}
      {p === "finish" && !friends && (
        <div className="ridePanel">
          <small>{course.name} · 10 公里完赛</small>
          <h1>{time(stats.ms)}</h1>
          <div className="racePB"><Trophy size={15}/>{personalResult}</div>
          {progress>=mission.goal&&<div className="stampLabel"><RouteMedal id={course.id}/>{mission.name} · 挑战达成</div>}
          <div className="runSummary">
            <span>碰撞次数<b>{stats.miss}</b></span>
            <span>精准连击<b>{skill.record}</b></span>
            <span>最快用时<b>{time(pb)}</b></span>
          </div>
          {rival.length>0&&<div className="duelResult">对比约战时间 · {gap(stats.ms-rival[9])}</div>}
          <Invite times={splits} course={course.id}/>
          <div className="syncNote">
            {notice || (window.isSecureContext?"游客计时 · 登录后参赛可上榜":"游客试玩 · 纪录保存在本机")}
          </div>
          {!!ticket.current && !pending && (
            <button onClick={sync}>重试同步</button>
          )}
          <button disabled={pending} onClick={() => act("sprint")}>
            再挑战一次 →
          </button>
          <button className="train" onClick={() => act("start")}>
            积分赛
          </button>
          <button className="returnHub" disabled={pending} onClick={()=>act("lobby")}>返回选图</button>
        </div>
      )}
      {p === "ready" && !friends && <div className="foxHi">快上车！</div>}
      {p === "ready" && !friends && (
        <RaceHub {...{course,setCourse,pending,openRoom,rival,best,pb,act,stamps}} cancelDuel={()=>{history.replaceState(null,"",location.pathname+location.search);challenge([])}}/>
      )}
      {["pause", "over"].includes(p) && (
        <div className="ridePanel">
          <small>{course.name}　/　{p==="over"?"积分赛":"旗山校区"}</small>
          <h1>{p==="pause"?"中场休息":score.toLocaleString()+" 分"}</h1>
          {p==="pause"?<><p>左右换道躲保安　↑ 跳红栏　↓ 滑蓝杆</p><button className="audioPause" aria-pressed={voice} onClick={()=>{mixer.set(!voice);sound(!voice)}}>{voice?"声音开":"声音关"}</button></>:(
            <>
              <div className="racePB"><Trophy size={15}/>{personalResult}</div>
          {progress>=mission.goal&&<div className="stampLabel"><RouteMedal id={course.id}/>{mission.name} · 挑战达成</div>}
              <div className="runSummary">
                <span>里程分<b>{m}</b></span>
                <span>徽章分<b>{c*5}</b></span>
                <span>精准分<b>{bonus}</b></span>
              </div>
              <div className="raceLesson">
                <strong>{msg}</strong>
                <span>{skill.record?("精准 "+skill.record+" 连击 · 本机最长 "+personal+" 连击"):("再骑 "+(target-m)+" 米就能抵达 "+target+" 米")}</span>
              </div>
              <div className="raceRule">{notice||"游客成绩保存在本机，登录参赛可上榜"}</div>
              {!!ticket.current&&!pending&&<button onClick={sync}>重试同步</button>}
            </>
          )}
          <button
            disabled={pending}
            onClick={() => act(p === "pause" ? "pause" : "start")}
          >
            {p === "ready"
              ? "积分赛 · 无限路程"
              : p === "pause"
                ? "继续骑行"
                : "再来一局"}
          </button>
          <button className="returnHub" disabled={pending} onClick={()=>act("lobby")}>{p==="pause"?"放弃本局，返回选图":"返回选图"}</button>
        </div>
      )}
    </div>,
    document.body,
  );
}
