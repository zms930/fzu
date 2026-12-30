import * as T from "three";
import type { Building } from "./scene";
export const isWestWing = (b: Building) =>
  b.id === "w938330344" || b.id === "w938330345";
export function westWing(bs: Building[]) {
  const group = new T.Group();
  bs.forEach((b, i) => {
    if (!isWestWing(b)) return;
    const hall = b.id === "w938330344";
    const root = new T.Group(),
      angle = Math.atan2(0.287, 0.958);
    root.name = b.id;
    root.position.set(b.x, 0, b.z);
    root.rotation.y = angle;
    const pts = b.p
      .slice(0, -1)
      .map(([x, z]) =>
        new T.Vector3(x - b.x, 0, z - b.z).applyAxisAngle(
          new T.Vector3(0, 1, 0),
          -angle,
        ),
      );
    const outline = new T.Shape(pts.map((p) => new T.Vector2(p.x, -p.z)));
    const stone = 0xb08a76,
      trim = 0xe3dacb,
      glazing = 0x526875,
      frame = 0x433d39,
      grey = 0x878686,
      brick = 0x89584b;
    const body = new T.Mesh(
      new T.ExtrudeGeometry(outline, {
        depth: b.h,
        bevelEnabled: false,
      }).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ color: stone }),
    );
    const top = new T.Mesh(
      new T.ShapeGeometry(outline).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ color: hall ? 0x635b56 : 0xcfc8bd }),
    );
    top.position.y = b.h + 0.024;
    root.add(body, top);
    const pieces: [T.Matrix4, number][] = [];
    function box(
      c: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      rot = 0,
      tilt = 0,
    ) {
      const m = new T.Matrix4().makeRotationY(rot);
      if (tilt) m.multiply(new T.Matrix4().makeRotationX(tilt));
      pieces.push([m.scale(new T.Vector3(w, h, d)).setPosition(x, y, z), c]);
    }
    pts.forEach((p, j) => {
      const dir = pts[(j + 1) % pts.length].clone().sub(p),
        len = dir.length();
      dir.normalize();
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
          -Math.atan2(dir.z, dir.x),
        );
      }
      bay(frame, len / 2, 0.42, 0.02, len, 0.8, 0.18);
      bay(hall ? frame : brick, len / 2, 18.33, 0, len, 0.64, 0.26);
      if (len < 6) return;
      // The dark auditorium volume has mostly blind outer walls in the oblique view.
      const blind = hall && (j === 0 || j === 1 || j === 5);
      const n = Math.max(1, Math.round((len - 1) / 4.3)),
        pitch = (len - 1) / n;
      for (let k = 0; k < n; k++) {
        const t = 0.5 + pitch * (k + 0.5);
        if (blind) {
          bay(brick, t, 8.7, 0.11, 0.25, 16.85, 0.32);
          bay(frame, t, 14.25, 0.16, 1.5, 0.6, 0.18);
          for (let l = 0; l < 3; l++)
            bay(grey, t, 14.07 + 0.18 * l, 0.26, 1.38, 0.06, 0.09);
          continue;
        }
        for (let f = 0; f < 5; f++) {
          const y = 2.08 + 3.54 * f,
            w = pitch * 0.72;
          bay(frame, t, y, 0.085, w + 0.16, 2.09, 0.22);
          bay((k + f) % 4 ? glazing : 0x778989, t, y, 0.21, w, 1.95, 0.06);
          for (const s of [-1, 1])
            bay(trim, t + (s * w) / 6, y, 0.27, 0.085, 1.98, 0.13);
          bay(frame, t, y + 0.47, 0.27, w, 0.09, 0.12);
          bay(trim, t, y - 1.09, 0.28, w + 0.38, 0.13, 0.53);
          if (!hall && j === 6 && (k + f) % 2 === 0) {
            bay(trim, t + 0.43, y - 1.46, 0.35, 0.94, 0.56, 0.6);
            bay(grey, t + 0.43, y - 1.46, 0.67, 0.65, 0.4, 0.09);
          }
        }
      }
    });
    if (!hall) {
      // 1000 09.5–11s. Raised south roof, alternating open bays, west skylight.
      box(stone, -4, 19.49, 4.36, 63, 2.9, 9.1);
      box(0xc4bdb2, -4, 20.98, 4.36, 63, 0.14, 9.1);
      box(frame, -4, 21.24, 8.92, 63, 0.53, 0.21);
      box(frame, -29.72, 21.78, 4.38, 9.15, 1.63, 6.7);
      box(0xabc2c9, -29.72, 22.63, 4.38, 8.87, 0.15, 6.32);
      for (let j = 0; j < 6; j++)
        box(trim, -34 + j * 1.72, 22.75, 4.38, 0.085, 0.12, 6.48);
      for (let k = 0; k <= 9; k++) {
        const x = -22.65 + 5.37 * k;
        box(trim, x, 21.43, 4.36, 0.25, 0.88, 8.9);
        box(stone, x, 19.49, -0.4, 0.61, 2.9, 1.13);
        if (k === 9) continue;
        box(frame, x + 2.68, 19.6, -0.24, 4.74, 2.39, 0.12);
        box(glazing, x + 2.68, 19.65, -0.34, 4.28, 1.98, 0.13);
        box(trim, x + 2.68, 21.18, 7.84, 1.25, 0.28, 1.1);
      }
      for (let j = 0; j < 12; j++) {
        const x = j < 8 ? 20 + (j % 4) * 1.58 : -10 + (j - 8) * 1.36,
          z = j < 4 ? -2.8 : -8.6;
        box(trim, x, 18.57, z, 1.11, 1, 1.08);
        box(frame, x, 19.1, z, 0.85, 0.07, 0.83);
      }
      // Short arched link to the adjoining computing wing. Leave the lane open below.
      box(stone, 37.33, 13.94, -1.1, 10.2, 0.36, 4.58);
      for (const side of [-1, 1]) {
        box(trim, 37.33, 14.6, -1.1 + side * 2.16, 10.2, 1, 0.22);
        for (let j = 0; j < 5; j++)
          box(
            frame,
            32.55 + j * 2.33,
            15.66,
            -1.1 + side * 2.14,
            0.12,
            3.35,
            0.12,
          );
      }
      for (let k = -6; k <= 6; k++) {
        const a = k * 0.122;
        box(
          k % 3 ? 0x984b44 : 0x79332d,
          37.33,
          15.02 + 3.13 * Math.cos(a),
          -1.1 + 3.13 * Math.sin(a),
          10.2,
          0.15,
          0.412,
          0,
          a,
        );
      }
    } else {
      // L-shaped roof, lower dark section and recessed service head.
      box(stone, 10.8, 18.66, 8.5, 11.7, 1.26, 11.6);
      box(0x706963, 10.8, 19.39, 8.5, 12, 0.22, 11.9);
      for (let j = 0; j < 5; j++)
        box(frame, 10.8, 19.63, 5 + j * 1.55, 7.6, 0.26, 0.68);
    }
    const m = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ roughness: 0.81 }),
      pieces.length,
    );
    pieces.forEach(([matrix, c], j) => {
      m.setMatrixAt(j, matrix);
      m.setColorAt(j, new T.Color(c));
    });
    root.add(m);
    root.traverse((o) => {
      o.userData.i = i;
      o.castShadow = o.receiveShadow = true;
    });
    group.add(root);
  });
  return group;
}
