import {photoViews} from "./photoViews"
import {interior,roomType} from "./Interior"
import {expression} from "./Companions"
import {roofProbe} from "./Roof"
import {jetpack,showJet} from "./Jetpack"
import {attachments,dress,outfit,tops} from "./Wardrobe"
import {poolTest,poolRipples,stroke,wake} from "./Swim"
import {nearest} from "./navigate"
import {poseArm,type Action} from "./signals"
import {crowd,benchState} from "./Live";
import {scooter} from "./Scooter"
import {prepareMap} from "./RoamMap"
import * as T from "three";
import type { Building } from "./scene";
import type { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
// Work in the rendered gate's own axes so a rotated booth never seals the lane.
export function gateBarriers(group:T.Group) {
  const gates = group.children.filter(o=>o.name.startsWith("gate-")).map(o=>{
    const boxes:T.Box3[]=[];
    const add=(geometry:T.BufferGeometry, matrix:T.Matrix4)=>{
      if(!geometry.boundingBox) geometry.computeBoundingBox();
      const b=geometry.boundingBox!.clone().applyMatrix4(matrix);
      if(b.max.y<.8 || b.min.y>2.05) return;
      boxes.push(b.expandByScalar(.12));
    };
    const matrix=new T.Matrix4();
    for(const mesh of o.children){
      if(mesh instanceof T.InstancedMesh){
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix);
          add(mesh.geometry,matrix);
        }
      }else if(mesh instanceof T.Mesh){
        mesh.updateMatrix();
        add(mesh.geometry,mesh.matrix);
      }
    }
    const bounds=new T.Box3();
    for(const box of boxes) bounds.union(box);
    return {boxes,bounds,x:o.position.x,z:o.position.z,c:Math.cos(o.rotation.y),s:Math.sin(o.rotation.y)};
  });
  return (x:number,z:number)=>{
    for(const g of gates){
      const dx=x-g.x,dz=z-g.z;
      const a=dx*g.c-dz*g.s,b=dx*g.s+dz*g.c;
      const hits=(r:T.Box3)=>a>=r.min.x && a<=r.max.x && b>=r.min.z && b<=r.max.z;
      if(hits(g.bounds) && g.boxes.some(hits)) return true;
    }
    return false;
  };
}
type Ring = number[][];
function inside(x: number, z: number, r: Ring) {
  let hit = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [a, b] = r[j],
      [u, v] = r[i];
    if (b > z !== v > z && x < ((u - a) * (z - b)) / (v - b) + a) hit = !hit;
  }
  return hit;
}
export function walking(
  scene: T.Scene,
  cam: T.PerspectiveCamera,
  ctrl: OrbitControls,
  bs: Building[],
  d: any,
  selectable = new T.Group(),
  swing:ReturnType<typeof import("./wangshu").garden>|null=null,
  roofGroups:T.Object3D[]=[],
) {
  const roofAt=roofProbe(roofGroups)
  let roof=0,touchdown=0
  const obstructed=gateBarriers(selectable);
  const land = d.land as Ring[][],
    water = d.water as Ring[][];
  // Restrict the ray crossing test to the edges spanning this row.
  function region(polys:Ring[][]){
    const rings=polys.map(poly=>poly.map(r=>{
      const rows=new Map<number,number[][]>()
      for(let i=0,j=r.length-1;i<r.length;j=i++){
        const [a,b]=r[j],[u,v]=r[i]
        if(b===v)continue
        const edge=[a,b,u,v]
        for(let k=Math.floor(Math.min(b,v)/8);k<=Math.floor(Math.max(b,v)/8);k++){
          if(!rows.has(k))rows.set(k,[])
          rows.get(k)!.push(edge)
        }
      }
      return (x:number,z:number)=>{
        const edges=rows.get(Math.floor(z/8))
        let hit=false
        if(edges)for(const [a,b,u,v] of edges)
          if((b>z)!==(v>z)&&x<((u-a)*(z-b))/(v-b)+a)hit=!hit
        return hit
      }
    }))
    return (x:number,z:number)=>rings.some(poly=>poly[0](x,z)&&!poly.some((h,i)=>i>0&&h(x,z)))
  }
  const onLand=region(land),inWater=region(water)
  const buildings = bs
    .filter((b) => b.p?.length > 2 && !b.feature)
    .map((b) => {
      const xs = b.p.map((p) => p[0]),
        zs = b.p.map((p) => p[1]);
      return {
        place:b, room:roomType(b),
        p: b.p,
        l: Math.min(...xs) - 0.5,
        r: Math.max(...xs) + 0.5,
        t: Math.min(...zs) - 0.5,
        b: Math.max(...zs) + 0.5,
      };
    });
  function closestRoom(x:number,z:number){
    let best=8*8, result:Building|undefined
    for(const b of buildings){
      if(!b.room||x<b.l-8||x>b.r+8||z<b.t-8||z>b.b+8)continue
      for(let i=0,j=b.p.length-1;i<b.p.length;j=i++){
        const [a,c]=b.p[j],[u,v]=b.p[i],dx=u-a,dz=v-c
        const k=T.MathUtils.clamp(((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz||1),0,1)
        const d=(x-a-k*dx)**2+(z-c-k*dz)**2
        if(d<best){best=d;result=b.place}
      }
    }
    return result
  }
  // Manual flight stops at a surface. No obstacle can change the requested height.
  function surface(x:number,z:number,fresh=false){
    if(!buildings.some(b=>x>b.l-2&&x<b.r+2&&z>b.t-2&&z<b.b+2))return 0
    return roofAt(x,z,fresh)||0
  }
  const trunks = new Map<number, number[][]>();
  for (const [x, z] of d.trees) {
    const k = Math.floor(x / 4) * 1000 + Math.floor(z / 4);
    if (!trunks.has(k)) trunks.set(k, []);
    trunks.get(k)!.push([x, z]);
  }
  // Follow both rails of each span generated by landmarks.ts. The two
  // library paths use separate geometry and are not ordinary road decks.
  const spans: {x:number;z:number;dx:number;dz:number;length:number;half:number}[]=[]
  for(const [id,width,points] of d.bridges??[]){
    if(id===837820377 || id===837821912)continue
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1], [u,v]=points[i]
      const length=Math.hypot(u-x,v-z)
      if(length>0)spans.push({x,z,dx:(u-x)/length,dz:(v-z)/length,length,half:width*.5})
    }
  }
  // Front/rear hubs sit 0.72 m from centre. Reserve half the rail base
  // plus tyre/body clearance, including while stopped or mounting.
  function railMargin(x:number,z:number,yaw:number){
    let margin=Infinity
    for(const b of spans){
      const u=x-b.x,v=z-b.z,along=u*b.dx+v*b.dz
      if(along< -1.1||along>b.length+1.1)continue
      const side=Math.abs(u*b.dz-v*b.dx)
      const space=Math.abs(side-(b.half-.16))-.215-.34
      if(space>=.72)continue
      const reach=.72*Math.abs(Math.sin(yaw)*b.dz-Math.cos(yaw)*b.dx)
      margin=Math.min(margin,space-reach)
    }
    return margin
  }
  const pavilion = bs.find(b => b.feature === "pavilion");
  const angle = pavilion?.angle ?? 0, c = Math.cos(angle), s = Math.sin(angle);
  // Match the local coordinates of the galleries in landmarks.ts.
  // Negative heights block passage, undefined defers to GIS.
  function deck(x:number,z:number) {
    let onBridge=false
    for(const span of spans){
      const a=x-span.x,b=z-span.z
      const along=a*span.dx+b*span.dz
      if(along<-.2||along>span.length+.2)continue
      const lateral=Math.abs(a*span.dz-b*span.dx)
      if(Math.abs(lateral-(span.half-.16))<.28)return -1
      if(lateral<span.half-.16 && along>=0 && along<=span.length)onBridge=true
    }
    if(onBridge)return .505
    if (!pavilion) return;
    const dx=x-pavilion.x, dz=z-pavilion.z;
    if(Math.abs(dx)>70 || Math.abs(dz)>70) return;
    const a=c*dx-s*dz, b=s*dx+c*dz;
    const A=Math.abs(a), B=Math.abs(b), r=Math.max(A,B), t=Math.min(A,B);
    if(r<=8.5){
      if(r<=5.25 || (r>8.04 && t> (b < -8 ? 1.35:1.75))) return -1;
      if(Math.abs(r-7.14)<.26 && (Math.abs(t-3.57)<.26 || Math.abs(t-7.14)<.26)) return -1;
      return 1.49;
    }
    if(A<=1.35 && b<0 && b>=-12.22) return 1.49-.15*Math.min(4,Math.floor((-b-8.477)/.706));
    if(A<=5.74 && b<=-12.22 && b>=-23.18) return .892;
    const west=Math.abs(a+51);
    if((A<=1.75 && b>8.5)||(west<=1.75 && b>=-7.8)){
      const dist=b-(west<=1.75?20.4:25.6);
      if(dist<=3.42) return Math.max(.35,1.49-.165*Math.max(0,Math.floor(dist/.38)));
    }
    if(B<=1.75 && a>=-51 && a<=16) return 1.485;
    for(let i=0;i<=3;i++){
      const u=16+7*i,v=-6*i;
      if(Math.abs(a-u)<=1.75 && b<=v+1.75 && b>=(i===3?-21.7:v-7.75)) return 1.485;
      if(i<3 && a>=u && a<=u+7 && Math.abs(b-v+6)<=1.75) return 1.485;
    }
    if((A<9 && b>-25 && b<26)||(a>=-59 && a<-8 && B<3)||(west<3 && b>-16 && b<21)||(a>8 && a<40 && b<3 && b>-25)) return -1;
  }
  function safe(x: number, z: number,allowWater=false) {
    const height=deck(x,z);
    if(height!==undefined) return height>0;
    if(obstructed(x,z)) return false;
    if(inWater(x,z)?!allowWater:!onLand(x,z))return false;
    for (const b of buildings)
      if (x > b.l && x < b.r && z > b.t && z < b.b && inside(x, z, b.p))
        return false;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const near = trunks.get(
          (Math.floor(x / 4) + i) * 1000 + Math.floor(z / 4) + j,
        );
        if (near?.some(([a, b]) => Math.hypot(x - a, z - b) < 0.72))
          return false;
      }
    return true;
  }
  function clear(x: number, z: number,allowWater=false) {
    return (
      safe(x, z,allowWater) &&
      safe(x + 0.48, z,allowWater) &&
      safe(x - 0.48, z,allowWater) &&
      safe(x, z + 0.48,allowWater) &&
      safe(x, z - 0.48,allowWater)
    );
  }
  const root = new T.Group(),
    fox = new T.Group();
  scene.add(root);
  root.add(fox);
  root.visible = false;
  const fur = new T.MeshStandardMaterial({ color: 0xd75c24, roughness: 0.85 }),
    ivory = 0xffefd1,
    black = 0x33252b;
  const coat = new T.MeshStandardMaterial({ color: 0xb71127 });
  function part(
    parent: T.Group,
    c: number | T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    geo: T.BufferGeometry = new T.SphereGeometry(1, 20, 14),
  ) {
    const m = new T.Mesh(
      geo,
      typeof c === "number" ? new T.MeshStandardMaterial({ color: c }) : c,
    );
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    if(geo instanceof T.ConeGeometry)m.userData.slot="ears"
    if(parent===fox&&z<-.35&&y<.72)m.userData.slot="tail"
    parent.add(m);
    return m;
  }
  part(fox, coat, 0, 0.74, 0, 0.36, 0.47, 0.29);
  part(fox, fur, 0, 1.35, 0, 0.56, 0.48, 0.47).userData.fit="head"
  part(fox, ivory, 0, 1.21, 0.31, 0.44, 0.24, 0.24);
  part(fox, black, 0, 1.25, 0.56, 0.078, 0.05, 0.044);
  const legs: T.Group[] = [],
    arms: T.Group[] = [];
  for (const s of [-1, 1]) {
    part(
      fox,
      fur,
      0.335 * s,
      1.74,
      0,
      0.214,
      0.49,
      0.165,
      new T.ConeGeometry(1, 1, 12),
    ).rotation.z = -s * 0.29;
    part(
      fox,
      0x65312a,
      0.336 * s,
      1.76,
      0.064,
      0.113,
      0.316,
      0.126,
      new T.ConeGeometry(1, 1, 12),
    ).rotation.z = -s * 0.29;
    const leg = new T.Group();
    leg.position.set(s * 0.155, 0.5, 0);
    fox.add(leg);
    legs.push(leg);
    part(leg, black, 0, -0.21, 0, 0.118, 0.24, 0.118).userData.fabric="pants";
    part(leg, ivory, 0, -0.38, 0.055, 0.134, 0.11, 0.19);
    const arm = new T.Group();
    arm.position.set(0.345 * s, 0.94, 0);
    fox.add(arm);
    arms.push(arm);
    part(arm, fur, 0.036 * s, -0.175, 0, 0.104, 0.235, 0.115);
    part(arm, ivory, 0.055 * s, -0.35, 0, 0.092, 0.104, 0.093);
  }
  part(fox, 0x175857, 0, 0.81, -0.26, 0.285, 0.302, 0.144);
  part(fox, 0xefbc68, 0, 0.78, -0.39, 0.145, 0.1, 0.038);
  const tail = part(fox, fur, 0.19, 0.48, -0.43, 0.159, 0.164, 0.351);
  tail.rotation.x = 0.41;
  part(fox, ivory, 0.19, 0.615, -0.72, 0.128, 0.137, 0.155).rotation.x = 0.41;
  const shade = new T.Mesh(
    new T.CircleGeometry(0.52, 32),
    new T.MeshBasicMaterial({
      color: 0x193334,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.016;
  root.add(shade);
  let u = 0,
    v = 0,
    phase = 0,
    last = 0;
  const bike=scooter()
  root.add(bike.frame)
  attachments(fox,fur)
  const wagging:T.Object3D[]=[]
  fox.traverse(o=>{if(o.userData.wags)wagging.push(o)})
  const animateFace=expression(fox)
  let lastFace=0
  function portrait(e:Event){
    const actor=fox.clone()
    actor.rotation.set(0,0,0);actor.position.set(0,0,0);actor.scale.setScalar(1)
    for(const limb of [...legs,...arms])actor.children[fox.children.indexOf(limb)].rotation.set(0,0,0)
    legs.forEach((leg,i)=>actor.children[fox.children.indexOf(leg)].position.x=(i?1:-1)*.155)
    const group=new T.Group()
    group.add(actor)
    const vehicle=bike.frame.clone()
    vehicle.scale.setScalar(1);vehicle.rotation.set(0,-1.25,0);vehicle.position.set(.72,0,0)
    group.add(vehicle)
    ;(e as CustomEvent).detail.set(group)
  }
  const clothes=dress(fox,bike.frame)
  let lookItems:number[]=[],redraw=false
  let beforeStudio:T.Vector3|null=null
  function studio(e:Event){
    const on=(e as CustomEvent).detail
    if(on&& !beforeStudio&&!sitting){
      release()
      beforeStudio=cam.position.clone().sub(ctrl.target)
      const h=fox.rotation.y+.28
      cam.position.copy(ctrl.target).add(new T.Vector3(Math.sin(h)*4.65,.68,Math.cos(h)*4.65))
    }else if(!on&&beforeStudio){
      cam.position.copy(ctrl.target).add(beforeStudio);beforeStudio=null;showJet(fox,jetColor,air)
    }
    ctrl.update();redraw=true
  }
  function style(e:Event){
    const detail=(e as CustomEvent).detail
    redraw=true
    lookItems=outfit(detail.items);clothes.apply(lookItems)
    coat.color.set(detail.tint||tops[lookItems[1]])
    notify()
  }
  const ripples=poolRipples();root.add(ripples)
  const pool=poolTest(d.fields)
  const lakeAt=(x:number,z:number)=>deck(x,z)===undefined&&inWater(x,z)
  const wet=(x:number,z:number)=>pool(x,z)||lakeAt(x,z)
  fox.add(jetpack())
  let air=false,descending=false,progress=0,base=.35,jetColor=0,blocked=false
  let thrust=0,desired=48,level=48,autoPitch=0,landingTime=2
  let edgeWait=0,hoverHold=false,hoverView=0
  const edgeDir=new T.Vector2()
  function climb(metres:number){
    if(air&&!descending&&!beforeStudio&&metres){
      // Leaving a low terrace must not snap the rider up to cruise height.
      desired=T.MathUtils.clamp(desired+metres,2.2,320)
      blocked=false
    }
  }
  const flightZone=region(land.map(p=>[p[0]]))
  function resetJet(){
    if(air){cam.fov=40;cam.updateProjectionMatrix()}
    fox.rotation.x=0;fox.rotation.order="XYZ";roof=touchdown=0
    edgeWait=hoverView=0;hoverHold=false;thrust=0;desired=level=48;autoPitch=0
    air=descending=blocked=false;progress=0;heading=undefined
    showJet(fox,jetColor,false)
  }
  function setJet(e:Event){
    const {color,preview}=(e as CustomEvent).detail
    jetColor=color
    if(preview&&beforeStudio){
      const h=fox.rotation.y
      cam.position.copy(ctrl.target).add(new T.Vector3(-Math.sin(h)*4,.28,-Math.cos(h)*4))
      ctrl.update()
    }
    showJet(fox,jetColor,air,preview);redraw=true
  }
  function toggleJet(auto?:Event|true){
    if(room)return
    if(riding||mount||jumpTime||sit||beforeStudio||descending)return
    const {x,y,z}=root.position
    if(!air){
      if(!roof&&wet(x,z))return
      const roofLaunch=roof>0
      if(auto!==true)release()
      roof=touchdown=0;base=y;air=true;heading=undefined;action=undefined
      edgeWait=thrust=0
      if(auto===true){
        // Hover exactly where support ends. Require a neutral stick or key-up
        // before accelerating so an edge hold never becomes an accidental dash.
        desired=level=y;progress=1;hoverHold=true;hoverView=1
        moving=false;notify();return
      }
      if(roofLaunch)progress=1 // No ground ascent tween when already on a roof.
      desired=level=roofLaunch?y:Math.max(y,48)
      const a=new T.Spherical().setFromVector3(cam.position.clone().sub(ctrl.target))
      a.phi=1.16;a.radius=cam.aspect<.85?7.6:6.25
      cam.position.setFromSpherical(a).add(ctrl.target);ctrl.update()
    }else if(progress===1){
      touchdown=surface(x,z,true)
      if(touchdown>y+.08||(!touchdown&&(!clear(x,z,true)||pool(x,z,1)))){
        touchdown=0;blocked=true;notify();return
      }
      base=touchdown||(deck(x,z)??.35);landingTime=T.MathUtils.clamp((y-base)/26,.22,3.6);level=y;desired=level;descending=true;blocked=false;release()
    }
    notify()
  }
  const syncPeers=crowd(scene,cam,root,fox,bike.frame,legs,arms,deck,coat,wet)
  bike.frame.visible=false
  const chairs=new Map<number,{name:string,jacket:T.MeshStandardMaterial,style:ReturnType<typeof dress>}>()
  let sit=false,sitting=false,solo=0,delay=0
  const view=new T.Vector3(),focus=new T.Vector3()
  function bench(){
    if(sit){sit=false;return}
    if(wet(root.position.x,root.position.z)||roof||air||!swing||riding||jumpTime||Math.hypot(root.position.x-438,root.position.z-1595)>22)return
    sit=true;release();solo=Date.now();delay=solo+3000;notify()
  }
  function occupants(){
    if(!swing)return
    const data=benchState()
    if(sit&&data&&!data.seat&&Date.now()>delay){sit=false;window.dispatchEvent(new Event("bench-full"))}
    const side=sit?(data?data.seat:-1):0
    if(!!side!==sitting){
      sitting=!!side;swingLift=0;heading=undefined
      fox.visible=shade.visible=!sitting
      if(sitting){
        view.copy(cam.position);focus.copy(ctrl.target)
        ctrl.target.set(438,1.42,1595)
        cam.position.set(438.6,3.06,1602)
        looking=false
      }else{cam.position.copy(view);ctrl.target.copy(focus)}
      redraw=true
      ctrl.update()
    }
    const people=(data?.others||[]).map(q=>({seat:q.seat!,items:q.items,name:q.name,tint:q.tint||"#b71127",epoch:q.epoch!}))
    if(side)people.push({seat:side,items:lookItems,name:"",tint:"#"+coat.color.getHexString(),epoch:data?.epoch||solo})
    for(const n of [-1,1] as const){
      const a=people.find(q=>q.seat===n),prev=chairs.get(n)
      if(prev&&a&&prev.name===a.name){prev.jacket.color.set(a.tint);prev.style.apply(a.items);continue}
      if(prev){swing.pair.leave(n);prev.style.dispose();prev.jacket.dispose();chairs.delete(n)}
      if(!a)continue
      const copy=fox.clone(),jacket=coat.clone()
      copy.visible=true;jacket.color.set(a.tint)
      copy.traverse(o=>{if(o instanceof T.Mesh&&o.material===coat)o.material=jacket})
      if(swing.pair.sit(n,copy)){const style=dress(copy);style.apply(a.items);chairs.set(n,{name:a.name,jacket,style})}
      else jacket.dispose()
    }
    swing.play(people[0]?.epoch||0)
  }
  let jumpTime=0
  function jump(){
    if(!room&&!air&&!riding&&mount===0&&!jumpTime&&!wet(root.position.x,root.position.z))jumpTime=.68
  }
  let riding=false, mount=0,lastSent=-1000
  let action:Action|undefined,until=0
  function express(e:Event){
    action=(e as CustomEvent).detail;until=performance.now()+2100
    notify()
  }
  // Match the four shorelines instead of a single circle around the lake label.
  const banks = ((d.wangshu ?? []) as Ring[]).map(ring=>{
    const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1])
    return {ring,left:Math.min(...xs)-18,right:Math.max(...xs)+18,
      top:Math.min(...zs)-18,bottom:Math.max(...zs)+18}
  })
  function nearbyPhoto(){
    if(!root.visible||room||air||roof||riding||mount||jumpTime||beforeStudio)return ""
    if(doorway)return photoViews(doorway.id)?doorway.id:""
    if(!photoViews("wangshu"))return ""
    const {x,z}=root.position
    if(Math.hypot(x-438,z-1595)<=26)return "wangshu"
    for(const {ring,left,right,top,bottom} of banks){
      if(x<left||x>right||z<top||z>bottom)continue
      for(let i=0,j=ring.length-1;i<ring.length;j=i++){
        const [a,b]=ring[j],dx=ring[i][0]-a,dz=ring[i][1]-b
        const t=T.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1),0,1)
        if((x-a-t*dx)**2+(z-b-t*dz)**2<=18**2)return "wangshu"
      }
    }
    return ""
  }
  function notify(){
    const loc=room?outside:root.position
    if(!room)doorway=root.visible&&!riding&&!mount&&!air&&!roof&&!sit&&!jumpTime&&!wet(loc.x,loc.z)?closestRoom(loc.x,loc.z):undefined
    window.dispatchEvent(new CustomEvent("fzu-presence",{detail:root.visible?{x:loc.x,z:loc.z,photo:nearbyPhoto(),door:doorway?.n.includes("晋江楼")?"晋江楼":doorway?.n.split("（")[0],indoor:room?.type,localX:room?root.position.x:undefined,localZ:room?root.position.z:undefined,yaw:fox.rotation.y,roof,lean:air?fox.rotation.x:0,air:air?root.position.y:0,flightSpeed:thrust?105-87*(1-thrust/5)**3:0,desired,jetColor,blocked,hoverHold,ascending:air&&!descending&&progress<1,descending,ride:riding,items:lookItems,swim:!room&&!air&&!roof&&!jumpTime&&wet(root.position.x,root.position.z),sit,action,tint:"#"+coat.color.getHexString()}:null}))
  }
  let room:ReturnType<typeof interior>|null=null, doorway:Building|undefined
  const outside=new T.Vector3(),outView=new T.Vector3()
  function leaveRoom(){
    if(!room)return
    scene.add(root)
    document.body.classList.remove("inHall")
    room.dispose();room=null;root.position.copy(outside)
    fox.rotation.y=Math.atan2(-outView.x,-outView.z)
    ctrl.maxPolarAngle=1.32;ctrl.minDistance=4;ctrl.maxDistance=19
    ctrl.target.copy(outside);ctrl.target.y+=1.15;cam.position.copy(ctrl.target).add(outView)
    heading=undefined;release();ctrl.update();redraw=true;notify()
  }
  function enterRoom(){
    if(room){leaveRoom();return}
    const photo=nearbyPhoto()
    if(photo){
      release()
      window.dispatchEvent(new CustomEvent("campus-photo",{detail:photo}))
      return
    }
    if(!root.visible||air||roof||jumpTime||riding||mount||sit||beforeStudio||wet(root.position.x,root.position.z))return
    doorway=closestRoom(root.position.x,root.position.z)
    if(!doorway)return
    outside.copy(root.position);outView.subVectors(cam.position,ctrl.target)
    room=interior(doorway,document.querySelector("main")?.classList.contains("night")??false,bs)
    document.body.classList.add("inHall")
    room.scene.add(root);root.position.set(0,0,room.spawn)
    fox.rotation.y=Math.PI;heading=undefined;release()
    ctrl.maxPolarAngle=1.755;ctrl.minDistance=2.8;ctrl.maxDistance=room.hall?11:7
    ctrl.target.set(0,room.hall?1.72:1.58,room.spawn);cam.position.copy(ctrl.target).add(new T.Vector3(0,room.hall?.69:1.21,room.hall?5.3:5.6))
    ctrl.update();redraw=true;notify()
  }
  // A place selected from the atlas must land at a usable, unambiguous
  // exterior point. Prefer long facades, skip courtyards occupied by neighbours.
  function visit(b:Building){
    if(!b||!roomType(b))return false
    const candidates=b.p.slice(1).map(([x,z],i)=>{
      const [a,c]=b.p[i],u=x-a,v=z-c
      return {x:(x+a)/2,z:(z+c)/2,u,v,len:Math.hypot(u,v)}
    }).sort((a,b)=>b.len-a.len)
    for(const {x,z,u,v,len} of candidates){
      if(len<1)continue
      for(const k of [4.6,-4.6,3,-3,6,-6,1,-1]){
        const px=x-k*v/len,pz=z+k*u/len
        if(!clear(px,pz)||wet(px,pz)||closestRoom(px,pz)!==b)continue
        start(px,pz,true)
        // Face along a clear path, with the facade at the side of the frame.
        // Only atlas visits need a heading. A walk-in keeps the original view.
        const normal=Math.atan2(px-x,pz-z)
        let best=-1
        const view=new T.Vector3()
        for(const turn of [1.77,-1.77,1.43,-1.43,2.18,-2.18,Math.PI]){
          const dx=Math.sin(normal+turn),dz=Math.cos(normal+turn)
          let ahead=0,behind=0
          while(ahead<12&&clear(px-dx*(ahead+.75),pz-dz*(ahead+.75)))ahead+=.75
          while(behind<6&&safe(px+dx*(behind+.75),pz+dz*(behind+.75)))behind+=.75
          const score=Math.min(ahead,10)+.75*behind
          if(score>best){
            best=score
            view.set(6.4*dx,1.62,6.4*dz)
          }
          if(best===14.5)break
        }
        cam.position.copy(ctrl.target).add(view)
        ctrl.update()
        enterRoom()
        return !!room
      }
    }
    return false
  }
  function change(){
    if(room)return
    if(!root.visible)return
    if(roof||air||jumpTime||sit||wet(root.position.x,root.position.z))return
    if(!riding&&railMargin(root.position.x,root.position.z,fox.rotation.y)<0){
      window.dispatchEvent(new Event("roam-rail-blocked"))
      return
    }
    release();riding=!riding
    notify()
  }
  const keys = new Set<string>();
  const release = () => {
    edgeWait=0;hoverHold=false
    keys.clear();
    u = v = 0;
  };
  const down = (e: KeyboardEvent) => {
    if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||document.querySelector("dialog[open]"))return;
    if(e.code==="KeyF"&&!e.repeat&&(doorway||room||nearbyPhoto())){e.preventDefault();enterRoom();return}
    if(e.code==="Space"&&!e.repeat){e.preventDefault();jump();return}
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      ![
        "KeyQ","KeyE",
        "KeyW",
        "KeyS",
        "KeyA",
        "KeyD",
        "ArrowUp",
        "ArrowDown",
        "ArrowRight",
        "ArrowLeft",
        "ShiftLeft",
        "ShiftRight",
      ].includes(e.code)
    )
      return;
    e.preventDefault();
    keys.add(e.code);
  };
  const up = (e: KeyboardEvent) => {
    keys.delete(e.code)
    if(!u&&!v&&![...keys].some(key=>/^(Arrow|Key[WASD])/.test(key))){hoverHold=false;edgeWait=0}
  }
  let swingLift=0,heading:number|undefined
  let looking=false
  function look(e:Event){
    const delta=(e as CustomEvent).detail
    looking=!!delta
    if(!delta)return
    const orbit=new T.Spherical().setFromVector3(cam.position.clone().sub(ctrl.target))
    orbit.theta-=delta.x*.006
    if(air&&!beforeStudio)climb(-delta.y*.65)
    else orbit.phi=T.MathUtils.clamp(orbit.phi-delta.y*.005,Math.max(.22,ctrl.minPolarAngle),Math.min(room?1.755:1.51,ctrl.maxPolarAngle))
    cam.position.setFromSpherical(orbit).add(ctrl.target)
    ctrl.update()
  }
  function relocate(e:Event){
    leaveRoom()
    sit=false;occupants()
    const {x,z,id}=(e as CustomEvent).detail
    if(!root.visible||!Number.isFinite(x)||!Number.isFinite(z))return
    heading=undefined
    jumpTime=0;action=undefined
    const atSwing=id==="wangshu-swing"||Math.hypot(x-438,z-1595)<=3
    if(atSwing)start(438,1595)
    else start(x,z,!!(e as CustomEvent).detail.exact)
    redraw=true;notify()
  }
  function start(x = 1322, z = 759, direct=false) {
    const placed = x !== 1322 || z !== 759;
    const roads: Ring[][] = [...d.roads, ...d.walk, ...d.plaza];
    const paved = (x: number, z: number) =>
      roads.some(
        (p) => inside(x, z, p[0]) && !p.slice(1).some((r) => inside(x, z, r)),
      );
    let found = false;
    if(direct&&clear(x,z)){root.position.set(x,deck(x,z)??.35,z);found=true}
    if(x===1121&&z===1713&&wet(1114.7,1703.45)){
      root.position.set(1114.7,.35,1703.45);found=true
    }
    if(x===438&&z===1595){
      // Stand outside the moving seat's arc, facing it. No implicit seat claim.
      if(clear(438,1599)){root.position.set(438,.35,1599);found=true}
      for(let r=4;r<=14&&!found;r++)for(let i=0;i<16;i++){
        const X=x+r*Math.sin(i*Math.PI/8),Z=z+r*Math.cos(i*Math.PI/8)
        if(clear(X,Z)){root.position.set(X,deck(X,Z)??.35,Z);found=true;break}
      }
    }
    const east=bs.find(b=>b.id==="gate-35" && b.x===x && b.z===z);
    if(east){
      const X=x+17*Math.sin(east.angle!),Z=z+17*Math.cos(east.angle!);
      if(clear(X,Z)){
        root.position.set(X,.35,Z);
        found=true;
      }
    }
    if(pavilion && x===pavilion.x && z===pavilion.z){
      root.position.set(x-19.8*s,.892,z-19.8*c);
      found=true;
    }
    for (let r = 0; r < 160 && !found; r += 2)
      for (let i = 0; i < 28; i++) {
        const a = (i * Math.PI) / 14,
          X = x + r * Math.cos(a),
          Z = z + r * Math.sin(a);
        if (paved(X, Z) && clear(X, Z) && nearest(X,Z).gap<6) {
          if (
            placed &&
            (r < 6 ||
              ![-6, -3, 1, 2, 3, 4].every((k) =>
                safe(X - k * Math.cos(a), Z - k * Math.sin(a)),
              ))
          )
            continue;
          root.position.set(X, deck(X,Z) ?? 0.35, Z);
          found = true;
          break;
        }
      }
    if (!found) root.position.set(1322, 0.35, 759);
    prepareMap(d,bs)
    root.visible = true;
    shade.scale.y=1;shade.rotation.z=0;moving=false;tail.rotation.y=0;wagging.forEach(o=>o.rotation.y=0);legs.forEach((l,i)=>l.position.x=(i?1:-1)*.155)
    resetJet();riding=false;mount=0;lastSent=-1000;bike.frame.visible=false
    fox.rotation.set(0,0,0,"XYZ");shade.visible=true;ripples.visible=false;fox.position.set(0,0,0)
    arms.forEach(a=>a.rotation.set(0,0,0));legs.forEach(l=>l.rotation.x=0)
    window.addEventListener("fzu-toggle-ride",change);window.addEventListener("roam-look",look);window.addEventListener("roam-express",express)
    release();
    last = 0;
    ctrl.minDistance = 4;
    ctrl.maxDistance = 19;
    ctrl.enablePan = false;
    ctrl.zoomToCursor = false;
    ctrl.target.copy(root.position);
    ctrl.target.y += 1.15;
    const spawnHeading = placed
      ? Math.atan2(x - root.position.x, z - root.position.z)
      : 1.08;
    const distance = east ? (cam.aspect < .85 ? 12 : 8) : (cam.aspect<.85?9.4:7.5);
    cam.position
      .copy(ctrl.target)
      .add(new T.Vector3(-distance * Math.sin(spawnHeading), east ? distance * .15 : 1.47, -distance * Math.cos(spawnHeading)));
    fox.rotation.y = spawnHeading;
    ctrl.update();
    window.addEventListener("roam-interior",enterRoom)
    window.addEventListener("jet-color",setJet)
    window.addEventListener("jet-toggle",toggleJet)
    window.addEventListener("roam-studio",studio)
    window.addEventListener("wardrobe-copy",portrait)
    window.addEventListener("roam-style",style)
    window.addEventListener("bench",bench)
    window.addEventListener("roam-spawn",relocate)
    heading=undefined
    window.addEventListener("roam-jump",jump)
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", release);
  }
  function stop() {
    leaveRoom();window.removeEventListener("roam-interior",enterRoom)
    resetJet()
    window.removeEventListener("jet-color",setJet)
    window.removeEventListener("jet-toggle",toggleJet)
    window.removeEventListener("roam-studio",studio);beforeStudio=null
    window.removeEventListener("wardrobe-copy",portrait)
    window.removeEventListener("roam-style",style)
    window.removeEventListener("bench",bench);sit=false;sitting=false;fox.visible=shade.visible=true
    swing?.pair.clear();swing?.play(0);chairs.forEach(a=>{a.jacket.dispose();a.style.dispose()});chairs.clear()
    window.removeEventListener("roam-spawn",relocate)
    heading=undefined
    window.removeEventListener("roam-jump",jump);jumpTime=0;fox.position.y=0
    action=undefined;window.removeEventListener("roam-express",express);root.visible = false;syncPeers(0);notify();window.removeEventListener("fzu-toggle-ride",change);window.removeEventListener("roam-look",look);looking=false
    release();
    ctrl.minDistance = 28;
    ctrl.maxDistance = 10500;
    ctrl.enablePan = true;
    ctrl.zoomToCursor = true;
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", release);
  }
  let moving = false;
  function step(t: number) {
    if (!root.visible) return false;
    if(t-lastFace>50){
      const beat=animateFace(t/1000,lookItems[4])
      if(!moving&&!sitting&&!air&&!riding&&!jumpTime&&t>until){
        for(const piece of wagging)piece.rotation.y=beat*(lookItems[4]===3?.42:.19)
        for(const [i,arm] of arms.entries())arm.rotation.z=(i?1:-1)*(.09+.07*beat)
      }
      lastFace=t;redraw=true
    }
    if(beforeStudio||document.querySelector("dialog[open]"))release();
    const elapsed=Math.max(0,(t-last)/1000)
    const dt = Math.min(0.1,elapsed);const peersMoving=room?true:syncPeers(dt)||redraw;redraw=false;
    last = t;
    if(t-lastSent>=140){lastSent=t;notify()}
    if(!room)occupants()
    if(sitting){
      release()
      // Keep both seats, posts and ropes within a stable frame, including portrait.
      const offset=cam.position.clone().sub(ctrl.target)
      const radius=Math.max(7.15,6.25/Math.max(cam.aspect,.31))
      const theta=Math.atan2(offset.x,offset.z)
      const phi=T.MathUtils.clamp(Math.atan2(Math.hypot(offset.x,offset.z),offset.y)+swingLift,.98,1.31)
      const side=T.MathUtils.smoothstep(Math.abs(Math.sin(theta)),.62,.98)
      swingLift=(phi-.61)*side
      cam.position.setFromSphericalCoords(radius,phi-swingLift,theta).add(ctrl.target)
      return true
    }
    const before=mount
    mount=T.MathUtils.clamp(mount+(riding?1:-1)*Math.min(.5,elapsed)*2.15,0,1)
    const press = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
    const dx = u + press("KeyD", "ArrowRight") - press("KeyA", "ArrowLeft"),
      dz = v + press("KeyS", "ArrowDown") - press("KeyW", "ArrowUp");
    const offset = cam.position.clone().sub(ctrl.target);
    // Bike input is steering + throttle. Walking is camera-relative.
    const steer=T.MathUtils.clamp(dx,-1,1)
    const throttle=T.MathUtils.clamp(-dz,-.45,1)
    const turn=-steer*(2.42-1.08*Math.abs(throttle))*dt
    if(riding&&(steer||throttle)){
      if(turn){
        const steps=Math.ceil(Math.abs(turn)/.025),{x,z}=root.position
        const minimum=Math.min(0,railMargin(x,z,fox.rotation.y))
        for(let i=0;i<steps;i++){
          const next=fox.rotation.y+turn/steps
          if(railMargin(x,z,next)<minimum)break
          fox.rotation.y=next
        }
      }
      const radius=Math.hypot(offset.x,offset.z)
      const behind=Math.atan2(-offset.x,-offset.z)
      const angle=fox.rotation.y-behind
      const follow=looking?behind:behind+Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*10))
      offset.x=-Math.sin(follow)*radius
      offset.z=-Math.cos(follow)*radius
      cam.position.copy(ctrl.target).add(offset)
    }
    if(riding||(!dx&&!dz))heading=undefined
    else heading??=Math.atan2(offset.x,offset.z)
    const delta = riding?new T.Vector3(Math.sin(fox.rotation.y),0,Math.cos(fox.rotation.y))
      .multiplyScalar(dt*throttle*(press("ShiftLeft","ShiftRight")?21:16)*mount)
      :new T.Vector3(dx, 0, dz)
      .clampLength(0, 1)
      .applyAxisAngle(new T.Vector3(0, 1, 0), heading??Math.atan2(offset.x, offset.z))
      .multiplyScalar(dt * (room?4.2:12.5+mount*8.5));
    if(air){
      const pos=root.position,old=pos.clone()
      if(!delta.lengthSq())hoverHold=false
      const cruise=progress===1&&!descending&&!hoverHold
      progress=T.MathUtils.clamp(progress+(descending?-dt/landingTime:dt/2),0,1)

      if(!cruise||!delta.lengthSq())thrust=0
      if(cruise&&delta.lengthSq()>0){
        // Cubic ease-out: positive, decreasing acceleration, zero at cruise.
        thrust=Math.min(5,thrust+dt)
        delta.multiplyScalar((105-87*(1-thrust/5)**3)/12.5)
        const allowed=(x:number,z:number)=>(flightZone(x,z)||inWater(x,z))&&(pos.y>155||surface(x,z)<=pos.y+.03)
        const steps=Math.max(1,Math.ceil(delta.length()/.38))
        delta.divideScalar(steps)
        blocked=false
        for(let i=0;i<steps;i++){
          if(allowed(pos.x+delta.x,pos.z+delta.z)){pos.x+=delta.x;pos.z+=delta.z;continue}
          if(delta.x&&allowed(pos.x+delta.x,pos.z))pos.x+=delta.x
          if(delta.z&&allowed(pos.x,pos.z+delta.z))pos.z+=delta.z
          blocked=true;thrust=0;break
        }
      }
      climb((Number(keys.has("KeyE"))-Number(keys.has("KeyQ")))*dt*65)
      if(cruise&&desired<level){
        const floor=surface(pos.x,pos.z)
        if(floor&&desired<floor+.25)desired=Math.min(level,floor+.25)
      }
      level+=T.MathUtils.clamp(desired-level,-dt*85,dt*85)
      const ease=T.MathUtils.smoothstep(progress,0,1)
      if(!beforeStudio){
        if(moving||Math.abs(desired-base)>.01||descending)hoverView=Math.max(0,hoverView-dt*2)
        const pitch=.43*T.MathUtils.smoothstep(level,55,300)*ease*(1-hoverView)
        if(pitch!==autoPitch){
          const orbit=new T.Spherical().setFromVector3(offset)
          orbit.phi=T.MathUtils.clamp(orbit.phi+autoPitch-pitch,.28,1.32)
          cam.position.setFromSpherical(orbit).add(ctrl.target)
          autoPitch=pitch
        }
      }
      cam.fov=beforeStudio?40:40+21*ease*(1-hoverView)
      pos.y=base+(level-base)*ease
      const diff=pos.clone().sub(old)
      ctrl.target.add(diff);cam.position.add(diff)
      moving=Math.hypot(diff.x,diff.z)>.001
      if(moving){
        const a=Math.atan2(diff.x,diff.z)-fox.rotation.y
        fox.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*(1-Math.exp(-dt*12))
      }
      shade.visible=false;ripples.visible=false
      fox.rotation.order="YXZ"
      const lean=moving && !beforeStudio ? Math.PI/6 : 0
      fox.rotation.x=T.MathUtils.lerp(fox.rotation.x,lean,1-Math.exp(-dt*7))
      fox.rotation.z=0;fox.position.y=.045*Math.sin(t*.004)*progress
      legs.forEach((l,i)=>{
        l.rotation.x=(i?.28:.51)*progress
        arms[i].rotation.x=.22*progress;arms[i].rotation.z=(i?1:-1)*.5*progress
      })
      showJet(fox,jetColor,true,!!beforeStudio)
      if(progress===0){
        const landed=touchdown;resetJet();roof=landed;shade.visible=!!roof||!wet(pos.x,pos.z);notify()
      }
      return true
    }
    const swimming=!room&&!roof&&!jumpTime&&wet(root.position.x,root.position.z)
    if(swimming)delta.clampLength(0,dt*(lakeAt(root.position.x,root.position.z)?6:2.55))
    if(delta.lengthSq()===0)edgeWait=0
    const posing=!!action
    if(posing&&performance.now()>until)action=undefined
    if (!swimming&&!jumpTime&&!posing&&delta.lengthSq() === 0 && !moving && before===mount && !(riding&&(steer||Math.abs(fox.rotation.z)>.001))) return peersMoving;
    const pos = root.position;
    const old = pos.clone();
    let edge=false
    const move=(x:number,z:number)=>{
      if(room){if(!room.free(x,z))return false;pos.set(x,0,z);return true}
      if(roof){
        if(edge)return false
        const y=roofAt(x,z)
        if(!y||y<3||pos.y-y>1.5){
          // Stop at the last supported centimetre, independent of frame length.
          let lo=0,hi=1
          for(let i=0;i<6;i++){
            const k=(lo+hi)*.5
            const h=roofAt(pos.x+(x-pos.x)*k,pos.z+(z-pos.z)*k)
            if(h&&h>=3&&pos.y-h<=1.5&&h-pos.y<=.48)lo=k
            else hi=k
          }
          if(lo*Math.hypot(x-pos.x,z-pos.z)>.005){
            pos.x+=(x-pos.x)*lo;pos.z+=(z-pos.z)*lo
          }
          edge=true;return false
        }
        if(y-pos.y>.48){
          const reach=2.6/Math.max(.001,Math.hypot(x-pos.x,z-pos.z))
          const ahead=roofAt(pos.x+(x-pos.x)*reach,pos.z+(z-pos.z)*reach)
          if(ahead!==undefined&&ahead<pos.y-1.5)edge=true
          return false
        }
        roof=y;pos.set(x,y,z);return true
      }
      const y=deck(x,z) ?? .35;
      if(Math.abs(y-pos.y)>.38 || !clear(x,z,true)) return false;
      if((riding||mount>0)&&pool(x,z,1.1))return false
      if(riding&&railMargin(x,z,fox.rotation.y)<0)return false
      if(mount>.3){
        const a=delta.lengthSq()?Math.atan2(delta.x,delta.z):fox.rotation.y
        for(const sign of [-1,1])if(!safe(x+sign*.88*Math.sin(a),z+sign*.88*Math.cos(a),true))return false
      }
      pos.set(x,y,z);
      return true;
    };
    const count=Math.max(1,Math.ceil(delta.length()/.27))
    delta.divideScalar(count)
    for(let i=0;i<count;i++)if(!move(pos.x+delta.x,pos.z+delta.z)){
      if(delta.x) move(pos.x+delta.x,pos.z);
      if(delta.z) move(pos.x,pos.z+delta.z);
    }
    if(room?.exit(pos.x,pos.z)){leaveRoom();return true}
    const diff = pos.clone().sub(old);
    cam.position.add(diff);
    ctrl.target.add(diff);
    if((riding||mount>0)&&lakeAt(pos.x,pos.z)){
      riding=false;mount=0;bike.frame.visible=false;release();notify()
    }
    if(edge&&!jumpTime&&Math.hypot(dx,dz)>.35){
      const direction=new T.Vector2(delta.x,delta.z).normalize()
      if(direction.dot(edgeDir)<.85)edgeWait=0
      edgeDir.copy(direction)
      // Dwell starts only after motion stops at the ledge, never on approach.
      if(diff.lengthSq()<1e-8)edgeWait+=dt
      else edgeWait=0
      if(edgeWait>=.55){toggleJet(true);return true}
    }else edgeWait=0
    moving = diff.lengthSq() > 1e-8;
    jumpTime=Math.max(0,jumpTime-dt)
    const lift=9.8*jumpTime*(.68-jumpTime)
    phase += diff.length() * 2.6;
    const stride = moving ? Math.sin(phase)*.59*(1-mount):0
    legs.forEach((l,i)=>{
      l.rotation.x=(i?stride:-stride)-mount*.97-lift*(i?.72:.27)
      l.position.x=(i?1:-1)*(.155+.137*mount)
      arms[i].rotation.z=poseArm(action,i,performance.now())
      arms[i].rotation.x=arms[i].rotation.z?0:-(i?stride:-stride)*.72-mount*1.38
    })
    fox.position.y=lift+.53*mount+.19*Math.sin(mount*Math.PI)+(moving?.05*Math.abs(Math.sin(phase))*(1-mount):0)
    tail.rotation.y=stride*.34
    for(const piece of wagging)piece.rotation.y=stride*.21
    const yaw=!riding&&moving?Math.atan2(diff.x,diff.z):fox.rotation.y
    const angle=Math.atan2(Math.sin(yaw-fox.rotation.y),Math.cos(yaw-fox.rotation.y))
    fox.rotation.y+=angle*(mount>.5?1-Math.exp(-dt*15):1)
    fox.rotation.z=T.MathUtils.lerp(fox.rotation.z,riding?mount*steer*.15:0,1-Math.exp(-dt*11))
    bike.frame.visible=mount>0
    bike.frame.rotation.copy(fox.rotation)
    bike.frame.scale.setScalar(mount)
    bike.spin(diff.length())
    shade.scale.y=1+mount*.7
    shade.rotation.z=fox.rotation.y
    shade.visible=!!room||!!roof||jumpTime>0||!wet(pos.x,pos.z)
    if(!shade.visible){
      stroke(fox,legs,arms,t,moving);wake(ripples,fox.rotation.y,t,moving)
    }else{ripples.visible=false;fox.rotation.order="XYZ";fox.rotation.x=0}
    return true;
  }
  return {
    root,
    // Shorten only the rendered boom. The player's orbit, altitude and
    // touch direction stay unchanged when the wall moves out of view.
    shorten(){
      if(!root.visible||sitting||beforeStudio||room)return false
      const target=ctrl.target,v=cam.position.clone().sub(target)
      const {x,y,z}=target
      let t=1
      for(const b of buildings){
        if(Math.max(x,cam.position.x)<b.l||Math.min(x,cam.position.x)>b.r||
           Math.max(z,cam.position.z)<b.t||Math.min(z,cam.position.z)>b.b)continue
        if(y>3&&y>Math.max(b.place.h+4,roof||0)&&!air)continue
        if(air&&y>155)continue
        for(let i=0,j=b.p.length-1;i<b.p.length;j=i++){
          const [a,c]=b.p[j],[l,r]=b.p[i],u=l-a,w=r-c,d=v.x*w-v.z*u
          if(Math.abs(d)<1e-6)continue
          const f=((a-x)*w-(c-z)*u)/d,g=((a-x)*v.z-(c-z)*v.x)/d
          if(g<0||g>1||f<=0||f>t)continue
          if(y>3&&y+f*v.y>surface(x+v.x*f,z+v.z*f)+.1)continue
          t=f
        }
      }
      if(t===1)return false
      const boom=Math.max(.02,t-.62/v.length())
      cam.position.copy(target).addScaledVector(v,boom)
      const h=cam.position.distanceTo(target)
      if(h<3.85)cam.position.y+=Math.sqrt(3.85*3.85-h*h)
      cam.lookAt(target);cam.updateMatrixWorld()
      return true
    },
    get indoors(){return room},
    visit,
    get seated(){return sitting},
    start,
    stop,
    step,
    stick: (x: number, z: number) => {
      if(!x&&!z){edgeWait=0;hoverHold=false}
      u = x;
      v = z;
    },
    color: (c: string) => coat.color.set(c),
  };
}
