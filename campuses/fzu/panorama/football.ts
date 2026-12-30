import * as T from "three";
import { Details } from "./library";
import type { Building } from "./scene";

// Pitch centre, playable width and length, yaw. Source: 492–497 s, looking south.
const pitches: [string, string, number, number, number, number, number][] = [
  ["football-track", "南区田径场", 889.3, 1890.8, 65, 103, 0],
  ["football-practice", "足球训练场", 793, 1884, 44, 76, 0.011],
  ["football-east", "小足球场东场", 746, 1915, 20, 35, Math.PI / 2 + 0.011],
  ["football-west", "小足球场西场", 707, 1915.45, 20, 35, Math.PI / 2 + 0.011],
  ["football-north", "第一田径场", 755, 1278, 64, 101, 0.135],
];
export const footballPlaces: Building[] = pitches.map(
  ([id, n, x, z, w, l, a], i) => ({
    id,
    n,
    x,
    z,
    c: "运动",
    feature: "outdoor",
    h: 3,
    p: [],
    area: 0,
    angle: a,
    span: l,
    aliases:
      i === 4
        ? "北区田径场 北区足球场"
        : i === 0
          ? "田径场 足球场 跑道 运动场"
          : i === 1
            ? "小足球场 训练场"
            : "小场足球 五人制",
    src:
      i === 4
        ? "旗山校区航拍 32–34 秒 · 尺寸及器材估建"
        : "旗山校区航拍 492–497 秒 · 尺寸及器材估建",
  }),
);
export function clearFootball([x, z]: number[]) {
  return !pitches.some(([, , cx, cz, w, l, a], k) => {
    const dx = x - cx,
      dz = z - cz,
      co = Math.cos(a),
      si = Math.sin(a);
    return k === 0 || k === 4
      ? Math.hypot(
          dx * co - dz * si,
          Math.max(0, Math.abs(dx * si + dz * co) - 42),
        ) < 49
      : Math.abs(dx * co - dz * si) < w / 2 + 5.6 &&
          Math.abs(dx * si + dz * co) < l / 2 + 6.2;
  });
}
const V = T.Vector3;
export function football(bs: Building[]) {
  const root = new T.Group();
  pitches.forEach(([id, name, x, z, w, l, angle], index) => {
    const p = new Details(),
      box = p.box.bind(p),
      white = "#fcfaea",
      net = "#dae1d7",
      post = "#466261";
    const small = index > 1 && index < 4,
      large = index === 0 || index === 4;
    const gw = large ? 7.32 : small ? 3 : 5,
      gh = large ? 2.44 : 2,
      depth = small ? 1.1 : 1.8;
    const turf = document.createElement("canvas");
    turf.width = small ? 512 : 1024;
    turf.height = turf.width * 2;
    const c = turf.getContext("2d")!,
      W = w + (small ? 2 : 4),
      L = l + (small ? 3.6 : 6);
    c.translate(turf.width / 2, turf.height / 2);
    c.scale(turf.width / W, turf.height / L);
    const stripes = index === 4 ? 1 : small ? 14 : 18;
    for (let j = 0; j < stripes; j++) {
      c.fillStyle = index === 4 ? "#7b904f" : j % 2 ? "#669548" : "#89b454";
      c.fillRect(-W / 2, -L / 2 + (j * L) / stripes, W, L / stripes + 0.04);
    }
    c.strokeStyle = c.fillStyle = white;
    c.lineWidth = small ? 0.096 : 0.15;
    const arc = (u: number, v: number, r: number, a = 0, b = 2 * Math.PI) => {
      c.beginPath();
      c.arc(u, v, r, a, b);
      c.stroke();
    };
    c.strokeRect(-w / 2, -l / 2, w, l);
    c.fillRect(-w / 2, -0.075, w, 0.15);
    arc(0, 0, large ? 9.15 : small ? 3 : 6);
    for (const s of [-1, 1]) {
      c.save();
      c.scale(1, s);
      c.translate(0, -l / 2);
      const pw = large ? 40.32 : small ? 12 : 26,
        pd = large ? 16.5 : small ? 5 : 10;
      if (small) arc(0, 0, 6, 0, Math.PI);
      else {
        c.strokeRect(-pw / 2, 0, pw, pd);
        c.strokeRect(-(gw + pd * 0.66) / 2, 0, gw + pd * 0.66, pd / 3);
        const r = large ? 9.15 : 5.2,
          h = large ? 11 : 7;
        const start = Math.asin((pd - h) / r);
        arc(0, h, r, start, Math.PI - start);
        c.fillRect(-0.19, h - 0.19, 0.38, 0.38);
      }
      arc(-w / 2, 0, 0.86, 0, Math.PI / 2);
      arc(w / 2, 0, 0.86, Math.PI / 2, Math.PI);
      c.restore();
      const v = (s * l) / 2,
        b = 0.39;
      const cord = (
        x1: number,
        y1: number,
        t1: number,
        x2: number,
        y2: number,
        t2: number,
        r = 0.021,
        color = net,
      ) =>
        p.beam(
          color,
          new V(x1, b + y1, v + s * t1),
          new V(x2, b + y2, v + s * t2),
          r,
        );
      cord(-gw / 2, gh, 0, gw / 2, gh, 0, 0.114, white);
      cord(-gw / 2, 0, depth, gw / 2, 0, depth, 0.08, white);
      for (const side of [-1, 1]) {
        const u = (side * gw) / 2;
        cord(u, 0, 0, u, gh, 0, 0.11, white);
        cord(u, 0, 0, u, 0, depth, 0.082, white);
        cord(u, gh, 0, u, gh, 0.57, 0.072, white);
        cord(u, gh, 0.57, u, 0, depth, 0.058, white);
        for (let j = 1; j < 6; j++)
          cord(u, 0, (depth * j) / 6, u, gh, (0.57 * j) / 6);
      }
      for (let j = 0; j <= 12; j++) {
        const y = (j * gh) / 12,
          d = depth + ((0.57 - depth) * j) / 12;
        cord(-gw / 2, y, d, gw / 2, y, d);
        for (const u of [-gw / 2, gw / 2]) cord(u, y, 0, u, y, d);
      }
      for (let j = 1; j < Math.ceil(gw * 5); j++) {
        const u = gw * (j / Math.ceil(gw * 5) - 0.5);
        cord(u, gh, 0, u, gh, 0.57);
        cord(u, gh, 0.57, u, 0, depth);
      }
      if (!large) {
        const off = s * (L / 2 + 0.12);
        for (let j = 0; j <= 8; j++)
          box(post, W * (j / 8 - 0.5), 2.12, off, 0.085, 3.7, 0.085);
        for (const h of [0.55, 2.1, 3.94])
          box(post, 0, h, off, W, 0.054, 0.054);
      }
    }
    const map = new T.CanvasTexture(turf);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const face = new T.Mesh(
      new T.PlaneGeometry(W, L),
      new T.MeshStandardMaterial({ map, roughness: 0.93 }),
    );
    face.material.userData.clearSurface = true;
    face.rotation.x = -Math.PI / 2;
    face.position.y = 0.39;
    face.receiveShadow = true;
    if (large) {
      const path = new T.Shape();
      path.moveTo(46.9, 42);
      path.absarc(0, 42, 46.9, 0, Math.PI, false);
      path.lineTo(-46.9, -42);
      path.absarc(0, -42, 46.9, Math.PI, 2 * Math.PI, false);
      path.closePath();
      const track = new T.Mesh(
        new T.ShapeGeometry(path, 48),
        new T.MeshStandardMaterial({ color: "#b55149" }),
      );
      track.receiveShadow = true;
      track.rotation.x = -Math.PI / 2;
      track.position.y = 0.289;
      track.userData.i = bs.findIndex((b) => b.id === id);
      p.group.add(track);
      // White lane lines with true semicircular bends; straights are tangent.
      for (let j = 0; j <= 8; j++) {
        const r = 36.6 + j * 1.22;
        for (const s of [-1, 1]) {
          box(white, s * r, 0.317, 0, 0.103, 0.023, 84);
          for (let k = 0; k < 48; k++) {
            const a = ((k + 0.5) * Math.PI) / 48;
            box(
              white,
              s * r * Math.cos(a),
              0.317,
              s * (42 + r * Math.sin(a)),
              2 * r * Math.sin(Math.PI / 96) + 0.02,
              0.023,
              0.106,
              -a - Math.PI / 2,
            );
          }
        }
      }
      box(white, -41.5, 0.328, -40, 9.8, 0.026, 0.16);
      for (let j = 0; j < 8; j++)
        box(white, -37.21 - 1.22 * j, 0.329, 38 - j * 0.58, 1.15, 0.036, 0.125);
      if (index === 0) {
        box("#2966ab", 0, 1, -59, 6.1, 1.36, 3.6);
        box("#467ecc", 0, 1.73, -59, 6.2, 0.14, 3.72);
        for (const s of [-1, 1])
          box("#d9ba84", -50, 0.31, s * 31, 3.8, 0.09, 7.3);
      }
    }
    const i = bs.findIndex((b) => b.id === id),
      g = p.finish(i);
    face.userData.i = i;
    g.add(face);
    g.name = name;
    g.position.set(x, 0, z);
    g.rotation.y = angle;
    root.add(g);
  });
  return root;
}
