import * as T from "three";
import { Details } from "./library";
import type { Building } from "./scene";
const V = T.Vector3;
export function dialPlace(d: any): Building {
  const [x, z, angle] = d.dialAxis || [1183.4, 957.5, 0.317];
  return {
    id: "dial",
    n: "福大日晷",
    aliases: "日晷广场 双桥 图书馆日晷",
    c: "公共",
    x,
    z,
    angle,
    area: 0,
    h: 4,
    p: [],
    span: 35,
    feature: "dial",
    src: "校方返校路线介绍 · 校园航拍与实景照片",
  };
}
export function dialSite(b: Building, i: number) {
  const p = new Details(),
    B = p.box.bind(p),
    beam = p.beam.bind(p);
  const marble = "#d4cfc0",
    rail = "#e9e6d9",
    trim = "#847b6e",
    titanium = "#8298a4";
  const surface = (g: T.BufferGeometry, color: string, y: number) => {
    const o = new T.Mesh(g, new T.MeshStandardMaterial({ color }));
    o.position.y = y;
    p.group.add(o);
    return o;
  };
  // Square terrace with diagonal chevrons and clipped hedge beds.
  B(marble, 0, 0.38, 0, 42, 0.43, 42);
  const el = document.createElement("canvas");
  el.width = el.height = 1024;
  const ctx = el.getContext("2d")!;
  ctx.translate(512, 512);
  ctx.fillStyle = "#ded9cd";
  ctx.fillRect(-512, -512, 1024, 1024);
  for (let j = 0; j < 4; j++) {
    ctx.rotate(Math.PI / 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 512, 512);
    ctx.clip();
    for (let k = -18; k <= 18; k++) {
      ctx.strokeStyle = "#b5b2a9";
      ctx.lineWidth = 21;
      ctx.beginPath();
      ctx.moveTo(0, k * 53);
      ctx.lineTo(512, k * 53 + 512);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = "#dad8cf";
    ctx.fillRect(-17, 0, 34, 512);
    ctx.strokeStyle = "#bcb6a8";
    ctx.lineWidth = 2;
    ctx.strokeRect(-16, 0, 32, 512);
  }
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  const paving = surface(new T.PlaneGeometry(41.8, 41.8), "#ffffff", 0.602);
  paving.material.map = tex;
  paving.rotation.x = -Math.PI / 2;
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      for (let j = 0; j < 16; j++) {
        const z = 1.8 + j * 0.51,
          l = Math.max(1.65, Math.sqrt(Math.max(0, 39 - z * z))),
          w = 9.83 - l;
        B(trim, s * (l + w / 2), 0.77, z * t, w, 0.34, 0.535);
        B(
          (j + s * t) % 3 ? "#673633" : "#784449",
          s * (l + w / 2),
          1.11,
          z * t,
          w - 0.24,
          0.46 + Math.sin(j * 28) * 0.045,
          0.53,
        );
      }
    }
  for (let j = 0; j < 3; j++)
    surface(
      new T.CylinderGeometry(5.52 - j * 0.4, 5.55 - j * 0.4, 0.19, 64),
      marble,
      0.69 + j * 0.18,
    );
  // Reflect the bed curvature with individual clipped foliage clusters.
  const bushes = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 0.95 }),
    1800,
  );
  const o = new T.Object3D();
  let no = 0;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (let u = 1.95; u < 9.8; u += 0.42)
        for (let v = 1.95; v < 9.8; v += 0.42) {
          if (u * u + v * v < 42) continue;
          const t = Math.sin(58.37 * u + v * 13.4 + sx * 0.6 - sz * 0.85);
          o.position.set(u * sx, 1.27 + t * 0.036, v * sz);
          o.rotation.set(v, t, u);
          o.scale.set(0.39, 0.25, 0.36);
          o.updateMatrix();
          bushes.setMatrixAt(no, o.matrix);
          bushes.setColorAt(
            no,
            new T.Color(
              t > 0.55 ? "#884f4a" : t < -0.3 ? "#643631" : "#733d3b",
            ),
          );
          no++;
        }
  bushes.count = no;
  p.group.add(bushes);
  // Stone pedestal with a pitched top below the inclined face.
  const base = new T.CylinderGeometry(4.13, 4.23, 1, 96),
    verts = base.attributes.position;
  for (let k = 0; k < verts.count; k++)
    verts.setY(k, verts.getY(k) > 0 ? 1.59 + verts.getZ(k) * 0.218 : 1.1);
  base.computeVertexNormals();
  surface(base, marble, 0);
  // Promenade joins. Walk geometry follows the two paths, leaving the central bed clear.
  B("#d2caba", 65, 0.37, 0, 27.35, 0.25, 33);
  for (let j = 0; j < 12; j++)
    B("#8b9041", 52 + j * 1.47, 0.67, 0, 1.49, 0.38, 9.25);
  for (const s of [-1, 1]) {
    B("#6e873f", 60, 0.85, 4.4 * s, 17.5, 0.47, 0.76);
    for (let j = 0; j < 11; j++)
      B("#b8ad98", 52 + j * 2, 0.506, 10.9 * s, 0.053, 0.015, 9.3);
    B("#d0cabc", -25, 0.38, s * 11.31, 8.1, 0.29, 6.9);
  }
  const plate = new T.Group();
  p.group.add(plate);
  plate.position.y = 1.87;
  plate.rotation.y = -b.angle!;
  plate.rotation.x = 0;
  const tilt = new T.Group();
  plate.add(tilt);
  tilt.rotation.x = -0.215;
  const mat = new T.MeshStandardMaterial({ color: "#d1c9b9", roughness: 0.74 });
  tilt.add(new T.Mesh(new T.CylinderGeometry(4.25, 4.3, 0.61, 96), mat));
  const engraving = new T.MeshStandardMaterial({
    color: "#65503f",
    metalness: 0.45,
  });
  for (const r of [1.25, 3.36, 3.96]) {
    const circle = new T.Mesh(new T.TorusGeometry(r, 0.04, 6, 96), engraving);
    circle.rotation.x = Math.PI / 2;
    circle.position.y = 0.32;
    tilt.add(circle);
  }
  const ticks = new Details();
  for (let k = 0; k < 96; k++) {
    const a = (k * Math.PI) / 48,
      l = k % 4 ? 0.21 : 0.51;
    const pt = (r: number) => new V(r * Math.sin(a), 0.343, r * Math.cos(a));
    ticks.beam("#715941", pt(3.92 - l), pt(3.92), k % 4 ? 0.026 : 0.065);
    if (k % 8 === 0) ticks.beam("#806850", pt(1.28), pt(3.31), 0.043);
  }
  tilt.add(ticks.finish(i));
  const pointer = new T.Mesh(
    new T.CylinderGeometry(0.03, 0.104, 4.5, 20),
    new T.MeshStandardMaterial({ color: "#986638", metalness: 0.62 }),
  );
  const direction = new V(0, 0.44, -0.898).normalize();
  pointer.quaternion.setFromUnitVectors(new V(0, 1, 0), direction);
  pointer.position.copy(direction).multiplyScalar(2.25);
  pointer.position.y += 0.31;
  plate.add(pointer);
  for (const s of [-1, 1]) {
    // north and south parapets, interrupted at the two bridge landings.
    for (let j = -20; j <= 20; j += 2)
      B(rail, j, 1.24, 20.8 * s, 0.25, 1.39, 0.25);
    for (const h of [0.8, 1.21, 1.77])
      B(marble, 0, h, 20.8 * s, 41.8, 0.16, 0.23);
    for (const [a, b] of [
      [-21, -14.7],
      [-7.8, 7.8],
      [14.7, 21],
    ]) {
      for (const h of [0.8, 1.21, 1.77])
        B(rail, s * 20.8, h, (a + b) / 2, 0.2, 0.16, b - a);
      for (let j = 0; j <= Math.ceil((b - a) / 2); j++)
        B(
          rail,
          s * 20.8,
          1.25,
          a + ((b - a) * j) / Math.ceil((b - a) / 2),
          0.24,
          1.37,
          0.24,
        );
    }
  }
  // The pair shares surveyed endpoints. Tube bows flare outside the stepped deck.
  for (const sign of [-1, 1]) {
    const z = sign * 11.3,
      height = sign === 1 ? 2.85 : 1.56;
    const point = (t: number, o: number, h: number) =>
      new V(20.9 + t * 30.55, 0.6 + height * 4 * t * (1 - t) + h, z + o);
    for (let k = 0; k < 64; k++) {
      const t = k / 64,
        u = (k + 1) / 64;
      B(
        marble,
        point((t + u) / 2, 0, 0).x,
        point((t + u) / 2, 0, 0).y - 0.17,
        z,
        0.493,
        0.36,
        6.12,
      );
      for (const side of [-1, 1]) {
        for (const h of [-0.16, 1.04])
          beam(
            titanium,
            point(t, side * 2.94, h),
            point(u, side * 2.94, h),
            h > 0 ? 0.13 : 0.31,
          );
        for (let j = 0; j < 2; j++)
          beam(
            titanium,
            point(t + j / 128, side * 2.94, 0),
            point(t + j / 128, side * 2.94, 1.05),
            0.049,
          );
        if (k % 4 === 0)
          beam(
            titanium,
            point(t, side * 2.98, -0.31),
            point(
              t,
              side * (3 + 1.45 * Math.sin(Math.PI * t)),
              0.48 - 0.98 * Math.cos(Math.PI * 2 * t),
            ),
            0.14,
          );
      }
    }
    for (const side of [-1, 1]) {
      const curve = new T.CatmullRomCurve3(
        Array.from({ length: 33 }, (_, k) =>
          point(
            k / 32,
            side * (3 + 1.45 * Math.sin((Math.PI * k) / 32)),
            0.48 - 0.98 * Math.cos((Math.PI * k) / 16),
          ),
        ),
      );
      surface(new T.TubeGeometry(curve, 64, 0.195, 10, false), titanium, 0);
    }
    B(marble, 56, 0.42, z, 9.5, 0.36, 6.4);
  }
  const g = p.finish(i);
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.angle!;
  return g;
}
