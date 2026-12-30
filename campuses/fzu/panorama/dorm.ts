import * as T from "three";
import { Details } from "./library";
import type { Building } from "./scene";
// Minimum rotated survey rectangles, in dorm number order, 9–24, then Boxue A in footprint ID order.
const plan: [string, number, number, number, number, number][] = [
  ["f39", 576.3, 1301.9, 66, 10, 8.1],
  ["f40", 493, 1322.5, 65, 15, 12],
  ["f41", 585.3, 1336.4, 59, 21, 10.7],
  ["f53", 497, 1354.8, 61, 21, 5.7],
  ["f42", 594.6, 1380.6, 55, 20, 5.7],
  ["f43", 505, 1391.5, 67, 19, 5.1],
  ["f54", 592, 1421.9, 57, 10.8, 6.6],
  ["f44", 511.4, 1428.4, 69, 18, -10],
  ["f45", 597, 1455.2, 59, 20, 4.6],
  ["f55", 513, 1463.3, 63, 21, 5.2],
  ["f56", 601.6, 1500.8, 58, 19, -3.7],
  ["f57", 512.2, 1503.4, 65, 19, -1.3],
  ["f19", 601.7, 1544.6, 55, 19, 0.5],
  ["f180", 518, 1542.7, 66, 16, 0.5],
  ["f58", 600, 1581.6, 56, 19, -1.1],
  ["f59", 520.5, 1577.7, 67, 20, 2.2],
  ["w1386300560", 506.8, 1815.4, 43, 13, -6.05],
  ["w1386300561", 586.6, 1825.3, 49, 13.4, -8.13],
  ["w1386300562", 587.1, 1777.9, 61, 15, -3.78],
  ["w1386300563", 517, 1772.3, 54, 15, -4.71],
  ["w1386300564", 505.8, 1857.1, 51, 13, -10.15],
  ["w1386300565", 574.5, 1869.3, 53, 16, -9.98],
  // B block: calibrated against the service lanes, see boxue_b.py.
  ["f174", 564, 1915, 53, 14, -11],
  ["f141", 490, 1903, 54, 14, -10],
  ["f154", 561, 1963, 44, 11, -9],
  ["f81", 474, 1947, 48, 12, -10],
  ["f82", 535, 2002, 36, 14, -9],
  ["f83", 469, 1990, 50, 14, -10],
];
export const isDorm = (b: Building) => plan.some((r) => r[0] === b?.id);
export function dorms(bs: Building[]) {
  const all = new T.Group(),
    V = T.Vector3;
  plan.forEach(([id, x, z, L, D, angle], k) => {
    const i = bs.findIndex((b) => b.id === id);
    if (i < 0) return;
    const bx = k >= 16,
      outer = x > (k >= 22 ? 520 : 550) ? 1 : -1;
    const p = new Details(),
      box = p.box.bind(p),
      wall = "#e9e7df",
      shade = "#acb7bf",
      glass = "#405868",
      steel = "#667786",
      tile = bx ? "#55586a" : k < 6 ? "#435a75" : "#343e50",
      d = D / 2 - 1.45,
      h = 19.2;
    box(wall, 0, h / 2, 0, L, h, d * 2);
    box(steel, 0, 0.32, 0, L + 0.2, 0.64, 2 * d + 0.2);
    const count = Math.round((L - 5) / 8),
      w = (L - 5) / (count * 2);
    for (const s of [-1, 1]) {
      const Z = (t: number) => s * (d + t);
      for (let f = 0; f < 6; f++) {
        const y = f * 3.2;
        box(shade, 0, y + 0.09, Z(0.7), L, 0.18, 1.6);
        box(wall, 0, y + 0.19, Z(1.45), L, 0.29, 0.16);
        box(steel, 0, y + 1.12, Z(1.39), L, 0.085, 0.09);
        box(shade, 0, y + 0.69, Z(1.39), L, 0.085, 0.075);
        for (let j = 0; j < count * 2; j++) {
          const X = (j - count + 0.5) * w + (j < count ? -2.5 : 2.5);
          box(glass, X, y + 1.72, Z(0.04), w - 0.58, 1.92, 0.11);
          box(wall, X, y + 1.72, Z(0.12), 0.095, 2, 0.11);
          box(shade, X, y + 2.19, Z(0.14), w - 0.58, 0.09, 0.1);
          box(steel, X, y + 0.7, Z(1.39), 0.07, 0.85, 0.07);
          if (s > 0 && j % 2 === 1) {
            box(wall, X, y + 0.61, Z(1.47), w - 0.18, 0.83, 0.13);
            box(shade, X, y + 1.04, Z(1.49), w - 0.1, 0.09, 0.21);
          }
          if (j % 2 === 0)
            box(wall, X + w / 2, y + 1.6, Z(1.3), 0.32, 3.2, 0.45);
        }
        box(glass, s * (L / 2 + 0.03), y + 1.8, -d * 0.52, 0.13, 1.7, 1.32);
        box(shade, s * (L / 2 + 0.21), y + 0.86, -d * 0.52, 0.55, 0.15, 1.68);
        box(glass, 0, y + 1.63, Z(1.2), 3.8, 2.45, 0.21);
        for (let j = -1; j <= 1; j++)
          box(shade, j, y + 1.63, Z(1.35), 0.1, 2.48, 0.13);
      }
      for (const X of [-L / 2 + 0.22, -2.24, 2.24, L / 2 - 0.22])
        box(wall, X, h / 2, Z(0.82), 0.45, h, 1.65);
      box(glass, 0, 1.54, Z(1.56), 3.72, 2.78, 0.14);
      for (const t of [-1, 0, 1])
        box(wall, t * 1.84, 1.54, Z(1.66), 0.12, 2.8, 0.14);
      box(wall, 0, 3.11, Z(1.95), 5.6, 0.25, 2.2);
      box(shade, 0, 0.13, Z(2.05), 5.8, 0.26, 2.35);
      box(steel, s * (L / 2 + 0.12), h / 2, d * 0.74, 0.15, h, 0.16);
    }
    box(shade, 0, h, 0, L + 0.35, 0.32, D + 0.3);
    const roof = (cx: number, len: number, rise: number) => {
      for (const s of [-1, 1]) {
        const a = new V(cx, h + 0.3 + rise, 0),
          b = new V(cx, h + 0.3, s * (D / 2 + 0.36));
        p.beam(tile, a, b, len, 0.27);
        for (let j = 1; j < len / 3; j++) {
          const offset = new V(-len / 2 + j * 3, 0.14, 0);
          p.beam(
            steel,
            a.clone().add(offset),
            b.clone().add(offset),
            0.055,
            0.06,
          );
        }
        box(wall, cx, h + 0.15, b.z, len, 0.36, 0.2);
      }
      box(steel, cx, h + 0.44 + rise, 0, len, 0.18, 0.27);
      const end = new T.Shape();
      end.moveTo(-D / 2, 0);
      end.lineTo(D / 2, 0);
      end.lineTo(0, rise + 0.19);
      end.closePath();
      const geometry = new T.ExtrudeGeometry(end, {
        depth: 0.22,
        bevelEnabled: false,
      });
      const finish = new T.MeshStandardMaterial({ color: wall });
      for (const side of [-1, 1]) {
        const cap = new T.Mesh(geometry, finish);
        cap.rotation.y = (side * Math.PI) / 2;
        cap.position.set(cx + side * (len / 2 - 0.36), h + 0.09, 0);
        p.group.add(cap);
      }
    };
    // The drone approaches from the south. Outer white stair frames
    // alternate across the central lawn, with short inward roof sections.
    if (bx) {
      const X = outer * (L / 2 - 3.3);
      for (const s of [-1, 1]) {
        box("#928274", X, h / 2, s * (D / 2 + 0.12), 6, h, 0.28);
        for (let j = 0; j < 6; j++) {
          box(glass, X, j * 3.2 + 1.76, s * (D / 2 + 0.29), 3, 1.86, 0.11);
          box(shade, X, j * 3.2 + 0.78, s * (D / 2 + 0.4), 3.24, 0.14, 0.44);
          box(steel, X, j * 3.2 + 1.76, s * (D / 2 + 0.38), 0.09, 1.86, 0.1);
        }
        for (const a of [-1, 1])
          box(
            "#f7f6ef",
            X + a * 2.56,
            10.7,
            s * (D / 2 + 0.36),
            1.28,
            21.4,
            0.87,
          );
        box(wall, X, 20.91, s * (D / 2 + 0.36), 6.4, 1, 0.87);
        box(
          wall,
          outer * L * 0.19,
          20.13,
          s * (D / 2 - 0.16),
          L * 0.39,
          1.55,
          0.32,
        );
      }
      box(wall, X, 20.4, 0, 6.4, 0.27, D + 0.3);
      box(steel, X, 20.58, 0, 5.7, 0.12, D - 1);
      for (const a of [-1, 1])
        box(wall, X + a * 3.05, 20.9, 0, 0.3, 1, D + 0.1);
    }
    if (k >= 22) {
      // Recessed stair glazing and projecting horizontal landings.
      for (const face of [-1,1]) {
        const stair=outer*(L/2-3.2);
        for(let floor=0;floor<6;floor++){
          const level=3.2*floor;
          box(steel,stair,level+1.55,face*(D/2+.35),3.86,.14,.29);
          for(const dx of [-.95,0,.95])
            box(shade,stair+dx,level+1.6,face*(D/2+.34),.075,3.2,.16);
        }
        box(wall,0,3.48,face*(D/2+1.05),6.2,.2,2.34);
        for(const dx of [-2.66,2.66])
          box(shade,dx,1.7,face*(D/2+1.84),.22,3.4,.22);
      }
    }
    const inner = k >= 14;
    const side = bx ? -outer : inner && k === 14 ? -1 : 1;
    const fraction = bx
      ? k === 18 || k === 19
        ? 0.36
        : 0.41
      : inner
        ? 0.45
        : 0.38;
    if (k < 6 || inner) {
      roof((side * L * (1 - fraction)) / 2, L * fraction, bx ? 2.05 : 2.9);
      box(
        "#93aab9",
        (-side * L * fraction) / 2,
        h + 0.33,
        0,
        L * (1 - fraction),
        0.28,
        D,
      );
      for (const s of [-1, 1])
        box(
          wall,
          (-side * L * fraction) / 2,
          h + 0.61,
          s * (D / 2 - 0.12),
          L * (1 - fraction),
          0.57,
          0.24,
        );
    } else roof(0, L - 0.6, 3);
    if (bx) {
      box(shade, 0, h + 1, 0, 4, 1.6, 4);
      box(wall, 0, h + 1.87, 0, 4.35, 0.19, 4.35);
    } else if (inner) {
      const center = (side * L * (1 - fraction)) / 2;
      box(steel, center, h + 3.17, 0, 12, 0.26, 4.5);
      for (const s of [-1, 1])
        box(wall, center, h + 3.75, s * 2.2, 12.4, 1.36, 0.2);
      for (let j = -2; j <= 2; j++)
        box(wall, center + j * 3, h + 3.75, 0, 0.26, 1.36, 4.55);
    } else {
      box(wall, 0, h + 1.25, -D * 0.26, 4.8, 2.65, 3.6);
      box(shade, 0, h + 2.65, -D * 0.26, 5.2, 0.21, 4);
      for (const s of [-1, 1])
        box(wall, s * 2, h + 3.14, -D * 0.26, 0.33, 1.1, 3.6);
      box(wall, 0, h + 3.69, -D * 0.26, 4.4, 0.22, 3.7);
    }
    const g = p.finish(i);
    g.position.set(x, 0.24, z);
    g.rotation.y = (angle * Math.PI) / 180;
    all.add(g);
  });
  return all;
}
