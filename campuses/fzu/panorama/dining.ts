import * as T from "three";
import type { Building } from "./scene";
import { Details } from "./library";
const V = T.Vector3,
  yaw = 0.186,
  co = Math.cos(yaw),
  si = Math.sin(yaw);
export const youth: Building = {
  n: "青春广场",
  aliases: "一区广场 青春舞台",
  id: "youth-square",
  c: "生活",
  x: 530 - 37 * co - 17 * si,
  z: 1255 + 37 * si - 17 * co,
  area: 0,
  p: [],
  h: 1,
  angle: yaw,
  feature: "outdoor",
  src: "一区餐厅北侧 · 广场范围依据航拍估建",
};
export function clearDining([x, z]: number[]) {
  const u = (x - 530) * co - (z - 1255) * si,
    v = (x - 530) * si + (z - 1255) * co;
  return !(u > -84 && u < 75 && v > -33 - u * 0.09 && v < 24);
}
const ivory = "#f1ede0",
  trim = "#b5b5ac",
  clay = "#ac5345",
  glass = "#304858",
  steel = "#40505b",
  roof = "#d0c3bc";
function slab(p: Details, path: T.Vector2[], y: number, h: number, c: string) {
  const g = new T.ExtrudeGeometry(
    new T.Shape(path.map((v) => new T.Vector2(v.x, -v.y))),
    { depth: h, bevelEnabled: false },
  );
  g.rotateX(-Math.PI / 2);
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c }));
  m.position.y = y;
  p.group.add(m);
}
function letters(
  p: Details,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  a: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#94392e";
  ctx.fillRect(0, 0, 1024, 160);
  ctx.fillStyle = "#fff1d4";
  ctx.font = "bold 108px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(text, 512, 119, 968);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const sign = new T.Mesh(
    new T.PlaneGeometry(w, w / 6.4),
    new T.MeshStandardMaterial({ map }),
  );
  sign.rotation.y = a;
  sign.position.set(x, y, z);
  p.group.add(sign);
}
export function dining(bs: Building[]) {
  const root = new T.Group();
  root.position.set(530, 0.18, 1255);
  root.rotation.y = yaw;
  const p = new Details(),
    box = p.box.bind(p),
    q = new Details(),
    sq = q.box.bind(q);
  // East wing: thin rounded tip, curved return, three recessed glazing bands.
  const curve = new T.Shape();
  curve.moveTo(12, 5);
  curve.bezierCurveTo(22, -1, 40, -15, 51, -18);
  curve.bezierCurveTo(57, -20, 59, -13, 55, -7);
  curve.bezierCurveTo(46, 7, 30, 12, 12, 7);
  curve.lineTo(12, 5);
  const path = curve.getSpacedPoints(54);
  const inset = (scale: number) =>
    path.map(
      (v) => new T.Vector2(36 + (v.x - 36) * scale, -3 + (v.y + 3) * scale),
    );
  slab(p, inset(0.971), 0.2, 14.4, glass);
  for (const y of [0.25, 4.85, 9.52, 14.22]) slab(p, path, y, 0.34, ivory);
  slab(p, inset(1.035), 14.55, 0.31, steel);
  slab(p, inset(1.018), 14.86, 0.16, roof);
  const skin = inset(0.979);
  for (let k = 0; k < skin.length - 1; k++) {
    const a = skin[k],
      b = skin[k + 1];
    box(ivory, a.x, 7.41, a.y, 0.274, 14.35, 0.274);
    for (let f = 0; f < 3; f++) {
      const y = 3.7 + 4.68 * f;
      p.beam(trim, new V(a.x, y, a.y), new V(b.x, y, b.y), 0.09);
      p.beam(
        steel,
        new V(a.x, y - 0.18, a.y),
        new V(b.x, y - 0.18, b.y),
        0.068,
      );
    }
  }
  // West wing curves away from the plaza below a shallow roof.
  const west = new T.Shape();
  west.moveTo(-55, 6);
  west.lineTo(6, 6);
  west.lineTo(6, -9);
  west.quadraticCurveTo(-27, -12, -55, 0);
  west.closePath();
  const back = west.getPoints(36);
  slab(p, back, 0, 14.26, ivory);
  slab(p, back, 14.26, 0.27, steel);
  slab(p, back, 14.53, 0.18, roof);
  for (let k = 2; k < back.length - 2; k++) {
    const a = back[k],
      b = back[k + 1];
    if (a.distanceTo(b) > 5) continue;
    for (let f = 0; f < 3; f++) {
      const y = 2.48 + f * 4.67;
      const angle = -Math.atan2(b.y - a.y, b.x - a.x);
      box(
        f === 0 ? glass : "#405868",
        (a.x + b.x) / 2,
        y,
        (a.y + b.y) / 2 - 0.05,
        a.distanceTo(b) + 0.03,
        2.88,
        0.17,
        angle,
      );
      box(ivory, a.x, y, a.y - 0.17, 0.13, 3.2, 0.37);
      box(
        clay,
        (a.x + b.x) / 2,
        y - 1.87,
        (a.y + b.y) / 2 - 0.18,
        a.distanceTo(b) + 0.03,
        0.73,
        0.26,
        angle,
      );
    }
  }
  for (let f = 0; f < 3; f++) {
    const y = f * 4.65;
    box(glass, 6.04, y + 2.46, -1.58, 0.18, 3.63, 14.37);
    for (let k = -8; k <= 5; k++) box(trim, 6.18, y + 2.4, k, 0.1, 3.76, 0.078);
    box(clay, 6.22, y + 4.31, -1.61, 0.41, 0.65, 14.78);
    box(ivory, 6.27, y + 4.7, -1.61, 0.58, 0.18, 15.25);
    box(steel, 9, y + 2.4, 5.54, 6.43, 4.5, 0.23);
    box(ivory, 9, y + 4.63, 5.35, 7.44, 0.32, 0.78);
  }
  // Recessed door groups under a thin projecting canopy.
  for (const base of [-16, -36, -48]) {
    const pt = back.reduce(
      (a, b) =>
        Math.abs(b.x - base) + b.y * 0.02 < Math.abs(a.x - base) + a.y * 0.02
          ? b
          : a,
      back[3],
    );
    const z = pt.y - 0.65;
    const x = pt.x;
    box(steel, x, 1.92, z, 5.8, 3.63, 0.52);
    for (let k = -2; k <= 2; k++) {
      box("#627985", x + k * 1.11, 1.99, z - 0.32, 1.02, 3.41, 0.13);
      box(ivory, x + k * 1.11 - 0.51, 1.96, z - 0.43, 0.056, 3.42, 0.082);
      box(trim, x + k * 1.11 + 0.37, 1.45, z - 0.44, 0.047, 0.62, 0.06);
    }
    box(trim, x, 3.83, z - 1, 7.1, 0.21, 3.1);
    for (let k = 0; k < 3; k++)
      box(ivory, x, 0.18 + k * 0.103, z - 1.22 + 0.33 * k, 6.15, 0.15, 1.62);
    for (const side of [-1, 1])
      box(steel, x + side * 3.2, 1.97, z - 2.13, 0.095, 3.7, 0.095);
  }
  // East wing service return: ventilation strips and two-storey window bays.
  for (const side of [-1, 1]) {
    const x = side === 1 ? 53.07 : -55.07;
    for (let j = 0; j < 4; j++) {
      const z = 8.8 + j * 3.39;
      for (let f = 0; f < 2; f++) {
        box(glass, x, 2.9 + 4.84 * f, z, 0.17, 2.62, 2.68);
        box(ivory, x + side * 0.11, 2.9 + 4.84 * f, z, 0.13, 2.66, 0.1);
        box(trim, x + side * 0.18, 4.29 + 4.84 * f, z, 0.45, 0.14, 3.25);
      }
    }
    box(steel, x, 10.83, 13.85, 0.2, 0.7, 14.2);
  }
  // Vertical circulation core along the square.
  box("#d4b5a4", 2.8, 7.35, -10.21, 5.7, 14.7, 4.12);
  box(glass, 2.8, 14.38, -10.21, 5.77, 3.1, 4.17);
  for (let k = 0; k <= 5; k++)
    box(ivory, 0.05 + 1.1 * k, 14.42, -12.37, 0.12, 3.19, 0.18);
  box(ivory, 2.8, 16.05, -10.21, 6, 0.27, 4.6);
  letters(p, "一 区 餐 厅", 6.56, 9.03, -1.8, 9.1, Math.PI / 2);
  // Flat service strip, roof plant, ducts and stair bulkheads.
  box("#c7b7a8", -1, 5.2, 13.85, 108, 10.4, 14.34);
  box("#969089", -1, 10.49, 13.85, 108, 0.23, 14.35);
  for (const s of [-1, 1])
    box(ivory, -1, 10.92, 13.85 + s * 7.02, 108, 0.75, 0.25);
  for (let j = 0; j < 35; j++)
    for (let f = 0; f < 2; f++) {
      const x = -52 + j * 3.02,
        y = 2.8 + 5 * f;
      box(glass, x, y, 21.08, 2.21, 2.71, 0.16);
      box(ivory, x, y, 21.2, 0.13, 2.77, 0.1);
      box(trim, x, y - 1.45, 21.24, 2.56, 0.19, 0.45);
    }
  for (let j = 0; j < 9; j++) {
    const x = -49 + 11.8 * j;
    box(trim, x, 11.05, 14.7, 7.15, 0.83, 0.83);
    box(steel, x - 3.5, 11.83, 14.7, 0.91, 2.3, 0.91);
    for (let k = 0; k < 3; k++) {
      box(ivory, x + 1.82 * k, 11.25, 17.58, 1.52, 1.36, 1.64);
      box(steel, x + 1.82 * k, 11.96, 17.58, 1, 0.07, 1.1);
    }
    if (j % 3 === 0) box("#c1bcb1", x, 12, 10.49, 5.7, 3.34, 4.9);
  }
  // Raised seams separate the pink roof panels; the roof silhouette stays curved.
  for (let k = 0; k < 15; k++) {
    const x = -53 + k * 3.9;
    const z = back
      .slice(2, -1)
      .reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)).y;
    box("#ad9e98", x, 14.74, (z + 6) / 2, 0.047, 0.068, 5.35 - z);
  }
  for (let k = 0; k < 5; k++) {
    box(trim, 4 + k * 10, 10.91, 18.4, 7.38, 0.46, 0.61);
    box(steel, 5 + k * 10, 11.31, 18.4, 0.65, 0.78, 0.61);
  }
  // Public square with paving, west stage and screens. The centre remains clear.
  const paving = [
    [-83, -25],
    [75, -39],
    [75, 9],
    [56, 9],
    [56, 5],
    [-83, 5],
  ].map(([x, z]) => new T.Vector2(x, z));
  slab(q, paving, -0.1, 0.19, "#cbc9c3");
  for (let j = 0; j < 52; j++) {
    const x = -81 + j * 3,
      l = 29 + (x + 83) * 0.087;
    sq("#a5a9a9", x, 0.097, 5 - l / 2, 0.038, 0.013, l);
  }
  for (let k = 0; k < 14; k++) {
    const x = Math.max(-81, (3 * k - 28) / 0.089 - 83);
    sq("#a5a9a9", (x + 74) / 2, 0.1, 3 - 3 * k, 74 - x, 0.014, 0.04);
  }
  sq("#ce9448", -72, 0.71, -11.5, 11, 1.4, 23);
  for (let j = 0; j < 7; j++)
    sq(
      "#d9af61",
      -66.36 + 0.48 * j,
      0.7 - 0.09 * j,
      -11.5,
      0.51,
      1.38 - 0.18 * j,
      23,
    );
  sq(steel, -77, 4.12, -11.5, 0.43, 5.75, 14.56);
  sq("#202a30", -76.75, 4.17, -11.5, 0.11, 5.18, 13.91);
  for (const z of [-21.3, -1.7]) sq(trim, -77, 3.57, z, 0.38, 4.48, 4.87);
  for (let j = 0; j < 12; j++) {
    const x = -69 + 11.9 * j,
      z = -24.3 - (x + 80) * 0.087;
    sq(steel, x, 2.6, z, 0.097, 5.1, 0.097);
    sq(ivory, x, 5.21, z, 0.47, 0.29, 0.47);
  }
  for (const side of [-1, 1]) {
    const x = side === 1 ? 69 : -80;
    for (let j = 0; j < 5; j++) {
      const z = -21 + j * 5.4;
      if (side < 0 && j < 4) continue;
      sq(trim, x, 0.38, z, 2.25, 0.54, 3.87);
      sq("#728954", x, 0.81, z, 2.03, 0.54, 3.56);
      if (j % 2 === 0) sq("#745743", x, 2.19, z, 0.23, 3, 0.26);
    }
  }
  const crown = new T.IcosahedronGeometry(1, 1);
  const trees = new T.InstancedMesh(
    crown,
    new T.MeshStandardMaterial({ color: "#66914c" }),
    16,
  );
  let n = 0;
  for (const [x, z] of [
    [69, -21],
    [69, -10.2],
    [69, 0.6],
    [-80, 0.6],
  ]) {
    for (let j = 0; j < 4; j++) {
      const a = j * 2.39;
      trees.setMatrixAt(
        n++,
        new T.Matrix4()
          .makeScale(1.92, 2.1, 1.94)
          .setPosition(x + Math.cos(a), 4 + j * 0.51, z + Math.sin(a)),
      );
    }
  }
  q.group.add(trees);
  // Bicycle stands and parked cycles at the perimeter.
  const wheel = new T.TorusGeometry(0.32, 0.032, 5, 18);
  const bikes: T.Matrix4[] = [];
  for (const [x, z, n] of [
    [11, -24, 24],
    [61, -21, 17],
    [-52, -21, 14],
  ]) {
    for (let k = 0; k < n; k++) {
      if (k % 7 === 2) continue;
      const u = x + 0.76 * k,
        v = z + 0.38 * Math.cos(k * 2.1);
      for (const side of [-1, 1]) {
        const m = new T.Matrix4().makeRotationY(Math.PI / 2);
        m.setPosition(u, 0.44, v + side * 0.59);
        bikes.push(m);
        q.beam(
          k % 3 ? steel : clay,
          new V(u, 0.44, v + 0.59 * side),
          new V(u, 1, v + 0.19 * side),
          0.054,
        );
      }
      sq(steel, u, 1, v, 0.051, 0.054, 0.76);
      sq(steel, u, 1.18, v + 0.48, 0.52, 0.044, 0.057);
      sq(steel, u, 1.06, v + 0.48, 0.055, 0.24, 0.055);
      sq("#353941", u, 1.08, v - 0.24, 0.18, 0.084, 0.28);
    }
  }
  const wheels = new T.InstancedMesh(
    wheel,
    new T.MeshStandardMaterial({ color: "#333a3c" }),
    bikes.length,
  );
  bikes.forEach((m, j) => wheels.setMatrixAt(j, m));
  q.group.add(wheels);
  root.add(
    p.finish(bs.findIndex((b) => b.id === "f4")),
    q.finish(bs.findIndex((b) => b.id === youth.id)),
  );
  return root;
}
