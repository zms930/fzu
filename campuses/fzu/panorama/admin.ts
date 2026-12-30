import * as T from "three";
import { Details } from "./library";
import type { Building } from "./scene";
export const isAdmin = (b?: Building) =>
  b?.id === "w1386307885" || b?.id === "f60";
// Rectangles share edges. The arrangement follows the 2021 overhead images and
// 539/556s video. Entries are west, east, north, south, storeys, open storeys.
type Wing = [number, number, number, number, number, number];
const south: Wing[] = [
  [-55, -17, -2, 12, 4, 0],
  [-17, 46, -27, -14, 5, 0],
  [-17, -7, -14, 21, 4, 0],
  [34, 46, -14, 5, 4, 0],
  [18, 34, -6, 5, 4, 0],
  [18, 29, 5, 16, 4, 0],
  [3, 18, 5, 16, 4, 0],
  [3, 12, 16, 32, 4, 0],
  [-21, 3, 21, 32, 4, 1],
];
const north: Wing[] = [
  [-65, -40, -4, 21, 3, 0],
  [-40, -22, 6, 21, 4, 1],
  [-22, 11, 6, 21, 4, 0],
  [11, 63, 11, 26, 5, 0],
  [-22, -10, -11, 6, 4, 0],
  [-41, 36, -27, -11, 5, 0],
  [24, 36, -11, 11, 4, 0],
  [36, 52, -16, -1, 4, 0],
  [11, 24, 6, 11, 4, 0],
];
const angle = (b: Building) => (b.id === "f60" ? 0.37 : 0.294);
export function clearAdmin(bs: Building[]) {
  const entries = bs
    .filter(isAdmin)
    .map((b) => ({ b, c: Math.cos(angle(b)), s: Math.sin(angle(b)) }));
  return ([x, z]: number[]) =>
    !entries.some(({ b, c, s }) => {
      const u = (x - b.x) * c - (z - b.z) * s,
        v = (x - b.x) * s + (z - b.z) * c;
      if (b.id === "f60" && u > -30 && u < 21 && v > 25 && v < 50) return true;
      if (b.id !== "f60" && u > -48 && u < -16 && v > -34 && v < 10)
        return true;
      return (b.id === "f60" ? south : north).some(
        ([l, r, n, f]) => u > l - 3 && u < r + 3 && v > n - 3 && v < f + 3,
      );
    });
}
export function adminBuildings(bs: Building[]) {
  const root = new T.Group();
  bs.forEach((b, i) => {
    if (!isAdmin(b)) return;
    const southSide = b.id === "f60",
      wings = southSide ? south : north;
    const p = new Details(),
      box = p.box.bind(p);
    const white = "#f6f3e9",
      reveal = "#dadbd4",
      trim = "#acb3b0",
      dark = "#40505b",
      glazing = "#304858",
      concrete = "#c6c6bb",
      H = 4.08;
    // 0708/0709. Sparse hanging growth along recessed roof edges.
    const leaves: T.Matrix4[] = [];
    const sprig = new T.Object3D();
    const within = (x: number, z: number) =>
      wings.find(([l, r, n, f]) => x > l && x < r && z > n && z < f);
    const apron = (x: number, z: number, w: number, d: number) => {
      box("#cfcabc", x, 0.08, z, w, 0.14, d);
      for (let k = 2; k < w; k += 2)
        box(trim, x - w / 2 + k, 0.155, z, 0.032, 0.01, d);
      for (let k = 2; k < d; k += 2)
        box(trim, x, 0.155, z - d + d / 2 + k, w, 0.01, 0.032);
    };
    if (southSide) {
      apron(-13, 36, 33, 9);
      apron(-16, 44, 31, 7);
      apron(-35, 23, 25, 21);
      apron(9, -4, 42, 22);
    } else {
      apron(-32, -1, 24, 20);
      apron(-45, -19, 7, 29);
      apron(-26, -34, 38, 12);
      apron(3, 25, 27, 7);
      apron(6, -2, 36, 18);
    }
    // Set back beds and steps from the curved road. Low stone edging and split foliage.
    const bed = (x: number, z: number, w: number, d: number) => {
      box(concrete, x, 0.28, z, w, 0.36, d);
      box("#55523c", x, 0.47, z, w - 0.3, 0.09, d - 0.3);
      const count = Math.max(1, Math.floor(w / 0.95));
      for (let j = 0; j < count; j++)
        box(
          ["#668347", "#758e4e", "#85934a"][j % 3],
          x - w / 2 + 0.21 + ((j + 0.5) * (w - 0.42)) / count,
          0.7,
          z,
          (w - 0.4) / count,
          0.52 + 0.13 * Math.cos(j * 2),
          d - 0.52,
        );
    };
    if (southSide) {
      for (const z of [16, 20, 24, 28, 32]) bed(-38, z, 14, 2.8);
      bed(-23, 43, 12, 2.4);
      bed(-22, 38, 8, 1.9);
      bed(7, -8, 16, 2.6);
    } else {
      bed(6, -7, 21, 2.4);
      bed(6, 1, 21, 2.4);
      bed(-33, -31, 9, 1.6);
      bed(29, 27.5, 27, 1.6);
      bed(-10, 22.6, 20, 1.9);
    }
    // Dense pocket planting is visible inside the court in 0958.
    const innerTrees = southSide
      ? [
          [1, -8, 4],
          [9, -8, 4.6],
          [14, -8, 4.1],
        ]
      : [
          [-2, -7, 5.2],
          [6, -7, 4.3],
          [14, -7, 5.5],
          [2, 1, 4.2],
          [12, 1, 4.6],
        ];
    for (const [x, z, h] of innerTrees) {
      box("#705343", x, h * 0.48, z, 0.2, h * 0.96, 0.21);
      for (let j = 0; j < 14; j++) {
        const a = j * 2.4,
          h0 = h + 0.68 * Math.sin(a * 3),
          radius = 1.46 * Math.sqrt(j / 14);
        sprig.position.set(
          x + Math.cos(a) * radius,
          h0,
          z + Math.sin(a) * radius,
        );
        sprig.rotation.set(0.27 * Math.cos(j), a, 0.19 * Math.sin(j));
        sprig.scale.set(1.08, 1.11 + 0.24 * Math.sin(j), 1.32);
        sprig.updateMatrix();
        leaves.push(sprig.matrix.clone());
      }
    }
    if (!southSide) {
      for (let j = 0; j < 7; j++) {
        const x = -35 + j * 6.4;
        box("#afab9f", x, 0.174, -32.38, 0.28, 0.028, 6.18);
        for (const z of [-34.7, -32.2, -29.7])
          box(trim, x, 0.197, z, 0.34, 0.033, 0.34);
      }
    }
    for (const [x, z] of southSide
      ? [
          [-18, 39],
          [-1, 38],
          [-31, 35],
          [-31, 15],
        ]
      : [
          [-46, -32],
          [-42, -7],
          [-25, -7],
          [8, 27],
        ]) {
      box(trim, x, 1.73, z, 0.13, 3.4, 0.13);
      box(white, x, 3.56, z, 0.46, 0.45, 0.46);
      box(dark, x, 3.8, z, 0.52, 0.08, 0.52);
    }
    for (const [l, r, n, f, count, base] of wings) {
      const h = count * H,
        x = (l + r) / 2,
        z = (n + f) / 2,
        w = r - l,
        d = f - n;
      box(white, x, ((count + base) * H) / 2, z, w, (count - base) * H, d);
      if (base)
        for (let u = l + 1; u < r; u += 5)
          for (const t of [n + 1, f - 1])
            box(white, u, (base * H) / 2, t, 0.6, base * H, 0.6);
      box(
        southSide ? "#a69e91" : "#888786",
        x,
        h + 0.04,
        z,
        w - 0.2,
        0.1,
        d - 0.2,
      );
      for (let j = 2; j < w; j += 4)
        box("#81827e", l + j, h + 0.1, z, 0.045, 0.025, d - 0.3);
      for (let j = 2; j < d; j += 4)
        box("#81827e", x, h + 0.1, n + j, w - 0.3, 0.026, 0.045);
      // Flat west hall and the recessed roof visible at 560 seconds.
      if (!southSide && l === -65) {
        box("#928984", x, h + 0.11, z, w - 0.85, 0.06, d - 0.85);
        for (let k = 0; k < 5; k++) {
          box(trim, r - 1.6, h + 0.32, n + 2 + k * 4, 0.46, 0.38, 0.48);
          box(white, r - 1.6, h + 0.54, n + 2 + k * 4, 0.61, 0.08, 0.59);
        }
      } else if (w > 24) {
        box(reveal, l + 3.4, h + 1.1, z, 5.2, 2.15, 5.4);
        box(trim, l + 3.4, h + 2.24, z, 5.46, 0.18, 5.66);
        for (let k = 0; k < 4; k++) {
          box(concrete, l + 8 + 2 * k, h + 0.57, n + 2, 1.42, 1, 1.32);
          box(dark, l + 8 + 2 * k, h + 1.08, n + 2, 1.14, 0.03, 1.01);
        }
      }
      for (let side = 0; side < 4; side++) {
        const a = (side * Math.PI) / 2,
          dx = Math.cos(a),
          dz = -Math.sin(a),
          nx = -dz,
          nz = dx;
        const len = side % 2 ? d : w,
          depth = side % 2 ? w : d;
        const X = x + (nx * depth) / 2,
          Z = z + (nz * depth) / 2;
        function B(
          c: string,
          u: number,
          y: number,
          v: number,
          width: number,
          height: number,
          out: number,
        ) {
          box(
            c,
            X + dx * u + nx * v,
            y,
            Z + dz * u + nz * v,
            width,
            height,
            out,
            a,
          );
        }
        const cuts = new Set([-len / 2, len / 2]);
        for (const [l2, r2, n2, f2] of wings)
          for (const u of side % 2
            ? [(n2 - z) * dz, (f2 - z) * dz]
            : [(l2 - x) * dx, (r2 - x) * dx])
            if (Math.abs(u) < len / 2) cuts.add(u);
        const pts = [...cuts].sort((a, b) => a - b);
        for (let j = 1; j < pts.length; j++) {
          const L = pts[j] - pts[j - 1],
            u = (pts[j] + pts[j - 1]) / 2;
          const other = within(X + dx * u + nx * 0.1, Z + dz * u + nz * 0.1);
          if (other && other[4] >= count) continue;
          B(white, u, h + 0.44, -0.15, L, 0.92, 0.32);
          B(reveal, u, h + 0.93, -0.16, L, 0.085, 0.45);
          if (L > 4) {
            B(trim, u, h + 0.21, -0.42, L, 0.13, 0.39);
            for (let t = 1; t < L; t += 3.9)
              B(reveal, u - L / 2 + t, h + 0.51, -0.36, 0.14, 0.84, 0.22);
          }
          if (!other && L > 8 && count >= 4 && (side === 0 || side === 2)) {
            for (let k = 0; k < Math.floor(L / 4); k++) {
              if (Math.sin(x * 5 + z * 2 + k * 3.7) < (southSide ? 0.58 : 0.05))
                continue;
              const off = u - L / 2 + k * 4 + 2;
              B("#676b56", off, h + 0.56, -0.54, 2.2, 0.89, 0.55);
              for (let j = 0; j < 13; j++) {
                const along = off + Math.sin(j * 5.31) * 0.95;
                const lip = j % 3 === 0;
                const v = lip ? 0.07 : -0.34 + 0.19 * Math.cos(j);
                sprig.position.set(
                  X + dx * along + nx * v,
                  h + (lip ? 0.89 : 1.1) + 0.087 * Math.sin(k + j),
                  Z + dz * along + nz * v,
                );
                sprig.rotation.set(0.22 * k, j, 0.18 * Math.cos(k + j));
                sprig.scale.set(
                  0.29 + 0.12 * Math.cos(j),
                  lip ? 0.41 : 0.27,
                  0.31,
                );
                sprig.updateMatrix();
                leaves.push(sprig.matrix.clone());
              }
            }
          }
          if (L < 1.6) continue;
          const hall = !southSide && l === -65;
          if (hall && side === 3) continue;
          const wide =
            (hall && side === 0) ||
            (southSide &&
              (side === 1 || side === 0) &&
              (f === 32 || f === 16 || f === 12 || f === 5) &&
              L >= 5 &&
              L <= 18) ||
            (southSide && side === 0 && n === -27) ||
            (side === 2 && f === 21) ||
            (side === 0 && !southSide && f === 26);
          if (!southSide && side === 2 && n === -27 && Math.abs(u) < 14) {
            // Continuous curtain wall behind the projecting portal.
            B(glazing, u, 7.8, 0.11, L, 15.6, 0.21);
            const divisions = Math.ceil(L / 1.42);
            for (let k = 0; k <= divisions; k++)
              B(
                trim,
                u - L / 2 + (L * k) / divisions,
                7.8,
                0.25,
                0.075,
                15.6,
                0.1,
              );
            for (let k = 1; k <= 7; k++)
              B(dark, u, 1.94 * k, 0.25, L, 0.1, 0.13);
            B(white, u, 15.32, 0.88, L, 1.12, 1.82);
            for (const sign of [-1, 1])
              B(white, u + sign * (L / 2 - 0.52), 7.5, 1, 0.95, 15, 1.68);
            B(white, u, 18.03, 0.39, L, 4.21, 0.79);
            B(dark, u, 18, 0.81, L - 1.62, 2.45, 0.09);
            for (let k = 0; k < divisions; k++)
              B(
                trim,
                u + ((k + 0.5) * (L - 1.62)) / divisions - (L - 1.62) / 2,
                18,
                0.88,
                0.065,
                2.45,
                0.08,
              );
            continue;
          }
          const bays = Math.max(1, Math.floor((L - 0.5) / (wide ? 4.9 : 2.38))),
            pitch = (L - 0.5) / bays;
          for (let y = Math.max(base, other?.[4] || 0); y < count; y++) {
            const y0 = y * H;
            B(reveal, u, y0 + 0.27, 0.04, L, 0.08, 0.11);
            for (let k = 0; k < bays; k++) {
              const m = pts[j - 1] + 0.25 + (k + 0.5) * pitch;
              const band =
                wide ||
                (!y && L > 15) ||
                ((k + 2) % 9 === 0 && y === count - 1);
              const size = pitch * (band ? 0.83 : 0.49),
                ht = band ? 2.37 : 2.62;
              B(dark, m, y0 + 2.11, 0.046, size + 0.17, ht + 0.15, 0.11);
              B(
                (k + y) % 4 ? "#405868" : "#66818c",
                m,
                y0 + 2.1,
                0.119,
                size,
                ht,
                0.043,
              );
              B(trim, m, y0 + 2.83, 0.15, size, 0.057, 0.052);
              B(white, m, y0 + 0.76, 0.17, size + 0.33, 0.12, 0.38);
              if (!band) {
                // Deep slit reveals in the white courtyard facades.
                for (const sign of [-1, 1])
                  B(
                    reveal,
                    m + sign * (size * 0.5 + 0.086),
                    y0 + 2.1,
                    0.126,
                    0.1,
                    ht + 0.16,
                    0.28,
                  );
                B(trim, m, y0 + 3.45, 0.105, size + 0.21, 0.066, 0.22);
              }
              if (band) {
                for (const s of [-1, 1])
                  B(trim, m + s * size * 0.19, y0 + 2.1, 0.16, 0.064, ht, 0.08);
              }
              // Awning sashes within selected sheltered ribbon windows.
              if (
                wide &&
                y >= 1 &&
                y < count - 1 &&
                k % 3 === 1 &&
                side === 0
              ) {
                for (let t = 0; t < 2; t++) {
                  const mid = m + (t - 0.5) * size * 0.315;
                  const q = (v: number, h0: number, delta = 0) =>
                    new T.Vector3(
                      X + dx * (mid + delta) + nx * v,
                      y0 + h0,
                      Z + dz * (mid + delta) + nz * v,
                    );
                  p.beam(
                    "#9db3bc",
                    q(0.18, 2.79),
                    q(0.53, 2.08),
                    size * 0.293,
                    0.053,
                  );
                  for (const sign of [-1, 1])
                    p.beam(
                      trim,
                      q(0.18, 2.79, sign * size * 0.147),
                      q(0.53, 2.08, sign * size * 0.147),
                      0.041,
                    );
                  B(white, mid, y0 + 2.08, 0.53, size * 0.309, 0.054, 0.05);
                }
              }
              if (wide && y === count - 1) {
                B(white, m, y0 + 3.76, 0.44, pitch, 0.58, 0.94);
                B(white, m, y0 + 0.46, 0.43, pitch, 0.58, 0.9);
                for (const sign of [-1, 1])
                  B(
                    white,
                    m + sign * (pitch / 2 - 0.14),
                    y0 + 2.08,
                    0.4,
                    0.28,
                    2.84,
                    0.87,
                  );
              }
              if (wide) {
                B(white, m - pitch / 2, y0 + 2.04, 0.23, 0.37, H, 0.48);
                B(reveal, m, y0 + 3.64, 0.31, pitch, 0.17, 0.64);
              }
            }
          }
        }
      }
    }
    const ex = southSide ? -8 : -32,
      ez = southSide ? 32 : -11;
    box(glazing, ex, 1.96, southSide ? ez - 3 : ez + 0.08, 16, 3.9, 0.28);
    for (let k = -5; k <= 5; k++)
      box(
        trim,
        ex + k * 1.48,
        1.92,
        southSide ? ez - 2.8 : ez + 0.26,
        0.09,
        3.84,
        0.12,
      );
    box(trim, ex, 3.84, ez + 0.4, 17, 0.25, 7.3);
    for (const s of [-1, 1])
      box(white, ex + s * 7.6, 1.95, ez + 3, 0.39, 3.9, 0.39);
    for (let j = 0; j < 4; j++)
      box(concrete, ex, 0.23 + j * 0.11, ez + 4 - j * 0.45, 17, 0.17, 0.5);
    for (let k = -5; k <= 5; k++)
      box(white, ex + k * 1.48, 4.02, ez + 0.45, 0.11, 0.14, 7.2);
    if (!southSide) {
      // Walkway edging along the exposed outside edge of the lakeside road.
      const pts = [
        [-71, -28],
        [-61, -43],
        [-39, -51.25],
        [25.5, -51.25],
        [66, -21],
        [71, -8],
      ];
      for (let k = 1; k < pts.length; k++) {
        const [x, z] = pts[k - 1],
          [u, v] = pts[k],
          n = Math.ceil(Math.hypot(u - x, v - z) / 2.65);
        const pt = (t: number, y: number) =>
          new T.Vector3(x + (u - x) * t, y, z + (v - z) * t);
        for (let j = 0; j < n; j++) {
          const q = pt(j / n, 0.69);
          box(reveal, q.x, 0.69, q.z, 0.18, 1.3, 0.18);
        }
        for (const h of [0.42, 0.86, 1.31])
          p.beam(h > 1 ? dark : trim, pt(0, h), pt(1, h), 0.095);
      }
      for (let j = 0; j < 9; j++) {
        const u = -37 + j * 6.4;
        bed(u, -36.5, 4.9, 1.75);
      }
      for (let j = 0; j < 7; j++) bed(-38 + j * 6.3, -28.6, 4.95, 1.55);
    }
    if (!southSide) {
      box(dark, 1, 3.35, 21.74, 16, 0.33, 2.9);
      for (let j = -5; j <= 5; j++)
        box(glazing, 1 + j * 1.36, 1.7, 21.33, 1.26, 3.05, 0.16);
      for (let j = 0; j < 3; j++)
        box(concrete, 1, 0.2 + j * 0.13, 23.66 - j * 0.4, 16, 0.14, 0.54);
    }
    // Entrance doors, continuous landing and handrails.
    const face = ez + (southSide ? -2.83 : 0.36);
    box(
      concrete,
      ex,
      0.29,
      (face + ez + 2.55) / 2,
      16.9,
      0.62,
      ez + 2.55 - face,
    );
    for (const sign of [-1, 1]) {
      box(glazing, ex + sign * 0.86, 1.91, face + 0.16, 1.65, 2.55, 0.13);
      box(trim, ex + sign * 0.08, 1.91, face + 0.25, 0.07, 2.56, 0.06);
      box(white, ex + sign * 0.22, 1.7, face + 0.31, 0.055, 0.72, 0.07);
      const x = ex + sign * 6.35;
      for (const t of [0, 1])
        box(trim, x, 0.61 + t * 0.4, ez + 4 - t * 1.42, 0.065, 0.92, 0.065);
      p.beam(
        trim,
        new T.Vector3(x, 1.07, ez + 4),
        new T.Vector3(x, 1.47, ez + 2.58),
        0.08,
      );
    }
    // South-facing side of north hall: hollow rectangular canopy at 560 s.
    if (!southSide) {
      const x = -31,
        z = 22.6;
      for (const t of [-1, 1]) {
        box(white, x + t * 8.85, 4.86, z, 0.29, 1.14, 3.8);
        box(white, x, 4.86, z + t * 1.8, 18, 1.14, 0.25);
        box(white, x + t * 8.4, 2.2, z, 0.63, 4.4, 2.4);
      }
      for (let k = -5; k <= 5; k++)
        box(trim, x + k * 1.51, 4.43, z, 0.09, 0.18, 3.44);
      apron(-31, 27, 17, 11);
    }
    if (!southSide) box(white, -2.5, 15.26, -27.96, 8, 1.7, 1.8);
    const g = p.finish(i);
    const hedge = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      new T.MeshLambertMaterial(),
      leaves.length,
    );
    leaves.forEach((m, j) => {
      hedge.setMatrixAt(j, m);
      hedge.setColorAt(
        j,
        new T.Color(["#61783e", "#829450", "#728c43", "#99a853"][j % 4]),
      );
    });
    hedge.userData.i = i;
    hedge.castShadow = hedge.receiveShadow = true;
    hedge.userData.farCount = 0;
    g.add(hedge);
    const title = document.createElement("canvas");
    title.width = 768;
    title.height = 144;
    const ctx = title.getContext("2d")!;
    ctx.fillStyle = "#37464c";
    ctx.fillRect(0, 0, 768, 144);
    ctx.fillStyle = "#f9e8ba";
    ctx.textAlign = "center";
    ctx.font = "bold 102px sans-serif";
    ctx.fillText(southSide ? "行 政 南 楼" : "行 政 北 楼", 384, 108);
    const tex = new T.CanvasTexture(title);
    tex.colorSpace = T.SRGBColorSpace;
    const sign = new T.Mesh(
      new T.PlaneGeometry(7.2, 1.35),
      new T.MeshStandardMaterial({ map: tex }),
    );
    sign.userData.i = i;
    sign.rotation.y = southSide ? 0 : Math.PI;
    sign.position.set(
      southSide ? ex : -2.5,
      southSide ? 4.25 : 15.25,
      southSide ? ez + 4.09 : -28.87,
    );
    g.add(sign);
    g.position.set(b.x, 0.24, b.z);
    g.rotation.y = angle(b);
    root.add(g);
  });
  return root;
}
