import * as T from "three";
import { Details } from "./library";
import type { Building } from "./scene";
// 46–50 s aerial, looking south. The east hall is to camera left.
export const isTwinHall = (b?: Building) =>
  b?.id === "f300" || b?.id === "f298";
export function clearTwinHall([x, z]: number[]) {
  const dx = x - 523,
    dz = z - 1660;
  return (
    !(Math.abs(x - 589) < 24 && Math.abs(z - 1657) < 44) &&
    !(
      Math.abs(dx * 0.997 + dz * 0.0775) < 25 &&
      Math.abs(dz * 0.997 - dx * 0.0775) < 45
    ) &&
    !(x > 541 && x < 572 && Math.abs(z - 1665) < 5)
  );
}
export function twinHall(bs: Building[]) {
  const root = new T.Group();
  const warm = "#b78459",
    limestone = "#d8b791",
    cream = "#f1e6d3",
    dark = "#343f48",
    silver = "#a8b1b3",
    brick = "#955845",
    window = "#405868";
  for (const east of [false, true]) {
    const idx = bs.findIndex((b) => b.id === (east ? "f300" : "f298"));
    if (idx < 0) continue;
    const p = new Details(),
      B = p.box.bind(p);
    const W = east ? 21.6 : 22.2,
      L = east ? 40.7 : 41.4,
      H = east ? 14.6 : 15.4;
    // Ground floor, paired window ribbons and service doors
    B(east ? limestone : warm, 0, H / 2, 0, 2 * W, H, 2 * L);
    B("#827668", 0, 0.45, 0, 2 * W + 0.2, 0.69, 2 * L + 0.22);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const y = k * 4.55 + 2.6;
        for (let j = 0; j < 13; j++) {
          const z = (j - 6) * 5.86;
          if (j === 6 && s === (east ? -1 : 1)) continue;
          B(dark, s * (W + 0.04), y, z, 0.15, 2.75, 4.81);
          for (let a = -1; a <= 1; a++) {
            B(
              (k + j + a) % 5 === 0 ? "#66818c" : window,
              s * (W + 0.135),
              y,
              z + a * 1.53,
              0.081,
              2.52,
              1.43,
            );
          }
          B(silver, s * (W + 0.2), y + 0.56, z, 0.085, 0.08, 4.85);
          B(cream, s * (W + 0.28), y - 1.42, z, 0.64, 0.2, 4.95);
        }
      }
      for (let k = -6; k <= 6; k++)
        B(
          east ? warm : brick,
          s * (W + 0.22),
          H * 0.5,
          k * 5.86 + 2.9,
          0.49,
          H,
          0.45,
        );
      B(cream, s * (W + 0.15), H - 0.24, 0, 0.52, 0.32, L * 2);
      // Glazed end bays with deep reveals.
      for (let k = 0; k < 3; k++) {
        const y = 2.49 + k * 4.53;
        for (let j = -2; j <= 2; j++) {
          const x = j * 7.35;
          if (s === -1 && !east && j >= 0) continue;
          B(dark, x, y, s * (L + 0.08), 6.33, 2.81, 0.22);
          for (let u = 0; u < 4; u++)
            B(
              (k + u) % 4 ? "#385162" : "#66818c",
              x + (u - 1.5) * 1.49,
              y,
              s * (L + 0.22),
              1.39,
              2.56,
              0.1,
            );
          B(silver, x, y + 0.48, s * (L + 0.3), 6.18, 0.07, 0.11);
          B(cream, x, y - 1.49, s * (L + 0.27), 6.6, 0.23, 0.85);
        }
      }
    }
    if (east) {
      for (const x of [-18.5, 18.5])
        B(limestone, x, 7.38, -L - 0.52, 6.55, 14.58, 1.18);
      for (const f of [5, 9.49]) B(cream, 0, f, -L - 0.42, 29, 1.56, 0.74);
      for (const x of [-7.36, 7.36])
        B("#98704e", x, 7.38, -L - 0.86, 0.74, 14.54, 1.25);
      B(brick, 0, 7.45, -L - 0.85, 6.61, 4.2, 1.17);
      // Parallel screened installations along the east roof edge.
      for (let k = 0; k < 4; k++) {
        const z = -31 + 18.6 * k;
        B("#706b63", 15.9, H + 1.6, z, 7.8, 3.19, 14.6);
        for (let j = 0; j < 7; j++)
          B(
            j % 2 ? dark : silver,
            12.43 + 1.14 * j,
            H + 3.27,
            z,
            0.87,
            0.26,
            14.95,
          );
        for (const s of [-1, 1])
          B(silver, 16, H + 3.58, z + s * 7.1, 8.8, 0.22, 0.23);
      }
    } else {
      for (let k = 0; k < 8; k++) {
        const x = -1.75 + k * 2.61;
        B(k < 6 ? "#a76952" : warm, x, H * 0.5, -L - 0.29, 2.59, H, 0.71);
        for (let j = 0; j < 3; j++) {
          B(dark, x, 3.12 + j * 4.35, -L - 0.68, 1.23, 2.3, 0.13);
          B(silver, x, 3.76 + j * 4.35, -L - 0.76, 1.26, 0.07, 0.07);
        }
      }
      B(brick, 18.53, H / 2, -L - 0.82, 2.8, H, 1.02);
      // Recessed rectangular roof light on the west block.
      B(dark, 8, H + 0.67, -17, 16, 1.31, 10);
      for (let j = -4; j <= 4; j++)
        B(cream, 8 + j * 1.94, H + 1.44, -17, 0.24, 0.31, 10.24);
      for (let j = -1; j <= 1; j++)
        B(cream, 8, H + 1.46, -17 + j * 5, 16, 0.31, 0.22);
    }
    B("#898479", 0, H + 0.1, 0, 2 * W, 0.21, 2 * L);
    for (const s of [-1, 1]) {
      B(cream, s * (W - 0.12), H + 0.61, 0, 0.28, 1, 2 * L);
      B(cream, 0, H + 0.61, s * (L - 0.12), 2 * W, 1, 0.28);
    }
    for (let j = -3; j <= 3; j++)
      B("#726e66", j * 5, H + 0.22, 0, 0.07, 0.04, 2 * L);
    for (let j = -9; j <= 9; j++)
      B("#736d62", 0, H + 0.22, j * 4.16, 2 * W, 0.045, 0.064);
    const face = east ? -1 : 1;
    B(warm, face * (W - 3.13), H + 1.41, 17, 5.8, 2.61, 11.7);
    for (let i = 0; i < 11; i++) {
      const z = -32 + 6.5 * i;
      B(silver, face * (W - 6), H + 0.83, z, 1.84, 1.3, 2.28);
      B(dark, face * (W - 6), H + 1.52, z, 1.43, 0.09, 1.73);
      for (const offset of [-0.47, 0, 0.47])
        B(silver, face * (W - 6) + offset, H + 1.63, z, 0.09, 0.1, 1.84);
    }
    for (const a of [-1, 1])
      B(silver, face * (W - 8) + a * 0.28, H + 0.44, 0, 0.21, 0.25, 70);
    B(dark, face * (W + 0.06), 6, 0, 0.46, 12, 5.58);
    for (let j = -2; j <= 2; j++)
      B(window, face * (W + 0.34), 2.4, j, 0.13, 4.35, 0.88);
    B(silver, face * (W + 1.8), 4.68, 0, 4, 0.27, 8.5);
    for (let j = 0; j < 4; j++)
      B(
        cream,
        face * (W + 3.6 - 0.52 * j),
        0.22 + j * 0.115,
        0,
        0.56,
        0.21,
        8.2,
      );
    const g = p.finish(idx);
    g.position.set(east ? 589.2 : 522.7, 0.19, east ? 1656.7 : 1659.5);
    g.rotation.y = east ? -0.008 : -0.0776;
    root.add(g);
  }
  // The pale span above the passage is visible in frames 48 and 50.
  const p = new Details(),
    idx = bs.findIndex((b) => b.id === "f300");
  if (idx >= 0) {
    const B = p.box.bind(p);
    for (const y of [8.8, 12.3]) B(cream, 555.6, y, 1665, 25, 0.39, 5.31);
    B("#72796f", 555.6, 12.57, 1665, 24.8, 0.17, 5.12);
    for (const s of [-1, 1]) {
      B(limestone, 555.6, 9.55, 1665 + 2.45 * s, 25, 1.15, 0.28);
      for (let j = 0; j <= 8; j++)
        B(cream, 543.4 + j * 3.05, 10.55, 1665 + 2.41 * s, 0.24, 3.41, 0.22);
    }
    root.add(p.finish(idx));
  }
  return root;
}
