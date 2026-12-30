import * as T from "three";
import { Details } from "./library";
import type { Building } from "./scene";
const yaw = -Math.atan2(0.893, -0.45);
function place(
  n: string,
  id: string,
  aliases: string,
  z: number,
  h: number,
): Building {
  return {
    n,
    c: "公共",
    id,
    aliases,
    x: 1091 + Math.sin(yaw) * z,
    z: 999 + Math.cos(yaw) * z,
    h,
    p: [],
    area: 0,
    feature: "square",
    angle: yaw,
    src: "学校总平面图 · 图书馆俯拍与中楼实景",
  };
}
export const axisPlaces = [
  place("福万广场", "fuwan", "博学厅前广场 图书馆广场", 67, 1),
  place("中楼前旗台", "flag", "国旗 升旗台 旗杆", 164, 27),
];
export function squares(bs: Building[]) {
  const group = new T.Group(),
    square = bs.findIndex((b) => b.id === "fuwan"),
    flag = bs.findIndex((b) => b.id === "flag");
  group.position.set(1091, 0, 999);
  group.rotation.y = yaw;
  const p = new Details(),
    B = p.box.bind(p);
  // Curved paving follows the steps at the foot of the library.
  const verts: number[] = [],
    uv: number[] = [],
    faces: number[] = [];
  for (let i = 0; i <= 112; i++) {
    const x = i - 56;
    for (const z of [50, Math.sqrt(80 ** 2 - x * x)]) {
      verts.push(x, 0.32, z);
      uv.push(x / 12, z / 12);
    }
    const a = i * 2;
    if (i) faces.push(a - 2, a - 1, a, a, a - 1, a + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  g.computeVertexNormals();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#afa698";
  ctx.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 16; k++)
    for (let l = 0; l < 16; l++) {
      const shade =
        197 +
        Math.round(6 * Math.cos(k * 478 + l * 12)) +
        (k % 8 === 0 || l % 8 === 0 ? -18 : 0);
      ctx.fillStyle =
        "rgb(" + [shade + 9, shade + 4, shade - 4].join(",") + ")";
      ctx.fillRect(k * 32 + 0.5, l * 32 + 0.5, 31, 31);
    }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const paving = new T.MeshStandardMaterial({ map, roughness: 0.85 });
  const terrace = new T.Mesh(g, paving);
  terrace.receiveShadow = true;
  terrace.userData.i = square;
  group.add(terrace);
  const promenade = new T.Mesh(new T.PlaneGeometry(13, 99), paving);
  const u = promenade.geometry.attributes.uv;
  for (let k = 0; k < u.count; k++)
    u.setXY(k, (u.getX(k) * 13) / 12, (u.getY(k) * 99) / 12);
  promenade.rotation.x = -Math.PI / 2;
  promenade.position.set(0, 0.465, 128.8);
  promenade.userData.i = square;
  promenade.receiveShadow = true;
  group.add(promenade);
  for (const s of [-1, 1]) {
    B("#b8aa99", s * 6.43, 0.45, 128.8, 0.22, 0.18, 98);
    B("#928b7c", s * 5.53, 0.474, 128.8, 0.14, 0.016, 98);
    for (let j = 0; j <= 8; j++) {
      const d = 88 + j * 9;
      if (d > 155) break;
      B("#8b867b", 3.04 * s, 0.477, d, 4.92, 0.018, 0.13);
      B("#756e63", s * 6.21, 0.59, d, 0.15, 0.22, 0.25);
    }
  }
  group.add(p.finish(square));
  const q = new Details(),
    D = q.box.bind(q);
  D("#cfc1ae", 0, 0.315, 164, 22, 0.39, 16.4);
  for (let j = -10; j <= 10; j++)
    D("#a69b8a", j, 0.519, 164, 0.044, 0.012, 16.4);
  for (let j = -7; j <= 7; j++)
    D("#a69b8a", 0, 0.52, 164 + j, 22, 0.011, 0.042);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 8; k++)
      D("#e9e3d6", s * (2.24 + k * 0.39), 1.89, 161.59, 0.13, 0.69, 0.16);
    for (let j = 0; j < 5; j++) {
      D("#e5dfd1", s * 4.92, 2.05, 161.64 + j * 1.17, 0.28, 1.32, 0.28);
      D("#f2eadc", s * 4.92, 2.74, 161.64 + j * 1.17, 0.38, 0.17, 0.38);
    }
    D("#f6eddf", s * 4.92, 2.48, 164, 0.27, 0.25, 4.8);
    for (let k = 0; k < 4; k++)
      D(
        "#ded2c3",
        s * 2.09,
        1.07 + 0.13 * k,
        159.57 + k * 0.54,
        0.21,
        1.03,
        0.29,
      );
    q.beam(
      "#e6dfcf",
      new T.Vector3(s * 2.09, 1.61, 159.4),
      new T.Vector3(s * 2.09, 2.14, 161.65),
      0.16,
    );
  }
  // Radial terrace segments; gaps coincide with the three mapped approaches.
  const radius = [
    163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 173, 174, 173, 171,
    169, 167, 166, 165, 164, 165, 166, 167,
  ];
  for (let k = 0; k < radius.length - 1; k++) {
    const angle = -60 + 5 * k;
    if (
      (angle >= -50 && angle < -38) ||
      (angle >= -5 && angle < 5) ||
      (angle >= 35 && angle < 45)
    )
      continue;
    for (let j = 0; j < 5; j++) {
      const a = ((angle + j) * Math.PI) / 180,
        b = a + Math.PI / 180;
      const r = radius[k] + ((radius[k + 1] - radius[k]) * j) / 5;
      const rr = r + (radius[k + 1] - radius[k]) / 5;
      for (let t = 0; t < 3; t++) {
        const A = new T.Vector3(
          (r + t * 0.62) * Math.sin(a),
          0.22 + t * 0.105,
          (r + t * 0.62) * Math.cos(a),
        );
        const C = new T.Vector3(
          (rr + t * 0.62) * Math.sin(b),
          0.22 + t * 0.105,
          (rr + t * 0.62) * Math.cos(b),
        );
        q.beam(t === 2 ? "#c3b6a5" : "#b4a591", A, C, 0.68, 0.24 + t * 0.21);
      }
      if (j === 0)
        D(
          "#bcaf9e",
          r * Math.sin(a),
          0.44,
          r * Math.cos(a),
          2.75,
          0.81,
          2.45,
          a,
        );
    }
  }
  group.add(q.finish(flag));
  return group;
}
