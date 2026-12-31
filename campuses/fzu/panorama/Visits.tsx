import {Stories} from "./Stories";
import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {DoorOpen, Move, ArrowLeft, Smartphone, LoaderCircle} from "lucide-react";
import {Feedback} from "./Feedback";
import * as T from "three";
import "./visits.css";
import {media} from "./media"
const views:Record<string,string[][]>=media ? {
  w981986715:[["室内篮球场",media+"/gym-interior-360.jpg"]],
  w938330355:[["楼前广场",media+"/view-0546.webp"],["红色入口",media+"/view-0545.webp"],["街对面",media+"/view-0547.webp"]],
  wangshu:[["林荫步道",media+"/view-0941.webp"],["草坪",media+"/view-0942.webp"]]
} : {}
function Panorama({ src,gyro,disable }: { src: string;gyro:boolean;disable:()=>void }) {
  const control=useRef<(dx:number,dy:number)=>void>(()=>{})
  useEffect(()=>{
    if(!gyro)return
    let last:number[]|undefined
    const timeout=setTimeout(disable,3500)
    function sense(e:DeviceOrientationEvent){
      if(e.alpha==null||e.beta==null||e.gamma==null)return
      clearTimeout(timeout)
      const r=Math.PI/180
      const forward=new T.Vector3(0,0,-1).applyEuler(new T.Euler(e.beta*r,e.gamma*r,e.alpha*r,"ZXY"))
      const h=Math.atan2(forward.x,forward.y),v=Math.asin(T.MathUtils.clamp(forward.z,-1,1))
      if(last){
        const dx=h-last[0]
        control.current(Math.atan2(Math.sin(dx),Math.cos(dx)),v-last[1])
      }
      last=[h,v]
    }
    window.addEventListener("deviceorientation",sense)
    return ()=>{clearTimeout(timeout);window.removeEventListener("deviceorientation",sense)}
  },[gyro])
  const ref = useRef<HTMLCanvasElement>(null);
  const [status, set] = useState("正在载入实景…");
  useEffect(() => {
    const canvas = ref.current!,
      renderer = new T.WebGLRenderer({ canvas, antialias: true });
    const world = new T.Scene(),
      camera = new T.PerspectiveCamera(73, 1, 0.1, 110);
    const sphere = new T.SphereGeometry(50, 96, 48);
    sphere.scale(-1, 1, 1);
    const mat = new T.MeshBasicMaterial({color:0x123438});
    world.add(new T.Mesh(sphere, mat));
    let yaw = src.includes("view-")?Math.PI:0,
      pitch = src.includes("054")?.22:-0.12,
      closed = false;
    function draw() {
      camera.lookAt(
        Math.cos(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.sin(yaw) * Math.cos(pitch),
      );
      camera.updateProjectionMatrix();
      renderer.render(world, camera);
    }
    function resize() {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      camera.aspect = canvas.clientWidth / canvas.clientHeight;
      draw();
    }
    const obs = new ResizeObserver(resize);
    obs.observe(canvas);
    const tex = new T.TextureLoader().load(
      src,
      (t) => {
        if (closed) {
          t.dispose();
          return;
        }
        t.colorSpace = T.SRGBColorSpace;
        mat.color.set(0xffffff);
        mat.map = t;
        mat.needsUpdate = true;
        resize();
        set("");
      },
      undefined,
      () => set("暂时无法载入实景，请退出后重试"),
    );
    const pts = new Map<number, number[]>();
    const span = () => {
      const [a, b] = Array.from(pts.values());
      return b ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0;
    };
    function adjust(dx: number, dy: number, zoom: number) {
      yaw += dx;
      pitch = T.MathUtils.clamp(pitch + dy, -1.48, 1.48);
      camera.fov = T.MathUtils.clamp(camera.fov + zoom, 32, 94);
      draw();
    }
    control.current=(x,y)=>adjust(x,y,0)
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
    };
    canvas.onpointermove = (e) => {
      const a = pts.get(e.pointerId);
      if (!a) return;
      const before = span();
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) adjust(0, 0, (before - span()) * 0.16);
      else adjust((a[0] - e.clientX) * 0.004, (e.clientY - a[1]) * 0.004, 0);
    };
    canvas.onlostpointercapture =
      canvas.onpointerup =
      canvas.onpointercancel =
        (e) => {
          pts.delete(e.pointerId);
        };
    canvas.onwheel = (e) => {
      e.preventDefault();
      adjust(0, 0, e.deltaY * 0.045);
    };
    canvas.onkeydown = (e) => {
      const k = e.key;
      if (k.startsWith("Arrow")) {
        e.preventDefault();
        adjust(
          k === "ArrowRight" ? 0.1 : k === "ArrowLeft" ? -0.1 : 0,
          k === "ArrowUp" ? 0.1 : k === "ArrowDown" ? -0.1 : 0,
          0,
        );
      }
    };
    canvas.focus();
    return () => {
      closed = true;
      obs.disconnect();
      tex.dispose();
      mat.dispose();
      sphere.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [src]);
  return (
    <>
      <canvas
        ref={ref}
        aria-busy={!!status}
        tabIndex={0}
        aria-label="校园实景，拖动或使用方向键环顾，滚轮或双指缩放"
      />
      <span role="status" className={status?"panHint pending":"panHint ready"}>
        {status.startsWith("正在")?<LoaderCircle size={18}/>:<Move size={16}/>}
        {status || "拖动环顾 · 滚轮或双指缩放"}
      </span>
    </>
  );
}
export function Visits({ id, name }: { id: string; name: string }) {
  const list=views[id==="wangshu-swing"?"wangshu":id]
  const [index,view]=useState(0),[gyro,enable]=useState(false),[hint,warn]=useState("")
  const inside=list?.[index]
  function disable(){enable(false);warn("未收到方向数据，可拖动环顾")}
  async function sensor(){
    warn("")
    if(gyro){enable(false);return}
    try{
      const api=window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>}
      if(!api||!window.isSecureContext)return disable()
      if(api.requestPermission&&await api.requestPermission()!=="granted")return disable()
      if(dialog.current?.open)enable(true)
    }catch{disable()}
  }
  const [open,show]=useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(()=>{if(open)dialog.current?.showModal();else dialog.current?.close()},[open])
  function close(){show(false);enable(false);warn("");view(0)}
  return (
    <>
      <section className="placeActions">
        <Stories key={id} id={id} name={name}/>
        {inside && (
          <button className="enterRoom" onClick={() => show(true)}>
            <DoorOpen size={17} />
            {id==="w981986715"?"进入室内全景":"进入实景全景"}
          </button>
        )}
        <Feedback initial={id}/>
      </section>
      {createPortal(
        <dialog ref={dialog} aria-label={inside?.[0]} className="placeDialog roomView"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
        >
          {open && inside ? (
            <>
              <Panorama key={inside[1]} src={inside[1]} gyro={gyro} disable={disable} />
              {list.length>1&&<div role="group" className="viewStrip" aria-label="全景视点">
                {list.map(([label,url],i)=><button key={url} aria-pressed={i===index} onClick={()=>view(i)}>{label}</button>)}
              </div>}
              <button className="panGyro" aria-label={gyro?"关闭体感":"体感看景"} aria-pressed={gyro} onClick={sensor}>
                <Smartphone size={17}/><span>{gyro?"关闭体感":"体感看景"}</span>
              </button>
              {hint&&<small className="panStatus" role="status">{hint}</small>}
              <section className="roomBar">
                <button onClick={close}>
                  <ArrowLeft size={17} />
                  返回校园
                </button>
                <strong>{inside[0]}</strong>
                <span>360° 实景</span>
              </section>
            </>
          ) : null}
        </dialog>,
        document.body,
      )}
    </>
  );
}
