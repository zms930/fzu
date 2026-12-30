import {cast as profiles,pigment,slots,normalizeLook} from "./catalog.mjs"
import {expression} from "./Companions"
import {details} from "./Companions"
import {jetpack,showJet,deployPack} from "./Jetpack"
import {RallySync} from "./RallySync"
import {rallyPeers} from "./RallyPeers"
import type {Room} from "./FriendRoom"
import { cue, mistake, suggestedLane } from "./cue";
import { eastCourse } from "./eastCourse";
import { sprint, goal, hz } from "./sprint.mjs";
import * as T from "three";
import { campusRide } from "./scene";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
const dark = 0x183348,
  white = 0xfff7dd,
  red = 0xf24932,
  blue = 0x10889c,
  yellow = 0xffbd32,
  fur = 0xff852a;
export type Phase = "ready" | "play" | "pause" | "caught" | "over" | "finish";
export function race(
  canvas: HTMLElement,
  update: (
    p: Phase,
    m: number,
    coins: number,
    msg: string,
    ms: number,
    miss: number,
    velocity:number,effect:string,seconds:number,combo:number,record:number,verdict:string,splits:number[],bonus:number,airCoins:number,
  ) => void,
  finish: (log: [number, string][],ticks:number) => void,
) {
  const { renderer, marks, scene: campus } = campusRide;
  const scene = new T.Group(),
    cam = new T.PerspectiveCamera(55, 1, 0.1, 290);
  campusRide.start();
  campus.add(scene);
  // The decorative east promenade crosses the GIS carriageway near the bend.
  const avenue = campus.getObjectByName("east-median");
  const priorAvenue = avenue?.visible;
  let aerial=false
  const cells: (() => void)[] = [];
  const restore: (() => void)[] = [];
  campus.updateMatrixWorld(true);
  // Cull widely distributed batches in world space without rebuilding the map.
  campus.traverseVisible((o) => {
    if (!(o instanceof T.InstancedMesh) || o.count < 250) return;
    o.computeBoundingSphere();
    if (!o.boundingSphere || o.boundingSphere.radius < 240) return;
    const count = o.count,
      matrices = o.instanceMatrix.array.slice(),
      colors = o.instanceColor?.array.slice();
    const centers = new Float32Array(count * 2);
    const p = new T.Vector3();
    for (let i = 0; i < count; i++) {
      p.fromArray(matrices, i * 16 + 12).applyMatrix4(o.matrixWorld);
      centers[i * 2] = p.x;
      centers[i * 2 + 1] = p.z;
    }
    const refresh = () => {
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    };
    cells.push(() => {
      let n = 0;
      for (let i = 0; i < count; i++) {
        if (
          Math.abs(centers[i * 2] - scene.position.x) >
            (aerial?540:sector === 0 ? 530 : 235) ||
          Math.abs(centers[i * 2 + 1] - scene.position.z) >
            (aerial?540:sector === 0 ? 530 : 235)
        )
          continue;
        o.instanceMatrix.array.set(
          matrices.subarray(i * 16, i * 16 + 16),
          n * 16,
        );
        if (colors && o.instanceColor)
          o.instanceColor.array.set(colors.subarray(i * 3, i * 3 + 3), n * 3);
        n++;
      }
      o.count = n;
      refresh();
    });
    restore.push(() => {
      o.count = count;
      o.instanceMatrix.array.set(matrices);
      if (o.instanceColor && colors) o.instanceColor.array.set(colors);
      refresh();
    });
  });
  let sector = -1;
  let course="east"
  let { position, gate, arrival, heading } = eastCourse(marks);
  function selectCourse(id:string){
    if(phase!=="ready"||course===id)return
    course=id
    ;({position,gate,arrival,heading}=eastCourse(marks,id))
    sector=-1
  }
  const boardTime = 1.16,
    introTime = boardTime + 3.85;
  let replayIntro=false,airCoins=0;
  let intro = 0, entryLane=0;
  function bearing(d: number) {
    const dir = position(d + 5).sub(position(d - 5));
    return Math.atan2(-dir.x, -dir.z);
  }
  function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const o = new T.Group();
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  const cube = new T.BoxGeometry(),
    ball = new T.SphereGeometry(0.5, 16, 10),
    cone = new T.ConeGeometry(0.5, 1, 12),
    cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 18);
  const mats = new Map<number, T.MeshStandardMaterial>();
  function part(
    o: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    g: T.BufferGeometry = cube,
  ) {
    if (!mats.has(color))
      mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.75 }));
    const m = new T.Mesh(g, mats.get(color));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    o.add(m);
    return m;
  }
  function blob(
    o: T.Object3D,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
  ) {
    return part(o, c, x, y, z, w, h, d, ball);
  }
  function wheel(o: T.Object3D, x: number, z: number) {
    for (const [col, size, len] of [
      [dark, 0.56, 0.18],
      [0xb2caca, 0.37, 0.2],
      [blue, 0.17, 0.22],
    ])
      part(o, col, x, 0.29, z, size, len, size, cylinder).rotation.z =
        Math.PI / 2;
  }
  const world = group(scene);
  // Foreground starting grid continues the roadway beyond the cropped campus edge.
  const grid = group(campus);
  grid.position.copy(gate(0, 0, 0));
  grid.rotation.y = Math.PI * 0.6;
  part(grid, 0x686f70, 0, 0.395, 153, 440, 0.14, 228);
  for (let j = -14; j <= 14; j++) {
    part(grid, white, j * 9, 0.477, 48, 4.7, 0.014, 0.25);
    part(grid, 0xd3c78f, j * 9, 0.48, 90, 4.7, 0.02, 0.3);
  }
  batch(grid);
  const lines = Array.from({ length: 36 }, (_, i) =>
    part(world, i % 2 ? 0xffde70 : 0xffde70, 0, 0, 0, 0.11, 0.025, 2.8),
  );
  function batch(o: T.Group) {
    const list: T.BufferGeometry[] = [];
    for (const m of o.children as T.Mesh<
      T.BufferGeometry,
      T.MeshStandardMaterial
    >[]) {
      m.updateMatrix();
      const g = m.geometry.clone().applyMatrix4(m.matrix);
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3)
        m.material.color.toArray(colors, i);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      list.push(g);
    }
    o.clear();
    o.add(
      new T.Mesh(
        mergeGeometries(list),
        new T.MeshStandardMaterial({ vertexColors: true }),
      ),
    );
  }
  const bike = group(scene),
    rider = group(scene),
    shadow = blob(scene, 0x354b59, 0, 0.025, 0, 1.18, 0.025, 2.25);
  for (const s of [-1, 1]) {
    wheel(bike, 0, s * 0.71);
    part(bike, dark, s * 0.32, 1.11, -0.57, 0.07, 0.46, 0.07).rotation.z =
      -s * 0.34;
    blob(bike, dark, s * 0.41, 1.31, -0.57, 0.21, 0.15, 0.1);
  }
  part(bike, blue, 0, 0.36, 0, 0.55, 0.15, 1.38);
  blob(bike, blue, 0, 0.57, 0.43, 0.76, 0.66, 1.18);
  blob(bike, dark, 0, 0.87, 0.34, 0.67, 0.21, 0.95);
  blob(bike, blue, 0, 0.81, -0.63, 0.72, 1.06, 0.39);
  part(bike, dark, 0, 1.18, -0.57, 0.96, 0.08, 0.09);
  part(bike, red, 0, 0.68, 1, 0.42, 0.14, 0.065);
  part(bike, white, 0, 0.49, 1, 0.33, 0.15, 0.04);
  // Small paired turbine nozzles and tapered exhaust, local to the scooter.
  const jets=group(bike)
  const tails:T.Group[]=[]
  const hot=new T.MeshBasicMaterial({color:0xff6923,transparent:true,opacity:.50,depthWrite:false})
  const flare=new T.MeshBasicMaterial({color:0xffb627,transparent:true,opacity:.60,depthWrite:false})
  const sparks:T.Mesh[]=[]
  const core=new T.MeshBasicMaterial({color:0xffef96})
  for(const sign of [-1,1]){
    const nacelle=group(jets,sign*.41,.51,.64)
    part(nacelle,dark,0,0,0,.314,.63,.314,cylinder).rotation.x=Math.PI/2
    part(nacelle,0xdf9e43,0,0,.28,.337,.11,.337,cylinder).rotation.x=Math.PI/2
    const flame=group(nacelle,0,0,.32);tails.push(flame)
    for(const [material,len,w] of [[hot,1.55,.31],[flare,1.27,.262],[core,.86,.185]] as const){
      const m=new T.Mesh(cone,material)
      m.scale.set(w,len,w);m.rotation.x=Math.PI/2;m.position.z=len/2
      flame.add(m)
    }
    for(let j=0;j<6;j++){
      const spark=new T.Mesh(ball,j%2?core:flare)
      sparks.push(spark);flame.add(spark)
    }
    for(let j=0;j<3;j++){
      part(nacelle,j===0?yellow:white,sign*(.29-.043*j),.055,.02+j*.145,.72-j*.12,.066,.14).rotation.z=sign*.19
    }
  }
  jets.visible=false
  const head = group(rider, 0, 0.94, 0);
  const cast = group(scene);
  cast.add(bike, rider, shadow);
  // A separate display stand keeps the preview in front of trees in the high-angle shots.
  const podium=group(cast,.25,0,.44)
  const disk=new T.CylinderGeometry(.5,.5,1,56)
  part(podium,0x123348,0,-.15,0,2.55,.20,3.65,disk)
  part(podium,0x63f6d8,0,-.052,0,2.56,.048,3.66,disk)
  part(podium,0x235467,0,-.022,0,2.48,.045,3.58,disk)
  for(const x of [-.82,-.68,-.54])part(podium,0xffd565,x,.002,0,.075,.006,1.22).rotation.y=-.21

  const legs: T.Group[] = [],
    paws: T.Mesh[] = [];
  const pawShadow = blob(cast, 0x364948, 0, 0.023, 0, 0.72, 0.024, 0.54);
  const shirt = blob(rider, 0xffae19, 0, 0.37, 0, 0.68, 0.87, 0.56);
  const pack=jetpack()
  pack.rotation.y=Math.PI
  pack.position.set(0,-.465,.015)
  rider.add(pack)
  const faceShell=blob(head, fur, 0, 0, 0, 0.98, 0.84, 0.86);
  const muzzle=blob(head, white, 0, -0.12, -0.29, 0.75, 0.46, 0.38);
  const nose=blob(head, dark, 0, -0.09, -0.49, 0.13);
  const hat = blob(head, 0x0b9c99, 0, 0.244, 0, 1.045, 0.608, 0.965);
  const brim = blob(head, 0x146470, 0, 0.169, -0.367, 0.88, 0.086, 0.51);
  const patch = blob(head, 0x13586a, 0, 0.25, 0.465, 0.40, 0.15, 0.06);
  const tears: T.Mesh[] = [],
    arms: T.Mesh[] = [];
  for (const s of [-1, 1]) {
    part(head, fur, s * 0.34, 0.52, 0, 0.35, 0.49, 0.32, cone).rotation.z =
      -s * 0.18;
    tears.push(blob(head, 0x42cfff, s * 0.24, -0.17, -0.46, 0.115, 0.21, 0.09));
    const arm=blob(rider,0xffae19,s*.36,.36,-.27,.224,.224,.72)
    arm.material=shirt.material
    arms.push(arm)
    blob(arm,0xfff3d8,0,0,.307,.91,.91,.13)
    blob(arm,0xffd481,0,0,.24,1,1,.048)
    const leg = group(rider, s * 0.294, 0, 0);
    legs.push(leg);
    blob(leg, 0x193449, 0, -0.175, 0, 0.235, 0.51, 0.265);
    blob(leg, white, 0, -0.41, -0.04, 0.26, 0.148, 0.34);
    blob(leg, blue, 0, -0.45, -0.04, 0.264, 0.06, 0.34);
    paws.push(blob(rider, white, 0, 0, 0, 0.207));
    part(
      head,
      0xffce9b,
      s * 0.34,
      0.545,
      -0.077,
      0.19,
      0.29,
      0.12,
      cone,
    ).rotation.z = -s * 0.18;
  }
  const mouth = blob(head, 0x531928, 0, -0.242, -0.485, 0.235, 0.18, 0.08);
  const tongue = blob(head, 0xfd787c, 0, -0.288, -0.528, 0.144, 0.062, 0.035);
  const streams = [-1, 1].flatMap((side) =>
    Array.from({ length: 4 }, () =>
      blob(head, 0x67dfff, side * 0.245, 0, -0.468, 0.075, 0.15, 0.069),
    ),
  );
  const puff = blob(head, white, 0, 0.58, 0, 0.24);
  const band = blob(head, 0xec574e, 0, 0.166, 0, 1.03, 0.182, 0.945);
  const flower = group(head, 0.34, 0.235, -0.313);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    blob(flower, white, 0.112 * Math.cos(a), 0.112 * Math.sin(a), 0, 0.15);
  }
  blob(flower, yellow, 0, 0, -0.07, 0.143);
  const collar = blob(rider, white, 0, 0.663, 0, 0.564, 0.125, 0.465);
  const zip = part(rider, white, 0, 0.385, -0.275, 0.033, 0.414, 0.035);
  const tour=(localStorage.getItem("fzu:tour40")||"").split(",").length>=6
  const gold=group(bike)
  function stripes(){
    if(gold.children.length)return
    for(const s of [-1,1]){
      for(let j=0;j<2;j++)part(gold,0xffce40,s*.148,.705-j*.095,1.045,.32,.067,.024).rotation.z=s*.41
      part(gold,0xffde69,s*.377,.62,.44,.024,.058,.52).rotation.x=.19
    }
  }
  if(Number(localStorage.getItem("fzu:combo40"))>=3)stripes()
  if(tour)for(const s of [-1,1]){
    blob(bike,0x84e49a,s*.109,.88,.966,.14,.31,.06).rotation.z=-s*.65
    blob(bike,0x84e49a,s*.381,.59,.38,.03,.21,.39).rotation.x=.43
  }
  const vehicle=mats.get(blue)!.clone()
  bike.traverse(o=>{if(o instanceof T.Mesh&&o.material===mats.get(blue))o.material=vehicle})
  blob(bike,0xfff5c7,0,1.05,-.798,.36,.27,.12)
  for(const side of [-1,1]){
   blob(bike,0xffbb44,side*.26,.9,-.77,.105)
   part(bike,white,side*.369,.53,.46,.025,.065,.41)
  }
  const ears=head.children.filter(o=>Math.abs(o.position.y-.52)<.001||Math.abs(o.position.y-.545)<.001)
  const techCollar=group(rider)
  const audioGear=group(head)
  const coolGear=group(head)
  const showDetails=details(head,mats.get(fur)!,true)
  let puppySmile:T.Object3D|undefined
  head.traverse(part=>{if(part.userData.puppySmile)puppySmile=part})
  for(const a of [-1,1]){
    blob(audioGear,dark,a*.482,.022,0,.22,.43,.4)
    blob(audioGear,0x39ddd2,a*.57,.022,0,.078,.28,.28)
    blob(coolGear,dark,a*.185,.024,-.421,.358,.267,.094)
    part(coolGear,0x71e6f9,a*.205,.049,-.474,.156,.043,.016).rotation.z=.38
  }
  part(coolGear,dark,0,.061,-.436,.17,.047,.04)
  // Bake fixed trim per moving assembly. Keep dyeable surfaces independent.
  const enamel = new T.MeshStandardMaterial({vertexColors:true,roughness:.48})
  function trim(parent:T.Object3D, decorate:(g:T.Group)=>void){
    const draft=new T.Group()
    decorate(draft)
    const pieces=draft.children.map(child=>{
      const mesh=child as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
      mesh.updateMatrix()
      const geo=mesh.geometry.clone().applyMatrix4(mesh.matrix)
      const colors=new T.BufferAttribute(new Float32Array(3*geo.attributes.position.count),3)
      const {r,g,b}=mesh.material.color
      for(let i=0;i<colors.count;i++)colors.setXYZ(i,r,g,b)
      return geo.setAttribute("color",colors)
    })
    const detail=new T.Mesh(mergeGeometries(pieces)!,enamel)
    pieces.forEach(g=>g.dispose())
    parent.add(detail)
    return detail
  }
  const smile=trim(head,g=>{
    for(const side of [-1,1]){
      blob(g,0x733a32,side*.041,-.192,-.477,.098,.029,.024).rotation.z=side*.36
    }
  })
  trim(audioGear,g=>{
    for(const side of [-1,1]){
      blob(g,0x19304c,side*.604,.022,0,.036,.207,.207)
      part(g,0x96fff0,side*.624,.022,0,.012,.116,.066).rotation.x=.49
    }
  })
  const capPin=trim(head,g=>{
    blob(g,0x13586a,0,.307,-.451,.212,.205,.045)
    part(g,0xffda72,0,.307,-.481,.106,.106,.022).rotation.z=.785
    for(const side of [-1,1]){
      part(g,0xffda72,side*.054,.25,.497,.096,.034,.012).rotation.z=side*.45
    }
    blob(g,0xffda72,0,.544,0,.107,.064,.107)
  })
  trim(rider,g=>{
    blob(g,0xffd35d,0,.515,-.278,.077,.089,.042)
    for(const side of [-1,1]){
      blob(g,white,side*.145,.255,-.252,.155,.039,.048).rotation.z=side*.54
      blob(g,white,side*.124,.553,-.246,.236,.064,.059).rotation.z=side*.42
    }
  })
  trim(techCollar,g=>{
    blob(g,0x182c46,0,.532,0,.727,.22,.584)
    for(const side of [-1,1]){
      blob(g,0x4ae7e1,side*.142,.522,-.286,.276,.032,.046).rotation.z=side*.32
      part(g,0x182c46,side*.14,.265,-.278,.193,.069,.035).rotation.z=side*.45
      part(g,0x4ae7e1,side*.14,.265,-.299,.124,.021,.014).rotation.z=side*.45
    }
    part(g,0x4ae7e1,0,.459,-.314,.061,.061,.026).rotation.z=.785
  })
  trim(bike,g=>{
    blob(g,dark,0,1.05,-.786,.442,.354,.113)
    part(g,0xffd17e,0,.68,1.035,.292,.037,.011)
    for(const side of [-1,1]){
      blob(g,0xc7edec,side*.41,1.31,-.526,.164,.104,.031)
      blob(g,0xffb947,side*.252,.68,.911,.104,.082,.097)
      part(g,dark,side*.073,.49,1.022,.065,.048,.013).rotation.z=.44
      part(g,0xffc856,side*.374,.613,.404,.024,.041,.286).rotation.x=.18
    }
  })
  let character=0
  const animateFace=expression(head)
  function wear(raw:number[],owner="",remoteShade?:number) {
    const [coat,top,pants,cap,id,paint,face,neck]=normalizeLook(raw)
    character=id
    const style=profiles[id].rig,{visor,audio}=slots[6].items[face]
    let shade=0
    try{shade=Number(localStorage.getItem("fzu:jet:"+owner))}catch{}
    showJet(rider,remoteShade??shade,false,true)
    vehicle.color.setHex(pigment(5,paint))
    ears.forEach(o=>o.visible=false)
    techCollar.visible=neck===1
    coolGear.visible=!!visor
    audioGear.visible=!!audio
    showDetails(style,!!visor,neck===0,cap,face,neck)
    muzzle.scale.set([.47,.52,.68,.63][style],[.31,.32,.43,.38][style],.38)
    nose.scale.setScalar([.092,.083,.15,.143][style])
    nose.scale.y*=.78
    faceShell.visible=style!==3
    muzzle.visible=nose.visible=style!==3
    mats.get(fur)!.color.setHex(pigment(0,coat));
    shirt.material.color.setHex(pigment(1,top));
    mats
      .get(0x193449)!
      .color.setHex(pigment(2,pants));
    hat.visible = cap < 2;
    capPin.visible = brim.visible = patch.visible = cap === 0;
    hat.material.color.setHex(cap === 1 ? 0xb43846 : 0x0b9c99);
    puff.visible = cap === 1;
    band.visible = cap === 2;
    flower.visible = cap === 3;
  }
  wear([0, 0, 0, 0]);
  const guard = group(scene);
  const boots: T.Group[] = [];
  for (const s of [-1, 1]) {
    const leg = group(guard, s * 0.17, 0.86, 0);
    boots.push(leg);
    part(leg, dark, 0, -0.41, 0, 0.26, 0.82, 0.33);
    part(leg, 0x101a22, 0, -0.76, -0.09, 0.27, 0.19, 0.48);
    part(guard, 0xd4f842, s * 0.2, 1.16, 0.26, 0.11, 0.67, 0.045);
  }
  part(guard, 0x274e7c, 0, 1.16, 0, 0.73, 0.75, 0.51);
  part(guard, white, 0, 1.07, 0.287, 0.74, 0.075, 0.04);
  blob(guard, 0xffce99, 0, 1.85, 0, 0.74, 0.75, 0.7);
  blob(guard, dark, 0, 1.91, 0.07, 0.76, 0.68, 0.64);
  part(guard, dark, 0, 2.14, 0, 0.87, 0.26, 0.87, cylinder);
  part(guard, dark, 0, 2.06, -0.35, 0.74, 0.06, 0.42);
  const sleeves = [-1, 1].map(() =>
    part(guard, 0x2b5785, 0, 0, 0, 0.2, 0.2, 1),
  );
  const hands = [-1, 1].map(() => blob(guard, 0xffcb94, 0, 0, 0, 0.21));
  // The guard holds the actual grab rail on the rear of the scooter.
  const rail=group(bike,0,.84,.93)
  part(rail,0xc6d7dc,0,0,0,.81,.06,.075)
  for(const sign of [-1,1]){
    part(rail,dark,sign*.29,0,0,.2,.082,.092)
    part(rail,0xc6d7dc,sign*.23,-.05,-.09,.055,.06,.24).rotation.x=-.48
    part(guard,0xd6fa50,sign*.21,1.18,-.27,.09,.58,.035)
  }
  part(guard,white,0,1.14,-.274,.75,.085,.035)
  const forearms=[-1,1].map(()=>part(guard,0x346898,0,0,0,.18,.18,1))
  const guardShade=blob(scene,0x3b4844,0,.023,0,.96,.022,.58)
  function limb(mesh:T.Mesh,from:T.Vector3,to:T.Vector3){
    mesh.position.lerpVectors(from,to,.5)
    mesh.scale.z=from.distanceTo(to)+.045
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),to.clone().sub(from).normalize())
  }
  function obstacle(kind: number) {
    const o = new T.Group();
    if(kind===4){
 part(o,0x009e97,0,.04,0,2.45,.06,4.6);
 for(const z of [-1.4,0,1.4])for(const a of [-1,1])part(o,0xcaff49,a*.49,.09,z,1.27,.045,.31).rotation.y=-a*.58
 }else if(kind===5){
 for(const a of [-1,1]){
 part(o,0xdf3457,a*.37,1.32,0,.27,.56,.26);
 part(o,white,a*.37,1.71,0,.27,.23,.26)
 }
 for(let i=0;i<=12;i++){
   const a=Math.PI*i/12
   part(o,0xdf3457,.37*Math.cos(a),1.06-.37*Math.sin(a),0,.27,.14,.26).rotation.z=-a
 }
 }else if(kind===7){
   blob(o,0xffb52c,0,1.44,0,.92,.92,.42)
   blob(o,0x074a65,0,1.44,.115,.74,.74,.34)
   part(o,white,0,1.40,.31,.11,.42,.06)
   for(const side of [-1,1]){
     part(o,white,side*.083,1.55,.31,.105,.30,.065).rotation.z=side*.71
     for(let j=0;j<3;j++)part(o,j===1?white:0xffc82d,side*(.74-.081*j),1.71-j*.174,0,.82-.135*j,.145,.17).rotation.z=side*.29
   }
 }else if(kind===6){
 for(const a of [-1,0,1])part(o,0xffb127,a*.43,1.42,0,.36,a? .87:1.21,.39).rotation.z=-a*.36
 part(o,0x9337c2,0,.95,0,1.34,.34,.49);
 blob(o,white,0,1.37,.22,.32)
 }else if (kind === 0) {
      for (const s of [-1, 1]) {
        part(o, dark, s * 0.18, 0.42, 0, 0.27, 0.84, 0.32);
        part(o, 0x2b5785, s * 0.52, 1.32, 0, 0.24, 0.86, 0.26).rotation.z =
          -s * 1.02;
        blob(o, 0xffcb94, s * 0.9, 1.56, 0, 0.26);
        part(o, 0xd4f842, s * 0.2, 1.07, 0.26, 0.13, 0.75, 0.04);
      }
      part(o, 0x274e7c, 0, 1.06, 0, 0.72, 0.81, 0.5);
      part(o, white, 0, 1, 0.29, 0.73, 0.09, 0.04);
      blob(o, 0xffce99, 0, 1.78, 0, 0.75, 0.77, 0.7);
      for (const s of [-1, 1])
        blob(o, dark, s * 0.148, 1.78, 0.32, 0.072, 0.105, 0.07);
      part(o, dark, 0, 2.09, 0, 0.86, 0.28, 0.86, cylinder);
      part(o, dark, 0, 2, 0.34, 0.71, 0.07, 0.39);
      blob(o, yellow, 0, 2.1, 0.433, 0.14);
      part(o, red, 0.93, 1.94, 0, 0.56, 0.12, 0.56, cylinder).rotation.x =
        Math.PI / 2;
      part(o, white, 0.93, 1.94, 0.07, 0.36, 0.09, 0.04);
    } else if (kind === 3) {
      part(o, yellow, 0, 1, 0, 0.64, 0.14, 0.64, cylinder).rotation.x =
        Math.PI / 2;
      part(o, white, 0, 1, 0.08, 0.24, 0.24, 0.04).rotation.z = 0.785;
    } else {
      const y = kind === 1 ? 0.51 : 1.95;
      for (const s of [-1, 1])
        part(o, dark, s * 1.22, y / 2, 0, 0.105, y, 0.14);
      part(o, kind === 1 ? red : blue, 0, y, 0, 2.64, 0.46, 0.28);
      for (let i = -1; i <= 1; i++)
        for (const s of [-1, 1])
          part(
            o,
            white,
            i * 0.73 + s * 0.11,
            y,
            0.15,
            0.3,
            0.086,
            0.04,
          ).rotation.z = (kind === 1 ? -1 : 1) * s * 0.62;
    }
    batch(o);
    return o;
  }
  const arch = group(world);
  for (const side of [-1, 1]) {
    part(arch, blue, side * 4.7, 2.7, 0, 0.32, 5.4, 0.38);
    part(arch, yellow, side * 4.7, 1, 0, 0.42, 2, 0.48);
  }
  part(arch, blue, 0, 5.3, 0, 10, 0.87, 0.5);
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 2; j++)
      part(
        arch,
        (i + j) % 2 ? dark : white,
        (i - 11.5) * 0.38,
        5.12 + j * 0.36,
        0.27,
        0.38,
        0.36,
        0.06,
      );
  batch(arch);
  let match: ReturnType<typeof sprint> | null = null,
    bank = 0,
    count = 0;
  const models = [0,1,2,3,4,5,6,7].map(obstacle);
  const rows: { o: T.Group; l: number; z: number; k: number }[] = [];
  function add(l: number, z: number, k: number) {
    const o = models[k].clone();
    world.add(o);
    o.position.set(l * 2.8, 0, -z);
    rows.push({ o, l, z, k });
  }
  let phase: Phase = "ready",
    meters = 0,
    coins = 0,

    lane = 0,
    x = 0,
    jump = 0,
    slide = 0,
    elapsed = 0,
    reason = "",
    anim = 0,
    last = 0,
    id = 0;
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  const speed = () =>
    match ? match.speed() : Math.min(18, 9 + meters * 0.018);
  let first:object|undefined;
 function syncRows(){
 if(!match)return;
 if(first!==match.rows[0]){
 while(rows.length && rows[0].z!==match.rows[0]?.z)world.remove(rows.shift()!.o);
 first=match.rows[0]
 }
 for(const r of match.rows.slice(rows.length)) add(r.l,r.z,r.k)
 }
  function clear() {
    for (const r of rows) world.remove(r.o);
    rows.length = 0;
  }
  let friends:RallySync|undefined
  let transmit:((key:string)=>void)|undefined
  const rivals=rallyPeers(scene,canvas,{bike,rider,shadow,jets,tails,sparks,gold},(items,shade)=>wear(items,"",shade))
  function room(snapshot:Room,send:(key:string)=>void){
    if(!snapshot.startAt)return
    const fresh=!friends
    if(!friends){
      selectCourse(snapshot.course)
      action("sprint")
      if(!match)return
      friends=new RallySync(match)
      transmit=send
      const me=snapshot.players.find(p=>p.self)!
      wear(me.items,me.name,me.jetColor)
    }
    friends.receive(snapshot,performance.now())
    if(fresh && snapshot.now>=snapshot.startAt){
      // Rebuild the current frame before the first HUD render after reload.
      intro=0
      tick(0)
    }
  }
  function action(key: string,seed?:string) {
    if(friends){
      if(phase==="play"&&["left","right","up","down"].includes(key)){
        if(intro>0){
          if(key==="left"||key==="right")entryLane=T.MathUtils.clamp(entryLane+(key==="left"?-1:1),-1,1)
        }else transmit?.(key)
      }
      return
    }
    if(key==="skip"&&phase==="caught"&&anim>1.6){anim=5.6;phase="over";return}
    if(key==="lobby"&&(phase==="over"||phase==="finish"||phase==="pause")){
      clear();airCoins=0;match=null;phase="ready";intro=entryLane=meters=x=coins=lane=jump=slide=elapsed=anim=0;reason=""
      return
    }
    if (key === "pause") {
      if (phase === "play") phase = "pause";
      else if (phase === "pause") phase = "play";
      return;
    }
    if (
      (key === "start" || key === "sprint") &&
      (phase === "ready" || phase === "over" || phase === "finish")
    ) {
      airCoins=0
      replayIntro=phase==="over"||phase==="finish"
      clear();
      phase = "play";
      meters = coins = lane = x = elapsed = jump = slide = anim = 0;
      reason = "";

      match = sprint(key==="sprint"?"":seed||Math.floor(Math.random()*4294967295).toString(16),course);
      bank = 0;
      count = 0;
      entryLane=0;intro = introTime;
      last = 0;
      syncRows();return;
    }
    if(phase!=="play")return
    if(intro>0){
      if(key==="left"||key==="right")entryLane=T.MathUtils.clamp(entryLane+(key==="left"?-1:1),-1,1)
      return
    }
    match?.input(key)
  }
  function tick(dt: number) {
    if (phase === "play") {
      if (intro > 0) {
        if(friends){
          intro=Math.min(introTime,Math.max(0,friends.until/1000))
          if(!intro&&entryLane)transmit?.(entryLane<0?"left":"right")
          return
        }
        intro = Math.max(0, intro - dt*(replayIntro?1.62:1));
        if(!intro&&entryLane)match?.input(entryLane<0?"left":"right")
        return;
      }
      if (match) {
        if (count > 0) {
          count = Math.max(0, count - dt);
          return;
        }
        if(friends)friends.step(performance.now())
        else bank += dt;
        while (bank >= 1 / hz) {
          const beforeStep=match.state()
          match.step();
          if(beforeStep.flight)airCoins+=match.state().coins-beforeStep.coins
          bank -= 1 / hz;
        }
        const state = match.state();
        ({ meters, coins, lane, x, jump, slide } = state);
        elapsed = state.t / hz;
        if(state.longest>=3)stripes();
        syncRows()
        if(state.dead>=0){
          reason=mistake(state.dead,state.t,match.inputs,Math.abs(x-lane*2.8)>.05)
          phase="caught";anim=jump=slide=0;
          finish(match.inputs,state.t)
        }else if(!match.endless&&meters>=goal){
          phase="finish";if(!friends)finish(match.inputs,state.t)
        }
      }
    } else if (phase === "caught") {
      anim += dt;
      if (anim > 5.6) phase = "over";
    }
  }
  function draw() {
    const ready = phase === "ready",
      caught = phase === "caught" || phase === "over",
      pushing = caught;
    const run=match?.state()
    const flying=run?.flight??0
    const stage=(ticks:number)=>T.MathUtils.smoothstep(Math.min(8*hz-ticks,ticks),0,1.85*hz)
    const lift=stage(flying)
    deployPack(pack,T.MathUtils.smoothstep(Math.min(8*hz-flying,flying),0,.32*hz),false,elapsed)
    const altitude=lift*48
    jets.visible=flying>0
    tails.forEach((flame,i)=>{
      const pulse=Math.sin(elapsed*39+i*2.5)
      flame.scale.set(1+.07*pulse,1+.07*pulse,(.72+lift*.27+.14*pulse)*T.MathUtils.smoothstep(flying,0,27))
      flame.rotation.x=.27+.13*(1-lift)
    })
    if(flying)sparks.forEach((o,i)=>{
      const a=(elapsed*2.45+i*.381)%1
      const r=.1+.052*Math.sin(i*17)
      o.position.set(Math.cos(i*4.4)*r,Math.sin(i*4.4)*r,.27+1.53*a)
      o.scale.setScalar((1-a)*.058);o.scale.z*=3.9
    })
    const h = Math.sin((jump / 0.88) * Math.PI) * 1.67;
    scene.position.copy(position(meters));
    scene.rotation.y = bearing(meters);
    const elapsedIntro = ready ? 0 : introTime - intro;
    const u0 = clamp((elapsedIntro - boardTime) / (introTime-boardTime));
    const board = clamp(elapsedIntro / boardTime);
    const now = performance.now() * 0.001;
    const opening = ready || intro > 0;
    const progress = u0 * u0 * (2 - u0);
    if (avenue) avenue.visible = course!=="east" || meters < 54;
    if (opening) {
      scene.position.copy(arrival(progress));
      scene.rotation.y = heading(progress);
      bike.rotation.z =
        -0.16 *
        Math.sin(Math.PI * T.MathUtils.smoothstep(progress, 0.14, 0.55));
    }
    if (aerial!==!!flying || sector !== Math.floor(meters / 42)) {
      aerial=!!flying
      sector = Math.floor(meters / 42);
      cells.forEach((f) => f());
    }
    function align(o: T.Object3D, d: number, l: number) {
      const a = bearing(d);
      o.position
        .copy(position(d))
        .sub(scene.position)
        .applyAxisAngle(new T.Vector3(0, 1, 0), -scene.rotation.y);
      o.rotation.y = a - scene.rotation.y;
      o.translateX(l);
    }
    arch.visible = !!match && !match.endless && meters > goal - 105;
    if (arch.visible) align(arch, goal, 0);
    for (const [i, r] of rows.entries()) {
      if (match) {
        const row=match.rows[i],age=(match.state().t-row.hit)/hz
        if(r.k!==0&&row.hit>=0&&age<.38&&r.z>meters-2){
          align(r.o,r.z,r.l*2.8);r.o.visible=true;
          r.o.position.y+=Math.sin(age/.72*Math.PI)*(r.k?3:.32)
          r.o.rotation.x=r.k?age*7:-age*.8
          continue
        }
        r.o.userData.passed = !!match.rows[i].done;
        r.o.visible =
          !r.o.userData.passed && r.z > meters - .85 && r.z < meters + 165;
        if (!r.o.visible) continue;
      }
      align(r.o,r.z,r.l*2.8)
      if(r.k===3){
        const distance=r.z-meters
        const projected=flying-Math.max(0,distance-.85)*hz/speed()
        const air=flying>0&&projected>0
        const level=air?stage(projected):0
        const radius=air?T.MathUtils.clamp(speed()*.64,18,32):24
        const pull=match?.state().magnet?1-T.MathUtils.smoothstep(distance,.85,radius):0
        const scale=(1+.48*level)*(1-.68*pull*pull)
        r.o.position.x=T.MathUtils.lerp(r.o.position.x,x,pull)
        r.o.position.z*=1-.78*pull*pull
        r.o.position.y=T.MathUtils.lerp(48*level,altitude+1.2-scale,pull)+.85*Math.sin(Math.PI*pull)
        r.o.scale.setScalar(scale)
      }
      if(r.k>4){r.o.position.y+=.08*Math.sin(elapsed*4);r.o.scale.setScalar(r.k===7?1.19:.88)}
      if (r.k === 3) r.o.rotation.y += elapsed * 3;
      if (
        pushing &&
        r.k < 3 &&
        Math.abs(r.z - meters) < 1 &&
        Math.abs(r.l * 2.8 - x) < 1.43
      )
        r.o.visible = anim < 0.48;
    }
    lines.forEach((line, i) => {
      const d = Math.floor(meters / 6) * 6 + 6 * (Math.floor(i / 2) - 2);
      line.visible = !ready && d >= 0;
      if (d >= 0) align(line, d, i % 2 ? 1.4 : -1.4);
    });
    const side = caught ? (x > 0 ? -1 : 1) : 0;
    const away = clamp((anim - 0.22) * 2);
    const approach = T.MathUtils.smoothstep(anim, 0.48, 1.48);
    const push = pushing ? Math.max(0, anim - 1.52) * 1.85 : 0;
    guard.rotation.set(0,0,0)
    guardShade.visible=false
    forearms.forEach(m=>m.visible=false)
    guard.visible = pushing && anim >= 0.48;
    guard.position.set(
      x -
        side *
          (reason.startsWith("保安")
            ? 0.73 * approach
            : 1.74 - 1.01 * approach),
      0,
      -0.85 + 0.71 * approach - push,
    );
    guard.rotation.y = Math.PI * (1 - approach);
    boots.forEach(
      (leg, i) =>
        (leg.rotation.x =
          (i ? 1 : -1) * 0.54 * Math.sin((push + approach) * Math.PI * 2)),
    );
    sleeves.forEach((arm, i) => {
      const a = new T.Vector3(i ? 0.32 : -0.32, 1.38, 0);
      const b = new T.Vector3(i ? 0.4 : -0.4, 0.81, 0.04).lerp(
        new T.Vector3(side * 0.73 + (i ? 0.26 : -0.26), 1.18, -0.43),
        approach,
      );
      hands[i].scale.setScalar(.21);hands[i].position.copy(b);
      arm.position.lerpVectors(a, b, 0.5);
      arm.scale.z = a.distanceTo(b);
      arm.quaternion.setFromUnitVectors(
        new T.Vector3(0, 0, 1),
        b.sub(a).normalize(),
      );
    });
    bike.position.set(x, h, -push);
    if (!opening) bike.rotation.z = caught ? 0 : (x - lane * 2.8) * 0.09;
    rider.position.set(
      x + side * 1.68 * away,
      0.91 + h - 0.42 * away + 0.035 * Math.sin(anim * 25),
      0.23 + away * 1.87,
    );
    const cry = T.MathUtils.smoothstep(anim, 1.47, 1.98);
    const sob = Math.sin(anim * 14);
    rider.rotation.y =
      side *
      (0.42 * away +
        (Math.PI - 0.42) * T.MathUtils.smoothstep(anim, 1.1, 1.95));
    rider.position.y += cry * (0.023 * sob - 0.023);
    smile.visible = cry <= 0.2&&profiles[character].rig!==3;
    if(puppySmile)puppySmile.visible=cry<=.2&&profiles[character].rig===3
    mouth.visible = tongue.visible = cry > 0.2;
    mouth.scale.y = 0.168 + 0.053 * sob;
    streams.forEach((drop, k) => {
      const t = (anim * 1.65 + (k % 4) / 4) % 1;
      drop.visible = cry > 0.1;
      drop.position.y = -0.08 - t * 0.64;
      drop.position.x = (k < 4 ? -1 : 1) * (0.22 + 0.145 * t);
      drop.position.z = -0.47 - 0.09 * t;
    });
    rider.rotation.x = slide ? -1.18 : 0;
    rider.rotation.z = bike.rotation.z;
    arms.forEach((a, i) => {
      a.rotation.x = away * (0.95 + 0.16 * Math.sin(anim * 14));
      tears[i].visible = cry > 0.1;
      tears[i].position.y = -0.1 - ((anim * 2 + i * 0.5) % 1) * 0.5;
    });
    const smooth = T.MathUtils.smoothstep;
    const idle = 1 - smooth(board, 0, 0.35),
      mount = smooth(board, 0.22, 0.92);
    const rise = Math.sin(mount * Math.PI);
    if (board < 1) {
      rider.position.set(
        0.98 * (1 - mount),
        0.488 + 0.422 * mount + 0.24 * rise + 0.012 * idle * Math.sin(now * 3),
        0.23 + 1.17 * (1 - smooth(board, 0.06, 0.7)),
      );
      rider.rotation.y = -1.46 * (1 - smooth(board, 0, 0.51));
      rider.rotation.x = -0.21 * Math.sin(board * Math.PI);
    }
    const beat=animateFace(now,character)
    const rig=profiles[character].rig
    rider.position.y+=idle*[0,.047,.006,.032][rig]*Math.max(0,beat)**3
    head.rotation.z = [.095,.052,.04,.115][rig]*idle*beat + cry * 0.085 * sob;
    head.rotation.x = cry * (0.19 + 0.11 * sob);
    head.rotation.y = -0.1 * idle;
    pawShadow.position.set(rider.position.x, 0.021, rider.position.z);
    pawShadow.visible = board < 0.66 || caught;
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1;
      const leg = legs[i];
      leg.position.x = sign * (0.18 + 0.114 * mount);
      leg.position.z = -0.15 * mount;
      leg.rotation.z = sign * rise * (i ? 0.35 : 1.92);
      leg.rotation.x = rise * (i ? 0.33 : -0.64);
      const shoulder = new T.Vector3(sign * 0.315, 0.56, 0);
      const wave = i ? 0 : idle;
      const hand = new T.Vector3(
        sign * (0.405 + 0.24 * wave + 0.1 * wave * Math.cos(now * 7)),
        0.13 + 0.76 * wave + 0.11 * wave * Math.sin(now * 7),
        -0.18,
      );
      hand.lerp(
        new T.Vector3(sign * 0.378, 0.291, -0.792),
        smooth(board, 0.08, 0.69),
      );
      if (caught) {
        hand.lerp(new T.Vector3(sign * 0.51, 0.25, -0.23), away);
        hand.lerp(
          new T.Vector3(sign * (0.32 + 0.03 * sob), 0.88 + 0.075 * sob, -0.42),
          cry,
        );
        leg.position.x = sign * (0.294 - 0.11 * away);
        leg.position.z = -0.15 * (1 - away);
      }
      const arm = arms[i];
      arm.position.lerpVectors(shoulder, hand, 0.5);
      arm.scale.z = shoulder.distanceTo(hand);
      arm.quaternion.setFromUnitVectors(
        new T.Vector3(0, 0, 1),
        hand.clone().sub(shoulder).normalize(),
      );
      paws[i].position.copy(hand);
    }
    shadow.position.x = x;
    shadow.visible = !flying;
    shadow.position.z = -push;
    const u = ready ? 0 : 1;
    const narrow = cam.aspect < 0.85;
    const giantTicks=run?.giant??0;
    const growth=smooth(Math.min(giantTicks,6*hz-giantTicks),0,22)
    const sizeFactor=1+.82*growth
    cast.scale.setScalar(sizeFactor)
    cast.position.set(x*(1-sizeFactor),altitude,0)
    cast.rotation.x=flying?.12*Math.sin((8-flying/hz)*Math.PI/4)*(1-lift*.7):0
    // Keep the struggle on the lane's inner side, below the road's vanishing point.
    const grabAge=run&&run.grabTick>=0?(run.t-run.grabTick)/hz:Infinity
    const struggling=!!run&&!caught&&grabAge<1.48&&phase!=="finish"
    if(struggling){
      const sign=run.grabSide
      const reach=smooth(grabAge,0,.19),release=smooth(grabAge,.82,1.04)
      const slip=smooth(grabAge,1.10,1.48),stride=Math.sin(grabAge*25)
      scene.updateWorldMatrix(true,false)
      const grip=scene.worldToLocal(rail.getWorldPosition(new T.Vector3()))
      const lift=Math.max(0,grip.y-1.65)*(1-release)
      guard.visible=true
      guard.position.set(grip.x+sign*(.88+.52*reach+.45*slip),lift+.055*Math.abs(stride),grip.z-.80+1.35*reach+slip*5.4)
      guard.rotation.set(-.17*reach+.38*release,sign*(1.54-.36*reach-.91*slip),sign*(.06*reach-.25*release),"YXZ")
      guardShade.visible=true
      guardShade.position.set(guard.position.x,.026,guard.position.z)
      boots.forEach((leg,i)=>{leg.rotation.x=(i?1:-1)*(.86*stride-.42*reach)*(1-slip)+slip*.24})
      guard.updateWorldMatrix(true,false)
      sleeves.forEach((arm,i)=>{
        const s=i?1:-1
        const a=new T.Vector3(s*.32,1.38,0)
        const target=guard.worldToLocal(rail.localToWorld(new T.Vector3(sign*.23+s*.102,.023,.036)))
        const b=new T.Vector3(s*.43,1.33,-.52).lerp(target,reach)
        b.lerp(new T.Vector3(s*.74,1.85+.18*s,-.51),release)
        const elbow=a.clone().lerp(b,.5)
        elbow.y-=.12+.07*Math.sin(grabAge*18)
        elbow.x+=s*.09
        forearms[i].visible=true
        limb(arm,a,elbow);limb(forearms[i],elbow,b)
        hands[i].scale.setScalar(.265);hands[i].position.copy(b)
      })
    }
    const trackGuard=struggling?run.grabSide*smooth(grabAge,0,.3)*(1-smooth(grabAge,1.06,1.48)):0
    const zoom = (narrow ? 10 : 6)+growth*(narrow?1.65:1.85);
    cam.position.set(
      (1 - u) * -6 + u * x * 0.52 + side * away * 2 + trackGuard*.45,
      3.55 + u * 1.32 + growth*1.48 + altitude + lift*(narrow?2.8:1.35),
      zoom + 1.2 * (1 - u)+lift*(narrow?.3:1.8),
    );
    // Anticipate the road ahead using a short look-ahead in the rider's frame.
    // Bound the offset to keep the scooter on screen in portrait at hairpins.
    const forward=narrow&&!opening&&!caught?position(meters+28).sub(scene.position)
      .applyAxisAngle(new T.Vector3(0,1,0),-scene.rotation.y).x:0
    const turnLook=T.MathUtils.clamp(forward*.21,-.94,.94)*(1-lift)
    cam.lookAt(
      (1 - u) * (narrow ? 3 : 7) + u * x * 0.75 + side * away * 0.9 + trackGuard*.57+turnLook,
      1.02 + (1 - u) * 0.7 + growth*1.14 + altitude - lift*4.7,
      -4 + away * 5-lift*4.3,
    );
    // Distance to the front of the collision volume, in seconds.
    const near = rows.find(
      (r) => r.k < 3 && r.z > meters && !r.o.userData.passed,
    );
    let hint = "";
    if (near && run && match) {
      const left = cue(run, near.z, speed(), hz, match.rows);
      const assist=meters<550
      const guardCue=assist?1.85:1.24, railCue=assist?1.52:1.04
      if (near.k === 0 && left < guardCue) {
        const free = [-1, 0, 1].filter(
          (l) => !rows.some((r) => r.z === near.z && r.l === l),
        );
        if (!free.includes(lane)) {
          const dest=suggestedLane(lane,free,near.z,match.rows)
          const arrow = dest < lane ? "←" : "→";
          hint = meters<38?"← 左右滑动，避开保安 →":arrow.repeat(Math.abs(dest - lane)) + "  换道避开保安";
        }
      } else if (near.k !== 0 && left < railCue) {
        const up = near.k === 1;
        if(!assist)hint=left<=.55?(up?"↑  跳":"↓  滑"):(up?"↑  红栏":"↓  蓝杆");
        else if (left <= .56) hint = up ? "↑  现在跳！" : "↓  现在滑！";
        else hint = up ? "红栏将至 · 准备跳跃" : "蓝杆将至 · 准备下滑";
      }
    }

    // Give aerial steering a target while the camera looks out over campus.
    if(flying&&match){
      const badge=match.rows.find(r=>r.k===3&&!r.done&&r.z>meters+3&&r.z<meters+speed()*Math.min(1.65,flying/hz))
      if(badge&&badge.l!==lane)hint=(badge.l>lane?"→":"←").repeat(Math.abs(lane-badge.l))+"  空中徽章"
    }
    const wings=match?.rows.find(r=>r.k===7&&!r.done&&r.z>meters&&r.z-meters<speed()*1.95)
    if(!hint&&wings&&!flying)hint=(wings.l===lane?"保持车道":wings.l<lane?"← 左移":"右移 →")+" · 飞翼升空"
    if (!hint && run?.giant && struggling)
      hint = grabAge < .86 ? "保安抓住车尾了！" : "抓不住，甩开了！";
    if (intro > 0) hint = "东门入场"+entryLane;
    else if (count > 0) hint = String(Math.ceil(count));
    else if (!hint && run)
      hint = run.slow
        ? "碰撞 · 减速中"
        : !match?.endless && meters > goal-30
            ? "冲刺！"
            : "";
    update(
      phase,
      Math.floor(meters),
      coins,
      phase === "caught"
        ? anim > 1.63
          ? "我的车！"
          : "同学，车我先推走了！"
        : caught
          ? reason
          : hint,
      run?.ms ?? 0,
      run?.miss ?? 0, Math.round(speed()),
      flying?(flying<1.85*hz?"准备着陆":"喷焰飞行"):run?.landing?"着陆保护":run?.giant?"巨人无敌":run?.magnet?"磁铁吸附":run?.boost?"加速":"",
      Math.ceil((flying||run?.landing||run?.giant||run?.magnet||run?.boost||0)/hz),
      run?.streak??0,run?.longest??0,run&&run.judge>=0&&run.t-run.judge<65?(run.perfect?"精准":"通过"):"",match?.splits??[],run?.bonus??0,airCoins,
    );
    if (caught) {
      const pan = smooth(anim, 0.5, 2.24);
      cam.position.lerp(
        new T.Vector3(x + side * 1.9, 1.83, narrow ? 7.2 : 5.38),
        pan,
      );
      cam.lookAt(
        x + side * (narrow ? 1.36 : 1.08) * away,
        1.12,
        -4 + 5.92 * away,
      );
    }
    cam.position
      .applyAxisAngle(new T.Vector3(0, 1, 0), scene.rotation.y)
      .add(scene.position);
    cam.quaternion.premultiply(scene.quaternion);
    const mix = T.MathUtils.smoothstep(u0, 0.135, 0.87);
    if (opening) {
      const dist = T.MathUtils.lerp(
        Math.max(86, 67 / (cam.aspect * 0.728)),
        86,
        smooth(u0, 0.025, 0.52),
      );
      const start = course==="east"?gate(0,dist,dist*.245+2.7):gate(0,Math.min(120,dist*.67),Math.min(65,dist*.32))
      const focus = course==="lake"?new T.Vector3(1346,6,1547):course==="library"?new T.Vector3(1091,9,999):gate(0,0,1)
      if(course!=="east") {
        // Centre the road and ease towards the landmark without flying through the facade.
        const approach=arrival(0)
        const axis=approach.clone().sub(focus).setY(0).normalize()
        start.copy(approach).addScaledVector(axis,cam.aspect<1?98:68)
        start.y=course==="library"?45:51
        focus.lerp(approach,.46)
      }
      const turn = T.MathUtils.smoothstep(progress, 0.045, 0.43);
      focus.lerp(scene.position.clone().add(new T.Vector3(0, 1, 0)), turn);
      const chaseTarget = new T.Vector3(0, 1.02, -4)
        .applyQuaternion(scene.quaternion)
        .add(scene.position);
      cam.position.lerpVectors(start, cam.position.clone(), mix);
      cam.lookAt(focus.lerp(chaseTarget, mix));
    }
    cam.fov = 40 + 15 * mix + (narrow?7:2)*lift;
    cam.far = 1100 - 810 * mix + lift*590;
    cam.updateProjectionMatrix();
    if (campus.fog instanceof T.FogExp2)
      campus.fog.density = 0.00042 + 0.00658 * mix - .0052*lift;
    // Stage the greeting in the foreground, blending into world metres before the bend.
    cam.updateMatrixWorld();

    cast.rotation.y=0;podium.visible=false
    grid.visible = opening&&course==="east";
    if (opening) {
      const fade = 1 - smooth(u0, 0.06, 0.43);
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2((cam.aspect>1.2?-.28:0) + smooth(u0, 0, 0.45) * 0.32, course==="east"?-.335:-.29),
        cam,
      );
      const target =
        ray.ray.intersectPlane(
          new T.Plane(new T.Vector3(0, 1, 0), -0.55),
          new T.Vector3(),
        ) ?? scene.position.clone();
      if(course!=="east"){
        const forward=new T.Vector3(0,0,1).applyQuaternion(cam.quaternion)
        const delta=Math.atan2(forward.x,forward.z)-Math.PI/2-scene.rotation.y
        cast.rotation.y=Math.atan2(Math.sin(delta),Math.cos(delta))*fade
        const stage=1-smooth(u0,0,.26)
        podium.visible=stage>0
        podium.scale.setScalar(stage)
        target.lerp(ray.ray.at(18,new T.Vector3()),stage)
      }
      const depth = -target.clone().applyMatrix4(cam.matrixWorldInverse).z;
      const height = Math.min(124, Math.max(58, canvas.clientHeight * 0.125));
      const factor =
        (height * depth * 2 * Math.tan((cam.fov * Math.PI) / 360)) /
        (canvas.clientHeight * 2.02);
      const atDepth = -scene.position
        .clone()
        .applyMatrix4(cam.matrixWorldInverse).z;
      const floorScale = Math.min(
        2.3,
        atDepth * 0.074 * Math.tan((cam.fov * Math.PI) / 360),
      );
      const size = T.MathUtils.lerp(
        Math.max(1, floorScale),
        Math.max(1, factor),
        fade,
      );
      cast.scale.setScalar(size);
      cast.position
        .copy(
          target
            .sub(scene.position)
            .applyAxisAngle(new T.Vector3(0, 1, 0), -scene.rotation.y),
        )
        .multiplyScalar(fade);
      if (ready) {
        const bubble =
          canvas.parentElement?.querySelector<HTMLElement>(".foxHi");
        const anchor = head
          .localToWorld(new T.Vector3(0, 0.88, 0))
          .project(cam);
        if (bubble) {
          bubble.style.left = (anchor.x + 1) * 50 + "%";
          bubble.style.top = (1 - anchor.y) * 50 + "%";
        }
      }
    }
    if (caught) {
      const label = canvas.parentElement?.querySelector<HTMLElement>(".myRide");
      if (label) {
        const screen = head
          .localToWorld(new T.Vector3(0, 1.02, 0))
          .project(cam);
        label.style.left = (screen.x + 1) * 50 + "%";
        label.style.top = (1 - screen.y) * 50 + "%";
      }
    }
    if(friends&&!opening){
      cam.updateMatrixWorld()
      rivals.draw(friends,meters,x,align,cam)
    }
    renderer.render(campus, cam);
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    cam.aspect = w / h;
    cam.updateProjectionMatrix();

    last = 0;
  }
  let previous = "";
  function frame(t: number) {
    const dt = last ? Math.min(match ? 0.6 : 0.15, (t - last) / 1000) : 0;
    last = t;
    if (
      phase === "play" ||
      phase === "caught" ||
      previous !== phase ||
      !dt ||
      phase === "ready"
    ) {
      for (let n = dt; n > 0; n -= 1 / 90) tick(Math.min(n, 1 / 90));
      draw();
      previous = phase;
    }
    id = requestAnimationFrame(frame);
  }
  function hide() {
    if (document.hidden && phase === "play") action("pause");
  }
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", hide);
  resize();
  frame(0);
  return {
    // Read peer HUD values from the exact same simulation frame as the rider.
    peerFrame(name:string){return friends?.riders.get(name)?.sim.state()},
    room,action,selectCourse,
    wear,
    portrait(){
      const root=new T.Group(),person=rider.clone(),scooter=bike.clone()
      root.add(person,scooter)
      person.rotation.set(0,Math.PI-.18,0);person.position.set(-.82,.49,.1)
      scooter.position.set(.68,0,-.13);scooter.rotation.set(0,-1.22,0)
      const face=person.children[rider.children.indexOf(head)]
      face.rotation.set(0,0,0)
      face.children[head.children.indexOf(smile)].visible=profiles[character].rig!==3
      face.traverse(o=>{if(o.userData.puppySmile)o.visible=profiles[character].rig===3})
      for(const mesh of [...streams,...tears,mouth,tongue])face.children[head.children.indexOf(mesh)].visible=false
      for(const [i,leg] of legs.entries()){
        const sign=i?1:-1
        const child=(m:T.Object3D)=>person.children[rider.children.indexOf(m)]
        child(leg).position.set(sign*.18,0,0);child(leg).rotation.set(0,0,0)
        const arm=child(arms[i])
        arm.position.set(sign*.386,.386,0);arm.rotation.set(Math.PI/2,sign*.23,0);arm.scale.z=.51
        child(paws[i]).position.set(sign*.439,.145,0)
      }
      return root
    },
    dispose() {
      rivals.dispose()
      cancelAnimationFrame(id);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", hide);
      const resources = new Set<{ dispose: () => void }>();
      for (const root of [scene, grid, ...models])
        root.traverse((o) => {
          if (o instanceof T.Mesh) {
            resources.add(o.geometry);
            resources.add(o.material);
            if (o.material.map) resources.add(o.material.map);
            if (o instanceof T.InstancedMesh) resources.add(o);
          }
        });
      for (const r of resources) r.dispose();
      restore.forEach((f) => f());
      if (avenue) avenue.visible = priorAvenue!;
      campus.remove(scene, grid);
      campusRide.end();
    },
  };
}
