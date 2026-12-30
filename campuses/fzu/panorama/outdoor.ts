import * as T from "three";
import type { Building } from "./scene";
import { Details } from "./library";
const poolId = "w665613197";
export function outdoorPlaces(bs: Building[]): Building[] {
  const place = (
    id: string,
    n: string,
    x: number,
    z: number,
    aliases: string,
  ): Building => ({
    id,
    n,
    aliases,
    x,
    z,
    feature: "outdoor",
    c: "运动",
    area: 0,
    p: [],
    h: 4,
    angle: 0,
    src:
      id === poolId
        ? "旗山校区航拍 508 秒 · 50 米标准池及小池"
        : "室外场地 · GIS 场界与航拍估建",
  });
  return [
    ...bs.map((b) =>
      b.id === poolId
        ? place(poolId, "游泳池", 1121, 1713, "游泳场 泳池 游泳馆 露天游泳池")
        : b,
    ),
    place("tennis-south", "南区室外网球场", 1024, 2038, "网球场 南侧网球场"),
  ];
}
const white = "#f7f5e8",
  metal = "#526c71",
  V = T.Vector3;
export function outdoor(fields: any[], bs: Building[]) {
  const root = new T.Group();
  const ids = [poolId, "tennis-south"];
  const batches = ids.map(() => new Details());
  for (const [poly, type] of fields) {
    if (type !== "tennis" && type !== "swimming_pool") continue;
    const v = poly[0][0].slice(0, 4).map(([x, z]: number[]) => new V(x, 0, z));
    const center = v[0].clone().lerp(v[2], 0.5);
    const [long, short] = [v[1].clone().sub(v[0]), v[3].clone().sub(v[0])].sort(
      (a, b) => b.length() - a.length(),
    );
    if (long.z < 0) long.negate();
    const angle = Math.atan2(long.x, long.z),
      co = Math.cos(angle),
      si = Math.sin(angle);
    const at = (x: number, y: number, z: number) =>
      new V(center.x + x * co + z * si, y, center.z + z * co - x * si);
    const swimming = type === "swimming_pool";
    const batch = batches[swimming ? 0 : 1];
    const box = (
      c: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      a = 0,
    ) => {
      const q = at(x, y, z);
      batch.box(c, q.x, y, q.z, w, h, d, angle + a);
    };
    const beam = (c: string, a: T.Vector3, b: T.Vector3, w: number) =>
      batch.beam(c, a, b, w);
    if (!swimming) {
      const w = short.length() - 0.06,
        l = long.length() - 0.06;
      box("#578d78", 0, 0.245, 0, w, 0.036, l);
      box("#398383", 0, 0.27, 0, 10.97, 0.02, 23.77);
      for (const s of [-1, 1]) {
        for (const u of [4.115, 5.485])
          box(white, s * u, 0.29, 0, 0.082, 0.015, 23.81);
        box(white, 0, 0.29, s * 11.885, 11, 0.015, 0.106);
        box(white, 0, 0.29, s * 6.4, 8.26, 0.015, 0.083);
        box(white, 0, 0.29, s * 11.74, 0.075, 0.015, 0.26);
        box(metal, s * 6.4, 0.865, 0, 0.095, 1.21, 0.095);
        box(white, s * 6.4, 1.48, 0, 0.105, 0.055, 0.105);
        for (let j = 0; j < 4; j++) {
          const y = 0.49 + j * 0.21;
          beam(metal, at(0, y, 0), at(s * 6.4, y + 0.14, 0), 0.027);
        }
        beam(white, at(0, 1.19, 0), at(s * 6.4, 1.355, 0), 0.063);
        for (let k = -2; k <= 2; k++)
          box(
            "#326052",
            (k * w) / 5,
            1.81,
            s * (l / 2 - 0.12),
            0.072,
            3.12,
            0.072,
          );
        for (const y of [0.52, 1.72, 3.32])
          box("#326052", 0, y, s * (l / 2 - 0.12), w, 0.046, 0.046);
      }
      box(white, 0, 0.29, 0, 0.076, 0.015, 12.8);
      for (let k = -25; k <= 25; k++) {
        const h = 0.89 + (0.16 * Math.abs(k)) / 25;
        box(
          k === 0 ? white : metal,
          k * 0.25,
          0.3 + h / 2,
          0,
          k === 0 ? 0.051 : 0.018,
          h,
          0.018,
        );
      }
      continue;
    }
    const big = long.length() > 35,
      lanes = big ? 10 : 6;
    const l = big ? 50 : long.length(),
      w = big ? 25 : short.length(),
      pitch = w / lanes;
    box("#d5c3ac", 0, 0.24, 0, w + 7, 0.12, l + 8);
    box("#5bbfcb", 0, 0.328, 0, w, 0.055, l);
    for (const s of [-1, 1]) {
      box(white, s * (w / 2 + 0.18), 0.388, 0, 0.36, 0.18, l + 0.72);
      box(white, 0, 0.388, s * (l / 2 + 0.18), w, 0.18, 0.36);
      box(metal, s * (w / 2 + 0.57), 0.319, 0, 0.14, 0.036, l);
      for (let j = 0; j < 5; j++)
        box(
          "#b6a996",
          s * (w / 2 + 1.9),
          0.31,
          l * (j / 5 - 0.4),
          3.1,
          0.013,
          0.038,
        );
      for (const z of [-l * 0.35, l * 0.35]) {
        for (const dz of [-0.32, 0.32]) {
          const x = s * (w / 2 - 0.26);
          box(metal, x, 0.84, z + dz, 0.066, 0.98, 0.066);
          beam(
            metal,
            at(x, 1.32, z + dz),
            at(x + s * 0.83, 1.32, z + dz),
            0.079,
          );
          box(metal, x + s * 0.83, 0.84, z + dz, 0.07, 0.98, 0.07);
        }
      }
    }
    for (let k = 0; k < lanes; k++) {
      const x = (k + 0.5) * pitch - w / 2;
      box("#26758a", x, 0.363, 0, 0.21, 0.012, l - 3.4);
      for (const s of [-1, 1])
        box("#26758a", x, 0.364, s * (l / 2 - 1.7), 1.26, 0.012, 0.24);
      if (big) {
        box(metal, x, 0.65, -l / 2 - 0.55, 0.42, 0.64, 0.42);
        box(white, x, 0.98, -l / 2 - 0.55, 0.78, 0.12, 0.75);
        box("#2c6ca1", x, 1.06, -l / 2 - 0.55, 0.7, 0.048, 0.69);
      }
      if (k)
        for (let m = 0; m < 50; m++) {
          const col =
            m < 5 || m >= 45
              ? "#d94841"
              : m % 2
                ? white
                : k === 5
                  ? "#f4bc34"
                  : "#276d99";
          box(
            col,
            k * pitch - w / 2,
            0.425,
            ((m - 24.5) * l) / 50,
            0.115,
            0.114,
            l / 50 - 0.015,
          );
        }
    }
    if (!big) continue;
    box("#d5c3ac", 7, 0.19, 1, 58, 0.15, 61);
    for (const x of [-27, 39]) {
      for (let j = 0; j <= 12; j++)
        box(metal, x, 1.15, j * 5 - 30, 0.089, 1.84, 0.089);
      for (const y of [0.56, 1.19, 2.04]) box(metal, x, y, 0, 0.057, 0.066, 60);
    }
    // Low poolside building follows w665613197. The long axis crosses the lanes.
    box("#e9e1d1", -4.7, 2.16, 39.6, 41, 4.1, 16.8);
    for (let k = 0; k < 13; k++) {
      box("#476675", -23.5 + k * 3.1, 2.08, 31.13, 2.62, 2.62, 0.21);
      box(white, -24.94 + k * 3.1, 2.28, 30.8, 0.24, 4.42, 0.36);
    }
    for (const s of [-1, 1])
      for (let k = 0; k < 16; k++) {
        const z = 39.6 + s * (k + 0.5) * 0.59;
        box("#9ac5db", -4.7, 5.63 - 0.066 * k, z, 42, 0.21, 0.62);
      }
    for (let k = 0; k < 5; k++) {
      const x = -10 + k * 5;
      box(metal, x, 1.56, 28.9, 0.085, 2.5, 0.085);
      box(
        ["#c44f46", "#e6c63a", "#5574b5"][k % 3],
        x,
        2.84,
        28.9,
        3.7,
        0.19,
        2.15,
      );
    }
    // West pavilion with an inset roof behind the white parapet.
    box(white, -21, 2.03, 0, 8.2, 3.88, 44);
    box("#9faaa9", -21, 4.04, 0, 7.6, 0.16, 43.4);
    for (const s of [-1, 1])
      box(white, -21 + s * 3.98, 4.24, 0, 0.24, 0.59, 44);
    for (let k = -6; k <= 6; k++)
      box("#456474", -16.85, 2.24, k * 3.02, 0.21, 1.88, 2.38);
    for (const x of [-15, 16])
      for (const z of [-28, 28]) {
        box(metal, x, 3.99, z, 0.14, 7.7, 0.14);
        box(metal, x, 7.88, z, 1.75, 0.13, 0.16);
        for (const u of [-0.52, 0.52])
          box(white, x + u, 7.99, z, 0.65, 0.48, 0.33);
      }
  }
  batches.forEach((b, k) =>
    root.add(b.finish(bs.findIndex((e) => e.id === ids[k]))),
  );
  root.traverse((o) => {
    if (
      o instanceof T.InstancedMesh &&
      ["5bbfcb", "398383", "578d78", "26758a"].includes(
        o.material.color.getHexString(),
      )
    )
      o.material.userData.clearSurface = true;
  });
  return root;
}
