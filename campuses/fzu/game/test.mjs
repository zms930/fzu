import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGame } from "./server.mjs";
import { version, pointsVersion, goal, replay, sprint } from "../panorama/sprint.mjs";
const folder = mkdtempSync(join(tmpdir(), "fzu-game-")),
  file = join(folder, "race.db"),
  origin = "http://localhost:8276";
let t = Date.now(),
  server,
  base;
async function open() {
  server = createGame({ file, origins: [origin], now: () => t }).listen(
    0,
    "127.0.0.1",
  );
  await once(server, "listening");
  base = "http://127.0.0.1:" + server.address().port + "/api/game/";
}
const close = () => new Promise((r) => server.close(r));
function client() {
  let cookie = "";
  return async (path, data, status = 200, source = origin) => {
    const res = await fetch(base + path, {
      method: data ? "POST" : "GET",
      headers: { origin: source, cookie, "content-type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.headers.get("set-cookie"))
      cookie = res.headers.get("set-cookie").split(";")[0];
    const json = await res.json();
    assert.equal(res.status, status, path + " " + (json.error || ""));
    return json;
  };
}
const a = client(),
  b = client(),
  pass = randomBytes(20).toString("hex"),
  one = { name: "旗山North", password: pass };
try {
  await open();
  await a("register", one, 403, "https://invalid.example");
  await a("register", one);
  await b("register", { ...one, name: "旗山north" }, 409);
  await b("register", { ...one, name: "小杉" });
  const story={op:"publish",account:one.name,author:"小杉",text:"雨后的塑胶跑道",year:"2024",place:"w981986715"}
  await client()("stories",story,401)
  await a("stories",{...story,account:"小杉"},409)
  await a("stories",{...story,place:"unknown"},400)
  await a("stories",{...story,text:" "},400)
  await a("stories",{...story,year:"xx"},400)
  const posted=await a("stories",story)
  assert.equal(posted.author,one.name)
  assert.equal((await a("stories",story)).id,posted.id)
  const publicList=await b("stories?place=w981986715")
  assert.equal(publicList.items.length,1)
  assert.equal(publicList.items[0].author,one.name)
  assert.equal(publicList.items[0].owned,0)
  assert.equal((await a("stories?place=wangshu")).items.length,0)
  const remove={op:"remove",id:posted.id}
  await b("stories",remove,404)
  await close();await open()
  assert.equal((await client()("stories")).items[0].text,story.text)
  await a("stories",remove)
  assert.equal((await b("stories")).items.length,0)
  console.log("story author, privacy, place, persistence and owner deletion OK")
  await a("outfit",{outfit:[1,2,3,0,1,2]})
  await a("outfit",{outfit:[1,2,3,0,1,2,1]})
  await a("outfit",{outfit:[1,2,3,0,1,2,2]},400)
  const expanded=[5,6,4,10,3,4,7,7]
  await a("outfit",{outfit:expanded})
  assert.deepEqual((await a("state")).user.outfit,expanded)
  await a("outfit",{outfit:[5,7,4,4,3,4,3,2]},400)
  await a("outfit",{outfit:[5,6,4,4,3,4,3,8]},400)
  const bench={x:438,z:1595,ride:false,sit:true,yaw:0}
  const left=await a("live",bench),right=await b("live",bench)
  assert.deepEqual(right.others[0].items,expanded)
  assert.equal(left.seat,-1);assert.equal(right.seat,1);assert.equal(left.epoch,right.epoch)
  assert.equal((await b("live",bench)).seat,1)
  assert.equal((await a("live",{...bench,ride:true})).seat,0)
  assert.equal((await b("live",{...bench,x:712})).seat,0)
  const pos={x:0,z:0,yaw:0,ride:false}
  for(const [x,action,want] of [[50,"wave","wave"],[51,"heart",undefined],[5,"junk",undefined]]){
    await b("live",{...pos,x,action})
    assert.equal((await a("live",pos)).others[0].action,want)
  }
  await b("live",{...pos,x:51,tint:"#ff929e"})
  assert.equal((await a("live",pos)).others[0].tint,"#ff929e")
  await b("live",{...pos,x:51,tint:"#ffb327"})
  assert.equal((await a("live",pos)).others[0].tint,"#ffb327")
  assert.equal((await b("live",{...pos,x:51})).others[0].tint,"#b71127")
  await a("live",{...pos,text:"远处不可见",channel:"near"})
  assert.equal((await b("live",{...pos,x:50})).chat.length,0)
  await a("live",{...pos,text:"边界可见",channel:"near"})
  assert.equal((await b("live",{...pos,x:50})).chat[0].text,"边界可见")
  await a("live",{...pos,text:"大家好",channel:"world"})
  const far=await b("live",{...pos,x:800})
  assert.equal(far.chat.at(-1).text,"大家好")
  assert.equal(far.others.length,1)
  assert.equal(far.count,2)
  await b("live",{leave:true})
  assert.equal((await a("live",pos)).count,1)
  await a("outfit", { outfit: [2, 3, 1, 0] });
  const { id } = await a("start", { version });
  function lengthOf(left,seed=""){
   const g=sprint(seed)
   while(g.state().dead<0&&(seed||g.state().meters<goal)){
    if(left&&g.state().t===40)g.input("left")
    g.step()
   }
   return g.state().t
  }
  const rec = { id, version,ticks:lengthOf(true), log: [[40, "left"]] };
  await b("finish", rec, 404);
  await a("finish", rec, 409);
  await a("finish", { ...rec, ms: 1 }, 400);
  t += 400000;
  await a(
    "finish",
    {
      ...rec,
      log: [
        [2, "up"],
        [1, "down"],
      ],
    },
    400,
  );
  const r = await a("finish", rec);
  assert.equal(r.user.best, replay(rec.log,"",rec.ticks).ms);
  assert.deepEqual(await a("finish", rec), r);
  await a("finish", { ...rec, log: [] }, 409);
  const second = await b("start", { version });
  t += 400000;
  await b("finish", { ...second, version,ticks:lengthOf(false), log: [] });
  const third = await a("start", { version });
  t += 400000;
  const thirdResult=await a("finish", { ...third, version,ticks:lengthOf(false), log: [] });
  const expectedBest=Math.min(r.user.best,replay([],"",lengthOf(false)).ms)
  assert.equal(thirdResult.user.best,expectedBest)
  const points=await a("start",{version:pointsVersion})
  t+=12000
  const body={version:pointsVersion,id:points.id,log:[],ticks:lengthOf(false,points.id)}
  await a("finish",{...body,ticks:body.ticks+1},400)
  const scored=await a("finish",body)
  assert.equal(scored.user.bestScore,37)
  assert.equal(scored.scores[0].score,37)
  assert.equal(scored.user.best,expectedBest)
  await a("logout", {});
  await a("start", { version }, 401);
  await close();
  await open();
  await a("login", { ...one, password: pass + "x" }, 401);
  const data = await a("login", one);
  assert.equal(data.board.length, 2);
  assert.deepEqual(data.user.outfit, [2, 3, 1, 0]);
  assert.equal(data.user.best,expectedBest);
  assert.ok(data.board[0].ms <= data.board[1].ms);
  assert.deepEqual(Object.keys(data.board[0]), ["name", "ms"]);
  const history=await a("history")
  assert.equal(history.board.length,0)
  assert.equal(history.scores.length,0)
  const probe=sprint("ab12")
  assert.equal(probe.speed(),20)
  probe.rows.length=0
  const put=(k,l=0)=>probe.rows.push({k,l,z:probe.state().meters+.3,done:false,hit:-1})
  put(6);probe.step();assert.ok(probe.state().giant)
  put(0);probe.step()
  assert.equal(probe.state().grabTick,probe.state().t)
  assert.equal(probe.state().dead,-1)
  assert.equal(probe.state().miss,0)
  assert.equal(probe.state().slow,0)
  put(5);probe.step();assert.equal(probe.state().giant,0)
  put(3,1);probe.step();assert.equal(probe.state().coins,1)
  put(0);probe.step();assert.equal(probe.state().dead,0)
  for(const entry of ["left","right"]){
    const first=sprint("fedcba98")
    first.input(entry)
    while(first.state().dead===-1&&first.state().meters<200)first.step()
    assert.ok(first.state().meters>100)
    assert.equal(first.state().dead,1)
    assert.deepEqual(replay(first.inputs,"fedcba98",first.state().t),first.state())
  }
  const game = sprint();
  while (game.state().meters < goal) {
    const { meters, lane } = game.state();
    const next = game.rows.find((r) => r.z > meters && r.k < 3 && !r.done);
    if (next) {
      const line = game.rows.find((r) => r.k === 3 && r.z === next.z - 13);
      if (line.l !== lane) game.input(line.l > lane ? "right" : "left");
      if (next.k && next.z - meters < game.speed() * 0.4 && !next.tried) {
        game.input(next.k === 1 ? "up" : "down");
        next.tried = true;
      }
    }
    game.step();
  }
  assert.equal(game.state().miss, 0);
  assert.equal(game.splits.length,10);assert.equal(game.splits[9],game.state().ms)
  assert.ok(game.state().longest>=3,"perfect chain is reachable")
  const practice=sprint()
  practice.rows.length=0
  for(let i=0;i<4;i++){
    practice.input(i%2?"down":"up")
    const action=i===3?12:34
    for(let j=0;j<action;j++)practice.step()
    const z=practice.state().meters+.1
    for(const l of [-1,0,1])practice.rows.push({z,l,k:i%2?2:1,done:false,hit:-1})
    practice.step()
    assert.equal(practice.state().streak,i===3?0:i+1)
    practice.rows.length=0
  }
  assert.equal(practice.state().longest,3)
  assert.deepEqual(replay(game.inputs,"",game.state().t), game.state());
  console.log(
    "accounts, persistence, outfits, replay, isolation, ranking OK",
    game.state().ms,
    game.state().coins,
  );
} finally {
  if (server?.listening) await close();
  rmSync(folder, { recursive: true, force: true });
}
