import * as T from "three";
import type { Building } from "./scene";
export const courtPOI: Building = {
  n: "风雨操场对面篮球场",
  aliases: "篮球场 篮球",
  c: "运动",
  feature: "court",
  id: "basketball",
  p: [],
  area: 0,
  x: 773,
  z: 1780,
  h: 4,
  angle: 0.5,
  span: 14,
  src: "校园航拍 · GIS 场地轮廓",
};
export function courts(fields: any[], index: number) {
  const group = new T.Group(),
    canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const c = canvas.getContext("2d")!;
  c.translate(256, 512);
  c.scale(32, 32);
  c.fillStyle = "#b35451";
  c.fillRect(-8, -16, 16, 32);
  c.fillStyle = "#368b76";
  c.fillRect(-7.5, -14, 15, 28);
  c.strokeStyle = "#fff9e8";
  c.lineWidth = 0.065;
  function arc(z: number, r: number, start = 0, end = Math.PI * 2) {
    c.beginPath();
    c.arc(0, z, r, start, end);
    c.stroke();
  }
  c.fillStyle = "#ba5449";
  arc(0, 1.8);
  c.fill();
  c.stroke();
  c.strokeRect(-7.5, -14, 15, 28);
  for (let i = 0; i < 2; i++) {
    c.rotate(Math.PI);
    c.fillStyle = "#ba5449";
    c.fillRect(-2.45, 8.2, 4.9, 5.8);
    c.strokeRect(-2.45, 8.2, 4.9, 5.8);
    arc(8.2, 1.8, Math.PI, 2 * Math.PI);
    c.setLineDash([0.35, 0.27]);
    arc(8.2, 1.8, 0, Math.PI);
    c.setLineDash([]);
    const a = Math.acos(6.6 / 6.75);
    arc(12.425, 6.75, Math.PI + a, 2 * Math.PI - a);
    arc(12.425, 1.25, Math.PI, 2 * Math.PI);
    c.beginPath();
    c.moveTo(-7.5, 0);
    c.lineTo(7.5, 0);
    for (const s of [-1, 1]) {
      c.moveTo(s * 6.6, 14);
      c.lineTo(s * 6.6, 12.425 - 6.75 * Math.sin(a));
      for (const j of [9, 10, 11, 12.25]) {
        c.moveTo(s * 2.45, j);
        c.lineTo(s * 2.66, j);
      }
    }
    c.stroke();
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  const slab = new T.PlaneGeometry(),
    box = new T.BoxGeometry(),
    tube = new T.CylinderGeometry(1, 1, 1, 6),
    rim = new T.TorusGeometry(0.23, 0.015, 8, 40);
  const batches = new Map<string, { geo: T.BufferGeometry; ms: T.Matrix4[] }>();
  const root = new T.Object3D(),
    o = new T.Object3D();
  function add(g: T.BufferGeometry, color: string) {
    const key = g.type + color;
    if (!batches.has(key)) batches.set(key, { geo: g, ms: [] });
    o.updateMatrix();
    batches
      .get(key)!
      .ms.push(new T.Matrix4().multiplyMatrices(root.matrix, o.matrix));
  }
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: string,
  ) {
    o.position.set(x, y, z);
    o.rotation.set(0, 0, 0);
    o.scale.set(w, h, d);
    add(box, col);
  }
  const V = T.Vector3;
  function rod(a: T.Vector3, b: T.Vector3, r: number, col: string) {
    o.position.lerpVectors(a, b, 0.5);
    o.scale.set(r, a.distanceTo(b), r);
    o.quaternion.setFromUnitVectors(
      new V(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
    add(tube, col);
  }
  for (const [p, t] of fields) {
    if (t !== "basketball") continue;
    const v = p[0][0].slice(0, 4).map(([x, z]: number[]) => new V(x, 0, z));
    const [long, short] = [v[1].clone().sub(v[0]), v[3].clone().sub(v[0])].sort(
      (a, b) => b.length() - a.length(),
    );
    if (long.z < 0) long.negate();
    root.position.lerpVectors(v[0], v[2], 0.5);
    root.position.y = 0.27;
    root.rotation.y = Math.atan2(long.x, long.z);
    root.updateMatrix();
    o.position.set(0, 0, 0);
    o.rotation.set(-Math.PI / 2, 0, 0);
    // The paint must stay aligned to the fixed rim offset even when GIS margins vary.
    o.scale.set(16, 32, 1);
    add(slab, "#ffffff");
    block(
      0,
      -0.058,
      0,
      short.length() - 0.02,
      0.078,
      long.length() - 0.02,
      "#ad5550",
    );
    // Shared sideline lighting, staggered away from the backboards.
    for (const end of [-1, 1]) {
      const x = short.length() * 0.5 - 0.12,
        z = end * 9.1;
      rod(new V(x, 0, z), new V(x, 7.6, z), 0.071, "#486367");
      block(x, 0.26, z, 0.33, 0.52, 0.33, "#a39f94");
      block(x, 7.52, z, 0.15, 0.14, 1.03, "#486367");
      for (const side of [-1, 1]) {
        block(x, 7.64, z + side * 0.29, 0.29, 0.36, 0.48, "#486367");
        block(x - 0.158, 7.64, z + side * 0.29, 0.04, 0.29, 0.4, "#fff4b2");
      }
    }
    for (const s of [-1, 1]) {
      const white = "#fff9eb",
        green = "#126756";
      block(0, 0.27, s * 15.32, 1, 0.54, 1.35, green);
      block(0, 1.5, s * 15.32, 0.36, 2.4, 0.38, green);
      rod(new V(0, 2.6, s * 15.32), new V(0, 3.45, s * 12.85), 0.115, green);
      for (const k of [-1, 1]) {
        rod(
          new V(0, 2, s * 15.32),
          new V(k * 0.63, 3.18, s * 12.85),
          0.046,
          green,
        );
        block(k * 0.88, 3.425, s * 12.8, 0.04, 1.05, 0.08, white);
        block(0, 3.425 + k * 0.51, s * 12.8, 1.8, 0.04, 0.08, white);
        block(k * 0.28, 3.275, s * 12.76, 0.035, 0.45, 0.02, white);
        block(0, 3.275 + k * 0.21, s * 12.76, 0.59, 0.035, 0.02, white);
      }
      block(0, 3.425, s * 12.8, 1.75, 1, 0.035, "#99cadd");
      block(0, 3.05, s * 12.69, 0.12, 0.06, 0.22, "#e84013");
      o.position.set(0, 3.05, s * 12.425);
      o.rotation.set(Math.PI / 2, 0, 0);
      o.scale.setScalar(1);
      add(rim, "#e84013");
      for (let j = 0; j < 12; j++)
        for (const k of [-1, 1]) {
          const a = (j * Math.PI) / 6,
            b = a + k * 0.53;
          rod(
            new V(0.225 * Math.cos(a), 3.05, s * 12.425 + 0.225 * Math.sin(a)),
            new V(0.15 * Math.cos(b), 2.64, s * 12.425 + 0.15 * Math.sin(b)),
            0.006,
            white,
          );
        }
    }
  }
  for (const [key, { geo, ms }] of batches) {
    const color = key.slice(-7),
      glass = color === "#99cadd";
    const m = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({
        color,
        map: geo === slab ? tex : null,
        transparent: glass,
        opacity: glass ? 0.46 : 1,
        depthWrite: !glass,
      }),
      ms.length,
    );
    ms.forEach((mat, i) => m.setMatrixAt(i, mat));
    if (geo === slab) m.material.userData.clearSurface = true;
    if (color === "#fff4b2") m.material.name = "officeLit";
    m.userData.i = index;
    m.receiveShadow = true;
    m.castShadow = !glass && geo !== slab;
    group.add(m);
  }
  return group;
}
