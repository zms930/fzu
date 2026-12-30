import * as T from "three";
import type { Building } from "./scene";
const wings = ["w938330349", "w938330350", "w938330351"];
const links = ["w938330352", "w938330353"];
export const isEconomy = (b: Building) =>
  wings.includes(b.id) || links.includes(b.id);
// 0694,0695: ochre render, light fins and slab edges, blue-grey curtain wall.
// Preserve the exact shared edges including the slight changes in heading.
export function economy(bs: Building[]) {
  const root = new T.Group();
  bs.forEach((b, i) => {
    if (!isEconomy(b)) return;
    const link = links.includes(b.id),
      h = b.h;
    const shell = 0xd9a35e,
      stone = 0xf3e4c8,
      frame = 0x46575c,
      soffit = 0x98836b;
    const shape = new T.Shape(
      b.p.slice(0, -1).map(([x, z]) => new T.Vector2(x - b.x, b.z - z)),
    );
    const g = new T.Group();
    g.position.set(b.x, 0, b.z);
    g.name = b.id;
    const walls = new T.Mesh(
      new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(
        -Math.PI / 2,
      ),
      new T.MeshStandardMaterial({ color: link ? 0x577581 : shell }),
    );
    g.add(walls);
    const top = new T.Mesh(
      new T.ShapeGeometry(shape).rotateX(-Math.PI / 2),
      new T.MeshStandardMaterial({ color: 0xbeb7ac }),
    );
    top.position.y = h + 0.025;
    g.add(top);
    const pieces: [T.Matrix4, number][] = [];
    const floors = link ? 2 : 4;
    for (let j = 1; j < b.p.length; j++) {
      const [x, z] = b.p[j - 1],
        [u, v] = b.p[j];
      const len = Math.hypot(u - x, v - z),
        yaw = -Math.atan2(v - z, u - x);
      // The polygon winding differs between the links and classroom wings.
      const sign = T.ShapeUtils.isClockWise(shape.getPoints()) ? -1 : 1;
      const exterior = new T.Matrix4()
        .makeRotationY(yaw)
        .setPosition(x - b.x, 0, z - b.z);
      function block(
        c: number,
        t: number,
        y: number,
        r: number,
        w: number,
        height: number,
        depth: number,
      ) {
        pieces.push([
          exterior
            .clone()
            .multiply(
              new T.Matrix4()
                .makeTranslation(t, y, r * sign)
                .scale(new T.Vector3(w, height, depth)),
            ),
          c,
        ]);
      }
      block(stone, len / 2, h + 0.27, 0, len + 0.04, 0.55, 0.27);
      block(soffit, len / 2, 0.4, 0, len, 0.8, 0.28);
      const shared = bs.find(
        (o) =>
          o !== b &&
          o.p.some(([a, c]) => Math.hypot(x - a, z - c) < 0.05) &&
          o.p.some(([a, c]) => Math.hypot(u - a, v - c) < 0.05),
      );
      const base = shared ? shared.h + 0.62 : 0;
      if (base >= h || len < 4) continue;
      const count = Math.max(1, Math.round((len - 1) / (link ? 3 : 4.2)));
      const pitch = (len - 1) / count;
      for (let k = 0; k < count; k++) {
        const t = 0.5 + pitch * (k + 0.5);
        const screen = !!shared || link || k % 6 < 3;
        if (screen)
          block(
            stone,
            t - pitch * 0.5,
            (h + base) / 2 + 0.3,
            0.28,
            0.22,
            h - base - 0.6,
            0.57,
          );
        for (let f = 0; f < floors; f++) {
          const level = (h - base) / (shared ? 2 : floors),
            y = base + (f + 0.5) * level + 0.15;
          if (y > h) break;
          const w = screen ? pitch - 0.33 : pitch * 0.62,
            H = screen ? level - 0.92 : level - 1.58;
          block(frame, t, y, 0.06, w + 0.13, H + 0.12, 0.16);
          block((f + k) % 4 ? 0x55747f : 0x769297, t, y, 0.16, w, H, 0.08);
          block(stone, t, y - H / 2 - 0.11, 0.22, w + 0.28, 0.14, 0.51);
          for (const a of [-1, 1])
            block(
              screen ? frame : shell,
              t + (a * w) / 6,
              y,
              0.26,
              screen ? 0.085 : 0.25,
              H,
              0.16,
            );
          block(frame, t, y + H * 0.22, 0.245, w, 0.09, 0.1);
          if (screen)
            block(
              stone,
              t,
              base + (f + 1) * level - 0.07,
              0.38,
              pitch,
              0.22,
              0.77,
            );
        }
      }
      if (!link && len > 22) {
        // Open sunshade above the upper window band.
        block(stone, len / 2, h + 0.83, 0.74, len, 0.2, 0.2);
        for (let k = 0; k <= count; k++) {
          const t = 0.5 + pitch * k;
          block(stone, t, h + 0.44, 0.06, 0.15, 0.9, 0.17);
          block(stone, t, h + 0.83, 0.38, 0.16, 0.16, 0.88);
        }
      }
    }
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ roughness: 0.72 }),
      pieces.length,
    );
    pieces.forEach(([m, c], j) => {
      mesh.setMatrixAt(j, m);
      mesh.setColorAt(j, new T.Color(c));
    });
    g.add(mesh);
    g.traverse((o) => {
      o.userData.i = i;
      o.castShadow = o.receiveShadow = true;
    });
    root.add(g);
  });
  return root;
}
