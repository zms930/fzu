import * as T from "three";
import type { Building } from "./scene";
export const isComputing = (b: Building) => b?.id === "w938330343";
export function computing(bs: Building[]) {
  const g = new T.Group(),
    i = bs.findIndex(isComputing);
  if (i < 0) return g;
  const b = bs[i],
    [o, q] = b.p,
    yaw = Math.atan2(o[1] - q[1], q[0] - o[0]);
  g.position.set(o[0], 0, o[1]);
  g.rotation.y = yaw;
  g.name = b.id;
  const pts = b.p
    .slice(0, -1)
    .map(([x, z]) =>
      new T.Vector3(x - o[0], 0, z - o[1]).applyAxisAngle(
        new T.Vector3(0, 1, 0),
        -yaw,
      ),
    );
  const shape = new T.Shape(pts.map((p) => new T.Vector2(p.x, -p.z)));
  const brick = 0xb1876e,
    cream = 0xeae3d7,
    frame = 0x485459,
    glass = 0x57717a,
    roof = 0xc8bfaf,
    shadow = 0x554b47;
  const body = new T.Mesh(
    new T.ExtrudeGeometry(shape, { depth: b.h, bevelEnabled: false }).rotateX(
      -Math.PI / 2,
    ),
    new T.MeshStandardMaterial({ color: brick }),
  );
  const cap = new T.Mesh(
    new T.ShapeGeometry(shape).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: roof }),
  );
  cap.position.y = b.h + 0.025;
  g.add(body, cap);
  const rows: [T.Matrix4, number][] = [];
  function box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
  ) {
    rows.push([
      new T.Matrix4()
        .makeRotationY(a)
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z),
      c,
    ]);
  }
  // 1000 2–4s: brick classroom bays, white horizontal bands, pale condensers.
  pts.forEach((p, j) => {
    const next = pts[(j + 1) % pts.length],
      dir = next.clone().sub(p),
      len = dir.length();
    dir.normalize();
    const a = -Math.atan2(dir.z, dir.x);
    function bay(
      c: number,
      t: number,
      y: number,
      r: number,
      w: number,
      h: number,
      d: number,
    ) {
      box(
        c,
        p.x + dir.x * t - dir.z * r,
        y,
        p.z + dir.z * t + dir.x * r,
        w,
        h,
        d,
        a,
      );
    }
    bay(cream, len / 2, 24.46, 0, len, 0.92, 0.25);
    bay(shadow, len / 2, 0.42, 0.07, len, 0.84, 0.18);
    const n = Math.round((len - 1) / 4.45),
      pitch = (len - 1) / n;
    for (let k = 0; k < n; k++) {
      const t = 0.5 + pitch * (k + 0.5);
      const stair =
        (j === 4 && k === n - 2) ||
        (j === 5 && (k === 0 || k === n - 1)) ||
        (j === 0 && k === n - 1);
      const landing =
        (j === 0 || j === 2) && Math.abs(p.x + t * dir.x - 10) < 3.6;
      if (stair) {
        bay(glass, t, 12.4, 0.25, pitch, 24.8, 0.54);
        for (const s of [-1, 1])
          bay(cream, t + s * (pitch / 2 - 0.17), 12.45, 0.56, 0.34, 24.9, 0.36);
        bay(frame, t, 12.4, 0.55, 0.11, 24.8, 0.1);
      }
      for (let floor = 0; floor < 6; floor++) {
        const y = 2.22 + floor * 4;
        if (stair) {
          bay(cream, t, y + 1.65, 0.53, pitch, 0.3, 0.41);
          continue;
        }
        if (landing && (floor === 2 || floor === 3)) {
          bay(frame, t, y - 0.17, 0.09, pitch - 0.32, 3.75, 0.21);
          bay(glass, t, y - 0.24, 0.24, pitch - 0.58, 3.22, 0.12);
          continue;
        }
        const w = pitch - 0.86;
        bay(frame, t, y, 0.08, w, 2.08, 0.19);
        bay(
          (k + floor) % 5 ? glass : 0x7c9093,
          t,
          y,
          0.2,
          w - 0.15,
          1.88,
          0.08,
        );
        for (const f of [-0.25, 0, 0.25])
          bay(cream, t + w * f, y, 0.27, 0.076, 1.93, 0.1);
        bay(frame, t, y + 0.49, 0.28, w, 0.09, 0.11);
        bay(cream, t, y - 1.08, 0.24, w + 0.22, 0.13, 0.57);
        if ((k + floor) % 3 === 0 && j !== 1 && j !== 5) {
          bay(cream, t + w * 0.31, y - 1.55, 0.35, 0.81, 0.54, 0.52);
          bay(frame, t + w * 0.31, y - 1.55, 0.63, 0.56, 0.34, 0.05);
        }
      }
    }
    for (const y of [4, 8, 12, 16, 20, 23.94])
      bay(cream, len / 2, y, 0.11, len, 0.21, 0.4);
  });
  // Open skybridge across the short end of the courtyard, 1000 5–6s.
  for (const y of [8, 12]) {
    box(cream, 10, y, 16.15, 5.1, 0.38, 32.4);
    for (const x of [7.55, 12.45]) {
      box(brick, x, y + 0.6, 16.15, 0.22, 0.89, 32.25);
      box(frame, x, y + 1.13, 16.15, 0.23, 0.13, 32.25);
    }
  }
  for (const x of [7.6, 12.4]) {
    box(cream, x, 15.96, 16.15, 0.32, 0.42, 32.32);
    for (let k = 0; k <= 5; k++) {
      const z = 0.42 + 6.29 * k;
      box(cream, x, 12, z, 0.35, 8.32, 0.36);
      if (k === 1 || k === 4) box(cream, x, 3.92, z, 0.42, 7.84, 0.48);
    }
  }
  // Long roof lattice, dark recessed strips and short rooftop service cores.
  for (const z of [-4.8, 37.3]) {
    box(shadow, 39, 24.13, z, 67, 0.14, 8.46);
    for (const x of [4, 74]) {
      box(brick, x, 25.5, z, 6.4, 3, 8.7);
      box(cream, x, 27.05, z, 6.75, 0.26, 9);
      box(frame, x, 25.27, z + (z < 0 ? -4.39 : 4.39), 1.61, 2.4, 0.12);
    }
    for (let k = 0; k <= 16; k++) {
      const x = 7 + 4 * k;
      box(cream, x, 27.04, z, 0.23, 0.36, 8.55);
      for (const side of [-1, 1])
        box(cream, x, 25.55, z + side * 4.15, 0.26, 3, 0.26);
    }
    for (const offset of [-4.14, -2, 0, 2, 4.14])
      box(offset === 0 ? frame : cream, 39, 27.06, z + offset, 65, 0.31, 0.23);
  }
  box(glass, 93.8, 25.45, 47, 7.7, 2.9, 7.8);
  box(cream, 93.8, 27, 47, 8, 0.26, 8);
  for (let k = 0; k < 5; k++)
    box(cream, 90 + k * 1.9, 25.45, 50.94, 0.13, 3, 0.18);
  const m = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.79 }),
    rows.length,
  );
  rows.forEach(([mat, color], j) => {
    m.setMatrixAt(j, mat);
    m.setColorAt(j, new T.Color(color));
  });
  g.add(m);
  g.traverse((o) => {
    o.userData.i = i;
    o.castShadow = o.receiveShadow = true;
  });
  return g;
}
