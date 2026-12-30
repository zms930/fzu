import {api} from "./api";
import {Leaderboard} from "./RaceHub"
import type {Course} from "./sprint.mjs"
import {normalizeLook} from "./Companions"
import {Studio} from "./Studio";
import type {race} from "./race";
import React, { useState } from "react";
import { Trophy, Shirt, UserRound, X } from "lucide-react";
import { version } from "./sprint.mjs";
export type Racer = { name: string; bestScore:number|null;best: number | null; outfit: number[] };
export type Standings = {
  course?:string;
  user: Racer | null;
  scores:{name:string;score:number}[];
  board: { name: string; ms: number }[];
  version: string;
};
export async function request(path: string, body?: object) {
  const res = await api("/api/game/" + path, {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(path==="login"||path==="register"?42000:9500),
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("暂时离线，可直接体验单机比赛");
  const data = await res.json();
  if (!res.ok) throw Object.assign(Error(data.error || "请稍后重试"),{status:res.status});
  if (data.version && data.version !== version)
    throw Error("请刷新页面更新赛道");
  return data;
}
export function Club({studio,inviteLogin,loginHandled,
  course,timed,state,
  change,
  wear,
  outfit,
  notice,
  notify,
}: {
  course:Course;timed:boolean;loginHandled:()=>void;inviteLogin?:boolean;
  studio:React.RefObject<ReturnType<typeof race>|null>;
  state: Standings;
  change: (v: Standings) => void;
  wear: (o: number[]) => void;
  outfit: number[];
  notice: string;
  notify: (s: string) => void;
}) {

  const [panel, open] = useState(""),
    [busy, wait] = useState(false);
  React.useEffect(()=>{if(inviteLogin&&!state.user){open("login")}},[inviteLogin])
  outfit=normalizeLook(outfit);
  const user = state.user;
  const online=window.isSecureContext;
  async function run(fn: () => Promise<void>) {
    wait(true);
    notify("");
    try {
      await fn();
    } catch (e) {
      notify(e instanceof Error ? e.message : "连接失败");
    } finally {
      wait(false);
    }
  }
  const original=React.useRef<number[]>([])
  function dismiss(){
    if(busy)return
    if(panel==="outfit")wear(original.current)
    if(inviteLogin)loginHandled()
    open("")
  }
  const select = (key: string) => {
    if(key==="outfit")original.current=outfit
    notify("");
    open(key);

  };
  const login = panel === "login",
    auth = login || panel === "register";
  return (
    <>
      <div role="group" className="raceMenu" aria-label="车手中心">
        <button onClick={() => select("outfit")}>
          <Shirt size={17} />
          装扮
        </button>
        <button hidden={!online} onClick={() => select("board")}>
          <Trophy size={17} />
          榜单
        </button>
        <button hidden={!online} onClick={() => select("login")}>
          <UserRound size={17} />
          <span>{user?.name || "登录"}</span>
        </button>
      </div>
      {panel && (
        <div
          className={"clubLayer " + (panel === "outfit" ? "styling" : "")}
          onClick={(e) => {
            if (!busy && e.target === e.currentTarget) dismiss();
          }}
        >
          <section
            className={panel==="board"?"clubSheet leaderboardSheet":"clubSheet"}
            role="dialog"
            aria-label="车手中心"
            onKeyDown={(e) => {
              if (e.key === "Escape") dismiss();
            }}
          >
            <button
              className="clubX"
              aria-label="关闭车手中心"
              onClick={dismiss}
            >
              <X size={19} />
            </button>
            {panel==="board"?<Leaderboard initial={course} timed={timed} user={user?.name} login={()=>select("login")}/>:<>
            <small>QISHAN　/　福大跑酷</small>
            <h2>
              {panel === "outfit"
                  ? "车手衣橱"
                  : user
                    ? user.name
                    : login
                      ? "车手登录"
                      : "创建车手账号"}
            </h2>
            {notice && <p role="status">{notice}</p>}
            {auth&&inviteLogin&&<p>登录后即可创建或加入好友拉力赛房间。</p>}
            {auth&&<AccountForm {...{panel,open,select,run,busy,state,change,wear}}/>}
            </>}
            {panel === "outfit" && (
              <>
                <Studio studio={studio} outfit={outfit} wear={wear} busy={busy}/>
                <button
                  className="clubGo"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      if (user) {
                        await request("outfit", { outfit });
                        change({ ...state, user: { ...user, outfit } });
                      } else {
                        localStorage.setItem("fzu:fox", JSON.stringify(outfit));
                      }
                      open("");
                    })
                  }
                >
                  {user ? "保存到账号" : "保存到此设备"}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}

function AccountForm({panel,open,select,run,busy,state,change,wear}:{
 panel:string;open:(p:string)=>void;select:(p:string)=>void;run:(fn:()=>Promise<void>)=>Promise<void>;busy:boolean;state:Standings;change:(s:Standings)=>void;wear:(o:number[])=>void
}){
 const login=panel==="login",user=state.user
 return <>            {
              (user ? (
                <>
                  <p>
                    拉力赛最佳　
                    {user.best
                      ? (user.best / 1000).toFixed(3) + " 秒"
                      : "还没有完赛记录"}
                  </p>
                  <p>积分赛最佳　{user.bestScore==null?"暂无成绩":user.bestScore+" 分"}</p>
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        await request("logout", {});
                        change({ ...state, user: null });window.dispatchEvent(new Event("fzu-account"))
                        wear([0, 0, 0, 0]);
                        open("");
                      })
                    }
                  >
                    退出账号
                  </button>
                </>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = Object.fromEntries(
                      new FormData(e.currentTarget),
                    );
                    void run(async () => {
                      const next = await request(panel, data);
                      change(next);window.dispatchEvent(new Event("fzu-account"))
                      wear(next.user.outfit);
                      open("");
                    });
                  }}
                >
                  <label>
                    昵称
                    <input
                      name="name"
                      required
                      minLength={2}
                      maxLength={18}
                      autoComplete="username"
                      placeholder="中文或英文，榜单公开显示"
                    />
                  </label>
                  <label>
                    密码
                    <input
                      name="password"
                      required
                      minLength={10}
                      maxLength={128}
                      autoComplete={login ? "current-password" : "new-password"}
                      type="password"
                      placeholder="至少 10 个字符"
                    />
                  </label>
                  <button disabled={busy} className="clubGo">
                    {busy ? "正在处理，请勿重复提交…" : login ? "登录" : "注册并登录"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => select(login ? "register" : "login")}
                  >
                    {login ? "第一次来？创建账号" : "已有账号？去登录"}
                  </button>
                </form>
              ))}
</>
}

export function HomeAccount(){
 const [state,change]=useState<Standings>({user:null,board:[],scores:[],version})
 const [panel,open]=useState(""),[busy,wait]=useState(false),[notice,notify]=useState("")
 const ref=React.useRef<HTMLDialogElement>(null)
 React.useEffect(()=>{
  let generation=0
  const refresh=()=>{
   const id=++generation
   if(window.isSecureContext)void request("state").then(next=>{if(id===generation)change(next)}).catch(()=>{})
  }
  refresh()
  window.addEventListener("fzu-account",refresh)
  window.addEventListener("focus",refresh)
  return ()=>{generation++;window.removeEventListener("fzu-account",refresh);window.removeEventListener("focus",refresh)}
 },[])
 React.useEffect(()=>{
   const el=ref.current;if(!el)return
   if(panel&&!el.open)el.showModal()
   else if(!panel&&el.open)el.close()
 },[panel])
 async function run(fn:()=>Promise<void>){
   wait(true);notify("")
   try{await fn()}catch(e){notify(e instanceof Error?e.message:"暂时无法连接")}finally{wait(false)}
 }
 function select(v:string){notify("");open(v)}
 if(!window.isSecureContext)return null
 return <>
  <button type="button" aria-label={state.user?.name||"登录"} className="homeAccount" aria-haspopup="dialog" title={state.user?.name||"登录或注册"} onClick={()=>select("login")}>
   <UserRound size={16}/><span>{state.user?.name||"登录"}</span>
  </button>
  <dialog ref={ref} className="clubSheet accountDialog" aria-labelledby="accountTitle" onCancel={e=>{if(busy)e.preventDefault()}} onClose={()=>open("")} onClick={e=>{if(e.target===e.currentTarget&&!busy){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)open("")}}}>
   <button className="clubX" disabled={busy} aria-label="关闭账号窗口" onClick={()=>open("")}><X size={19}/></button>
   <small>福州大学 · 旗山校区</small>
   <h2 id="accountTitle">{state.user?.name||(panel==="register"?"创建账号":"登录校园")}</h2>
   {!state.user&&<p>登录后可与好友同游、聊天，保存装扮和比赛成绩。</p>}
   {notice&&<p role="status">{notice}</p>}
   {panel&&<AccountForm {...{panel,open,select,run,busy,state,change}} wear={()=>{}}/>}
  </dialog>
 </>
}
