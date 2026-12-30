import {turned} from "./wide"
import {walking} from "./walk";
import {westWing,isWestWing} from "./westWing";
import {computing,isComputing} from "./computing";
import {towerPreview} from "./towerPreview";
import {economy,isEconomy} from "./economy";
import {zijin,isZijin} from "./zijin";
import galleryAxes from "./galleries.json";
import court24 from "./court24.json";
import targets from "./teachingTargets.json";
const teachingTarget: Record<
  string,
  { target: number[]; label: number[]; height: number }
> = targets;
import { garden, shore } from "./wangshu";
import { bridgePicker } from "./bridgePicker";
import { clippedCrown, kapokBloom } from "./botany";
import { teachingGlass } from "./teachingGlass";
import { isTwinHall, clearTwinHall, twinHall } from "./dining23";
import { isDorm, dorms } from "./dorm";
import { dining, clearDining } from "./dining";
import { isYard, isStand, yardModels } from "./yard";
import { football, clearFootball } from "./football";
import { outdoor } from "./outdoor";
import { alumniBuilding, isAlumni } from "./alumni";
import { adminBuildings, isAdmin, clearAdmin } from "./admin";
import { dialSite } from "./dial";
import { squares } from "./square";
import { angles } from "./academic";
import { library, stonework } from "./library";
import { sportsBuildings, isArena } from "./sports";
import { teaching } from "./teaching";
import { courts } from "./courts";
import { landmarks } from "./landmarks";
import { Reflector } from "three/addons/objects/Reflector.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { pipeline } from "./pipeline.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export type Building = {
  n: string;
  c: string;
  h: number;
  p: number[][];
  x: number;
  z: number;
  area: number;
  src: string;
  id: string;
  feature?:
    "lake" | "gate" | "pavilion" | "court" | "dial" | "outdoor" | "square";
  aliases?: string;
  angle?: number;
  span?: number;
};
type Poly = number[][][];
const V = T.Vector3;
export let campusRide: {
  scene:T.Scene,renderer:T.WebGLRenderer,marks:number[][][],
  start:()=>void,end:()=>void
};
export function setup(
  canvas: HTMLCanvasElement,
  bs: Building[],
  d: any,
  pick: (i: number, clock?: boolean | "entry" | "stairs") => void,
) {
  const [cx, cz] = __SCHOOL__.center,
    [width, depth] = __SCHOOL__.extent;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(40, innerWidth / innerHeight, 8, 18000);
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const light = new T.DirectionalLight(0xffebc7, 3.35),
    sky = new T.HemisphereLight(0xc5e5ff, 0xd7bd9d, 1.33);
  light.target.position.set(cx, 0, cz);
  light.position.set(cx + 1150, 1050, cz - 925);
  light.castShadow = true;
  Object.assign(light.shadow.camera, {
    left: -1430,
    right: 1430,
    top: 1430,
    bottom: -1430,
    near: 10,
    far: 4000,
  });
  light.shadow.mapSize.set(4096, 4096);
  light.shadow.normalBias = 0.52;
  light.shadow.bias = -0.00013;
  scene.add(light, light.target, sky);
  const ctrl = new OrbitControls(cam, canvas);
  ctrl.enableDamping = true;
  ctrl.dampingFactor = 0.15;
  ctrl.screenSpacePanning = false;
  ctrl.minPolarAngle = 0.07;
  ctrl.maxPolarAngle = 1.32;
  ctrl.minDistance = 28;
  ctrl.maxDistance = 10500;
  ctrl.minZoom = 0.27;
  ctrl.zoomToCursor = true;
  ctrl.target.set(cx, 0, cz);
  cam.position.copy(ctrl.target).add(new V(1250, 2100, 1720));
  ctrl.update();
  const layers = ["地形", "道路", "建筑", "水体", "植被"].map((name) => {
    const g = new T.Group();
    g.name = name;
    scene.add(g);
    return g;
  });
  const mat = (color: string) =>
    new T.MeshStandardMaterial({ color, roughness: 0.78 });
  const points = (ring: number[][]) =>
    ring.map(([x, z]) => new T.Vector2(x, -z));
  function geo(p: Poly, h = 0) {
    const s = new T.Shape(points(p[0]));
    p.slice(1).forEach((r) => s.holes.push(new T.Path(points(r))));
    return (
      h
        ? new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false })
        : new T.ShapeGeometry(s)
    ).rotateX(-Math.PI / 2);
  }
  function surfaces(
    layer: number,
    polys: Poly[],
    y: number,
    color: string,
    h = 0,
  ) {
    if (!polys.length) return;
    const g = mergeGeometries(polys.map((p) => geo(p, h)));
    const mesh = new T.Mesh(g, mat(color));
    mesh.position.y = y;
    mesh.receiveShadow = true;
    mesh.castShadow = h > 0;
    layers[layer].add(mesh);
    return mesh;
  }
  const fog = new T.FogExp2(0xc7dfe7, 0.00024);
  scene.fog = fog;
  scene.background = new T.Color(0xc1dfe9);
  const ground = new T.Mesh(
    new T.PlaneGeometry(32000, 32000).rotateX(-Math.PI / 2),
    mat("#d9e9ee"),
  );
  ground.position.set(cx, -42, cz);
  ground.receiveShadow = true;
  scene.add(ground);
  surfaces(0, d.land, -42, "#977e64", 8);
  surfaces(0, d.land, -34, "#e0ccaf", 28);
  surfaces(0, d.land, -6, "#adbf7a", 6);
  const panorama = new T.Group();
  scene.add(panorama);
  for (let j = 0; j < 3; j++) {
    const g = new T.PlaneGeometry(1, 1, 360, 12),
      p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const a = (p.getX(k) + 0.5) * Math.PI * 2,
        t = p.getY(k) + 0.5,
        radius = 1800 + j * 620 + t * 760 + 115 * Math.sin(5 * a + j),
        peak =
          265 +
          j * 166 +
          85 * Math.cos(7 * a + 4 * j) +
          47 * Math.sin(18 * a + 2 * j) +
          28 * Math.sin(39 * a) +
          14 * Math.cos(80 * a);
      p.setXYZ(
        k,
        cx + radius * Math.cos(a),
        -16 + peak * Math.pow(t, 1.8),
        cz + radius * Math.sin(a),
      );
    }
    g.computeVertexNormals();
    const m = mat(["#678d78", "#6c9191", "#809eac"][j]);
    m.side = T.DoubleSide;
    panorama.add(new T.Mesh(g, m));
  }
  const lawn = document.createElement("canvas");
  lawn.width = lawn.height = 512;
  const brush = lawn.getContext("2d")!;
  brush.fillStyle = "#96b763";
  brush.fillRect(0, 0, 512, 512);
  let grain = 73;
  const noise = () => (grain = (grain * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j < 26000; j++) {
    brush.fillStyle = noise() > 0.5 ? "#435e3522" : "#c6d78429";
    brush.beginPath();
    brush.arc(noise() * 512, noise() * 512, noise() * 5, 0, 7);
    brush.fill();
  }
  const map = new T.CanvasTexture(lawn);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.setScalar(1 / 80);

  surfaces(0, d.land, 0.04, "white")!.material.map = map;
  const paving = document.createElement("canvas");
  paving.width = paving.height = 256;
  const stone = paving.getContext("2d")!;
  stone.fillStyle = "#b6ab98";
  stone.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 16; j++) {
      stone.fillStyle =
        i === 0 ? "#af9d8b" : noise() < 0.5 ? "#d6cdbd" : "#e1d9ce";
      stone.fillRect(i * 32, j * 16, 31.6, 15.6);
    }
  const tile = new T.CanvasTexture(paving);
  tile.wrapS = tile.wrapT = T.RepeatWrapping;
  tile.repeat.setScalar(1 / 9);
  tile.colorSpace = T.SRGBColorSpace;
  tile.rotation = -0.467;
  surfaces(0, d.plaza, 0.12, "white")!.material.map = tile;
  // OSM subtracts the covered walk footprint from the lake. The deck is on piles.
  function underGallery(polys: number[][][][]) {
    return polys.map((poly) =>
      poly.filter(
        (ring, i) =>
          i === 0 ||
          !ring.every(
            ([x, z]) => x >= 1336 && x <= 1377 && z >= 1529 && z <= 1570,
          ) ||
          !ring.some(([x, z]) => Math.hypot(x - 1346, z - 1558) < 4),
      ),
    );
  }
  if (d.wangshuPath?.length) surfaces(0, d.wangshuPath, 0.092, "#baa780");
  surfaces(3, underGallery(d.banks), 0.17, "#adac87");
  layers[3].add(shore(d.wangshu));
  const lake = surfaces(3, underGallery(d.water), 0.22, "#287579")!;
  lake.material.roughness = 0.67;
  const ripple = new Reflector(lake.geometry.clone().rotateX(Math.PI / 2), {
    textureWidth: 768,
    textureHeight: 768,
    multisample: 0,
    clipBias: 0.0001,
  });
  ripple.rotation.x = -Math.PI / 2;
  ripple.position.y = 0.245;
  const rm = ripple.material as T.ShaderMaterial;
  rm.fragmentShader = rm.fragmentShader.replace(
    "blendOverlay( base.rgb, color )",
    "mix(vec3(.026,.163,.158),base.rgb,.32)",
  );
  layers[3].add(ripple);
  const env = new T.PMREMGenerator(renderer);
  const room = new T.Scene();
  room.background = new T.Color("#a8dffe");
  const skyline = new T.Mesh(
    new T.TorusGeometry(40, 6, 6, 64),
    new T.MeshBasicMaterial({ color: 0x507b70 }),
  );
  skyline.rotation.x = 1.57;
  room.add(skyline);
  lake.material.envMap = env.fromScene(room, 0.05).texture;
  lake.material.envMapIntensity = 0.27;
  env.dispose();
  surfaces(1, d.walk, 0.31, "#d7cebf");
  const aprons = surfaces(1, d.teachingAprons, 0.365, "white");
  if (aprons) aprons.material.map = tile;
  surfaces(1, d.apronEdges, 0.375, "#ab9e8e");
  // Preserve the roadway, the first riser and the existing kapok roots.
  const forecourt = surfaces(1, court24.paving, 0.384, "white");
  if (forecourt) forecourt.material.map = tile;
  surfaces(1, court24.trim, 0.396, "#938875");
  surfaces(1, court24.bed, 0.18, "#6a8348", 0.25);
  surfaces(1, d.roads, 0.41, "#777c79");
  for (const [y, p] of d.hills) surfaces(0, p, y, "#719756", 1.61);
  let seed = 12;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const boxes: any[][] = [[], [], [], [], []];
  function box(
    layer: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    c: string,
    a = 0,
  ) {
    boxes[layer].push([x, y, z, w, h, l, c, a]);
  }
  function line(
    l: number,
    a: number[],
    b: number[],
    y: number,
    w: number,
    c: string,
    h = 0.05,
  ) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1];
    box(
      l,
      (a[0] + b[0]) / 2,
      y,
      (a[1] + b[1]) / 2,
      Math.hypot(dx, dz),
      h,
      w,
      c,
      -Math.atan2(dz, dx),
    );
  }
  for (const [a, b] of d.marks) line(1, a, b, 0.52, 0.38, "#fff8da");
  for (const [p, t] of d.fields) {
    if (["basketball", "tennis", "swimming_pool"].includes(t)) continue;
    surfaces(
      1,
      p,
      0.23,
      t === "pitch" ? "#38745b" : t === "running" ? "#728854" : "#da946a",
    );
  }
  function instances(l: number, g: T.BufferGeometry, rows: any[]) {
    if (!rows.length) return;
    const o = new T.Object3D(),
      m = new T.InstancedMesh(g, mat("white"), rows.length);
    rows.forEach(([x, y, z, w, h, b, c, a], i) => {
      o.position.set(x, y, z);
      o.scale.set(w, h, b);
      o.rotation.y = a || 0;
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new T.Color(c));
    });
    m.castShadow = l !== 1;
    m.receiveShadow = true;
    layers[l].add(m);
    return m;
  }
  function local(x: number, z: number) {
    return [1091 - 0.45 * x - 0.893 * z, 999 + 0.893 * x - 0.45 * z];
  }
  for (const sign of [-1, 1]) {
    for (let k = 0; k < 3; k++)
      for (let j = 0; j < 36; j++) {
        const point = (i: number) =>
          local(
            sign * (79 - k) * Math.sin(0.1 + i * 0.018),
            (79 - k) * Math.cos(0.1 + i * 0.018),
          );
        line(
          2,
          point(j),
          point(j + 1),
          0.22 + k * 0.09,
          1.06,
          "#c2b6a0",
          0.19 + 0.175 * k,
        );
      }
    for (let j = 0; j < 6; j++) {
      const [x, z] = local(sign * 6.15, 64 + j * 19);
      box(2, x, 2.5, z, 0.14, 5, 0.14, "#394743");
      box(2, x, 5.2, z, 0.52, 0.68, 0.52, "#fff8c1");
    }
  }
  // The two former terminal islands overlapped the 22 m flag terrace.
  const tierRows: any[] = [],
    beds: any[] = [],
    stems: any[] = [];
  const axisYaw = -Math.atan2(0.893, -0.45);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const d = 91 + 10 * i;
      const [x, z] = local(side * 9.25, d);
      const scale = 0.94 + 0.1 * Math.sin(i * 17 + side);
      box(4, x, 0.24, z, 3.58, 0.4, 3.58, "#896043", axisYaw);
      box(4, x, 0.45, z, 3.67, 0.09, 3.67, "#bca17c", axisYaw);
      box(4, x, 0.51, z, 3.32, 0.07, 3.32, "#564636", axisYaw);
      for (let edge = 0; edge < 4; edge++)
        for (let k = 0; k < 7; k++) {
          const a = (edge * Math.PI) / 2,
            u = (k - 3) * 0.41;
          const [bx, bz] = local(
            side * 9.25 + 1.37 * Math.cos(a) - u * Math.sin(a),
            d + 1.37 * Math.sin(a) + u * Math.cos(a),
          );
          beds.push([
            bx,
            0.82,
            bz,
            0.43,
            0.43,
            0.44,
            ["#658340", "#58793b", "#799447"][(i + k + edge) % 3],
            k,
          ]);
        }
      stems.push([x, 2.52 * scale, z, 0.17, 4.54 * scale, 0.17, "#554635", 0]);
      for (let j = 0; j < 5; j++) {
        const r = [1.46, 1.64, 1.52, 1.28, 1.02][j] * scale;
        if (j < 4)
          for (let k = 0; k < 4; k++) {
            const angle = 1.57 * k + j * 2.4 + i;
            const [tx, tz] = local(
              side * 9.25 + r * 0.7 * Math.sin(angle),
              d + r * 0.7 * Math.cos(angle),
            );
            const top = (1.8 + j * 0.76) * scale;
            line(4, [x, z], [tx, tz], top - 0.11, 0.088, "#4c4935", 0.11);
          }
        tierRows.push([
          x,
          (1.8 + j * 0.76) * scale,
          z,
          r,
          j === 4 ? 0.53 : 0.25,
          r * 0.94,
          ["#416634", "#49763b", "#558343", "#668c45", "#78944c"][j],
          i + j,
        ]);
      }
    }
  }
  instances(4, new T.CylinderGeometry(0.46, 1, 1, 8), stems);
  instances(4, new T.IcosahedronGeometry(1, 0), beds);
  const tiers = instances(4, clippedCrown(), tierRows)!;
  tiers.material.vertexColors = true;
  const trees = d.trees
    .filter(
      ([x, z]: number[]) =>
        !court24.removed.some(([u, v]) => x === u && z === v),
    )
    .filter(([x, z]: number[]) => {
      const u = Math.abs(-0.45 * (x - 1091) + 0.893 * (z - 999)),
        v = -0.893 * (x - 1091) - 0.45 * (z - 999);
      return !(u < 13.2 && v > 87 && v < 174);
    })
    .filter(([x, z]: number[]) => {
      const u = -0.45 * (x - 1091) + 0.893 * (z - 999),
        v = -0.893 * (x - 1091) - 0.45 * (z - 999);
      if (u < 40 || u > 162 || v < 155 || v > 260) return true;
      for (const [cx, cz, a] of [
        [50, 221, -0.25],
        [101, 204, -0.47],
      ]) {
        const dx = u - cx,
          dz = v - cz,
          across = dx * Math.cos(a) + dz * Math.sin(a),
          along = dz * Math.cos(a) - dx * Math.sin(a);
        if (across > 8 && across < 40 && along > -18 && along < 29)
          return false;
      }
      return true;
    })
    .filter(clearAdmin(bs))
    .filter(clearFootball)
    .filter(clearDining)
    .filter(clearTwinHall)
    .filter(
      ([x, z]: number[]) =>
        !(
          Math.abs(x - 701 - 0.136 * (z - 1300)) < 10 && Math.abs(z - 1300) < 41
        ) && !(x > 662 && x < 723 && z > 1942 && z < 1982),
    )
    .filter(([x, z]: number[]) => {
      const u = 0.897 * (x - 1114.7) + 0.443 * (z - 1703.45),
        v = -0.443 * (x - 1114.7) + 0.897 * (z - 1703.45);
      return !(
        (u > -28 && u < 39 && v > -31 && v < 32) ||
        (u > -28 && u < 19 && v >= 32 && v < 50)
      );
    })
    .map(([x, z, h, y]: number[]) => {
      // Short lakefront trees below the alumni hall windows; clear the rear arcade.
      const u = x - 1342,
        v = z - 1381;
      if (u > 0 && u < 34 && v > 9 - u * 0.324 && v < 23 - u * 0.324)
        h = Math.min(3.8, h);
      if (u > -31 && u < 14 && Math.abs(v + 22 + u * 0.56) < 4) z -= 5;
      return [x, z, h, y];
    })
    .filter(([x, z]: number[]) => {
      const u = x - 1037,
        v = z - 1838;
      return (
        Math.abs(-0.556 * u + 0.831 * v) > 26 ||
        Math.abs(-0.831 * u - 0.556 * v - 10) > 33
      );
    })
    .filter(
      ([x, z]: number[]) =>
        !(Math.abs(x - 773) < 52 && z > 1628 && z < 1645) &&
        !(Math.abs(x - 745) < 11 && Math.abs(z - 1574) < 40),
    );
  trees.push(...court24.trees);
  const trunks: any[] = [],
    crowns: any[] = [];
  for (const [x, z, ht, y] of trees) {
    const h = ht * 1.1;
    const radius = Math.min(0.38, h * 0.029);
    trunks.push([x, y + h * 0.31, z, radius, h * 0.62, radius, "#594938", 0]);
    const phase = noise() * 6.28,
      width = 0.75 + noise() * 0.43;
    const dx = Math.cos(phase) * h * 0.21,
      dz = Math.sin(phase) * h * 0.21;
    let c = [
      "#2e674b",
      "#477938",
      "#67823e",
      "#346d58",
      "#849c46",
      "#4c8542",
      "#4b753c",
    ][Math.floor(rand() * 6.035)];
    crowns.push(
      [
        x,
        y + h * 0.75,
        z,
        h * 0.43 * width,
        h * (0.63 - 0.17 * width),
        h * 0.4 * width,
        c,
        rand() * 6,
      ],
      [
        x + dx,
        y + h * 0.59,
        z + dz,
        h * 0.27,
        h * 0.34,
        h * 0.29,
        c,
        rand() * 6,
      ],
    );
  }
  // Remove the two trees crossing Zijin stairs after sampling, keeping
  // the trunk, crown and snow arrays aligned without reseeding the campus.
  for (let j = trees.length - 1; j >= 0; j--) {
    const [x,z] = trees[j];
    if ((x === 1092.5 && z === 479.4) || (x === 1083.3 && z === 482.6)) {
      trees.splice(j, 1);
      trunks.splice(j, 1);
      crowns.splice(2 * j, 2);
    }
  }
  instances(4, new T.CylinderGeometry(0.53, 1, 1, 6), trunks);
  const crown = new T.IcosahedronGeometry(1, 1),
    pos = crown.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i),
      u = 1 + 0.15 * Math.sin(x * 13 + y * 21 + z * 7);
    pos.setXYZ(i, x * u, y * u, z * u);
  }
  // Give the irregular crown a soft vertical light gradient and leaf-scale detail.
  const leafTone = new Float32Array(pos.count * 3);
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j),
      z = pos.getZ(j);
    const f = 1.06 + 0.38 * y + 0.13 * Math.sin(13 * x + 9 * y + 7 * z);
    leafTone.set([f * (0.98 + 0.12 * y), f, f * (0.94 - 0.08 * y)], 3 * j);
  }
  crown.setAttribute("color", new T.BufferAttribute(leafTone, 3));
  const grove = instances(4, crown, crowns)!;
  grove.material.vertexColors = true;
  const forks = new T.InstancedMesh(
    new T.CylinderGeometry(0.075, 0.16, 1, 5),
    mat("#68513c"),
    trees.length * 3,
  );
  const twig = new T.Object3D(),
    up = new V(0, 1, 0);
  trees.forEach(([x, z, h, y]: number[], i: number) => {
    for (let k = 0; k < 3; k++) {
      const a = crowns[i * 2][7] + k * 2.094;
      const v = new V(
        0.22 * Math.cos(a),
        0.27,
        0.22 * Math.sin(a),
      ).multiplyScalar(h);
      twig.position
        .set(x, y + h * (0.28 + k * 0.045), z)
        .addScaledVector(v, 0.5);
      twig.scale.set(h / 9, v.length(), h / 9);
      twig.quaternion.setFromUnitVectors(up, v.normalize());
      twig.updateMatrix();
      forks.setMatrixAt(i * 3 + k, twig.matrix);
    }
  });
  forks.receiveShadow = true;
  layers[4].add(forks);
  const leaves = document.createElement("canvas");
  leaves.width = leaves.height = 192;
  const painter = leaves.getContext("2d")!;
  for (let i = 0; i < 1250; i++) {
    const a = noise() * 6.283,
      t = Math.sqrt(noise()) * (78 + 10 * Math.sin(a * 7));
    painter.fillStyle = ["#dee89b", "#85aa67", "#ffffcd", "#abc170"][i % 4];
    painter.beginPath();
    painter.ellipse(
      96 + t * Math.cos(a),
      96 + t * Math.sin(a),
      2 + noise() * 5,
      1 + noise() * 2,
      a,
      0,
      7,
    );
    painter.fill();
  }
  const leafCards = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshLambertMaterial({
      map: new T.CanvasTexture(leaves),
      side: T.DoubleSide,
      alphaTest: 0.39,
    }),
    trees.length * 6,
  );
  const sprig = new T.Object3D();
  for (let i = 0; i < trees.length; i++) {
    const [x, z, h, y] = trees[i];
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4 + crowns[i * 2][7],
        dy = j / 6;
      sprig.position.set(
        x + h * 0.3 * Math.cos(a),
        y + h * (0.65 + 0.42 * dy),
        z + h * 0.3 * Math.sin(a),
      );
      const span = crowns[i * 2][3] * (1.56 + noise() * 0.54);
      sprig.scale.set(span, span * (0.8 + noise() * 0.26), 1);
      sprig.rotation.set(j % 2 ? -0.7 : 0.75, a, a);
      sprig.updateMatrix();
      leafCards.setMatrixAt(i * 6 + j, sprig.matrix);
      leafCards.setColorAt(
        i * 6 + j,
        new T.Color(crowns[i * 2][6]).multiplyScalar(0.88 + 0.72 * dy),
      );
    }
  }
  leafCards.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <defaultnormal_vertex>",
      "#include <defaultnormal_vertex>\n transformedNormal=normalize(normalMatrix*vec3(.1,1.,.15));",
    );
  };
  leafCards.material.map!.anisotropy = 4;
  leafCards.receiveShadow = true;
  layers[4].add(leafCards);
  const shadows = document.createElement("canvas");
  shadows.width = shadows.height = 64;
  const ctx = shadows.getContext("2d")!,
    grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "#20200cac");
  grad.addColorStop(1, "#21330900");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const dark = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: new T.CanvasTexture(shadows),
    }),
    trees.length,
  );
  trees.forEach(([x, z, h, y]: number[], i: number) =>
    dark.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(h * 1.5, 1, h * 1.5)
        .setPosition(x, y + 0.19, z),
    ),
  );
  layers[4].add(dark);

  const coreNames: Record<string, string> = {
    Flag: "中楼前旗台",
    Hall: "教学楼中楼",
    E1: "东一教学楼",
    E2: "东二教学楼",
    E3: "东三教学楼",
    W1: "西一教学楼",
    W2: "西二教学楼",
    W3: "西三教学楼",
    Clock: "图书馆",
    Library: "图书馆",
    Atrium: "图书馆",
  };
  const specials = new Set(Object.values(coreNames));
  const libIndex = bs.findIndex((b) => b.n === "图书馆");
  const detail = new T.Group();
  scene.add(detail);
  detail.position.set(1091, 0.2, 999);
  detail.rotation.y = -Math.atan2(0.893, -0.45);
  // Cloth on the middle hall axis. Stars use the 30 by 20 construction grid.
  const cloth = document.createElement("canvas");
  cloth.width = 600;
  cloth.height = 400;
  const ink = cloth.getContext("2d")!;
  ink.scale(20, 20);
  ink.fillStyle = "#de2910";
  ink.fillRect(0, 0, 30, 20);
  ink.fillStyle = "#ffde00";
  for (const [x, y, r] of [
    [5, 5, 3],
    [10, 2, 1],
    [12, 4, 1],
    [12, 7, 1],
    [10, 9, 1],
  ]) {
    ink.beginPath();
    for (let k = 0; k < 10; k++) {
      const a =
        (r === 3 ? -Math.PI / 2 : Math.atan2(5 - y, 5 - x)) + (k * Math.PI) / 5;
      const t = k % 2 ? r * 0.382 : r;
      ink.lineTo(x + t * Math.cos(a), y + t * Math.sin(a));
    }
    ink.fill();
  }
  const flagMap = new T.CanvasTexture(cloth);
  flagMap.colorSpace = T.SRGBColorSpace;
  const fabric = new T.PlaneGeometry(4.8, 3.2, 24, 4);
  const vertices = fabric.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const u = vertices.getX(i) + 2.4;
    vertices.setXYZ(
      i,
      -u,
      vertices.getY(i) + 26.65 - u * 0.095,
      164 + 0.36 * Math.sin(u * 2.1),
    );
  }
  fabric.computeVertexNormals();
  const flag = new T.Mesh(
    fabric,
    new T.MeshStandardMaterial({ map: flagMap, side: T.DoubleSide }),
  );
  flag.userData.i = bs.findIndex((b) => b.n === coreNames.Flag);
  detail.add(flag);
  // Two open, tiered kapok crowns frame the steps in 中楼木棉花_01/03.
  const limbs: T.BufferGeometry[] = [],
    flowers: any[] = [];
  function branch(a: T.Vector3, b: T.Vector3, r: number) {
    const g = new T.CylinderGeometry(0.51 * r, r, a.distanceTo(b), 6);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new V(0, 1, 0),
        b.clone().sub(a).normalize(),
      ),
    );
    const m = a.clone().lerp(b, 0.5);
    limbs.push(g.translate(m.x, m.y, m.z));
  }
  for (const side of [-1, 1]) {
    const [x, z] = local(7.9 * side, 200);
    const root = new V(x, 0, z);
    branch(root, new V(x, 12, z), 0.29);
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4 + side,
        y = 4.4 + i * 0.39,
        len = 2.9 + noise() * 1.6 - i * 0.079;
      const fork = new V(
        x + len * 0.62 * Math.cos(a),
        y + 0.85,
        z + len * 0.62 * Math.sin(a),
      );
      branch(new V(x, y, z), fork, 0.123);
      for (const off of [-0.4, 0, 0.4]) {
        const tip = new V(
          x + len * Math.cos(a + off),
          y + 1.4 + noise() * 1.75,
          z + len * Math.sin(a + off),
        );
        branch(fork, tip, 0.063);
        for (let j = 0; j < 5; j++) {
          const q = tip.clone().lerp(fork, j * 0.151 + noise() * 0.05);
          const turn = a + j * 2.4;
          const stem = q
            .clone()
            .add(new V(0.16 * Math.cos(turn), 0.14, 0.16 * Math.sin(turn)));
          branch(q, stem, 0.021);
          flowers.push([
            stem.x,
            stem.y,
            stem.z,
            0.12,
            0.14,
            0.13,
            j % 2 ? "#c34821" : "#ee6d30",
            a,
          ]);
        }
      }
    }
  }
  const kapok = new T.Mesh(mergeGeometries(limbs), mat("#524338"));
  kapok.castShadow = true;
  layers[4].add(kapok);
  const blossoms = instances(4, kapokBloom(), flowers)!;
  blossoms.material.vertexColors = true;
  blossoms.material.side = T.DoubleSide;
  blossoms.castShadow = false;
  const jjIndex = bs.findIndex((b) => b.id === "w938330355");
  const jinjiang = new T.Group();
  scene.add(jinjiang);
  const evening = { value: 0 };
  let duskActive = false;
  let style: "day" | "dusk" | "snow" | "toon" = "day";
  const snow = { value: 0 };
  // Use the world-up component of each lit surface, including instanced crowns.
  const densityMeshes: T.InstancedMesh[] = [];
  const warm = new Set<T.MeshStandardMaterial>();
  const patched = new WeakSet<T.Material>();
  const foliageScale={value:new T.Vector2(1/1.05,1/1.55)};
  const walkDepth={value:0}, walkEye={value:0}, walkScale={value:new T.Vector2()};
  function weather(group: T.Object3D) {
    group.traverse((o) => {
      const m = (o as T.Mesh).material;
      if (
        o instanceof T.InstancedMesh &&
        o.userData.farCount !== undefined &&
        !o.userData.registered
      ) {
        densityMeshes.push(o);
        o.userData.registered = true;
      }
      if (
        m instanceof T.MeshStandardMaterial &&
        ["officeLit", "officeGlass", "glass", "glass2", "skyglass"].includes(
          m.name,
        )
      ) {
        m.envMap = lake.material.envMap;
        m.envMapIntensity = 0.46;
        if (m.name === "officeLit") {
          warm.add(m);
          m.emissive.set(duskActive ? 0xe89954 : 0);
        }
      }
      if (
        !(
          m instanceof T.MeshStandardMaterial ||
          m instanceof T.MeshLambertMaterial
        ) ||
        m.userData?.clearSurface ||
        patched.has(m)
      )
        return;
      patched.add(m);
      const original = m.onBeforeCompile.bind(m),
        key = m.customProgramCacheKey();
      const facade=group!==layers[0]&&group!==layers[4]&&group!==panorama
      m.customProgramCacheKey = () => key + (facade?"-facade81":"-snow");
      m.onBeforeCompile = (shader, renderer) => {
        original(shader, renderer);
        shader.uniforms.snowCover = snow;
        // Project the foreground fragment onto the plane through the rider.
        // Only the region obscuring them fades, including newly loaded facades.
        shader.uniforms.walkDepth=walkDepth;
        shader.uniforms.walkEye=walkEye;
        shader.uniforms.walkScale=group===layers[4]?foliageScale:walkScale;
        shader.fragmentShader="uniform float walkDepth,walkEye; uniform vec2 walkScale;\n"+shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          if(walkDepth>0. && vViewPosition.z<walkDepth-.10){
            float height=walkEye-dot(vViewPosition,viewMatrix[1].xyz);
            if(height>.23){
              vec2 p=vViewPosition.xy*walkDepth/max(.1,vViewPosition.z);
              // Only cut a character-sized opening in foreground obstructions.
              vec2 q=abs(p)*walkScale;
              float r=max(q.x,q.y)+.12*min(q.x,q.y);
              float fade=smoothstep(1.,1.23,r);
              float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
              if(fade<=noise) discard;
            }
          }`);

        // World-space panel joints with distance and slope filtering.
        if(facade)shader.fragmentShader=shader.fragmentShader.replace(
          "#include <normal_fragment_begin>",
          `#include <normal_fragment_begin>
          vec3 outward=normalize(inverseTransformDirection(normal,viewMatrix));
          vec3 siteP=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          float wallWeight=(1.-smoothstep(.04,.45,abs(outward.y)))*(1.-smoothstep(42.,145.,vViewPosition.z));
          vec2 tileUV=vec2(dot(siteP.xz,vec2(-outward.z,outward.x)),siteP.y);
          vec2 slab=tileUV/vec2(1.2,.62);
          vec2 trace=max(fwidth(slab),vec2(.001));
          if(wallWeight>.001){
            vec2 band=abs(fract(slab-.5)-.5);
            vec2 joint=(1.-smoothstep(vec2(.004),trace+.011,band))*(1.-smoothstep(.035,.24,trace));
            float blue=smoothstep(.021,.085,diffuseColor.b-diffuseColor.r);
            float foot=mix(.72,1.,smoothstep(.24,2.1,siteP.y));
            float panel=fract(sin(dot(floor(slab),vec2(5.63,67.307)))*141.5);
            vec3 stone=diffuseColor.rgb*foot*(.986+.031*panel-.144*max(joint.x,joint.y));
            float skyRim=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.);
            vec3 windowTint=diffuseColor.rgb*(.93+.07*sin(tileUV.y*1.66))+vec3(.075,.14,.19)*(.2+skyRim);
            diffuseColor.rgb=mix(diffuseColor.rgb,mix(stone,windowTint,blue),wallWeight);
          }`
        )
        shader.fragmentShader =
          "uniform float snowCover;\n" +
          shader.fragmentShader.replace(
            "#include <normal_fragment_maps>",
            `#include <normal_fragment_maps>
          float slopeUp=dot(normal,viewMatrix[1].xyz);
          float cover=snowCover*smoothstep(.14,.87,slopeUp);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.914,.99),cover*.94);`,
          );
      };
    });
  }
  function lightTower() {
    jinjiang.traverse((obj: any) => {
      if (obj.material?.name === "sky")
        obj.material.emissive.set(duskActive ? 0xe59745 : 0);
    });
  }
  const meshes: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  const glass = "#3c5964",
    trim = "#fff4df";
  bs.forEach((b, i) => {
    const lib = b.n === __SCHOOL__.skylight,
      dorm = b.c === "生活",
      h = b.h,
      p = b.p;
    const wall = mat(
      lib ? "#e1bb82" : dorm ? "#e3b095" : i % 3 ? "#f1dfc5" : "#eac495",
    );
    const m = new T.Mesh(
      b.feature ? new T.BufferGeometry() : geo([p], i === jjIndex ? 18 : h),
      wall,
    );
    m.castShadow = m.receiveShadow = true;
    m.userData.i = i;
    meshes.push(m);
    if (
      isTwinHall(b) ||
      isDorm(b) ||
      b.id === "f4" ||
      isYard(b) ||
      isStand(b) ||
      isAlumni(b) ||
      b.feature ||
      isArena(b) ||
      isWestWing(b) ||
      isComputing(b) ||
      isEconomy(b) ||
      isZijin(b) ||
      isAdmin(b)
    )
      return;
    if (i === jjIndex) return;
    if (specials.has(b.n)) {
      layers[2].add(m);
      return;
    }
    layers[2].add(m);
    surfaces(
      2,
      [[p]],
      h + 0.07,
      lib ? "#ddd8c9" : dorm ? "#ae6850" : "#bcb9af",
    );
    // Inferred entrance, only on the simple footprint extrusions.
    let longest=0,frontage=0
    for(let k=1;k<p.length;k++){
      const len=Math.hypot(p[k][0]-p[k-1][0],p[k][1]-p[k-1][1])
      if(len>longest){longest=len;frontage=k}
    }
    const floors = Math.max(2, Math.round(h / 3.8));
    for (let j = 1; j < p.length; j++) {
      const a = p[j - 1],
        e = p[j],
        dx = e[0] - a[0],
        dz = e[1] - a[1],
        len = Math.hypot(dx, dz),
        angle = -Math.atan2(dz, dx);
      line(2, a, e, h + 0.45, 1, trim, 0.88);
      line(2, a, e, 1, 0.65, "#a69986", 1.9);
      if (len < 3) continue;
      if(len>10&&j===frontage&&h>=5){
        const portal=(o:number,y:number,w:number,rise:number,depth:number,color:string)=>
          box(2,(a[0]+e[0])/2+dx/len*o,y,(a[1]+e[1])/2+dz/len*o,w,rise,depth,color,angle)
        portal(0,1.82,5.24,3.21,1.12,"#274756")
        portal(0,3.62,6.24,.29,3.7,"#e4d7b7")
        portal(0,3.46,6,.11,3.52,"#664a38")
        portal(0,2.94,4.85,.09,1.26,"#af9265")
        portal(0,.37,5.89,.15,2.13,"#cbbda1")
        for(const k of [-1,1]){
          portal(k*2.56,1.94,.43,3.25,1.52,trim)
          portal(k*1.41,1.72,.092,2.56,1.21,"#e1dac9")
          portal(k*.67,1.65,1.22,2.43,1.16,"#548697")
          portal(k*.16,1.46,.063,.76,1.31,"#ddbf7e")
        }
      }
      if(len>8){
        line(2,a,e,1.82,.76,"#dfdbca",.14)
        line(2,a,e,h-.23,1.03,"#9b8371",.18)
      }
      // Recessed window divisions and projecting sills on long classroom bays.
      if (!dorm && len > 8) {
        const bays = Math.max(1, Math.floor(len / 5));
        for (let k = 0; k < bays; k++)
          for (const t of [1 / 3, 2 / 3]) {
            const u = (k + t) / bays;
            box(
              2,
              a[0] + dx * u,
              h / 2,
              a[1] + dz * u,
              0.105,
              h,
              0.49,
              "#989e96",
              angle,
            );
          }
      }
      const count = Math.max(1, Math.floor(len / (dorm ? 4.1 : 5)));
      for (let f = 0; f < floors; f++) {
        const y = ((f + 0.55) * h) / floors;
        if (!dorm) line(2, a, e, y, 0.42, glass, (h / floors) * 0.62);
        if (!dorm && len > 8)
          line(2, a, e, y + (h / floors) * 0.15, 0.48, "#8e9997", 0.095);
        if (dorm || lib || f % 2 === 1)
          line(2, a, e, y - 1.37, dorm ? 1.55 : 1, trim, 0.26);
        if (dorm)
          for (let k = 0; k < count; k++)
            box(
              2,
              a[0] + (dx * (k + 0.5)) / count,
              y,
              a[1] + (dz * (k + 0.5)) / count,
              (len / count) * 0.66,
              2,
              0.5,
              glass,
              angle,
            );
      }
      if (!dorm)
        for (let k = 0; k <= count; k++)
          box(
            2,
            a[0] + (dx * k) / count,
            h / 2,
            a[1] + (dz * k) / count,
            lib ? 1.1 : 0.66,
            h,
            lib ? 2.1 : 0.76,
            trim,
            angle,
          );
    }
    if (b.area > 550) {
      const inside = (x: number, z: number) => {
        let hit = false;
        for (let k = 1; k < p.length; k++) {
          const [u, v] = p[k - 1],
            [w, q] = p[k];
          if (v > z !== q > z && x < ((w - u) * (z - v)) / (q - v) + u)
            hit = !hit;
        }
        return hit;
      };
      for (let j = 0; j < Math.min(16, Math.ceil(b.area / 275)); j++) {
        const x = b.x + rand() * 58 - 29,
          z = b.z + rand() * 58 - 29;
        if (![-4, 4].every((t) => [-3, 3].every((u) => inside(x + t, z + u))))
          continue;
        box(2, x, h + 0.65, z, 6, 1.2, 4, "#898d87");
        box(2, x, h + 1.34, z, 6.4, 0.22, 4.35, "#e1ded4");
        for (let k = -1; k <= 1; k++)
          box(2, x + 1.75 * k, h + 1.53, z, 1.3, 0.19, 2.8, "#737c7a");
      }
    }
  });
  async function loadModel(url: string) {
    const response = await fetch(url);
    if (!response.ok || !response.body) throw Error(url);
    const bytes = await new Response(
      response.body.pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer();
    return (await new GLTFLoader().parseAsync(bytes, "./")).scene;
  }
  if (jjIndex >= 0) {
    const b = bs[jjIndex];
    jinjiang.position.set(b.x, 0.18, b.z);
    jinjiang.rotation.y = -Math.atan2(0.96, 0.28);
    const preview=towerPreview(jjIndex);
    jinjiang.add(preview);
    canvas.dataset.tower = "loading";
    loadModel("./jinjiang.bin?v=de546a07")
      .then((model) => {
        if (!model.children.length) throw Error("empty tower");

        model.traverse((o) => {
          if (
            o instanceof T.Mesh &&
            ["paver", "inlay"].includes(o.material.name)
          )
            o.raycast = () => {};
          o.userData.i = jjIndex;
          o.castShadow = o.receiveShadow = true;
        });
        model.traverse((o: any) => {
          const m = o.material;
          if (!m) return;
          if (["window", "glass", "sky"].includes(m.name)) {
            m.envMap = lake.material.envMap;
            m.envMapIntensity = 0.72;
            m.roughness = 0.19;
            m.metalness = 0.36;
          }
          if (["panel", "edge", "stone"].includes(m.name))
            m.emissive.set(0x525451);
        });
        weather(model);
        jinjiang.add(model);
        lightTower();
        jinjiang.remove(preview);
        preview.dispose();
        preview.geometry.dispose();
        preview.material.dispose();
        canvas.dataset.tower = "ready";
        renderer.shadowMap.needsUpdate = dirty = true;
      })
      .catch((e) => { canvas.dataset.tower = "fallback"; console.error("晋江楼模型载入失败", e); });
  }
  canvas.dataset.core = "loading";
  loadModel("./core.bin?v=roof23")
    .then((model) => {
      stonework(model);
      const libParts = library(libIndex);
      weather(libParts);
      teaching(detail, bs, coreNames, d.eastCourts);
      teachingGlass(detail, evening);
      detail.add(libParts);
      weather(detail);
      for (const obj of [...model.children]) {
        const which = bs.findIndex(
          (b) => b.n === coreNames[obj.name.split("_")[0]],
        );
        if (which < 0) continue;
        obj.traverse((o) => {
          o.userData.i = which;
          o.castShadow = o.receiveShadow = true;
        });
        if (/^(E[123]|W[123]|Hall)_/.test(obj.name))
          teachingGlass(obj, evening);
        weather(obj);
        detail.add(obj);
      }
      detail.traverse((m: any) => {
        if (m.material?.name === "glass2" && duskActive)
          m.material.emissive.set(0xffab53);
      });
      if (detail.children.length < 2) throw Error("no library");
      meshes.forEach((m, i) => {
        if (specials.has(bs[i].n)) layers[2].remove(m);
      });
      canvas.dataset.core = "ready";
      renderer.shadowMap.needsUpdate = dirty = true;
    })
    .catch(() => {
      canvas.dataset.core = "fallback";
      meshes.forEach((m, i) => {
        if (specials.has(bs[i].n)) layers[2].add(m);
      });
      dirty = true;
    });
  boxes.forEach((rows, l) => instances(l, new T.BoxGeometry(), rows));
  for (const group of [layers[0], layers[2], layers[4], panorama])
    weather(group);
  // Compact cloud silhouettes outside the campus boundary for the illustrated overview.
  const clouds = new T.Group();
  const puff = new T.SphereGeometry(1, 14, 9);
  const cloudMat = new T.MeshBasicMaterial({ color: 0xfaffff });
  for (const [x, z, k] of [
    [-225, 2180, 0.83],
    [1370, 2240, 0.66],
    [-295, 170, 0.69],
    [1760, 190, 0.54],
    [130, 2480, 0.39],
  ]) {
    for (const [a, b, h, r] of [
      [-1, 0, 0, 0.65],
      [0, 0, 0.25, 1],
      [0.83, 0, 0.1, 0.74],
      [1.47, 0, 0, 0.49],
      [0.35, 0.3, 0, 0.69],
    ]) {
      const m = new T.Mesh(puff, cloudMat);
      m.position.set(x + b * 105 * k, 65 + h * 110 * k, z + a * 102 * k);
      m.scale.set(87 * r * k, 65 * r * k, 113 * r * k);
      clouds.add(m);
    }
  }
  scene.add(clouds);
  const roundCrown = new T.SphereGeometry(1, 8, 6);
  const { selectable, site } = landmarks(bs, d, () => {
    dirty = true;
  });
  selectable.add(computing(bs),westWing(bs));
  selectable.add(zijin(bs),economy(bs));
  const dialIndex = bs.findIndex((b) => b.feature === "dial");
  const lakeId = bs.findIndex((b) => b.id === "wangshu");
  const swingId = bs.findIndex((b) => b.id === "wangshu-swing");
  const swing = swingId >= 0 ? garden(swingId) : null;
  if (swing) selectable.add(swing.root);
  if (lakeId >= 0)
    for (const ring of d.wangshu) {
      const surface = new T.Mesh(
        geo([ring]),
        new T.MeshBasicMaterial({ visible: false, side: T.DoubleSide }),
      );
      surface.position.y = 0.246;
      surface.userData.i = lakeId;
      selectable.add(surface);
    }
  if (dialIndex >= 0) selectable.add(dialSite(bs[dialIndex], dialIndex));
  selectable.add(
    squares(bs),
    alumniBuilding(bs),
    adminBuildings(bs),
    sportsBuildings(bs),
  );
  selectable.add(
    courts(
      d.fields,
      bs.findIndex((b) => b.feature === "court"),
    ),
  );
  selectable.add(dining(bs), twinHall(bs));
  selectable.add(dorms(bs));
  selectable.add(yardModels(bs), outdoor(d.fields, bs), football(bs));
  scene.add(selectable, site);
  weather(selectable);
  weather(site);
  const bridgeTarget = bridgePicker(
    detail,
    d.eastPaths,
    Object.fromEntries(
      Object.entries(coreNames).map(([key, name]) => [
        key,
        bs.findIndex((b) => b.n === name),
      ]),
    ),
  );
  const ray = new T.Raycaster();
  let down = [0, 0];
  const stroll=walking(scene,cam,ctrl,bs,d,selectable,swing,[layers[2],detail,jinjiang,selectable]);
  canvas.onpointerdown = (e) => {
    down = [e.clientX, e.clientY];
  };
  canvas.onpointerup = (e) => {
    if(stroll.root.visible)return;
    if (
      Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 ||
      e.button !== 0
    )
      return;
    ray.setFromCamera(
      new T.Vector2(
        (e.clientX / innerWidth) * 2 - 1,
        1 - (e.clientY / innerHeight) * 2,
      ),
      cam,
    );
    const hit = ray.intersectObjects(
      [...meshes.filter((m) => m.parent), detail, jinjiang, selectable],
      true,
    )[0];
    if (hit) {
      if (swing && hit.object.userData.i === swingId) {
        swing.push();
        if (selected === swingId) return;
      }
      const target = bridgeTarget(hit.point, hit.object.userData.i);
      const localHit = detail.worldToLocal(hit.point.clone());
      pick(
        target,
        target === libIndex &&
          localHit.y > 26.4 &&
          localHit.x < -35 &&
          localHit.z > 34
          ? true
          : target === libIndex &&
              localHit.x + localHit.z < -45 &&
              Math.abs(localHit.x - localHit.z) < 11 &&
              localHit.y < 11
            ? "stairs"
            : target === libIndex &&
                Math.abs(localHit.x) < 35 &&
                localHit.z >= 27 &&
                localHit.z < 61 &&
                localHit.y < 20.8
              ? "entry"
              : false,
      );
      if (
        bs[hit.object.userData.i]?.feature === "court" ||
        bs[hit.object.userData.i]?.id.startsWith("tennis-")
      ) {
        const center = hit.point.clone();
        if (
          hit.object instanceof T.InstancedMesh &&
          hit.instanceId !== undefined &&
          hit.object.geometry instanceof T.PlaneGeometry
        ) {
          const matrix = new T.Matrix4();
          hit.object.getMatrixAt(hit.instanceId, matrix);
          center.setFromMatrixPosition(matrix);
        }
        fly(
          center.x,
          center.z,
          Math.min(innerHeight / 27, innerWidth / 32),
          false,
          true,
        );
      }
      return;
    }
    pick(-1);
    const spot =
      ray.intersectObjects(layers[0].children, false)[0]?.point ??
      ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), 0), new V());
    if (spot && spot.x > -90 && spot.x < 1830 && spot.z > 40 && spot.z < 2170) {
      fly(
        spot.x,
        spot.z,
        Math.max(scale(), Math.min(5, Math.max(1.85, scale() * 2.3))),
      );
      flight.to.y = Math.max(6, spot.y + 3);
    }
  };
  let dirty = true,
    flight: any = null,
    selected = -1;
  const labels = document.getElementById("labels")!,
    elements = bs.map((b, i) => {
      const el = document.createElement("button");
      const caption = document.createElement("span");
      caption.textContent = isAlumni(b)
        ? "良光楼"
        : i === jjIndex
          ? "晋江楼"
          : (b.n.match(/（(经管.楼)）/)?.[1] ?? b.n.split("（")[0]);
      caption.textContent = caption.textContent.replace(
        "物理与信息工程学院、微电子学院",
        "物信与微电子学院",
      );
      el.append(caption);
      el.title = b.n;
      el.onclick = () => pick(i);
      labels.append(el);
      return el;
    });
  const primary = [
    "望舒湖",
    "福大日晷",
    "行政南楼",
    "校友楼（良光楼）",
    "行政北楼",
    "风雨操场",
    "网球馆",
    "游泳池",
    "青春广场",
    ...bs.filter((b) => b.id === "f4" || isTwinHall(b)).map((b) => b.n),
    "第一田径场",
    "南区田径场",
    "足球训练场",
    "南区室外网球场",
    "东三教学楼",
    "风雨操场对面篮球场",
    "福大东门",
    "图书馆",
    "研究生科研楼（晋江楼）",
    "福友阁",
    "福大西门",
    "福大南门",
    "福大北门",
    "西二门",
    ...__SCHOOL__.primary,
    ...bs.filter((b) => b.feature === "gate").map((b) => b.n),
  ];
  const hint = document.createElement("button");
  hint.className = "swingHint";
  hint.hidden = true;
  hint.textContent = "轻触秋千，荡起来";
  hint.onclick = () => swing?.push();
  canvas.parentElement!.append(hint);
  function drawLabels() {
    hint.hidden = !swing || selected !== swingId || scale() < 12;
    if (!hint.hidden) {
      const v = new V(438, 3.35, 1595).project(cam);
      const x = ((v.x + 1) * innerWidth) / 2,
        y = ((1 - v.y) * innerHeight) / 2;
      hint.hidden = x < 80 || x > innerWidth - 80 || y < 96 || y > innerHeight;
      hint.style.left = x + "px";
      hint.style.top = y + "px";
    }
    const taken: number[][] = [];
    const panels = Array.from(
      document.querySelectorAll("article,.control,.back"),
      (el) => el.getBoundingClientRect(),
    );
    elements.forEach((el) => (el.hidden = true));

    const rank = (i: number) =>
      selected === i
        ? -1
        : primary.includes(bs[i].n)
          ? primary.indexOf(bs[i].n)
          : 100;
    bs.map((_, i) => i)
      .sort((a, b) => rank(a) - rank(b))
      .forEach((i) => {
        if (bs[i].n.startsWith("未定名") || (rank(i) === 100 && scale() < 0.95))
          return;
        const b = bs[i],
          anchor = teachingTarget[b.id],
          v = new V(
            anchor?.label[0] ?? b.x,
            (anchor?.height ?? b.h) + 5,
            anchor?.label[1] ?? b.z,
          ).project(cam),
          x = ((v.x + 1) * innerWidth) / 2,
          y = ((1 - v.y) * innerHeight) / 2,
          w = Math.min(180, elements[i].textContent!.length * 12 + 26);
        if (
          v.z > 1 ||
          v.z < 0 ||
          x < w / 2 ||
          x > innerWidth - w / 2 ||
          y < (innerWidth > 850 ? 124 : 102) ||
          (y < (innerWidth > 850 ? 205 : 161) && x - w / 2 < 300) ||
          (selected >= 0 &&
            i !== selected &&
            scale() > 1.6 &&
            Math.hypot(x - innerWidth / 2, y - innerHeight / 2) <
              innerHeight * 0.37) ||
          y > innerHeight - 39 ||
          panels.some(
            (rect) =>
              x + w / 2 > rect.left - 6 &&
              x - w / 2 < rect.right + 6 &&
              y + 4 > rect.top &&
              y - 50 < rect.bottom,
          ) ||
          taken.some(
            ([a, c, u]) =>
              Math.abs(x - a) < (w + u) / 2 + 14 && Math.abs(y - c) < 59,
          )
        )
          return;
        const el = elements[i];
        el.hidden = false;
        el.style.left = x + "px";
        el.style.top = y + "px";
        el.className = i === selected ? "active" : "";
        taken.push([x, y, w]);
      });
  }
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    const [innerWidth,innerHeight]=turned()?[window.innerHeight,window.innerWidth]:[window.innerWidth,window.innerHeight]
    renderer.setSize(innerWidth, innerHeight);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
    dirty = true;
  }
  resize();
  window.addEventListener("resize", resize);window.addEventListener("wide-change",resize)
  ctrl.addEventListener("change", () => (dirty = true));
  ctrl.addEventListener("start", () => (flight = null));
  function scale() {
    return innerHeight / (0.728 * cam.position.distanceTo(ctrl.target));
  }
  function fly(
    x: number,
    z: number,
    zoom: number,
    reset = false,
    framing = false,
    clock: boolean | "entry" | "stairs" = false,
  ) {
    const from = cam.position.clone().sub(ctrl.target);
    const dest = reset ? homeAngle() : from.clone();
    const towerFocus =
      !reset &&
      jjIndex >= 0 &&
      selected === jjIndex &&
      x === bs[jjIndex].x &&
      z === bs[jjIndex].z;
    const place = !reset && bs[selected]?.feature ? bs[selected] : null;
    if (place && framing) {
      const theta =
        place.feature === "pavilion"
          ? place.angle! - Math.PI + 0.51
          : place.angle! + (place.id === "gate-35" ? 0.008 : 0.09);
      dest.set(
        Math.sin(theta),
        place.id === "gate-35"
          ? 0.235
          : place.feature === "pavilion"
            ? 0.19
            : 0.43,
        Math.cos(theta),
      );
    }
    if (place?.feature === "square" && framing)
      place.id === "flag"
        ? dest.set(0.95, 0.37, 0.26)
        : dest.set(-1, 0.37, -0.29);
    if (place?.id === "gate-3" && framing) dest.set(0.96, 0.68, -0.08);
    if (place?.feature === "outdoor" && framing)
      place.id === "w665613197"
        ? dest.set(-1, 1.3, -0.17)
        : dest.set(0.38, 1.13, 1);
    if (place?.id.startsWith("football-") && framing) dest.set(0.18, 1.48, -1);
    if (place?.feature === "dial" && framing) dest.set(0.95, 0.4, -0.15);
    if (place?.feature === "court" && framing) dest.set(0.55, 0.85, 1);
    if (!reset && framing && bs[selected]?.n in angles) {
      const theta = detail.rotation.y - angles[bs[selected].n] + Math.PI;
      const tilt =
        bs[selected].n === coreNames.E1
          ? -0.31
          : bs[selected].n.startsWith("东")
            ? 0.37
            : -0.36;
      dest.set(Math.sin(theta + tilt), 0.51, Math.cos(theta + tilt));
    }
    if (
      !reset &&
      framing &&
      bs[selected]?.n.startsWith("西") &&
      bs[selected].n in angles
    ) {
      const yaw =
        detail.rotation.y -
        angles[bs[selected].n] +
        (bs[selected].n === coreNames.W3 ? -0.41 : 0.43);
      dest.set(Math.sin(yaw), 0.74, Math.cos(yaw));
    }
    if (!reset && framing && bs[selected]?.n === coreNames.E2)
      dest.set(0.84, 0.96, 1);
    if (!reset && framing && bs[selected]?.n === coreNames.E3)
      dest.set(-0.26, 0.86, 1);
    if (!reset && framing && bs[selected]?.id === "f4")
      dest.set(1, 0.61, -0.94);
    if (!reset && framing && bs[selected]?.id === "youth-square")
      dest.set(0.8, 0.82, -1);
    if (!reset && framing && isTwinHall(bs[selected]))
      dest.set(bs[selected].id === "f300" ? -0.46 : 0.46, 0.81, -1);
    if (!reset && framing && isDorm(bs[selected])) dest.set(0.73, 0.77, 1);
    if (!reset && framing && isStand(bs[selected])) dest.set(1, 0.49, -0.33);
    if (!reset && framing && isYard(bs[selected])) dest.set(0.26, 0.86, -1);
    if (!reset && framing && isAlumni(bs[selected])) dest.set(0.18, 0.72, 1);
    if (!reset && framing && bs[selected]?.id==="w938330345") dest.set(.09,.81,-1);
    if (!reset && framing && bs[selected]?.id==="w938330344") dest.set(-.81,.88,.58);
    if (!reset && framing && isComputing(bs[selected])) dest.set(1,1.24,-.11);
    if (!reset && framing && isEconomy(bs[selected])) dest.set(-.62,.86,-1);
    if (!reset && framing && isZijin(bs[selected])) dest.set(.79,.37,1);
    if (!reset && framing && isAdmin(bs[selected]))
      bs[selected].id === "f60"
        ? dest.set(0.85, 0.71, 1)
        : dest.set(-0.6, 0.88, -1);
    if (!reset && framing && isArena(bs[selected]))
      bs[selected].id === "f266"
        ? dest.set(-1, 0.63, -0.24)
        : dest.set(-0.47, 0.68, -1);
    if (place?.feature === "lake" && framing) dest.set(1, 2.45, -0.075);
    if (place?.id === "wangshu-swing" && framing) dest.set(0.035, 0.085, -1);
    if (towerFocus && framing) dest.set(-0.67, 0.59, 1.04);
    if (!reset && x === 1091 && z === 999 && selected === libIndex)
      dest.set(-1, 0.4, -0.12);
    if (!reset && bs[selected]?.n === coreNames.Hall) dest.set(0.91, 0.42, 0.4);
    if (!reset && !place && dest.y / dest.length() < 0.35)
      dest.y = dest.length() * 0.52;
    if (clock === "entry") dest.set(-0.894, 0.37, -0.45);
    else if (clock === "stairs") dest.set(0.945, 0.27, -0.312);
    else if (clock) dest.set(-1, 0.43, 0.05);
    const dist = reset
      ? homeDistance()
      : T.MathUtils.clamp(
          innerHeight / (zoom * 0.728),
          place?.id === "wangshu-swing" ? 10 : place || clock ? 31 : 92,
          7100,
        );
    flight = {
      t: performance.now(),
      from: ctrl.target.clone(),
      to: new V(
        x,
        clock === "stairs"
          ? 5
          : clock === "entry"
            ? 9
            : clock
              ? 32
              : reset
                ? 0
                : place
                  ? place.id === "wangshu-swing"
                    ? 1.8
                    : place.feature === "square"
                      ? 10
                      : place.feature === "pavilion"
                        ? 6
                        : 3
                  : towerFocus
                    ? cam.aspect < 0.85
                      ? 20
                      : 43
                    : 10,
        z,
      ),
      offset: from,
      end: dest.normalize().multiplyScalar(dist),
    };
  }
  function homeAngle() {
    return cam.aspect < 0.95 ? new V(0.19, 1.4, 1) : new V(1, 0.6, 0.18);
  }
  function homeDistance() {
    return cam.aspect < 0.95
      ? Math.max(3300, 2760 / cam.aspect)
      : Math.max(2240, 3610 / cam.aspect);
  }
  function home() {
    fly(cam.aspect < 0.95 ? 815 : 1100, 1080, 1, true);
  }
  ctrl.target.set(cam.aspect < 0.95 ? 815 : 1100, 0, 1080);
  cam.position.copy(ctrl.target).add(homeAngle().setLength(homeDistance()));
  const draw = pipeline(renderer);
  renderer.shadowMap.needsUpdate = true;
  // Reuse one depth map. Snapped coverage avoids refreshing 10k tree shadows
  // on every orbit frame. Flyovers use campus coverage until the camera lands.
  let shadowWidth = 1430;
  function fitShadows(dist: number) {
    const radius =
      flight || dist > 630 ? 1430 : dist > 285 ? 770 : dist > 136 ? 412 : 236;
    const step = radius * 0.36;
    const ax = radius === 1430 ? cx : Math.round(ctrl.target.x / step) * step;
    const az = radius === 1430 ? cz : Math.round(ctrl.target.z / step) * step;
    if (
      radius === shadowWidth &&
      ax === light.target.position.x &&
      az === light.target.position.z
    )
      return;
    shadowWidth = radius;
    light.target.position.set(ax, 0, az);
    light.position.set(ax + 1150, duskActive ? 410 : 1050, az - 925);
    Object.assign(light.shadow.camera, {
      left: -radius,
      right: radius,
      top: radius,
      bottom: -radius,
    });
    light.shadow.normalBias = (0.52 * radius) / 1430;
    light.shadow.bias = (-0.00013 * radius) / 1430;
    light.shadow.camera.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }
  let racing=false;
  campusRide={scene,renderer,marks:d.marks,
    start(){racing=true;walkDepth.value=0;fog.density=.007;panorama.visible=false;renderer.setPixelRatio(Math.min(devicePixelRatio,1.25))},
    end(){racing=false;dirty=true;renderer.setPixelRatio(savedRatio)}
  };
  const savedRatio=renderer.getPixelRatio();
  function frame(t: number) {
    requestAnimationFrame(frame);
    if(racing)return;
    if(stroll.step(t))dirty=true;
    const room=stroll.indoors
    if(room){
      if(room.needsViews){
        const saved=[ripple.visible,lake.visible,panorama.visible,renderer.shadowMap.needsUpdate]
        try{
          walkDepth.value=0
          ripple.visible=false;lake.visible=true;panorama.visible=true
          renderer.shadowMap.needsUpdate=false
          room.capture(renderer,scene)
        }finally{
          ;[ripple.visible,lake.visible,panorama.visible,renderer.shadowMap.needsUpdate]=saved
        }
      }
      ctrl.maxPolarAngle=1.755
      ctrl.update()
      const orbit=cam.position.clone(),aim=cam.quaternion.clone()
      room.constrain(cam,ctrl.target)
      const previousFov=cam.fov
      cam.fov=room.hall?53:45;cam.near=.055;cam.updateProjectionMatrix()
      renderer.render(room.scene,cam)
      cam.fov=previousFov;cam.updateProjectionMatrix()
      cam.position.copy(orbit);cam.quaternion.copy(aim);cam.updateMatrixWorld()
      dirty=true;return
    }
    if (swing?.step(t)) dirty = true;
    if (flight) {
      const f = flight,
        a = Math.min(1, (t - f.t) / 1030),
        s = a * a * (3 - 2 * a);
      ctrl.target.lerpVectors(f.from, f.to, s);
      const start = f.offset.clone().normalize(),
        finish = f.end.clone().normalize();
      const q = new T.Quaternion().setFromUnitVectors(start, finish);
      cam.position
        .copy(start)
        .applyQuaternion(new T.Quaternion().slerp(q, s))
        .setLength(T.MathUtils.lerp(f.offset.length(), f.end.length(), s))
        .add(ctrl.target);
      dirty = true;
      if (a === 1) flight = null;
    }
    // The dial is only one road-width from the library. Raise the orbit over
    // the near wing as the eye moves around to the library side of the terrace.
    ctrl.maxPolarAngle = 1.32;
    if (
      dialIndex >= 0 &&
      selected === dialIndex &&
      Math.hypot(
        ctrl.target.x - bs[dialIndex].x,
        ctrl.target.z - bs[dialIndex].z,
      ) < 26
    ) {
      const dx = cam.position.x - ctrl.target.x,
        dz = cam.position.z - ctrl.target.z;
      const toward =
        (-0.912 * dx + 0.411 * dz) / Math.max(0.01, Math.hypot(dx, dz));
      ctrl.maxPolarAngle -= 0.61 * T.MathUtils.smoothstep(toward, 0.42, 0.84);
    }
    ctrl.update();
    if (!dirty) return;
    const originalPos=cam.position.clone(),originalAim=cam.quaternion.clone()
    const shortened=stroll.shorten()
    const dist = cam.position.distanceTo(ctrl.target);
    // The orbit rises above the shrubs at the sides. Walking occlusion cut
    // holes into the moving bench, foliage and flowers as they crossed its depth.
    walkDepth.value=stroll.root.visible&&!stroll.seated?dist:0;
    walkEye.value=cam.position.y-stroll.root.position.y;
    if(stroll.root.visible){
      const halfHeight=dist*Math.tan(T.MathUtils.degToRad(cam.getEffectiveFOV())*.5);
      walkScale.value.set(1/Math.min(1.12,Math.max(.77,halfHeight*cam.aspect*.21)),1/1.39);
    }
    fitShadows(dist);
    blossoms.visible = dist < 420;
    for (const mesh of densityMeshes)
      mesh.count =
        dist > 1230 ? mesh.userData.farCount : mesh.instanceMatrix.count;
    fog.density = 0.24 / Math.max(510, dist);
    panorama.visible = dist < 1150;
    clouds.visible = style === "toon" && dist > 1950 && cam.aspect > 1.25;
    cam.near = stroll.root.visible?.16:Math.max(2, dist * 0.045);
    cam.updateProjectionMatrix();
    const fineLeaves = dist < 890 && style !== "toon";
    if (leafCards.visible !== fineLeaves || !grove.userData.ready) {
      grove.userData.ready = true;
      leafCards.visible = fineLeaves;
      const factor = leafCards.visible ? 0.62 : 1;
      forks.visible = fineLeaves;
      crowns.forEach(([x, y, z, w, h, l, , a], i) => {
        sprig.position.set(x, y, z);
        sprig.rotation.set(0, a, 0);
        sprig.scale.set(w * factor, h * factor, l * factor);
        sprig.updateMatrix();
        grove.setMatrixAt(i, sprig.matrix);
      });
      grove.instanceMatrix.needsUpdate = true;
    }
    ripple.visible = dist < 1030 && style !== "toon" && style !== "snow";
    lake.visible = !ripple.visible;
    draw(scene, cam, style === "toon");
    if(shortened){cam.position.copy(originalPos);cam.quaternion.copy(originalAim);cam.updateMatrixWorld()}
    if(!stroll.root.visible)drawLabels();
    dirty = false;
    document.documentElement.style.setProperty(
      "--north",
      -ctrl.getAzimuthalAngle() + "rad",
    );
  }
  requestAnimationFrame(frame);
  return {
    home,
    fly,
    walk(index:number,visit=false){flight=null;const b=bs[index];if(!visit||!stroll.visit(b))stroll.start(b?.x,b?.z);dirty=true},
    leave(){stroll.stop();dirty=true},
    stick:stroll.stick,
    color(c:string){stroll.color(c);dirty=true},
    gallery(k: number) {
      const [x, z, u, v] = galleryAxes[k] as [
        number,
        number,
        number,
        number,
        number[],
      ];
      const center = detail.localToWorld(
        new V((x + u) / 2, k < 2 ? 8.7 : 10, (z + v) / 2),
      );
      const normal = new V(v - z, 0, x - u)
        .normalize()
        .applyQuaternion(detail.quaternion);
      if (innerWidth > 850)
        center.addScaledVector(new V(normal.z, 0, -normal.x), 3.2);
      normal.y = cam.aspect < 0.9 ? 1.08 : k < 2 ? 0.43 : 0.57;
      const width = Math.hypot(u - x, v - z) + 9;
      const distance = Math.max(
        35,
        (width / (0.728 * cam.aspect)) * (cam.aspect < 0.9 ? 1.05 : 1.34),
        innerHeight > innerWidth ? 56 : 40,
      );
      if (cam.aspect < 0.9)
        center.addScaledVector(new V(normal.x, 0, normal.z), distance * 0.12);
      flight = {
        t: performance.now(),
        from: ctrl.target.clone(),
        to: center,
        offset: cam.position.clone().sub(ctrl.target),
        end: normal.normalize().multiplyScalar(distance),
      };
      dirty = true;
    },
    focus(i: number, clock: boolean | "entry" | "stairs" = false) {
      if (selected >= 0) meshes[selected].material.emissive.set(0);
      selected = i;
      dirty = true;
      if (i >= 0) {
        meshes[i].material.emissive.set(0x147568);
        if (clock && i === libIndex) {
          const center = detail.localToWorld(
            clock === "stairs"
              ? new V(-32, 5, -32)
              : clock === "entry"
                ? new V(0, 9, 48)
                : new V(-44.5, 32, 40),
          );
          fly(
            center.x,
            center.z,
            clock === "stairs"
              ? Math.min(innerHeight / 35, innerWidth / 65)
              : clock === "entry"
                ? Math.min(innerHeight / 46, innerWidth / 98)
                : Math.min(innerHeight / 41, innerWidth / 54),
            false,
            true,
            clock,
          );
          return;
        }
        fly(
          (teachingTarget[bs[i].id]?.target[0] ?? bs[i].x) +
            (bs[i].id === "f4"
              ? 12
              : isDorm(bs[i]) && innerWidth > 850
                ? 10
                : 0),
          (teachingTarget[bs[i].id]?.target[1] ?? bs[i].z) -
            (bs[i].id === "wangshu" && innerWidth > 850 ? 75 : 0) -
            (bs[i].id === "f4" ? 8 : isDorm(bs[i]) && innerWidth > 850 ? 5 : 0),
          bs[i].id === "wangshu-swing"
            ? Math.min(innerHeight / 8, innerWidth / 16)
            : bs[i].feature === "lake"
              ? Math.min(
                  innerHeight / 380,
                  innerWidth / (innerWidth > 850 ? 884 : 698),
                )
              : i === libIndex
                ? Math.min(innerHeight / 113, innerWidth / 196)
                : bs[i].feature === "square"
                  ? Math.min(
                      innerHeight / (bs[i].id === "flag" ? 66 : 102),
                      innerWidth / (bs[i].id === "flag" ? 111 : 183),
                    )
                  : bs[i].id === "f4"
                    ? Math.min(innerHeight / 111, innerWidth / 146)
                    : bs[i].id === "youth-square"
                      ? Math.min(innerHeight / 71, innerWidth / 115)
                      : bs[i].feature === "outdoor"
                        ? bs[i].id.startsWith("football-")
                          ? Math.min(
                              innerHeight /
                                (bs[i].id === "football-track" ||
                                bs[i].id === "football-north"
                                  ? 202
                                  : bs[i].span! * 1.38 + 10),
                              innerWidth /
                                (bs[i].id === "football-track" ||
                                bs[i].id === "football-north"
                                  ? 194
                                  : bs[i].span! * 1.51 + 14),
                            )
                          : bs[i].id === "w665613197"
                            ? Math.min(innerHeight / 80, innerWidth / 115)
                            : Math.min(innerHeight / 59, innerWidth / 112)
                        : isTwinHall(bs[i])
                          ? Math.min(innerHeight / 113, innerWidth / 162)
                          : isDorm(bs[i])
                            ? Math.min(innerHeight / 76, innerWidth / 108)
                            : isStand(bs[i]) || isYard(bs[i])
                              ? Math.min(innerHeight / 64, innerWidth / 106)
                              : isAlumni(bs[i])
                                ? Math.min(innerHeight / 78, innerWidth / 116)
                                : isWestWing(bs[i]) ? Math.min(innerHeight/68,innerWidth/104) : isComputing(bs[i]) ? Math.min(innerHeight/125,innerWidth/165) : isEconomy(bs[i]) ? Math.min(innerHeight/83,innerWidth/151) : isZijin(bs[i]) ? Math.min(innerHeight/68,innerWidth/118) : isAdmin(bs[i])
                                  ? Math.min(
                                      innerHeight / 117,
                                      innerWidth /
                                        (bs[i].id === "f60" ? 161 : 195),
                                    )
                                  : isArena(bs[i])
                                    ? Math.min(
                                        innerHeight /
                                          (bs[i].id === "f266"
                                            ? 66
                                            : bs[i].n === "网球馆"
                                              ? 82
                                              : 107),
                                        innerWidth /
                                          (bs[i].n === "网球馆" ? 112 : 176),
                                      )
                                    : bs[i].n === coreNames.Hall
                                      ? Math.min(
                                          innerHeight / 91,
                                          innerWidth / 150,
                                        )
                                      : bs[i].n in angles
                                        ? bs[i].id === "f25" ||
                                          bs[i].id === "f32"
                                          ? Math.min(
                                              innerHeight / 102,
                                              innerWidth / 154,
                                            )
                                          : Math.min(
                                              innerHeight / 88,
                                              innerWidth / 139,
                                            )
                                        : bs[i].id === "gate-3"
                                          ? Math.min(
                                              innerHeight / 74,
                                              innerWidth / 107,
                                            )
                                          : bs[i].feature
                                            ? Math.min(
                                                innerHeight /
                                                  (bs[i].feature === "pavilion"
                                                    ? 36
                                                    : bs[i].id === "gate-35"
                                                      ? 32
                                                      : 29),
                                                innerWidth /
                                                  (bs[i].feature === "pavilion"
                                                    ? 74
                                                    : bs[i].id === "gate-35"
                                                      ? 67
                                                      : (bs[i].span || 0) + 33),
                                              )
                                            : i === jjIndex
                                              ? Math.min(
                                                  innerHeight / 157,
                                                  innerWidth / 172,
                                                )
                                              : Math.min(
                                                  4.75,
                                                  innerWidth / 174,
                                                ),
          false,
          true,
        );
      }
    },
    zoom(k: number) {
      fly(ctrl.target.x, ctrl.target.z, scale() * k);
    },
    north() {
      fly(ctrl.target.x, ctrl.target.z, scale());
      flight.end = new V(0, 0.85, 1).setLength(
        cam.position.distanceTo(ctrl.target),
      );
    },
    style(next: typeof style) {
      style = next;
      const v = next === "dusk",
        winter = next === "snow",
        toy = next === "toon";
      snow.value = winter ? 1 : 0;
      grove.geometry = toy ? roundCrown : crown;
      grove.material.vertexColors = !toy;
      grove.material.needsUpdate = true;
      grove.userData.ready = false;
      ground.material.color.set(winter ? 0xb9d2e6 : toy ? 0x9adee9 : 0xd9e9ee);
      lake.material.color.set(winter ? 0x75afcf : toy ? 0x22b4cc : 0x287579);
      light.intensity = winter ? 1.9 : toy ? 2.8 : 3.35;
      sky.intensity = winter ? 1.7 : toy ? 1.93 : 1.33;
      duskActive = v;
      evening.value = v ? 1 : 0;
      warm.forEach((m) => m.emissive.set(v ? 0xe89954 : 0));
      lightTower();
      light.position.set(
        light.target.position.x + 1150,
        v ? 410 : 1050,
        light.target.position.z - 925,
      );
      detail.traverse((m: any) => {
        if (m.material?.name === "glass2")
          m.material.emissive.set(v ? 0xffab53 : 0);
      });
      light.color.set(v ? 0xff9250 : winter ? 0xe3eeff : 0xffebc7);
      fog.color.set(
        v ? 0xe6a58b : winter ? 0xc7d9f2 : toy ? 0x97dfed : 0xc7dfe7,
      );
      (scene.background as T.Color).set(
        v ? 0xf9ac89 : winter ? 0xc9dbf1 : toy ? 0x7adcf3 : 0xc1dfe9,
      );
      sky.color.set(v ? 0x9aa1ee : winter ? 0xd7e4ff : 0xc5e5ff);
      sky.groundColor.set(v ? 0xa87689 : winter ? 0xcad8e7 : 0xd7bd9d);
      renderer.shadowMap.needsUpdate = true;
      dirty = true;
    },
  };
}
