import {swingPair} from "./SwingPair"
import type { Building } from "./scene";
import * as T from "three";
import { Details } from "./library";
export function wangshu(rings: number[][][]): Building {
  return {
    id: "wangshu",
    n: "望舒湖",
    aliases: "不三不四湖 忘舒湖 三区四区 生活区三区和四区",
    c: "生活",
    feature: "lake",
    x: 424,
    z: 1536,
    h: 0,
    area: 16298,
    p: rings[0],
    angle: 1.3,
    src: "学生旧称 · 不三不四湖",
  };
}
export function garden(index: number) {
  const moving = new Details(),
    p = new Details(),
    V = T.Vector3;
  for (const s of [-1, 1]) {
    p.box("#583927", s * 1.53, 1.54, 0, 0.135, 3.08, 0.14);
    p.box("#918475", s * 1.53, 0.17, 0, 0.26, 0.34, 0.28);
    for (const k of [-1, 1])
      moving.beam(
        "#b2986e",
        new V(s * 1.06, 3, 0),
        new V(s * 0.92, 0.64, k * 0.26),
        0.027,
      );
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        r = 0.65 + 0.3 * Math.sin(i * 2),
        x = s * 1.65 + Math.cos(a) * r,
        z = Math.sin(a) * r;
      p.beam(
        i % 2 ? "#647e35" : "#476836",
        new V(x, 0, z),
        new V(x + 0.12 * Math.sin(a), 0.32 + 0.27 * (i % 3), z + 0.17),
        0.14,
      );
      p.box(
        ["#f3d29e", "#f0ece1", "#b48291"][i % 3],
        x + 0.12 * Math.sin(a),
        0.36 + 0.27 * (i % 3),
        z + 0.17,
        0.18,
        0.14,
        0.18,
        a,
      );
    }
  }
  p.box("#68422f", 0, 3.08, 0, 3.34, 0.17, 0.16);
  for (let j = -8; j <= 8; j++) {
    const x = j * 0.125;
    moving.box("#aa7550", x, 0.55 + 0.13 * x ** 6, 0, 0.113, 0.069, 0.62);
  }
  for (const k of [-1, 1])
    for (let j = -8; j < 8; j++) {
      const pt = (x: number) => new V(x, 0.506 + 0.13 * x ** 6, k * 0.236);
      moving.beam("#503927", pt(j * 0.125), pt((j + 1) * 0.125), 0.05);
    }
  const g = p.finish(index);
  g.position.set(438, 0.04, 1595);
  const positions: number[] = [],
    colors: number[] = [];
  for (const side of [-1, 1])
    for (let plant = 0; plant < 5; plant++) {
      const x = side * (4.45 + 1.12 * Math.cos(plant * 2.4)),
        z = Math.sin(plant * 2.4) * 1.15,
        h = 2.12 + 0.45 * Math.cos(plant * 3);
      for (let j = 0; j < 10; j++) {
        const a = 2.399 * j + plant,
          dy = 1.2 + 0.94 * Math.cos(j),
          radius = 1.85 - 0.45 * Math.cos(j);
        const leaf = (t: number, s: number) => {
          const r = t * radius,
            w = s * 0.31 * Math.sin(t * Math.PI) ** 0.6;
          positions.push(
            x + r * Math.cos(a) - w * Math.sin(a),
            h + dy * t * 2.35 - (dy + 0.92) * t * t - Math.abs(w) * 0.46,
            z + r * Math.sin(a) + w * Math.cos(a),
          );
          const c = new T.Color(
            ["#44742a", "#679438", "#7aa748", "#366b33"][j % 4],
          ).multiplyScalar(s === 0 ? 1.16 : 0.86);
          colors.push(c.r, c.g, c.b);
        };
        for (let k = 0; k < 9; k++)
          for (let l = -1; l < 1; l++) {
            const u = k / 9,
              v = (k + 1) / 9;
            leaf(u, l);
            leaf(v, l);
            leaf(v, l + 1);
            leaf(u, l);
            leaf(v, l + 1);
            leaf(u, l + 1);
          }
      }
      const trunk = new T.Mesh(
        new T.CylinderGeometry(0.12, 0.23, h, 7),
        new T.MeshStandardMaterial({ color: "#72673a" }),
      );
      trunk.position.set(x, h / 2, z);
      g.add(trunk);
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  g.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true }),
    ),
  );
  g.traverse((o) => {
    o.userData.i = index;
    o.castShadow = o.receiveShadow = true;
  });
  const pivot = new T.Group(),
    seat = moving.finish(index);
  pivot.position.y = 3;
  seat.position.y = -3;
  pivot.add(seat);
  const pair=swingPair(seat)
  let epoch=0
  g.add(pivot);
  // Make the open spaces between the ropes tappable too.
  const tap = new T.Mesh(
    new T.BoxGeometry(2.8, 2.72, 0.82),
    new T.MeshBasicMaterial({ visible: false }),
  );
  tap.position.y = -1.4;
  tap.userData.i = index;
  pivot.add(tap);
  let velocity = 0,
    last = 0;
  return {
    root: g,pair,
    play(start:number){
      if(epoch&&!start){last=performance.now();velocity=0}
      epoch=start
    },
    push() {
      velocity = T.MathUtils.clamp(
        velocity + (velocity < 0 ? -0.95 : 0.95),
        -1.18,
        1.18,
      );
      last = performance.now();
    },
    step(t: number) {
      if(epoch){
        const phase=(Date.now()-epoch)*.002
        pivot.rotation.x=.39*Math.sin(phase)
        pair.step(pivot.rotation.x,.78*Math.cos(phase))
        return true
      }
      if (!last) return false;
      let dt = Math.max(0, (t - last) / 1000);
      last = t;
      if (dt > 20) {
        velocity = 0;
        pivot.rotation.x = 0;
        dt = 0;
      }
      while (dt > 0) {
        const h = Math.min(dt, 1 / 120);
        velocity -=
          h * ((9.81 / 2.45) * Math.sin(pivot.rotation.x) + 0.54 * velocity);
        pivot.rotation.x += velocity * h;
        dt -= h;
      }
      if (Math.hypot(pivot.rotation.x, velocity / 2) < 0.004) {
        pivot.rotation.x = 0;
        velocity = 0;
        last = 0;
      }
      return true;
    },
  };
}

// A shallow vegetated lip between the water plane and the lawn.
// Rings have a consistent winding from the terrain generator.
export function shore(rings: number[][][]) {
  const pos: number[] = [],
    rgb: number[] = [];
  function point(x: number, y: number, z: number, c: number) {
    pos.push(x, y, z);
    rgb.push(...new T.Color(c).toArray());
  }
  for (const pts of rings) {
    const n = pts.length,
      sign = Math.sign(
        pts.reduce(
          (a, [x, z], i) =>
            a + x * pts[(i + 1) % n][1] - z * pts[(i + 1) % n][0],
          0,
        ),
      );
    const row = pts.map(([x, z], i) => {
      const [a, b] = pts[(i + n - 1) % n],
        [c, d] = pts[(i + 1) % n],
        l = Math.hypot(c - a, d - b) || 1;
      const dx = (sign * (d - b)) / l,
        dz = (sign * (a - c)) / l;
      return [
        [x - 0.13 * dx, 0.216, z - 0.13 * dz],
        [x + 0.43 * dx, 0.325, z + 0.43 * dz],
        [x + 1.22 * dx, 0.05, z + 1.22 * dz],
      ];
    });
    for (let i = 0; i < n; i++) {
      const a = row[i],
        b = row[(i + 1) % n];
      for (let j = 0; j < 2; j++)
        for (const [side, idx] of [
          [a, j],
          [b, j],
          [a, j + 1],
          [b, j],
          [b, j + 1],
          [a, j + 1],
        ] as [number[][], number][]) {
          const [x, y, z] = side[idx];
          point(x, y, z, [0x837354, 0x839248, 0x98b761][idx]);
        }
      const l = Math.hypot(a[1][0] - b[1][0], a[1][2] - b[1][2]);
      for (let k = 0; k < l; k += 0.36) {
        const x = a[1][0] + ((b[1][0] - a[1][0]) * k) / l,
          z = a[1][2] + ((b[1][2] - a[1][2]) * k) / l;
        if (Math.sin(0.19 * x + 0.24 * z) + Math.cos(z * 0.11) < 0.66) continue;
        for (let m = 0; m < 5; m++) {
          const t = m * 2.4 + x,
            u = Math.cos(t),
            v = Math.sin(t);
          point(x - 0.095 * v, 0.27, z + 0.095 * u, 0x4b6427);
          point(x + 0.095 * v, 0.27, z - 0.095 * u, 0x526923);
          point(
            x + u * 0.25,
            0.72 + 0.23 * Math.sin(t + z),
            z + v * 0.25,
            0xa2b456,
          );
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(
    geo,
    new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
  );
  mesh.receiveShadow = true;
  return mesh;
}
