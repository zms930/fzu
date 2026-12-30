import galleries from "./galleries.json";
import * as T from "three";
import { Details } from "./library";
const V = T.Vector3;
const stone = "#c3a795",
  rim = "#ebdbc8",
  steel = "#b5bfc0",
  glass = "#365364",
  shadow = "#3e4850",
  joint = "#846f62";
export const angles: Record<string, number> = {
  东一教学楼: 0.28,
  东二教学楼: 0.43,
  东三教学楼: 0.95,
  西一教学楼: -0.25,
  西二教学楼: -0.47,
  西三教学楼: -0.71,
};
export function wing(id: string, len: number, index: number) {
  const p = new Details(),
    B = p.box.bind(p),
    east = id[0] === "E",
    L = len / 2;
  // The Blender shell owns the five glazed bays. Add only their projecting trim here.
  for (const s of [-1, 1]) {
    B(joint, 0, 22.77, s * (L + 0.32), 16.98, 0.12, 0.15);
    B(rim, 0, 23.14, s * (L + 0.23), 17.21, 0.22, 0.74);
    // Outer ends seen in 0828. Keep the opposite gallery-facing five-bay elevations.
    if (!east && s === 1) {
      B(stone, 0, 11.39, L + 0.43, 17, 22.78, 0.6);
      for (let k = -3; k <= 3; k++)
        B(joint, k * 2.24, 11.35, L + 0.74, 0.027, 22.7, 0.035);
      const x = id === "W1" ? 7 : id === "W2" ? -0.9 : -4.98;
      for (let j = 0; j < 5; j++) {
        const y = j * 4.35;
        B(rim, 0, y + 0.42, L + 0.78, 17.12, 0.12, 0.19);
        if (id === "W3") {
          for (const h of [1.7, 2.51, 3.32]) {
            B(joint, x, y + h, L + 0.78, 2.87, 0.55, 0.13);
            B(glass, x, y + h, L + 0.86, 2.69, 0.39, 0.06);
            B(rim, x, y + h - 0.27, L + 0.92, 2.97, 0.095, 0.35);
          }
        } else {
          const wide = id === "W1",
            w = wide ? 2.71 : 2.38,
            h = wide ? 4.29 : 2.95;
          B(shadow, x, y + 2.46, L + 0.78, w + 0.24, h + 0.1, 0.16);
          B(glass, x, y + 2.46, L + 0.89, w, h, 0.09);
          for (let k = -1; k <= 1; k++)
            B(steel, x + (k * w) / 3, y + 2.46, L + 0.96, 0.084, h, 0.09);
          for (const k of [-1, 1])
            B(rim, x + k * (w / 2 + 0.1), y + 2.46, L + 0.96, 0.16, 4.35, 0.46);
          B(steel, x, y + 3.19, L + 0.98, w, 0.085, 0.09);
          B(rim, x, y + 0.91, L + 0.98, w + 0.42, 0.13, 0.41);
        }
      }
      continue;
    }
    for (const side of [-1, 1]) {
      B(stone, side * 8.01, 11.37, s * (L + 0.4), 0.87, 22.74, 0.57);
      B(joint, side * 7.53, 11.37, s * (L + 0.5), 0.08, 22.74, 0.27);
      B(rim, side * 8.36, 11.37, s * (L + 0.69), 0.13, 22.74, 0.08);
    }
    for (let k = -6; k <= 6; k++)
      B(joint, k * 1.16, 22.25, s * (L + 0.28), 0.026, 0.83, 0.04);
    for (let j = 0; j < 5; j++) {
      const y = 4.35 * j;
      B(joint, 0, y + 0.41, s * (L + 0.24), 16.9, 0.11, 0.21);
      B(stone, 0, y + 0.87, s * (L + 0.32), 15.8, 0.78, 0.33);
      for (let k = -2; k <= 2; k++) {
        const x = k * 2.95;
        for (const side of [-1, 1]) {
          B(stone, x + side * 1.03, y + 2.59, s * (L + 0.53), 0.18, 2.53, 0.51);
          B(
            shadow,
            x + side * 0.87,
            y + 2.54,
            s * (L + 0.55),
            0.084,
            2.39,
            0.12,
          );
        }
        B(joint, x, y + 3.88, s * (L + 0.47), 2.24, 0.13, 0.43);
        B(rim, x, y + 3.99, s * (L + 0.56), 2.32, 0.095, 0.58);
        B(steel, x, y + 3.13, s * (L + 0.53), 1.83, 0.065, 0.08);
        B(steel, x, y + 2.54, s * (L + 0.53), 0.07, 2.36, 0.08);
        B(rim, x, y + 1.32, s * (L + 0.55), 2.04, 0.14, 0.49);
      }
      for (let k = -3; k <= 2; k++)
        B(stone, (k + 0.5) * 2.95, y + 2.61, s * (L + 0.41), 0.62, 2.94, 0.26);
      B(rim, 0, y + 4.14, s * (L + 0.3), 16.9, 0.16, 0.49);
    }
    for (let j = 0; j < 2; j++) {
      B(joint, s * 7.46, 11, (j ? 1 : -1) * (L + 0.45), 0.11, 21.7, 0.23);
      B(steel, s * 8.63, 11, (j ? 1 : -1) * (L - 1.35), 0.15, 21.9, 0.15);
    }
    for (let j = 0; j < 5; j++) {
      const y = 4.35 * j;
      for (let k = 0; k < 8; k++) {
        const pitch = (len - 4) / 8,
          z = (k - 3.5) * pitch;
        B(steel, s * 8.92, y + 2.2, z, 0.19, 0.061, pitch - 0.55);
        B(rim, s * 9.41, y + 3.86, z, 0.84, 0.16, pitch - 0.6);
        if (east)
          for (let m = 0; m < 3; m++)
            B(
              shadow,
              s * 9.36,
              y + 0.39 + 0.23 * m,
              z,
              0.29,
              0.093,
              pitch - 0.43,
            );
      }
    }
  }
  if (east) {
    // E1 alone uses this shell. Both opposite aerials show a mostly flat deck.
    B("#958f88", 0, 22.44, 0, 15.85, 0.21, len - 0.92);
    B(joint, -4.14, 22.59, 0, 0.19, 0.23, len - 0.92);
    for (const s of [-1, 1]) {
      B(rim, s * 8.2, 23.5, 0, 0.63, 0.16, len);
      B(shadow, s * 6.41, 22.57, 0, 0.27, 0.045, len - 1.15);
    }
    for (let j = 0; j < 13; j++) {
      const z = -L + 2.9 + 4.07 * j;
      B("#766e68", 1.85, 22.558, z, 11.72, 0.02, 0.052);
      B(steel, -5.99, 22.61, z, 3.47, 0.12, 0.094);
    }
    B(stone, 0, 22.82, 6, 15.91, 0.5, 0.36);
    B(rim, 0, 23.13, 6, 16, 0.14, 0.52);
    for (const z of [-14.5, 12.5]) {
      B(shadow, -5.86, 22.81, z, 3.19, 0.52, 4.8);
      B("#abc8d6", -5.86, 23.14, z, 3.34, 0.16, 4.95);
      for (let j = -2; j <= 2; j++)
        B(steel, -5.86, 23.25, z + j * 0.98, 3.32, 0.08, 0.054);
    }
    const z = -L + 5.35;
    B(stone, -1.88, 23.65, z, 8.49, 2.19, 7.58);
    B(rim, -1.88, 24.83, z, 8.85, 0.27, 7.88);
    B("#deddd3", -1.88, 25.06, z, 5.52, 0.28, 5.68);
    for (const s of [-1, 1]) {
      B(shadow, -1.88, 23.69, z + s * 3.82, 7.9, 1.42, 0.12);
      for (let k = 0; k < 6; k++)
        B(steel, -1.88, 23.12 + k * 0.223, z + s * 3.94, 7.98, 0.085, 0.25);
      for (let k = -3; k <= 3; k++)
        B(steel, -1.88 + k * 1.29, 23.67, z + s * 4, 0.082, 1.5, 0.14);
    }
  } else {
    B(stone, 0, 22.78, -L + 3.7, 12, 0.94, 6.55);
    B(steel, 0, 23.32, -L + 3.7, 12.32, 0.15, 6.9);
    for (let k = -7; k <= 7; k++)
      B("#939996", k * 0.8, 23.46, -L + 3.7, 0.065, 0.13, 6.75);
    // The narrow roof strips are offset towards the neighbouring courts.
    const [run, offset, side] =
      id === "W1"
        ? [29, 2, -5.4]
        : id === "W2"
          ? [23, 10, -5.2]
          : [34, -1, -5.5];
    B(shadow, side, 22.66, offset, 4.14, 0.74, run);
    B("#94a7a7", side, 23.03, offset, 4, 0.14, run);
    for (const k of [-1, 1]) {
      B(rim, side + k * 2.08, 23.09, offset, 0.19, 0.34, run + 0.36);
      B(rim, side, 23.09, offset + (k * run) / 2, 4.16, 0.34, 0.18);
    }
    for (let j = 1; j < run; j++)
      B(steel, side, 23.15, offset - run / 2 + j, 4, 0.09, 0.075);
    for (let j = -1; j <= 1; j++)
      B(steel, side + j, 23.17, offset, 0.08, 0.12, run);
    // 0939, court surfaces and low roofs in wing coordinates.
    if (id !== "W3") {
      const mid = id === "W2";
      const cover = (x: number, z: number, w: number, d: number, y: number) => {
        B(shadow, x, y - 0.28, z, w, 0.45, d);
        B("#beb7ac", x, y, z, w, 0.16, d);
        for (const k of [-1, 1]) {
          B(rim, x + (k * w) / 2, y + 0.15, z, 0.18, 0.46, d + 0.18);
          B(rim, x, y + 0.15, z + (k * d) / 2, w, 0.46, 0.18);
        }
        for (let j = 2; j < d; j += 2)
          B("#958f88", x, y + 0.09, z - d / 2 + j, w, 0.026, 0.042);
        for (const dx of [1 - w / 2, w / 2 - 1])
          for (const dz of [1 - d / 2, d / 2 - 1])
            B(stone, x + dx, y / 2 - 0.21, z + dz, 0.54, y - 0.42, 0.54);
      };
      B("#c7beb0", 24, 0.19, 6, 27, 0.13, 43);
      for (let i = -4; i <= 4; i++)
        B("#a0988b", 24, 0.264, 6 + i * 4.5, 27, 0.018, 0.08);
      for (let i = -2; i <= 2; i++)
        B("#a0988b", 24 + i * 4.5, 0.265, 6, 0.08, 0.018, 43);
      if (mid) {
        cover(25, 4, 7.8, 32, 5.4);
        B(stone, 21, 2.52, -8, 0.3, 5, 7.2);
        cover(35.5, 1, 13.2, 6, 5.36);
        B(stone, 17.5, 10.9, -8, 6.8, 21.8, 7.6);
        cover(17.5, -8, 7.15, 8, 22.1);
        for (let j = 0; j < 5; j++) {
          const h = 0.32 + j * 4.35;
          B(rim, 11.55, h, -8, 5.3, 0.32, 6.4);
          B(glass, 17.5, h + 2.2, -4.13, 4.1, 3.42, 0.18);
          for (let k = -2; k <= 2; k++)
            B(steel, 17.5 + k, h + 2.2, -4, 0.086, 3.5, 0.14);
          for (const k of [-1, 1]) {
            B(stone, 11.55, h + 0.61, -8 + k * 3.07, 5.3, 1, 0.23);
            B(steel, 11.55, h + 1.26, -8 + k * 3.07, 5.3, 0.09, 0.13);
          }
        }
        B(rim, 11.55, 22, -8, 5.3, 0.44, 6.4);
      } else {
        cover(25, 11, 12.7, 13.1, 4.94);
        B("#ded3c4", 25, 0.28, 28, 4.4, 0.11, 20);
        for (const z of [-11, -5, 1]) {
          B(rim, 22, 0.49, z, 3.5, 0.51, 2.8);
          B("#718256", 22, 0.85, z, 3.16, 0.32, 2.46);
        }
      }
    }
    for (const sign of [-1, 1]) {
      B(stone, sign * 8.34, 22.64, 0, 0.55, 1.23, len);
      B(rim, sign * 8.34, 23.32, 0, 0.69, 0.15, len);
      for (let j = 0; j < 5; j++)
        B(joint, sign * 8.57, j * 4.35 + 0.55, 0, 0.2, 0.14, len);
    }
  }
  // Ground walk 1073, 86 s. Split-system condensers sit under window heads.
  // Repeated positions are estimates. Leave the gallery end and ground floor open.
  const pitch = (len - 4) / 8;
  for (const side of [-1, 1]) {
    for (let k = 1; k < 7; k++) {
      const z = (k - 3.5) * pitch;
      for (let j = 1; j < 5; j++) {
        const y = j * 4.35 + 0.64;
        if ((j + 2 * k + (side < 0 ? 1 : 0)) % 7 === 0) continue;
        B(shadow, side * 9.26, y - 0.37, z, 0.64, 0.08, 1.16);
        B("#e5e1d6", side * 9.29, y, z, 0.48, 0.66, 1.04);
        B("#687474", side * 9.54, y, z + 0.09, 0.03, 0.5, 0.58);
        for (let r = -2; r <= 2; r++)
          B(steel, side * 9.57, y + r * 0.093, z + 0.09, 0.045, 0.031, 0.59);
        B(steel, side * 9.15, y - 0.05, z - 0.58, 0.105, 0.58, 0.055);
      }
    }
    for (let k = -3; k <= 3; k++) {
      B(joint, side * 9.83, 11, k * pitch, 0.08, 21.98, 0.095);
      for (let j = 1; j < 5; j++)
        B(rim, side * 9.83, j * 4.35, k * pitch, 0.14, 0.14, 0.16);
    }
  }
  return p.finish(index);
}
export function hall(index: number) {
  const p = new Details(),
    B = p.box.bind(p),
    beam = p.beam.bind(p);
  // 0931 and 0939: two-scale roof grid, not a continuous ribbed sheet.
  const tones = ["#aac6d0", "#b4ced8", "#bdd4dc", "#acc2ce"];
  B(shadow, 0, 24.72, 235, 27.6, 0.31, 66);
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 24; j++) {
      const x = (i - 4.5) * 2.72,
        z = (j - 11.5) * 2.72;
      B(tones[(i * 7 + j * 3 + i * j) % 4], x, 24.93, z, 2.67, 0.14, 2.67);
      B(steel, x, 25.02, z, 0.043, 0.05, 2.66);
      B(steel, x, 25.02, z, 2.66, 0.05, 0.043);
    }
  }
  for (let i = -5; i <= 5; i++)
    B("#d4dedd", i * 2.72, 25.04, 235, 0.105, 0.15, 65.46);
  for (let j = -12; j <= 12; j++)
    B("#d4dedd", 0, 25.05, 235 + j * 2.72, 27.4, 0.15, 0.105);
  for (const s of [-1, 1]) {
    B(rim, 0, 25.01, 235 + s * 32.87, 27.74, 0.38, 0.39);
    B(steel, s * 13.72, 24.78, 235, 0.28, 0.79, 66);
    B("#998e86", s * 18.48, 22.13, 240, 8.92, 0.22, 60.83);
    B(rim, s * 22.91, 22.55, 240, 0.34, 1.11, 61);
    for (const z of [209.68, 221, 232, 243, 254, 270.31]) {
      B(stone, s * 18.53, 22.56, z, 8.86, 0.77, 0.34);
      B(rim, s * 18.53, 23, z, 8.94, 0.14, 0.43);
    }
    for (const z of [215, 237.5, 259]) {
      B(shadow, s * 18.43, 22.39, z, 7.97, 0.29, 7.68);
      for (let k = -4; k <= 4; k++)
        B(steel, s * 18.43, 22.62, z + k * 0.85, 8.12, 0.18, 0.14);
    }
    B(rim, s * 11.53, 22.28, 270.36, 22.95, 0.79, 0.35);
  }
  for (const s of [-1, 1]) {
    B(rim, 13.14 * s, 24.61, 235, 0.32, 0.77, 66.6);
    B(steel, 12.72 * s, 22.18, 235, 0.25, 0.24, 65);
    for (let k = 0; k < 16; k++) {
      const z = 203 + k * 4;
      for (const t of [-1, 1])
        beam(
          steel,
          new V(s * 12.72, 22.16, z + 2),
          new V(s * 12.72, 24.5, z + 2 + t * 2),
          0.115,
        );
    }
    // Recessed glazed bays with a lower stone skirt.
    B("#667279", s * 16, 3.5, 207, 13.6, 6.95, 0.88);
    B(glass, s * 16, 10.5, 207, 13.55, 7.1, 0.78);
    for (let k = -5; k <= 5; k++)
      B(steel, s * 16 + k * 1.18, 10.47, 206.54, 0.105, 7.04, 0.11);
    for (let k = 0; k <= 4; k++)
      B(steel, s * 16, 7 + k * 1.76, 206.5, 13.75, 0.095, 0.15);
    for (let k = 0; k < 3; k++) {
      B(rim, s * 16, 15 + k * 2.45, 207.5, 14, 0.57, 2.6);
      B(shadow, s * 16, 15.68 + k * 2.45, 208, 13.5, 0.82, 1.1);
    }
    // Recessed louvre panels and sloping glazing head in 中楼木棉花_01.
    for (let j = 0; j < 34; j++) {
      B("#596368", s * 16, 0.25 + j * 0.196, 206.45, 13.52, 0.115, 0.28);
      B("#98a4a6", s * 16, 0.31 + j * 0.196, 206.31, 13.52, 0.032, 0.07);
    }
    for (let i = -2; i <= 2; i++)
      B(shadow, s * 16 + i * 2.52, 3.47, 206.25, 0.085, 6.7, 0.16);
    B(joint, s * 16, 6.96, 206.31, 13.68, 0.27, 0.5);
    for (let i = -5; i <= 5; i++) {
      const x = s * 16 + i * 1.18;
      beam(steel, new V(x, 13.96, 206.47), new V(x, 14.8, 207.35), 0.095);
    }
    B(stone, s * 8.77, 10.7, 207.6, 0.76, 21.4, 4.35);
    B(joint, s * 8.77, 10.7, 205.38, 0.13, 21.3, 0.13);
  }
  B(shadow, 0, 8.51, 208, 17.25, 0.32, 6.1);
  B("#d9dedb", 0, 8.91, 208, 17.32, 0.53, 6.2);
  for (let i = -8; i <= 8; i++) B(steel, i, 9.22, 208, 0.055, 0.1, 6.2);
  B("#f2f0e9", 0, 8.84, 204.88, 17.45, 0.46, 0.16);
  // Top chords, canopy purlins and lattice nodes visible through the open soffit.
  for (let k = -6; k <= 6; k++) {
    B(steel, k * 2, 21.62, 207, 0.14, 0.16, 8.28);
    if (k < 6) {
      B(steel, k * 2 + 1, 23.68, 207, 0.13, 0.15, 8.3);
      for (const z of [203, 207, 211]) {
        B("#ced4cd", k * 2 + 1, 23.67, z, 0.31, 0.29, 0.32);
        B("#ced4cd", k * 2, 21.61, z, 0.29, 0.26, 0.32);
      }
    }
  }
  for (const z of [203, 207, 211]) B(steel, 0, 23.68, z, 24, 0.18, 0.19);
  for (const side of [-1, 1]) {
    // Faceted glass returns over the timber-coloured entrance piers.
    for (let k = -5; k <= 5; k++) {
      const x = side * 16 + k * 1.18;
      B(steel, x, 10.57, 206.38, 0.054, 6.88, 0.32);
      B(rim, x, 13.95, 206.35, 0.135, 0.13, 0.38);
    }
    for (let k = 0; k < 3; k++) {
      const y = 15 + k * 2.45;
      B(joint, side * 16, y - 0.31, 206.27, 13.95, 0.084, 0.25);
      for (let j = -4; j <= 4; j++)
        B(shadow, side * 16 + j * 1.5, y + 0.83, 207.28, 0.1, 1.42, 0.52);
    }
    for (let j = 0; j < 14; j++)
      B(joint, side * 8.77, 1 + j * 1.49, 205.37, 0.77, 0.038, 0.1);
    for (let j = 0; j < 7; j++)
      B(joint, side * 16, 0.4 + j, 206.11, 13.55, 0.027, 0.1);
  }
  for (let i = -9; i <= 9; i++)
    B(joint, i * 2.1, 1.47, 207.82, 0.022, 0.02, 6.39);
  // Paired glazed doors above the eight risers, with a shared transom.
  for (let i = -2; i <= 2; i++) {
    const x = i * 3;
    B("#253844", x, 2.97, 210.68, 2.86, 3.04, 0.19);
    for (const a of [-1, 0, 1])
      B(steel, x + a * 1.41, 2.97, 210.53, 0.088, 3.08, 0.13);
    for (const a of [-1, 1])
      B(rim, x + a * 0.17, 2.68, 210.39, 0.049, 0.68, 0.07);
    B(steel, x, 4.5, 210.51, 3, 0.12, 0.18);
  }
  B("#b9b6ac", 0, 1.16, 207.83, 43, 0.6, 6.47);
  for (let k = -8; k <= 8; k++) {
    B(steel, k, 4.27, 211, 0.078, 7, 0.13);
    B(glass, k, 4.27, 211.15, 0.95, 7, 0.12);
  }
  for (let j = 3; j < 6; j++)
    B(steel, 0, 1.4 + j * 1.2, 210.91, 16.4, 0.064, 0.092);
  // Rear return spans both side walls and carries the transverse parapet.
  B(stone, 0, 20.98, 269.49, 18.2, 1.96, 2.02);
  B(shadow, 0, 20.25, 268.65, 18, 0.52, 1.23);
  for (let i = -5; i <= 5; i++) B(steel, i * 1.64, 10, 268.54, 0.13, 20, 0.24);
  for (let j = 1; j <= 5; j++) B(steel, 0, j * 3.93, 268.54, 18, 0.14, 0.26);
  return p.finish(index);
}
export function bridges(index: number) {
  const p = new Details();
  let link = 0;
  for (const [x, z, u, v, supports] of galleries as [
    number,
    number,
    number,
    number,
    number[],
  ][]) {
    const len = Math.hypot(u - x, v - z),
      nx = (v - z) / len,
      nz = (x - u) / len;
    const Q = (t: number, y: number, d: number) =>
      new V(x + t * (u - x) + nx * d, y, z + t * (v - z) + nz * d);
    // 0939: pale frame around the two narrow decks and two wider gridded roofs.
    const open = link >= 2,
      top = open ? 17.165 : 12.05;
    const part = (
      t: number,
      y: number,
      d: number,
      w: number,
      h: number,
      depth: number,
      c: string,
    ) => {
      const at = Q(t, y, d);
      p.box(c, at.x, at.y, at.z, w, h, depth, -Math.atan2(v - z, u - x));
    };
    // Same stations as core_architecture.py. Odd spans end in a half bay.
    const stations = Math.round(len / 2.05);
    const cells = open ? Math.ceil(stations / 2) : Math.round(len / 5.6);
    for (let k = 0; k < cells; k++) {
      const left = open ? (2 * k) / stations : k / cells,
        right = open ? Math.min(1, (2 * (k + 1)) / stations) : (k + 1) / cells;
      part(
        (left + right) / 2,
        top + 0.044,
        0,
        len * (right - left) - 0.047,
        0.085,
        4.24,
        open ? "#536b7b" : "#707d83",
      );
      if (open || k % 2 === 0)
        part(
          open ? (2 * k) / stations : k / cells,
          top + 0.117,
          0,
          0.135,
          0.15,
          4.42,
          rim,
        );
    }
    for (const s of [-1, 1]) {
      part(0.5, top + 0.127, s * 2.22, len, 0.22, 0.18, rim);
      part(0.5, top - 0.256, s * 2.36, len, 0.091, 0.083, joint);
      if (open) {
        part(0.5, top + 0.121, s * 0.72, len, 0.124, 0.114, steel);
        for (const h of [8.28, 12.63]) {
          part(0.5, h - 0.13, s * 2.365, len, 0.11, 0.08, joint);
          part(0.5, h + 0.21, s * 2.28, len, 0.073, 0.17, rim);
          for (let k = 1; k < cells; k++) {
            part((2 * k) / stations, h + 2.17, s * 2.17, 0.36, 4.29, 0.12, rim);
            part(
              (2 * k) / stations,
              h + 3.99,
              s * 2.09,
              0.7,
              0.26,
              0.49,
              stone,
            );
          }
        }
      } else {
        for (let k = 3; k < stations; k += 3) {
          part(k / stations, 10.1, s * 2.18, 0.115, 3.31, 0.145, steel);
          part(k / stations, 8.67, s * 2.21, 0.19, 0.66, 0.12, rim);
        }
      }
    }
    for (const t of supports) {
      for (const s of [-1, 1]) {
        part(t, 7.52, s * 1.58, 0.83, 0.29, 0.84, rim);
        part(t, 0.8, s * 1.58, 0.79, 0.16, 0.79, stone);
        part(t, 4.12, s * 1.88, 0.086, 6.49, 0.041, joint);
      }
    }
    if (link++ >= 2) {
      const bays = Math.ceil(len / 0.55);
      for (const s of [-1, 1]) {
        for (const y of [8.28, 12.63]) {
          p.beam(
            rim,
            Q(0, y + 0.47, 2.11 * s),
            Q(1, y + 0.47, 2.11 * s),
            0.55,
            0.22,
          );
          for (const h of [0.76, 1.25])
            p.beam(steel, Q(0, y + h, 2.11 * s), Q(1, y + h, 2.11 * s), 0.09);
          for (let k = 0; k <= bays; k++)
            p.beam(
              steel,
              Q(k / bays, y + 0.56, 2.11 * s),
              Q(k / bays, y + 1.25, 2.11 * s),
              0.053,
            );
        }
        p.beam(steel, Q(0, 17.21, 2.26 * s), Q(1, 17.21, 2.26 * s), 0.13);
      }
      continue;
    }
    for (const s of [-1, 1]) {
      for (const h of [8.32, 11.86])
        p.beam(rim, Q(0, h, 2.21 * s), Q(1, h, 2.21 * s), 0.3);
      for (const h of [9.43, 11.33])
        p.beam(steel, Q(0, h, 2.11 * s), Q(1, h, 2.11 * s), 0.084);
      // Horizontal spandrels and parapet caps track the same endpoints as Blender.
      p.beam(stone, Q(0, 8.8, 2.05 * s), Q(1, 8.8, 2.05 * s), 0.23, 0.54);
      p.beam(steel, Q(0, 12.1, 2.27 * s), Q(1, 12.1, 2.27 * s), 0.16);
    }
  }
  return p.finish(index);
}
