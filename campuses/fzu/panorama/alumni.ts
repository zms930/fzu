import * as T from "three";
import { Details } from "./library";
import type { Building } from "./scene";
export const isAlumni = (b?: Building) => b?.id === "f197";
type P = [number, number];
// Local coordinates relative to the campus plan centroid. See 547 s, lake to south.
export function alumniBuilding(bs: Building[]) {
  const i = bs.findIndex(isAlumni),
    root = new T.Group();
  if (i < 0) return root;
  const b = bs[i],
    p = new Details();
  const white = "#f9f7ed",
    shadow = "#cecac2",
    glass = "#304858",
    metal = "#40505b",
    wood = "#934f36";
  function slab(poly: P[], base: number, height: number, color: string) {
    const s = new T.Shape(poly.map(([x, z]) => new T.Vector2(x, -z)));
    const geo = new T.ExtrudeGeometry(s, {
      depth: height,
      bevelEnabled: false,
    });
    geo.rotateX(-Math.PI / 2);
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color, roughness: 0.82 }),
    );
    m.position.y = base;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
  }
  function edge(a: P, b: P) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dx, dz),
      angle = -Math.atan2(dz, dx);
    // Clockwise around the site in the X/Z plane. Positive offset faces out.
    function box(
      c: string,
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
    ) {
      p.box(
        c,
        a[0] + (dx * u + dz * v) / len,
        y,
        a[1] + (dz * u - dx * v) / len,
        w,
        h,
        d,
        angle,
      );
    }
    return { box, len };
  }
  const A: P = [-29, -2],
    B: P = [16, -23],
    C: P = [36, -2],
    D: P = [2, 9],
    E: P = [-17, 30],
    F: P = [-10, -10];
  const plan = [A, F, B, C, D, E];
  slab(plan, 0, 0.48, shadow);
  slab(plan, 0.48, 4.1, glass);
  slab(plan, 4.58, 4.72, white);
  slab(plan, 9.3, 0.13, "#afa499");
  for (let k = 0; k < plan.length; k++) {
    const { box, len } = edge(plan[k], plan[(k + 1) % plan.length]);
    box(white, len / 2, 4.4, 0.08, len, 0.44, 0.72);
    box(white, len / 2, 9.8, -0.14, len, 1, 0.34);
    box(shadow, len / 2, 10.32, -0.14, len, 0.08, 0.46);
    const n = Math.round(len / 1.48);
    for (let j = 0; j < n; j++) {
      const u = (j * len) / n;
      box(metal, u, 2.32, 0.08, 0.075, 3.78, 0.12);
      if (j % 4 === 0) box(white, u, 2.26, 0.27, 0.46, 4.35, 0.6);
    }
    box(metal, len / 2, 3.38, 0.08, len, 0.12, 0.13);
    if (k === 4) {
      // Deep timber soffit and broad picture window over the red lakeside deck.
      box(wood, len / 2, 6.48, 0.06, len - 2, 3.68, 0.21);
      box(glass, len / 2, 6.78, 0.2, len - 6, 2.65, 0.12);
      for (let j = 0; j < 12; j++)
        box(wood, 3 + (j * (len - 6)) / 11, 6.78, 0.29, 0.15, 2.72, 0.15);
      for (const y of [4.63, 8.78])
        box(white, len / 2, y, 1.04, len, 0.84, 2.68);
      for (let j = 0; j < 40; j++)
        box(
          j % 3 === 1 ? "#a35d44" : wood,
          len / 2,
          0.42,
          0.13 + j * 0.237,
          len - 0.6,
          0.19,
          0.23,
        );
      box(white, len / 2, 0.19, 9.6, len, 0.59, 0.25);
    } else if (k === 3) {
      box(glass, len / 2, 6.68, 0.09, len - 2, 3.38, 0.2);
      for (let j = 0; j < 11; j++)
        box(white, 1 + (j * (len - 2)) / 10, 6.7, 0.89, 0.24, 3.95, 1.77);
      box(white, len / 2, 8.94, 0.88, len, 0.44, 1.92);
    } else {
      const bays = k === 2 ? 11 : Math.max(2, Math.floor(len / 3.22));
      for (let j = 0; j < bays; j++) {
        const u = 1 + ((len - 2) * (j + 0.5)) / bays;
        box(shadow, u, 6.86, 0.027, 1.21, 2.91, 0.08);
        box(glass, u, 6.89, 0.092, 0.92, 2.64, 0.08);
        box(metal, u, 7.53, 0.15, 0.96, 0.065, 0.06);
        box(white, u, 5.51, 0.14, 1.24, 0.1, 0.32);
      }
    }
  }
  // Rooftop stair enclosure, open slats and plant screen.
  const { box, len } = edge(C, D);
  box(white, len - 4.7, 10.28, -3.4, 8.8, 2.1, 5.84);
  box(shadow, len - 4.7, 11.39, -3.4, 9.12, 0.15, 6.14);
  box(glass, len - 4.7, 10.71, -0.39, 7.61, 0.85, 0.23);
  for (let k = 0; k < 5; k++) {
    box(metal, 2.3, 10.14, -2.8 - k * 1.43, 3.3, 1.62, 1.17);
    box(shadow, 2.3, 10.98, -2.8 - k * 1.43, 3.4, 0.1, 1.24);
  }
  for (let k = 0; k < 9; k++)
    box(white, len + 2.4, 10.36, -0.34 - k * 0.85, 5.6, 0.22, 0.32);
  for (const u of [len - 0.4, len + 5.2])
    box(white, u, 9.97, -3.7, 0.28, 0.95, 7.2);
  for (let k = 0; k < 5; k++)
    box(shadow, len / 2, 9.45, -3 - k * 3.5, len - 12, 0.045, 0.062);
  // Lake-facing paving with granite edging and expansion joints.
  box("#d4c9b4", len / 2, 0.066, 3.6, len + 1, 0.13, 7.2);
  for (let k = 0; k < 20; k++)
    box("#958d7e", (k * len) / 19, 0.136, 3.6, 0.025, 0.012, 7.16);
  for (let k = 1; k <= 4; k++)
    box("#958d7e", len / 2, 0.138, k * 1.44, len, 0.013, 0.026);
  box(shadow, len / 2, 0.17, 7.2, len, 0.29, 0.27);
  for (const u of [4, 10, 23, 30]) {
    box(shadow, u, 0.25, 6.28, 3.5, 0.48, 1.26);
    for (let j = -2; j <= 2; j++)
      box(
        j % 2 ? "#698949" : "#7d984f",
        u + j * 0.61,
        0.67,
        6.28,
        0.64,
        0.41 + 0.073 * Math.cos(j + u),
        1.03,
      );
  }
  for (let k = 0; k < 9; k++) {
    const x = -20 + k * 4;
    p.box("#938e82", x, 9.45, -1, 0.035, 0.022, 14);
  }
  // Covered walk on hillside.
  const walk = edge([-29, -6], [12, -29]);
  walk.box(shadow, walk.len / 2, 0.17, 0, walk.len, 0.29, 4.3);
  walk.box(white, walk.len / 2, 3.79, 0, walk.len, 0.39, 3.82);
  for (let k = 0; k <= 10; k++)
    walk.box(wood, (walk.len * k) / 10, 1.89, 1.44, 0.38, 3.7, 0.53);
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#683f30";
  ctx.fillRect(0, 0, 640, 128);
  ctx.font = "bold 92px sans-serif";
  ctx.fillStyle = "#f8dfac";
  ctx.textAlign = "center";
  ctx.fillText("良 光 楼", 320, 98);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(6, 1.2),
    new T.MeshStandardMaterial({ map }),
  );
  sign.rotation.y = Math.atan2(11, 34);
  sign.position.set(19.2, 4.53, 4.11);
  root.add(sign, p.finish(i));
  root.position.set(b.x, 0.23, b.z);
  root.traverse((o) => (o.userData.i = i));
  return root;
}
