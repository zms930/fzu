import {badge} from "./media"

import {roomType} from "./Interior"
import {DoorOpen} from "lucide-react"
import {ShareCampus} from "./ShareCampus"

import {HomeAccount} from "./Club";
import {Feedback} from "./Feedback";
import {Roam} from "./Roam";
import { places } from "./places";
import {photoViews} from "./photoViews"
import { Visits } from "./Visits";
import { axisPlaces } from "./square";
import { youth } from "./dining";
import { isYard, isStand } from "./yard";
import { footballPlaces } from "./football";
import { outdoorPlaces } from "./outdoor";
import { dialPlace } from "./dial";
import { courtPOI } from "./courts";
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  Sun,
  Moon,
  Snowflake,
  Palette,
  Plus,
  Minus,
  Navigation,
  Scan,
  LibraryBig,
  Landmark,
  Trees,
  GraduationCap,
  Trophy,
  X,
  ChevronRight,
  MapPin,
  Building2,
  FlaskConical,
  House,
  ChevronDown,
  Menu,
  Layers,
} from "lucide-react";
import { setup, type Building } from "./scene";
import "./style.css";
const categories: any = {
  教学: GraduationCap,
  科研: FlaskConical,
  公共: Landmark,
  生活: House,
  运动: Trophy,
  校门: Landmark,
  其他: Building2,
};
const text: Record<string, string> = {
  ...__SCHOOL__.descriptions,
  望舒湖秋千:
    "轻触秋千就能荡起来，再点一下可以加把劲。据同学回忆，这架秋千建于 2026 年冬天。草坪上的木秋千夹在两丛芭蕉之间，木板座面两头微微翘起。位置和尺寸按同学提供的全景照片估建。",
  望舒湖:
    "望舒湖位于生活三区和四区之间，沿着湖畔从北往南走，可以看到伸入湖中的草洲、分隔水面的窄埂和开阔的秋千草坪。据学生口述，这片湖既不属于三区，也不属于四区，所以同学们给它起了个昵称，叫“不三不四湖”。2014 年的校园报道里就有这个叫法。2023 年，学校公布湖名“望舒湖”。“望舒”出自屈原《离骚》，指为月亮驾车的神话人物。",
  教学楼中楼:
    "公共教学区中轴上的教学楼。面向图书馆的入口前设旗台，钢桁架托起中央屋盖，两侧连廊通往东西教学楼。",
  东一教学楼:
    "东侧教学群靠近中楼的一栋。通过高架连廊连接中楼和东二，承担公共课程教学。",
  东二教学楼:
    "位于东一、东三之间。两列教学空间顺着弧形道路展开，横向楼翼围合出一座内院。",
  东三教学楼: "位于东侧教学群外端，围绕内院组织教学空间，通过连廊与东二相接。",
  西一教学楼:
    "从中楼向西的第一栋公共教学楼，面向中心绿地，连廊与中楼相通。三、五层设教师休息室。",
  西二教学楼:
    "西侧教学群中段的公共教学楼，两侧连廊分别通往西一和西三。三、四层设教师休息室。",
  西三教学楼:
    "西侧教学群外端的公共教学楼，平屋面与相邻楼翼错开，连廊通向西二。一至五层均设教师休息室。",
};
const aliases: Record<string, string> = {
  风雨操场: "室内篮球场 风雨操场室内篮球场",
  行政南楼: "山南行政楼 行政楼南",
  行政北楼: "山北行政楼 行政楼北",
  图书馆:
    "图书馆北 图书馆南 校图书馆 钟塔 钟楼 博学厅 图书馆博学厅入口 图书馆日晷侧台阶 图书馆侧门",
  教学楼中楼: "中楼 主教学楼",
};
const styles = [
  ["day", "白天", Sun],
  ["dusk", "傍晚", Moon],
  ["snow", "雪天", Snowflake],
  ["toon", "Q 版", Palette],
] as const;
const galleryNames = [
  "东一教学楼",
  "教学楼中楼",
  "西一教学楼",
  "西二教学楼",
  "西三教学楼",
];
function App({ bs, d }: { bs: Building[]; d: any }) {
  const api = useRef<ReturnType<typeof setup> | null>(null),
    [sel, set] = useState(-1),
    [q, query] = useState(""),
    [cat, filter] = useState(""),
    [style, setStyle] = useState("day"),
    [open, toggle] = useState(false);
  const [walking,walk]=useState(false);
  const [span, setSpan] = useState(-1);
  const [clock, setClock] = useState<boolean | "entry" | "stairs">(false);
  function libraryView(name: string) {
    return name === "图书馆"
      ? /台阶|侧门|日晷侧/.test(q)
        ? "stairs"
        : q.includes("博学厅")
          ? "entry"
          : q.includes("钟")
      : false;
  }
  function choose(i: number, closeClock: boolean | "entry" | "stairs" = false) {
    if(walking){api.current?.leave();walk(false)}
    setSpan(-1);
    setClock(closeClock);
    set(i);
    toggle(false);
    api.current?.focus(i, closeClock);
    if (i >= 0) {
      toggle(false);
    }
  }
  useEffect(() => {
    api.current = setup(document.querySelector("canvas")!, bs, d, choose);
  }, []);
  const b = bs[sel],
    norm = (s: string) => s.replace("靖江楼","晋江楼").replace(/[#号\-楼\s]/g, "").toLowerCase(),
    list = bs
      .map((v, i) => ({ ...v, i }))
      .filter(
        (v) =>
          (!cat || cat === v.c) &&
          norm(
            [v.n, v.aliases, aliases[v.n], v.c === "校门" ? "校门" : ""].join(
              " ",
            ),
          ).includes(norm(q)),
      )
      .sort((a, b) => score(b.n) - score(a.n));
  function score(name: string) {
    const key = q.trim();
    if (!key) return 0;
    if (name === key) return 3;
    if (name==="望舒湖"&&["不三不四湖","忘舒湖"].includes(key))return 2.9;
    if (
      name === "图书馆" &&
      ["博学厅", "博学厅入口", "钟楼", "钟塔"].includes(key)
    )
      return 2.5;
    if (norm(name) === norm(key)) return 2;
    if (name.endsWith(key)) return 1.5;
    return name.includes(key) ? 1 : 0;
  }
  function go(n: string, x?: number, z?: number) {
    query("");
    filter("");
    if (x === undefined && n !== "全景")
      return choose(bs.findIndex((v) => v.n === n));
    choose(-1);

    if (x !== undefined)
      api.current?.fly(x, z!, Math.min(1.25, innerWidth / 560));
    else api.current?.home();
    toggle(false);
  }
  return (
    <main className={(style === "dusk" ? "night" : style)+(walking?" walking":"")}>
      <Roam places={bs} place={clock?{id:clock==="stairs"?"library-stairs":clock==="entry"?"library-entry":"library-clock",n:clock==="stairs"?"图书馆日晷侧台阶":clock==="entry"?"图书馆博学厅入口":"图书馆钟塔"}:b} active={walking} start={visit=>{toggle(false);walk(true);api.current?.walk(sel,visit)}} end={()=>{api.current?.leave();walk(false); if(sel>=0)api.current?.focus(sel,clock);else api.current?.home()}} stick={(x,y)=>api.current?.stick(x,y)} color={c=>api.current?.color(c)}/>
      <canvas />
      {style === "snow" && (
        <div aria-hidden="true" className="flakes">
          <i />
          <i />
          <i />
        </div>
      )}
      <div id="labels" />
      <header>
        <button className="brand" onClick={() => go("全景")}>
          <i style={badge ? {backgroundImage:`url("${badge}")`} : undefined} aria-hidden="true"/>
          <strong>
            福州大学<br/>旗山校区
            <small>{__SCHOOL__.subtitle}</small>
          </strong>
        </button>
        {!walking&&<HomeAccount/>}
        <div className="tools glass" role="group" aria-label="地图风格与分享">
          {styles.map(([key, title, Icon]) => (
            <button
              key={key}
              title={title}
              aria-label={title}
              aria-pressed={style === key}
              onClick={() => {
                setStyle(key);
                api.current?.style(key);
              }}
            >
              <Icon />
              <span>{title}</span>
            </button>
          ))}
          {!walking&&<ShareCampus/>}
        </div>
      </header>
      <aside className="glass">
        <div className="search">
          <Search />
          <input
            placeholder="搜索校门、建筑或学院"
            value={q}
            onFocus={() => toggle(true)}
            onClick={() => toggle(true)}
            onChange={(e) => {
              query(e.target.value);
              filter("");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && list.length)
                choose(list[0].i, libraryView(list[0].n));
            }}
          />
          {q || cat ? (
            <button
              aria-label="清空"
              onClick={() => {
                query("");
                filter("");
              }}
            >
              <X />
            </button>
          ) : (
            <button aria-label="分类导航" onClick={() => toggle(!open)}>
              {open ? <ChevronDown /> : <Menu />}
            </button>
          )}
        </div>
        {open && (
          <section>
            <h4>
              地点分类 <small>{bs.length} 处地点</small>
            </h4>
            <div className="cats">
              {Object.entries(categories).map(([c, Icon]: any) => (
                <button
                  key={c}
                  className={cat === c ? "on" : ""}
                  onClick={() => {
                    filter(cat === c ? "" : c);
                    query("");
                  }}
                >
                  <Icon />
                  {c}
                </button>
              ))}
            </div>
            {(cat || q) && (
              <div className="results">
                {list.length ? (
                  list.map((v) => (
                    <button
                      key={v.id}
                      className={v.i === sel ? "on" : ""}
                      onClick={() => choose(v.i, libraryView(v.n))}
                    >
                      <MapPin />
                      {v.id === "wangshu" ? "望舒湖（不三不四湖）" : v.n}
                      <ChevronRight />
                    </button>
                  ))
                ) : (
                  <p>未找到匹配地点</p>
                )}
              </div>
            )}
          </section>
        )}
      </aside>
      {b && (
        <article className="glass">
          <button aria-label="关闭" onClick={() => choose(-1)}>
            <X />
          </button>
          <small>
            <Layers /> {b.c} · {__SCHOOL__.name}
          </small>
          <h2>
            {clock === "stairs"
              ? "图书馆日晷侧台阶"
              : clock === "entry"
                ? "图书馆博学厅入口"
                : clock
                  ? "图书馆钟塔"
                  : b.n}
          </h2>
          <p>
            {clock === "stairs"
              ? "从日晷望向图书馆，两翼之间的台阶通向玻璃门厅。踏步级数与扶手间距依据照片估建。"
              : clock === "entry"
                ? "从福万广场望向博学厅，六跨柱廊上方是弧形绿色平台，后方可见玻璃顶。图书馆的宽台阶在日晷一侧。门窗分格与平台尺寸为估建。"
                : clock
                  ? "钟塔位于图书馆临广场一角。表针按实景照片固定，不显示当前时间。塔顶轮廓和窗洞尺寸依据影像估建。"
                  : b.feature === "square"
                    ? b.id === "flag"
                      ? "旗台位于图书馆与教学楼中楼之间的中轴线上，台后为教学区环路。"
                      : "福万广场位于图书馆博学厅前。广场面向教学楼群，曾用于开学典礼和毕业生双选会。"
                    : b.id === "f300"
                      ? "二区餐厅位于两栋餐厅的东侧，校图标有玫瑰园、芙蓉园。东侧屋顶可见多排平行构件。"
                      : b.id === "f298"
                        ? "三区餐厅位于临水一侧，校图标有紫荆园、牡丹园。北侧立面有竖向色带，中间通道上方与二区餐厅相连。"
                        : b.id === "f4"
                          ? "一区餐厅位于生活一区。东侧弧形立面朝向广场，餐厅分布在不同楼层。"
                          : b.id === youth.id
                            ? "青春广场紧邻一区餐厅，靠西一端设有舞台。"
                            : isYard(b)
                              ? "小足球场南侧的低层建筑。名称按位置和屋顶颜色标注，具体用途待核实。"
                              : isStand(b)
                                ? "看台位于第一田径场西侧，红色顶棚两边是露天黄色座席。"
                                : b.id === "gate-330"
                                  ? "生活一区入口与西门隔路相望，白色弧形边框包住深色顶棚。"
                                  : b.feature === "outdoor"
                                    ? b.id.startsWith("football-")
                                      ? b.id === "football-north"
                                        ? "第一田径场西侧为看台，北侧靠近西门与生活一区。"
                                        : b.id === "football-track"
                                          ? "环形跑道内为足球主场，西侧可见训练场和篮球场。"
                                          : "主场与篮球场之间设有训练场，南侧另有两块并排的小足球场。"
                                      : b.id === "w665613197"
                                        ? "旗山校区游泳池设有 50 米标准池及相邻小池，池畔可见蓝顶配套用房。"
                                        : "室外网球场沿场地长轴布置，中央设球网。点击单块场地可拉近查看。"
                                    : b.feature === "dial"
                                      ? "福大日晷建于 2013 年，由石制晷面和铜制晷针组成。从东侧双桥过来，沿中轴可望见图书馆。模型不用于读时。"
                                      : b.feature === "court"
                                        ? "对照航拍，从风雨操场向南依次为 7、5、4、4 块篮球场，共 20 块。点击任意场地可近看篮架、篮网与场线。篮架形制与尺寸待核实。"
                                        : b.feature === "gate"
                                          ? b.id === "gate-35"
                                            ? "校名石位于东门入口，沿花带和两侧树阵向校内延伸，朝向图书馆。"
                                            : b.id === "gate-3"
                                              ? "西一门位于教学区西侧。沿中央花带走到开敞广场，对面白色弧边顶棚下是生活一区大门。"
                                              : b.id === "gate-346"
                                                ? "教学区西侧入口，与生活三区隔路相望。"
                                                : b.id === "gate-logistics"
                                                  ? "根据校方通知与快递服务中心周边道路推测位置，实际门址待核实。"
                                                  : "根据校图或校方公告和周边道路定位。门亭、通道及绿化为示意，实际形制待核实。"
                                          : b.feature === "pavilion"
                                            ? "青瓦木窗与白色栏杆围合楼阁，折廊沿荷池延伸。主阁沿地图轮廓校正，匾额朝荷池，方位及细部待现场核实。"
                                            : b.id === "f60"
                                              ? "行政南楼位于山南湖岸，围绕内院布置，临湖一侧楼翼逐段退进。"
                                              : b.id === "w1386307885"
                                                ? "行政北楼位于山北，设有校内行政办公空间，楼翼围绕内庭与连廊展开。"
                                                : b.id === "f266"
                                                  ? "宏晖文体综合馆位于南门北侧，承担体育活动、毕业迎新、晚会与学术会议等功能。多折面外墙呼应火山公园的岩石。"
                                                  : b.n === "风雨操场"
                                                    ? "馆内设有室内跑道和篮球场。篮球场铺着木地板，中圈印有福大校徽，抬头能看到拱形屋顶。白色主屋盖两侧可见蓝色露天运动场，北侧长廊外设竖向格栅。"
                                                    : b.n === "网球馆"
                                                      ? "位于风雨操场北侧，浅色双坡屋面沿长轴分段抬升。"
                                                      : b.id === "w938330355"
                                                        ? "晋江楼位于旗山校区东入口附近。主楼共 21 层，顶部设有三层贯通的美术馆。2 至 4 层的裙房围绕庭院布置，设有展览、报告厅和公共教室等空间。"
                                                        : text[b.n] ||
                                                          (/公寓/.test(b.n)
                                                            ? "供校内住宿使用，具体入住安排以学校通知为准。"
                                                            : text[b.c])}
          </p>
          <div>
            {b.feature ? (
              b.src
            ) : b.n === "图书馆" ? (
              "模型主体约 23 m　·　钟塔约 43 m"
            ) : b.id === "w938330355" ? (
              "占地约 6,000 m²　·　楼高 98.3 m"
            ) : (
              <>
                原型占地约 {b.area.toLocaleString()} m²　·　估高{" "}
                {b.id === "f300"
                  ? 16
                  : b.id === "f298"
                    ? 17
                    : b.n === "风雨操场"
                      ? 18
                      : /^西[一二三]教学楼$/.test(b.n)
                        ? 23.5
                        : b.n.includes("教学楼")
                          ? 25
                          : ["行政南楼", "行政北楼"].includes(b.n)
                            ? 21
                            : b.h}{" "}
                m
              </>
            )}
          </div>
          <footer>
            {b.id === "wangshu-swing" ? (
              "同学提供的湖畔全景 · 位置待核实"
            ) : b.id === "wangshu" ? (
              <>
                <a
                  href="https://news.fzu.edu.cn/info/1014/16381.htm"
                  target="_blank"
                  rel="noreferrer"
                >
                  2014 年校园报道
                </a>{" "}
                ·{" "}
                <a
                  href="https://xcb.fzu.edu.cn/info/1005/4924.htm"
                  target="_blank"
                  rel="noreferrer"
                >
                  2023 年命名通知
                </a>
              </>
            ) : b.feature ? (
              b.feature === "gate" ? (
                b.id === "gate-3" ? (
                  "航拍第 28–33 秒 · 广场及绿化按画面估建"
                ) : (
                  "入口展示不代表实时开放情况"
                )
              ) : b.feature === "square" ? (
                "地面铺装、台阶与高度按影像估建"
              ) : b.feature === "dial" ? (
                "角度、刻度、桥拱和尺寸按影像估建"
              ) : b.feature === "outdoor" ? (
                b.id === youth.id ? (
                  "航拍第 34–38 秒 · 舞台与铺装为估建"
                ) : (
                  "设施布置和尺寸按航拍及场界估建"
                )
              ) : b.feature === "court" ? (
                "场线与器材按常用尺寸估建"
              ) : (
                "福友阁荷花 · 实景照片参考"
              )
            ) : b.id === "w938330355" ? (
              "福大基建管理处 · 立面与庭院依照片估建"
            ) : ["f298", "f300"].includes(b.id) ? (
              "航拍第 46–50 秒 · 层高、设施与背立面待核实"
            ) : b.id === "f266" ? (
              "福大揭牌报道与航拍第 506 秒 · 立面和尺寸待核实"
            ) : ["行政北楼", "行政南楼"].includes(b.n) ? (
              "校方航拍与校园地图 · 窗位、层高及庭院尺寸待核实"
            ) : ["网球馆", "风雨操场"].includes(b.n) ? (
              "航拍第 480 秒 · 层高、立面和场线待核实"
            ) : b.n === "图书馆" || b.n.includes("教学楼") ? (
              b.n === "东三教学楼" ? (
                "总图与航拍对照 · 连廊和立面尺寸待核实"
              ) : (
                "航拍与图纸参考 · 外观和尺寸为估算"
              )
            ) : (
              b.src + " · 名称匹配、外观及高度待核实"
            )}
          </footer>
          {b.id==="wangshu-swing"&&<button style={{float:"none",marginTop:10,color:"#08776b"}} onClick={()=>go("望舒湖")}>为什么叫“不三不四湖”？ <ChevronRight size={15}/></button>}
          {b.id === "wangshu" && (
            <button
              style={{ float: "none", marginTop: 10, color: "#08776b" }}
              onClick={() => go("望舒湖秋千")}
            >
              去看湖畔秋千 <ChevronRight size={15} />
            </button>
          )}
          {galleryNames.includes(b.n) && (
            <section className="libViews" aria-label="连廊近景">
              {galleryNames.slice(0, -1).map((a, k) => {
                const other =
                  b.n === a
                    ? galleryNames[k + 1]
                    : b.n === galleryNames[k + 1]
                      ? a
                      : null;
                if (!other) return null;
                return (
                  <button
                    key={k}
                    aria-pressed={span === k}
                    onClick={() => {
                      if (span === k) choose(sel);
                      else {
                        setSpan(k);
                        api.current?.gallery(k);
                      }
                    }}
                  >
                    {other.replace("教学楼", "")}连廊
                  </button>
                );
              })}
            </section>
          )}
          {b.n === "图书馆" && (
            <section className="libViews" aria-label="图书馆近景">
              {(
                [
                  ["entry", "博学厅"],
                  ["stairs", "日晷侧台阶"],
                  [true, "钟塔"],
                ] as const
              ).map(([v, n]) => (
                <button
                  key={n}
                  aria-pressed={clock === v}
                  onClick={() => choose(sel, clock === v ? false : v)}
                >
                  {n}
                </button>
              ))}
            </section>
          )}
          {!clock&&!photoViews(b.id)&&roomType(b)&&<button className="atlasDoor" onClick={()=>window.dispatchEvent(new Event("atlas-visit"))}>
            <DoorOpen size={22} strokeWidth={1.75}/>
            <span>走进{roomType(b)}<small>3D 室内示意 · 待实景核实</small></span>
            <ChevronRight size={17}/>
          </button>}
          <Visits
            key={b.id + String(clock)}
            id={
              clock === "stairs"
                ? "library-stairs"
                : clock === "entry"
                  ? "library-entry"
                  : clock
                    ? "library-clock"
                    : b.id
            }
            name={
              clock === "stairs"
                ? "图书馆日晷侧台阶"
                : clock === "entry"
                  ? "图书馆博学厅入口"
                  : clock
                    ? "图书馆钟塔"
                    : b.n
            }
          />
        </article>
      )}
      {!walking&&!b&&<Feedback/>}
      <div className="control glass">
        <button title="朝北" onClick={() => api.current?.north()}>
          <Navigation className="compass" />
        </button>
        <button title="放大" onClick={() => api.current?.zoom(1.6)}>
          <Plus />
        </button>
        <button title="缩小" onClick={() => api.current?.zoom(1 / 1.6)}>
          <Minus />
        </button>
      </div>
      <button className="back" onClick={() => go("全景")}>
        <Scan />
        全景
      </button>
      <div className="guide">点击任意位置拉近　·　拖动旋转　·　右键平移</div>
      <div className="credits">
        示意模型　
        <a href={__SCHOOL__.source} target="_blank">
          校方地图
        </a>{" "}
        ·{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank">
          © OpenStreetMap contributors
        </a>
      </div>
    </main>
  );
}
if (!__SCHOOL__.ready)
  createRoot(document.getElementById("root")!).render(
    <main style={{ display: "grid", placeItems: "center" }}>
      <div className="glass" style={{ padding: 32 }}>
        <h2>{__SCHOOL__.name}</h2>
        <p>待采集校园地图、地形与建筑资料</p>
      </div>
    </main>,
  );
else
  Promise.all(
    ["buildings", "terrain"].map((n) =>
      fetch("./" + n + ".json?v=lake17").then((r) => r.json()),
    ),
  ).then(([bs, d]) =>
    createRoot(document.getElementById("root")!).render(
      <App bs={places(bs, d).map(b=>{
        const food:Record<string,string>={f4:"一区餐厅 · 丁香园",f300:"二区餐厅 · 玫瑰园",f298:"三区餐厅 · 紫荆园"}
        return food[b.id]?{...b,n:food[b.id],aliases:(b.aliases||"")+" "+b.n+" 食堂"}:b
      })} d={d} />,
    ),
  );

