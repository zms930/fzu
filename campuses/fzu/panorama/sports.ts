import { honghui } from "./honghui";
import * as T from "three";
import type { Building } from "./scene";
export const isArena = (b?: Building) =>
  b?.id === "f266" || b?.id === "w981986715" || b?.id === "w981986716";
// Local x east, z south. Roof proportions traced against the 480 s aerial frame.
export function sportsBuildings(bs: Building[]) {
  const layer = new T.Group();
  bs.forEach((b, index) => {
    if (!isArena(b)) return;
    if (b.id === "f266") {
      layer.add(honghui(index, b.x, b.z));
      return;
    }
    const g = new T.Group();
    layer.add(g);
    const [a, , c] = b.p;
    g.position.set((a[0] + c[0]) / 2, 0.22, (a[1] + c[1]) / 2);
    const tennis = b.id === "w981986716";
    g.rotation.y = tennis ? 0.00433 : 0.02666;
    const white = "#f4f4ed",
      steel = "#657481",
      shadow = "#303a42",
      clay = "#997566",
      glass = "#284656",
      silver = "#b5bec3",
      dark = "#574c48";
    const o = new T.Object3D(),
      batch = new Map<string, T.Matrix4[]>();
    function box(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: string,
      rz = 0,
    ) {
      o.position.set(x, y, z);
      o.rotation.set(0, 0, rz);
      o.scale.set(w, h, d);
      o.updateMatrix();
      if (!batch.has(color)) batch.set(color, []);
      batch.get(color)!.push(o.matrix.clone());
    }
    if (tennis) {
      for (const s of [-1, 1]) box(0, 0.07, s * 34, 14, 0.12, 6, "#c7c3b8");
      box(0, 4.3, 0, 40, 8.6, 61, silver);
      // Stepped clerestories, paired sloping sheets and folded side fins
      for (const [start, end, h] of [
        [-31, -20, 10.5],
        [-20, -9, 11.6],
        [-9, 31, 12.7],
      ]) {
        const z = (start + end) / 2,
          l = end - start;
        box(0, (h + 8) / 2, z, 40, h - 8, l, glass);
        for (let k = -19; k <= 19; k++)
          box(k, h + 1.16 - Math.abs(k) * 0.115, z, 1.01, 2.5, l, white);
        for (const s of [-1, 1]) {
          box(s * 10.45, h + 1.25, z, 21.2, 0.32, l + 0.48, white, -s * 0.115);
          for (let i = 0; i < 30; i++)
            box(
              s * (i + 0.5) * 0.7,
              h + 2.61 - (i + 0.5) * 0.081,
              z,
              0.025,
              0.052,
              l + 0.4,
              silver,
            );
          box(s * 20.86, h, z, 0.2, 0.4, l + 0.55, steel);
        }
        box(0, h + 2.59, z, 0.52, 0.19, l + 0.48, silver);
      }
      for (const s of [-1, 1]) {
        for (let i = 0; i <= 10; i++) {
          const z = -30 + i * 6;
          box(s * 20.3, 5.6, z, 0.82, 11.2, 0.48, white);
          if (i === 10) continue;
          box(s * 20.1, 6, z + 2.65, 0.22, 2.4, 4.6, glass);
          for (let j = 1; j < 5; j++)
            box(s * 20.24, 6, z + j, 0.08, 2.46, 0.07, silver);
        }
        box(0, 5.9, s * 30.58, 37, 2.25, 0.22, glass);
        for (let i = -18; i <= 18; i += 2)
          box(i, 5.9, s * 30.74, 0.09, 2.4, 0.19, white);
        box(0, 1.75, s * 30.67, 8, 3.5, 0.24, glass);
        box(0, 3.59, s * 31, 10, 0.24, 1.8, white);
        for (let i = -4; i <= 4; i++)
          box(i, 1.75, s * 30.84, 0.085, 3.5, 0.1, silver);
      }
    } else {
      box(0, 0.07, -38.4, 96, 0.12, 10.5, "#cfc7b7");
      for (let j = -23; j <= 23; j++)
        box(j * 2, 0.135, -38.4, 0.034, 0.01, 10.5, "#958f86");
      for (const k of [-1, 1])
        for (let j = 0; j < 4; j++) {
          const x = k * (15 + j * 9);
          box(x, 0.27, -41, 7, 0.42, 1.8, silver);
          box(x, 0.68, -41, 6.8, 0.55, 1.65, "#63914d");
          box(x, 1.4, -39.7, 0.09, 2.8, 0.09, steel);
          box(x, 2.9, -39.7, 0.34, 0.33, 0.34, white);
        }
      box(0, 0.28, 0, 100, 0.5, 66, steel);
      box(0, 5, 0, 98, 9, 59, shadow);
      box(0, 9.7, 0, 99, 0.52, 66, white);
      box(0, 12.7, 0, 51, 5.5, 46, silver);
      box(0, 16.2, 0, 52, 2.5, 46, white);
      for (let i = -24; i <= 24; i += 2)
        box(i, 17.48, 0, 0.035, 0.09, 46, silver);
      for (const s of [-1, 1]) {
        // Curtain wall behind the recessed running gallery
        box(0, 5.1, s * 29.65, 96, 8.9, 0.22, glass);
        for (let i = -47; i <= 47; i += 2)
          box(i, 5, s * 29.83, 0.1, 9, 0.23, steel);
        box(0, 4.7, s * 31.2, 86, 0.23, 3.48, "#b46852");
        for (let i = 0; i < 3; i++)
          box(0, 4.83, s * (30.25 + i), 85, 0.025, 0.055, white);
        for (let i = -42; i <= 42; i += 6)
          box(i, 3, s * 31, 0.44, 6, 0.44, shadow);
        for (let i = -40; i <= 40; i += 1.25)
          box(i, 7.22, s * 32.87, 0.23, 4.98, 0.54, white);
        box(0, 4.64, s * 32.85, 81, 0.44, 0.68, white);
        box(0, 10.03, s * 32.85, 82, 0.48, 0.64, white);
        for (let i = -48; i <= 48; i += 8)
          box(i, 11.87, s * 32.6, 0.48, 4, 0.6, white);
        box(0, 13.99, s * 28.4, 100, 0.48, 10, white);
        box(0, 14.27, s * 28.4, 99.6, 0.1, 9.7, dark);
        for (let i = -7; i <= 7; i++)
          box(i * 3.4, 14.4, s * 26, 0.11, 0.16, 5.2, steel);
        for (const k of [-1, 1]) {
          box(k * 45, 7, s * 31.45, 6.2, 14, 3.6, clay);
          for (let j = 1; j < 14; j++)
            box(k * 45, j, s * 33.28, 6.22, 0.04, 0.04, dark);
          box(k * 49.7, 7, s * 30, 0.48, 14, 6, white);
        }
        box(0, 3.28, s * 31.4, 16, 0.28, 4.3, silver);
        for (let i = -6; i <= 6; i++)
          box(i, 1.9, s * 30, 0.08, 2.7, 0.13, white);
        for (let i = 0; i < 3; i++)
          box(0, 0.12 + i * 0.15, s * (34.2 - i * 0.54), 17, 0.24, 0.6, silver);
        box(s * 49, 5, 0, 1, 10, 60, clay);
        box(s * 49.6, 5, 0, 0.32, 6, 54, glass);
        for (let i = -27; i <= 27; i += 1.5)
          box(s * 49.87, 5, i, 0.3, 6, 0.13, white);
        box(s * 48, 14, 0, 4, 0.36, 48, white);
        box(s * 48, 14.23, 0, 3.8, 0.14, 48, dark);
        for (let i = -24; i <= 24; i += 6)
          box(s * 49, 12, i, 0.52, 4, 0.5, white);
        // Blue rooftop courts, net posts, pale playing lines and fencing
        box(s * 36, 10, 0, 20, 0.14, 46, "#8eabca");
        for (const z of [-11, 11]) {
          const X = s * 36;
          box(X, 10.09, z, 10, 0.05, 19, "#597caa");
          for (const k of [-1, 1]) {
            box(X + 4 * k, 10.13, z, 0.08, 0.04, 17, white);
            for (const d of [5.7, 8.5])
              box(X, 10.13, z + k * d, 8, 0.04, 0.08, white);
            box(X + 4.6 * k, 10.78, z, 0.11, 1.45, 0.11, steel);
          }
          box(X, 10.13, z, 0.08, 0.04, 11.4, white);
          box(X, 10.95, z, 9.2, 0.87, 0.05, "#445565");
          box(X, 11.42, z, 9.3, 0.06, 0.08, white);
        }
        for (let j = -22; j <= 22; j += 2)
          box(s * 25.8, 14.5, j, 0.15, 2.9, 0.09, steel);
        box(s * 25.74, 14.43, 0, 0.22, 2.5, 46, glass);
        box(s * 26, 17.38, 0, 0.37, 0.39, 46.3, white);
      }
    }
    const cube = new T.BoxGeometry();
    for (const [color, ms] of batch) {
      const m = new T.InstancedMesh(
        cube,
        new T.MeshStandardMaterial({
          color,
          roughness: color === glass ? 0.21 : 0.74,
          metalness: color === glass ? 0.38 : 0.05,
        }),
        ms.length,
      );
      ms.forEach((matrix, i) => m.setMatrixAt(i, matrix));
      m.castShadow = m.receiveShadow = true;
      m.userData.i = index;
      g.add(m);
    }
  });
  return layer;
}
