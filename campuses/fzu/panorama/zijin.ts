import * as T from "three";
import type { Building } from "./scene";
export const isZijin = (b: Building) => b?.id === "w938330337";
export function zijin(bs: Building[]) {
  const root = new T.Group(),
    i = bs.findIndex(isZijin);
  if (i < 0) return root;
  const b = bs[i],
    [a, , d, e] = b.p;
  root.name = b.id;
  root.position.set((a[0] + d[0]) / 2, 0, (a[1] + d[1]) / 2);
  root.rotation.y = Math.atan2(a[1] - e[1], e[0] - a[0]);
  const brick = 0xb27c64,
    dark = 0x483939,
    reveal = 0x845544,
    stone = 0xada297,
    glass = 0x405767;
  const rows: [T.Matrix4, number][] = [];
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    rot = 0,
  ) {
    const m = new T.Matrix4()
      .makeRotationX(rot)
      .scale(new T.Vector3(w, h, l))
      .setPosition(x, y, z);
    rows.push([m, c]);
  }
  // 0692: brick upper storeys project beyond the lower glazing.
  box(brick, 0, 8.9, 0, 71, 17.8, 40);
  box(brick, 0, 13.43, 0, 73.3, 9.14, 41.8);
  box(reveal, 0, 8.82, 0, 73.4, 0.18, 41.9);
  box(stone, 0, 18.04, 0, 73.4, 0.14, 42);
  box(0x858482, 0, 18.14, 0, 72, 0.12, 40.6);
  for (const side of [-1, 1]) {
    box(brick, 0, 18.35, side * 20.78, 73.3, 0.6, 0.28);
    box(brick, side * 36.5, 18.35, 0, 0.28, 0.6, 41.5);
    for (let floor = 0; floor < 4; floor++) {
      const y = 2.4 + floor * 4.4,
        upper = floor >= 2;
      for (const lateral of [false, true]) {
        const n = lateral ? 9 : 16,
          edge = (lateral ? 35.5 : 20) + (upper ? (lateral ? 1.15 : 0.9) : 0);
        const panel = (
          c: number,
          u: number,
          h: number,
          t: number,
          w: number,
          height: number,
          depth: number,
        ) => {
          if (lateral) box(c, side * (edge + t), h, u, depth, height, w);
          else box(c, u, h, side * (edge + t), w, height, depth);
        };
        for (let k = 0; k < n; k++) {
          const u = (k - (n - 1) / 2) * 4.08;
          if (!lateral && side === 1 && !upper && Math.abs(u) < 8.2) continue;
          panel(reveal, u, y, 0.03, 3.65, 3.36, 0.08);
          panel(
            (k + floor) % 5 ? glass : 0x647784,
            u,
            y,
            0.09,
            3.31,
            3.08,
            0.07,
          );
          for (const dx of [-1.67, -0.58, 0.58, 1.67])
            panel(dark, u + dx, y, 0.18, 0.09, 3.16, 0.16);
          panel(dark, u, y + 0.66, 0.18, 3.4, 0.095, 0.17);
          panel(stone, u, y - 1.61, 0.24, 3.62, 0.12, 0.49);
          panel(brick, u - 1.89, y, 0.22, 0.29, 3.48, 0.47);
          if ((k % 4 === 1 || lateral) && upper)
            for (let j = 0; j < 9; j++)
              panel(
                dark,
                u - 1.12,
                y - 1.32 + j * 0.32,
                0.28,
                0.95,
                0.09,
                0.22,
              );
        }
      }
    }
  }
  // Raised glazed entrance and paired stair rails from 0690 and 0693.
  box(glass, 0, 4.43, 20.14, 16.4, 8.6, 0.23);
  for (let k = -5; k <= 5; k++)
    box(dark, k * 1.55, 4.43, 20.32, 0.095, 8.6, 0.12);
  for (const y of [3.55, 6.5, 7.44]) box(dark, 0, y, 20.34, 16.4, 0.11, 0.15);
  for (const s of [-1, 1]) {
    box(brick, s * 8.41, 4.45, 21.65, 0.84, 8.8, 3.4);
    box(dark, s * 3.3, 5, 20.7, 0.38, 3.4, 0.8);
  }
  box(dark, 0, 6.78, 20.74, 7, 0.43, 0.92);
  box(stone, 0, 1.7, 22.1, 15.95, 3.4, 3.6);
  for (let k = 0; k < 20; k++) {
    const h = 3.4 - 0.16 * k;
    box(stone, 0, h / 2, 24.08 + k * 0.36, 15.95, h, 0.37);
    box(0xcfc5b6, 0, h, 24.23 + k * 0.36, 15.95, 0.045, 0.07);
    for (const x of [-7.8, -3.5, 3.5, 7.8])
      if (k % 3 === 0)
        box(dark, x, h + 0.45, 24.08 + k * 0.36, 0.065, 0.94, 0.065);
  }
  for (const x of [-7.8, -3.5, 3.5, 7.8])
    box(dark, x, 2.79, 27.5, 0.09, 0.09, 7.82, Math.atan2(0.16, 0.36));
  box(stone,0,.105,31.85,16,.19,1.95);
  const m = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.75 }),
    rows.length,
  );
  rows.forEach(([mat, color], j) => {
    m.setMatrixAt(j, mat);
    m.setColorAt(j, new T.Color(color));
  });
  root.add(m);
  const cv = document.createElement("canvas");
  cv.width = 192;
  cv.height = 640;
  const ctx = cv.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe09b";
  ctx.font = "bold 166px serif";
  Array.from("紫金楼").forEach((c, k) => ctx.fillText(c, 96, 166 + k * 205));
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  const name = new T.Mesh(
    new T.PlaneGeometry(1.85, 6.16),
    new T.MeshBasicMaterial({ map: tex, alphaTest: 0.3 }),
  );
  name.position.set(34.5, 13.55, 20.96);
  root.add(name);
  root.traverse((o) => {
    o.userData.i = i;
    o.castShadow = o.receiveShadow = true;
  });
  return root;
}
