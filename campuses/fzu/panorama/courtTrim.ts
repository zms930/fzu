import { Vector3 } from "three";
import profiles from "./courtProfiles.json";
import { Details } from "./library";

// Trace along the same individual courtyard edges as east_plan.py.
export function courtTrim(code: "E2" | "E3", index: number) {
  const p = new Details();
  const [back, front] = profiles[code];
  function edge(poly: number[][], j: number) {
    const [x, z] = poly[j],
      [u, v] = poly[(j + 1) % poly.length];
    const l = Math.hypot(u - x, v - z),
      a = Math.atan2(v - z, u - x),
      c = Math.cos(a),
      s = Math.sin(a);
    return {
      l,
      point: (t: number, d: number, y: number) =>
        new Vector3(x + t * c + d * s, y, z + t * s - d * c),
      box: (
        color: string,
        t: number,
        d: number,
        y: number,
        w: number,
        depth: number,
        h: number,
      ) =>
        p.box(color, x + t * c + d * s, y, z + t * s - d * c, w, h, depth, -a),
    };
  }
  for (const j of [0, 1, 3, 4]) {
    const { box: B, l } = edge(back, j),
      n = Math.round(l / 4.25),
      pitch = l / n;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * pitch;
      for (let floor = 0; floor < 5; floor++) {
        const y = floor * 4.35;
        B("#705542", x, 0.17, y + 3.86, pitch * 0.75, 0.24, 0.1);
        B("#e1c29d", x, 0.32, y + 3.93, pitch * 0.77, 0.52, 0.09);
        if (i % 2 === 0 && floor > 0) {
          B("#485356", x, 0.34, y + 0.34, 1.04, 0.61, 0.09);
          B("#e5e1d6", x, 0.34, y + 0.71, 0.95, 0.51, 0.64);
          B("#687474", x + 0.08, 0.61, y + 0.71, 0.5, 0.056, 0.48);
          for (let k = -1; k <= 1; k++)
            B(
              "#b5bfc0",
              x + 0.08,
              0.65,
              y + 0.71 + k * 0.14,
              0.53,
              0.04,
              0.042,
            );
        }
      }
    }
  }
  // The return roofs in 0939 show a run of separate slatted crowns, not a
  // continuous ridge. Keep the two end caps already in the Blender file.
  function screen(
    poly: number[][],
    j: number,
    t: number,
    width: number,
    depth: number,
    raised: boolean,
  ) {
    const { box: B, l } = edge(poly, j);
    const x = l * t,
      y = raised ? 24.96 : 23.54,
      z = poly === back ? -6.7 : -6.13;
    if (raised) {
      B("#c3a795", x, z, 22.67, width - 0.64, depth - 0.6, 1.06);
      B("#405868", x, z, 23.87, width - 0.8, depth - 0.8, 1.54);
      for (let k = -4; k <= 4; k++)
        for (const sign of [-1, 1])
          B(
            "#b5bfc0",
            x + (k * (width - 1)) / 8,
            z + sign * (depth / 2 - 0.4),
            23.92,
            0.1,
            0.18,
            1.65,
          );
    }
    for (const sign of [-1, 1]) {
      B(
        "#485356",
        x,
        z + sign * (depth / 2 - 0.2),
        y - 0.22,
        width,
        0.23,
        0.27,
      );
      for (let k = -1; k <= 1; k++)
        B(
          "#b5bfc0",
          x + sign * (width / 2 - 0.44),
          z + k * (depth / 2 - 0.46),
          (22.1 + y) / 2,
          0.16,
          0.16,
          y - 22.1,
        );
    }
    for (let k = 0; k < 13; k++) {
      B(
        "#60717b",
        x + ((k - 6) * width) / 13,
        z,
        y,
        width / 13 - 0.07,
        depth,
        0.13,
      );
      B(
        "#b5bfc0",
        x + ((k - 6.5) * width) / 13,
        z,
        y + 0.09,
        0.052,
        depth,
        0.1,
      );
    }
    for (let k = -2; k <= 2; k++)
      B("#acb7bc", x, z + (k * depth) / 4.1, y + 0.11, width, 0.064, 0.076);
  }
  if (code === "E2") screen(front, 4, 0.17, 9.2, 8.25, true);
  for (const [j, t] of code === "E2"
    ? [
        [0, 0.23],
        [0, 0.84],
        [1, 0.55],
      ]
    : [
        [0, 0.26],
        [0, 0.83],
        [1, 0.56],
      ]) {
    screen(back, j, t, code === "E2" ? 9.25 : 9.8, 9.3, false);
  }
  // Alternating deep returns at the three projecting bays and balcony lines.
  for (const [j, t] of code === "E2"
    ? [
        [4, 0.83],
        [4, 0.17],
        [3, 0.2],
      ]
    : [
        [4, 0.8],
        [3, 0.17],
      ]) {
    const { box: B, l } = edge(front, j);
    const x = t * l,
      w = code === "E2" ? 8.53 : 8.15;
    B("#d7ac8b", x, 0.65, 11.01, w, 1.4, 21.9);
    for (const sign of [-1, 1]) {
      B("#e1c29d", x + sign * (w / 2 - 0.14), 1.38, 11.05, 0.24, 0.35, 21.96);
      B("#705542", x + sign * (w / 2 - 0.37), 1.36, 11.05, 0.065, 0.13, 21.89);
    }
    for (let floor = 0; floor < 5; floor++) {
      const y = floor * 4.35;
      B("#e1c29d", x, 1.4, y + 0.16, w, 0.38, 0.195);
      for (const dx of [-2.42, 0, 2.42]) {
        B("#485356", x + dx, 1.38, y + 2.48, 1.9, 0.14, 2.65);
        B("#405868", x + dx, 1.47, y + 2.48, 1.66, 0.09, 2.43);
        B("#b5bfc0", x + dx, 1.55, y + 2.48, 0.064, 0.07, 2.44);
        B("#b5bfc0", x + dx, 1.55, y + 3.05, 1.72, 0.07, 0.074);
        B("#e1c29d", x + dx, 1.55, y + 1.2, 2.04, 0.48, 0.16);
      }
    }
    B("#b5bfc0", x, 0.84, 22.04, w + 0.29, 1.97, 0.22);
  }
  // Cross-battens and slender fascias over the existing two high lights.
  for (const j of [0, 2]) {
    const [a, z] = front[j],
      [b, d] = front[front.length - 1 - j];
    const yaw = Math.atan2(d - z, b - a),
      c = Math.cos(yaw),
      sn = Math.sin(yaw);
    const midpoint = (j === 0 ? -1 : 1) * 4.7;
    const depth = code === "E2" ? 8.75 : 8.1;
    for (let k = -4; k <= 4; k++) {
      const v = (k * depth) / 8;
      p.box(
        "#b5bfc0",
        (a + b) / 2 + midpoint * c - v * sn,
        25.195,
        (z + d) / 2 + midpoint * sn + v * c,
        10.24,
        0.082,
        0.087,
        -yaw,
      );
    }
  }
  const arc = edge(front, 3);
  for (let floor = 1; floor < 5; floor++) {
    const y = floor * 4.35;
    arc.box("#b5bfc0", arc.l * 0.5, 1.23, y + 3.04, arc.l * 0.7, 0.11, 0.084);
    for (let j = 0; j < 8; j++) {
      const x = arc.l * (0.15 + (j + 0.5) * 0.0875);
      arc.box("#b5bfc0", x, 1.18, y + 2.5, 0.045, 0.118, 2.43);
      arc.box("#485356", x, 1.42, y + 0.42, 0.06, 0.27, 0.82);
    }
  }
  const { box: B, l } = edge(front, 4);
  for (const side of [-1, 1]) {
    for (const x of [4.6, 5.7]) {
      for (let i = 0; i < 4; i++)
        B(
          "#b5bfc0",
          l / 2 + x * side,
          2.8 + i * 0.53,
          1.33 - i * 0.12,
          0.058,
          0.058,
          0.97,
        );
      const rail = edge(front, 4);
      for (const y of [1.82, 1.43])
        p.beam(
          "#485356",
          rail.point(l / 2 + x * side, 2.75, y),
          rail.point(l / 2 + x * side, 4.46, y - 0.385),
          0.072,
        );
    }
    B("#d2b7a4", l / 2 + 5.55 * side, 3.87, 0.58, 0.54, 0.54, 1.12);
  }
  B("#b5bfc0", l / 2, 4.66, 4.15, 13.24, 0.18, 0.2);
  for (let k = -4; k <= 4; k++)
    B("#485356", l / 2 + k * 1.4, 2.8, 3.86, 0.066, 3.29, 0.22);
  return p.finish(index);
}
