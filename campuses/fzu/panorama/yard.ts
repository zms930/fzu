import * as T from "three";
import { Details } from "./library";
import type { Building } from "./scene";
const yardIds = ["w1386307872", "w1386307873", "w1386307875"];
export const isYard = (b?: Building) => !!b && yardIds.includes(b.id);
export const isStand = (b?: Building) => b?.id === "f348";
const ivory = "#f6f2e3",
  metal = "#53616a",
  stone = "#b6b6a8",
  glass = "#405868",
  red = "#943e32";
const V = T.Vector3;
export function yardModels(bs: Building[]) {
  const group = new T.Group();
  bs.forEach((b, i) => {
    if (!isYard(b) && !isStand(b)) return;
    const p = new Details(),
      box = p.box.bind(p);
    if (isStand(b)) {
      // West sideline, seating faces east. Two banks flanking the covered rostrum.
      box(stone, -0.7, 0.3, 0, 12.9, 0.45, 76);
      for (const s of [-1, 1]) {
        const z = s * 25.6;
        for (let j = 0; j < 10; j++) {
          const x = 4.6 - j * 0.89,
            y = 0.58 + j * 0.36;
          box(stone, x, y / 2, z, 0.91, y, 21.8);
          for (let k = -16; k <= 16; k++) {
            if (Math.abs(k) < 2) continue;
            const t = z + k * 0.611;
            box("#e9aa21", x, y + 0.18, t, 0.54, 0.26, 0.566);
            box("#ffcb33", x - 0.24, y + 0.45, t, 0.102, 0.42, 0.566);
          }
          for (const side of [-1, 1]) {
            const t = z + side * 10.9;
            box(ivory, x, y + 0.52, t, 0.084, 1.04, 0.086);
            p.beam(
              ivory,
              new V(x + 0.45, y + 0.87, t),
              new V(x - 0.45, y + 1.23, t),
              0.077,
            );
          }
        }
        for (let k = -7; k <= 7; k++)
          box(ivory, -4.61, 4.46, z + k * 1.49, 0.088, 1.15, 0.088);
        box(ivory, -4.61, 5.04, z, 0.1, 0.1, 21.9);
        box(ivory, -5.1, 5.01, 13.7 * s, 0.57, 9.55, 0.67);
        box(metal, -0.1, 9.58, s * 13.7, 11.5, 0.27, 0.22);
        p.beam(
          metal,
          new V(-5.1, 7.14, s * 13.7),
          new V(3.7, 9.77, s * 13.7),
          0.16,
        );
        const lx = -0.97,
          lz = s * 50;
        box(metal, lx, 1.35, lz, 1.45, 2.7, 1.45);
        box(stone, lx, 12.1, lz, 0.34, 23.6, 0.34);
        for (let k = -2; k <= 2; k++)
          for (let j = 0; j < 2; j++) {
            box(metal, lx, 23.35 + j * 0.65, lz + k * 0.76, 0.32, 0.6, 0.72);
            box(
              "#fff4b2",
              lx + 0.19,
              23.35 + j * 0.65,
              lz + k * 0.76,
              0.08,
              0.51,
              0.63,
            );
          }
      }
      box(ivory, -5.22, 4.95, 0, 0.51, 9.38, 27.6);
      box(red, -0.21, 1.06, 0, 10.15, 1.67, 27.9);
      box("#c77665", -0.21, 1.96, 0, 10.15, 0.14, 27.9);
      for (let k = 0; k < 6; k++)
        box(stone, 5.9 - k * 0.34, 0.48 + k * 0.24, 0, 0.38, 0.3, 28);
      for (let j = 0; j < 15; j++) {
        const x = -6.23 + j * 0.88,
          y = 9.94 + 0.012 * (x - 1) ** 2;
        box(red, x, y, 0, 0.91, 0.19, 30.5);
        box("#72332e", x + 0.41, y + 0.13, 0, 0.074, 0.092, 30.5);
        for (const s of [-1, 1])
          box(ivory, x, y - 0.16, s * 15.29, 0.92, 0.44, 0.11);
      }
      box(ivory, 6.46, 10.14, 0, 0.15, 0.44, 30.7);
    } else {
      const idx = yardIds.indexOf(b.id);
      const [w, d, h] = [
        [29.4, 35.2, 4.7],
        [38, 14, 4.3],
        [19.5, 27, 6.3],
      ][idx];
      const roof = idx === 0 ? "#c6aaa6" : idx === 1 ? "#47484c" : "#77b39a";
      box(stone, 0, 0.31, 0, w + 0.47, 0.59, d + 0.36);
      box(ivory, 0, h / 2, 0, w, h, d);
      for (const s of [-1, 1]) {
        for (let k = 0; k < 24; k++) {
          const x = (s * (k + 0.5) * (w + 1)) / 48,
            y = h + 0.19 + 0.116 * ((w + 1) / 2 - Math.abs(x));
          for (let j = 0; j < 3; j++) {
            const color =
              idx === 2
                ? j === 2
                  ? "#d9ded9"
                  : j === 1 && s < 0
                    ? "#965f54"
                    : roof
                : roof;
            box(
              color,
              x,
              y,
              ((j - 1) * (d + 0.87)) / 3,
              (w + 1) / 48 + 0.018,
              0.2,
              (d + 0.87) / 3 + 0.01,
            );
          }
          for (const v of [-1, 1])
            box(
              ivory,
              x,
              (h + y) / 2,
              (v * d) / 2,
              (w + 1) / 48 + 0.02,
              y - h + 0.01,
              0.18,
            );
        }
        for (let k = 0; k < Math.floor(w / 3); k++) {
          const x = -w / 2 + 1.5 + k * 3;
          if (idx === 1 && k === 6) {
            box(metal, x, 1.62, s * (d / 2 + 0.03), 2.26, 2.95, 0.095);
            box(stone, x, 3.23, s * (d / 2 + 0.42), 2.77, 0.13, 0.95);
          } else {
            box(glass, x, 2.54, s * (d / 2 + 0.056), 1.75, 1.07, 0.1);
            box(ivory, x, 2.54, s * (d / 2 + 0.121), 0.078, 1.09, 0.08);
            box(stone, x, 1.94, s * (d / 2 + 0.12), 1.94, 0.11, 0.29);
          }
        }
        for (let k = 0; k < d - 1; k += 4)
          box(metal, (s * w) / 2, 2.68, -d / 2 + 1 + k, 0.21, 1.1, 1.42);
        box(metal, s * (w / 2 + 0.33), h + 0.03, 0, 0.19, 0.22, d + 0.95);
        for (const v of [-1, 1])
          box(
            metal,
            s * (w / 2 + 0.1),
            h / 2,
            v * (d / 2 - 0.34),
            0.14,
            h,
            0.14,
          );
      }
      box(roof, 0, h + 0.32 + 0.058 * w, 0, 0.31, 0.24, d + 1);
    }
    const g = p.finish(i);
    g.rotation.y = isStand(b) ? 0.135 : -0.149;
    g.position.set(b.x, 0.22, b.z);
    g.name = b.n;
    group.add(g);
  });
  return group;
}
