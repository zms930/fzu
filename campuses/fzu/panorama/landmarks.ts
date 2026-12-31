import {media} from "./media"
import * as T from "three";
import type { Building } from "./scene";
const V = T.Vector3;
const cream = 0xede0c6,
  stone = 0xb4a392,
  steel = 0x415256,
  bronze = 0x805439,
  tile = 0x365971,
  wood = 0x8e482a,
  glass = 0x406170,
  gold = 0xe7b155;
const unit = new T.BoxGeometry(),
  foliage = new T.IcosahedronGeometry(1, 0);
const pole = new T.CylinderGeometry(1, 1, 1, 9);
class Parts {
  group = new T.Group();
  rows = new Map<T.BufferGeometry, [T.Matrix4, number][]>();
  put(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    q = new T.Quaternion(),
  ) {
    if (!this.rows.has(g)) this.rows.set(g, []);
    this.rows
      .get(g)!
      .push([new T.Matrix4().compose(new V(x, y, z), q, new V(w, h, d)), c]);
  }
  box(
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    a = 0,
  ) {
    this.put(
      unit,
      c,
      x,
      y,
      z,
      w,
      h,
      d,
      new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), a),
    );
  }
  post(c: number, x: number, y: number, z: number, r: number, h: number) {
    this.put(pole, c, x, y, z, r, h, r);
  }
  beam(c: number, a: T.Vector3, b: T.Vector3, w: number, h = w) {
    const v = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5);
    this.put(
      unit,
      c,
      mid.x,
      mid.y,
      mid.z,
      v.length() + 0.02,
      h,
      w,
      new T.Quaternion().setFromUnitVectors(new V(1, 0, 0), v.normalize()),
    );
  }
  finish() {
    for (const [geo, rows] of this.rows) {
      const mesh = new T.InstancedMesh(
        geo,
        new T.MeshStandardMaterial({ roughness: 0.78 }),
        rows.length,
      );
      rows.forEach(([m, c], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, new T.Color(c));
      });
      this.group.add(mesh);
    }
    this.group.traverse((o) => {
      o.castShadow = o.receiveShadow = true;
    });
    return this.group;
  }
}

function stoneSign(p: Parts, invalidate: () => void) {
  // Project only the stone silhouette from 东门校名石_01 onto its front face.
  const outline = [
    [22, 389],
    [13, 340],
    [24, 308],
    [7, 162],
    [19, 136],
    [52, 138],
    [166, 161],
    [289, 158],
    [377, 167],
    [472, 156],
    [575, 151],
    [607, 184],
    [650, 234],
    [673, 320],
    [657, 392],
  ];
  const pts = outline.map(
    ([x, y]) => new T.Vector2((x - 339) * 0.019, (400 - y) * 0.019),
  );
  const body = new T.ExtrudeGeometry(new T.Shape(pts), {
    depth: 2.45,
    bevelThickness: 0.18,
    bevelSize: 0.16,
    bevelSegments: 2,
  });
  const rock = new T.Mesh(
    body,
    new T.MeshStandardMaterial({ color: 0x554a40, roughness: 0.96 }),
  );
  rock.position.set(0, 0.83, -1.3);
  p.group.add(rock);
  const face = new T.ShapeGeometry(new T.Shape(pts));
  const pos = face.attributes.position;
  for (let i = 0; i < pos.count; i++)
    face.attributes.uv.setXY(
      i,
      (pos.getX(i) / 0.019 + 339) / 700,
      1 - (400 - pos.getY(i) / 0.019) / 554,
    );
  const plate=document.createElement("canvas");
  plate.width=1024; plate.height=420;
  const pen=plate.getContext("2d")!;
  pen.fillStyle="#413e39"; pen.fillRect(0,0,1024,420);
  pen.font="bold 180px serif"; pen.fillStyle="#efd288"; pen.textAlign="center";
  pen.fillText("福州大学",512,290);
  const map = new T.CanvasTexture(plate);
  if (media) {
    const stone = new Image();
    stone.crossOrigin = "anonymous";
    stone.onload = () => {
      pen.drawImage(stone,0,0,plate.width,plate.height);
      map.needsUpdate = true;
      invalidate();
    };
    stone.src = media+"/gate-stone.jpg";
  }
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const front = new T.Mesh(
    face,
    new T.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: 0x777777,
      roughness: 0.97,
    }),
  );
  front.position.set(0, 0.83, 1.36);
  p.group.add(front);
  p.box(0x393738, 0, 1.88, -3.25, 31, 3, 0.9);
  for (let i = -15; i <= 15; i++)
    p.box(0x59544f, i, 1.88, -2.78, 0.035, 2.96, 0.07);
  p.box(stone, 0, 0.53, 1, 32, 0.31, 13);
  p.box(0xbcbab2, 0, 0.18, 18.76, 32, 0.17, 22.5);
  for (let i = -8; i <= 8; i++)
    p.box(0x979995, i * 1.95, 0.278, 18.76, 0.045, 0.04, 22.45);
  for (let i = 0; i < 18; i++)
    p.box(0x92958e, 0, 0.28, 8 + i * 1.26, 32, 0.043, 0.043);
  for (const s of [-1, 1]) {
    p.box(0x587338, s * 14.8, 0.59, 21, 2.2, 0.61, 14);
    for (let i = 0; i < 24; i++)
      p.put(
        foliage,
        i % 3 ? 0x819b43 : 0x546e36,
        s * (14.7 + 0.45 * (i % 2)),
        1.1,
        14.7 + Math.floor(i / 2) * 1.15,
        0.88,
        0.79,
        0.89,
      );
  }
  p.box(0x668b2e, 0, 0.76, 1, 31.5, 0.32, 12.6);
  for (let i = 0; i < 190; i++) {
    const x = ((i % 63) - 31) * 0.49,
      z = 5.1 + Math.floor(i / 63) * 0.67;
    p.put(
      foliage,
      i % 3 ? 0x93aa39 : 0x749231,
      x,
      1.01,
      z,
      0.63,
      0.48 + 0.09 * Math.sin(i),
      0.65,
    );
  }
  for (const x of [-10, -8.5, 8.7, 11])
    p.put(foliage, 0x655546, x, 1, 2, 1.7, 0.82, 1.14);
  for (let i = -3; i <= 3; i++) {
    p.post(steel, i * 2.1, 1.21, 3.65, 0.21, 0.52);
    p.post(0xffdf93, i * 2.1, 1.5, 3.65, 0.17, 0.08);
  }
  for (let i = -9; i <= 9; i++) {
    p.post(steel, i * 1.65, 0.92, 10, 0.14, 0.86);
    p.post(cream, i * 1.65, 1.24, 10, 0.15, 0.065);
  }
}
// Gate-local +Z faces the residential entrance. The roof in the 33 s frame
// belongs to gate-330, 60 m beyond this open apron.
function westPlaza(p: Parts) {
  const edge = 0xb9b9ac,
    kerb = 0xcac7bc,
    grey = 0x657276;
  const corners = [
    [-14, -3],
    [14, -3],
    [18, 8],
    [24, 15],
    [24, 43],
    [16, 49],
    [14, 56],
    [-15, 56],
    [-18, 48],
    [-25, 43],
    [-25, 15],
    [-18, 8],
  ];
  const outline = new T.Shape(corners.map(([x, z]) => new T.Vector2(x, -z)));
  const ground = new T.ShapeGeometry(outline);
  ground.rotateX(-Math.PI / 2);
  const pos = ground.getAttribute("position"),
    uv = ground.getAttribute("uv");
  for (let i = 0; i < pos.count; i++)
    uv.setXY(i, pos.getX(i) / 8, pos.getZ(i) / 8);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#919c9d";
  ctx.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 8; k++)
    for (let j = -1; j < 8; j++) {
      const v = Math.round(190 + 4 * Math.sin(k * 143 + j * 54));
      ctx.fillStyle = "rgb(" + [v - 6, v, v + 1].join(",") + ")";
      ctx.fillRect(64 * j + 32 * (k % 2) + 0.5, k * 64 + 0.5, 63, 63);
    }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const paving = new T.Mesh(
    ground,
    new T.MeshStandardMaterial({ map, roughness: 0.86 }),
  );
  paving.position.y = 0.466;
  p.group.add(paving);
  // Expansion joints and contrasting stone threshold bands.
  for (const z of [3, 6, 49, 52]) p.box(0x979f9d, 0, 0.481, z, 29, 0.017, 0.21);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const x = s * (5.1 + k * 1.42);
      p.post(grey, x, 0.91, 0.25, 0.092, 0.88);
      p.post(cream, x, 1.23, 0.25, 0.095, 0.095);
      p.post(steel, x, 0.51, 0.25, 0.145, 0.12);
    }
    for (const z of [10, 47]) {
      const x = 17.4 * s - 0.45;
      p.post(stone, x, 0.92, z, 0.24, 0.96);
      p.post(grey, x, 4.71, z, 0.089, 8.5);
      p.beam(grey, new V(x, 8.65, z), new V(x - s * 1.43, 9.27, z), 0.096);
      p.box(steel, x - s * 1.6, 9.28, z, 0.83, 0.14, 0.38);
      p.box(0xfff4cc, x - s * 1.6, 9.19, z, 0.72, 0.055, 0.3);
    }
    // Four clipped verge beds separated by the public road.
    for (const z of [11, 49]) {
      const x = s * 20.8 - 0.52;
      p.box(kerb, x, 0.43, z, 6.6, 0.28, 7.1);
      p.box(0x637d3b, x, 0.59, z, 6.26, 0.14, 6.78);
      for (let j = 0; j < 6; j++)
        for (let k = 0; k < 3; k++) {
          const t = 1.55 + j * 0.37;
          p.put(
            foliage,
            [0x70963e, 0x518246, 0x98ad48][k],
            x + Math.sin(t + k * 0.4) * 2.2 * s,
            0.89 + 0.12 * k,
            z + (z < 30 ? 1 : -1) * Math.cos(t) * 2.3,
            1.13,
            0.55,
            1.16,
          );
        }
    }
  }
  // Follow the tapered medians in the GIS road surface, leaving pedestrian breaks.
  for (const side of [-1, 1]) {
    const count = side < 0 ? 12 : 7;
    for (let k = 0; k < count; k++) {
      const z = side < 0 ? -14.8 - k * 11.25 : 87 + k * 8.75;
      const x = side < 0 ? -0.73 + 0.0176 * z : -0.56 - 0.0046 * z;
      const w = side < 0 ? 2.73 - 0.009 * z : 3.32;
      const l = side < 0 ? 10.85 : 7.6;
      const yaw = side < 0 ? 0.0176 : -0.0046;
      p.box(edge, x, 0.35, z, w, 0.41, l, yaw);
      p.box(0x67863e, x, 0.59, z, w - 0.26, 0.16, l - 0.22, yaw);
      for (let j = 0; j < 8; j++) {
        const u = ((j - 3.5) * (l - 0.9)) / 8;
        const offset = Math.sin(j * 0.45 + k) * w * 0.18;
        p.put(
          foliage,
          k % 3 === 0 ? 0x883d4d : 0x769536,
          x + offset,
          0.84,
          u + z,
          w * 0.31,
          0.46,
          0.98,
        );
        for (const f of [-1, 1])
          p.put(
            foliage,
            f === 1 ? 0x4d793b : 0x8fa949,
            x + f * (w * 0.39 - 0.18),
            0.83,
            z + u,
            0.44,
            0.33,
            0.82,
          );
        if (side < 0 && j % 2 === 0)
          for (let h = -1; h <= 1; h++)
            p.put(
              foliage,
              k % 2 ? 0xe3bb52 : 0xce6176,
              x + offset + h * 0.24,
              1.22,
              z + u + 0.19 * h,
              0.21,
              0.15,
              0.27,
            );
      }
    }
  }
  // North verge; exact planting beds are estimated.
  for (let k = 0; k < 22; k++) {
    const q = k / 21,
      a = new V(-16 - 9 * q, 0, -6 - 32 * q),
      b = new V(-16 - 9 * (q + 0.05), 0, -6 - 32 * (q + 0.05));
    p.beam(kerb, a.clone().setY(0.25), b.clone().setY(0.25), 2.36, 0.41);
    p.beam(0x64803d, a.clone().setY(0.49), b.clone().setY(0.49), 2.22, 0.18);
    for (const s of [-1, 1])
      p.put(
        foliage,
        k % 4 === 0 ? 0xe19ca2 : 0x718f49,
        a.x + s * 0.42,
        0.81,
        a.z,
        0.67,
        0.51,
        0.95,
      );
  }
}

function gate(p: Parts, b: Building, invalidate: () => void, race=false) {
  if (b.id === "gate-3") return westPlaza(p);
  const east = b.id === "gate-35",
    wide = b.span || 0;
  if (east) stoneSign(p, invalidate);
  if (east) {
    // Paved centre of the forecourt and evergreen hedges on either side.
    p.box(0xc9c6bc, 0, 0.49, -13, 32, 0.16, 18);
    for (let i = -7; i <= 7; i++)
      p.box(0xa8a59c, i * 2, 0.586, -13, 0.042, 0.045, 18);
    for (let i = 0; i < 12; i++)
      p.box(0xaaa8a0, 0, 0.584, -5 - i * 1.5, 32, 0.046, 0.04);
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const x = s * 14.9,
          z = -6 - k * 4;
        p.post(bronze, x, 3.1, z, 0.17, 5.4);
        for (let j = 0; j < 6; j++)
          p.put(
            foliage,
            j % 2 ? 0x517345 : 0x698c42,
            x + Math.sin(j * 2.4),
            5.3 + j * 0.41,
            z + Math.cos(j * 2.4),
            1.93,
            1.67,
            1.8,
          );
      }
  }
  const lanes = wide ? [-wide / 2, wide / 2] : [0];
  const roofW = wide ? wide + 15 : 18;
  if (b.id === "gate-330") {
    // 33 s: broad dark canopy, white rolled edge returning to the ground.
    p.box(0x384451, 0, 5.15, 0, 25, 0.56, 8.7);
    for (let k = -11; k <= 11; k++)
      p.box(0x53606a, k, 5.45, 0, 0.052, 0.048, 8.56);
    for (const sign of [-1, 1]) {
      p.box(0xf9f8f2, 0, 5.28, sign * 4.34, 25, 0.65, 0.28);
      p.box(0x465260, sign * 12.45, 2.48, 0, 0.48, 4.3, 7.7);
      const corner = (i: number) =>
        new V(
          sign * (12.48 + 1.28 * Math.sin((i * Math.PI) / 24)),
          4 + 1.28 * Math.cos((i * Math.PI) / 24),
          0,
        );
      for (let k = 0; k < 12; k++)
        p.beam(0xf6f6ef, corner(k), corner(k + 1), 8.95, 0.62);
      p.box(0xf6f6ef, sign * 13.76, 2.16, 0, 0.62, 3.7, 8.95);
      for (let j = 0; j < 4; j++)
        p.box(steel, sign * (10.7 + 0.44 * j), 2.6, 3.76, 0.12, 4.71, 0.24);
      for (let k = -2; k <= 2; k++)
        p.box(0xfffee5, k * 4.72, 4.81, sign * 3.38, 1.37, 0.065, 0.26);
    }
  } else if (!east) {
    const shade =
      b.id === "gate-306" || b.id === "gate-330" || b.id === "gate-north";
    p.box(steel, 0, 5.26, 0, roofW, 0.36, shade ? 6.7 : 4.4);
    p.box(
      shade ? 0x8799a3 : 0xb9b9ad,
      0,
      5.53,
      0,
      roofW + 0.26,
      0.2,
      shade ? 7 : 4.7,
    );
    p.box(cream, 0, 5.18, shade ? 3.34 : 2.2, roofW, 0.44, 0.15);
    for (let i = 0; i < roofW; i += 1.35)
      p.box(
        0xdcdedb,
        -roofW / 2 + 0.4 + i,
        5.66,
        0,
        0.075,
        0.08,
        shade ? 6.9 : 4.65,
      );
    for (const s of [-1, 1]) {
      const x = s * (roofW / 2 - 1);
      p.box(stone, x, 2.8, 0, 0.83, 4.8, 3.6);
      p.box(cream, x, 2.8, 1.84, 0.89, 4.8, 0.12);
      p.box(steel, x, 1, 0, 1.15, 1.1, 4);
      for (let j = 0; j < 7; j++)
        p.box(0x938575, x, 1.55 + j * 0.49, 1.93, 0.88, 0.04, 0.085);
      for (let j = 0; j < 14; j++) {
        const q = s * (roofW / 2 + 0.65 + (j % 2) * 0.65),
          z = -4.5 + Math.floor(j / 2) * 1.34;
        p.put(
          foliage,
          j % 3 ? 0x628539 : 0x8ea348,
          q,
          0.81,
          z,
          0.74,
          0.68,
          0.91,
        );
      }
      p.box(0xb3aea0, s * (roofW / 2 + 1), 0.4, 0, 2.07, 0.49, 10.6);
    }
  }
  const huts = east ? [-29, 29] : [wide ? 0 : -5.5];
  for (const x of huts) {
    const w = east ? 5 : 3.4;
    p.box(stone, x, 1.04, 0, w, 1.24, 4.8);
    p.box(glass, x, 2.49, 0, w, 1.7, 4.8);
    for (const s of [-1, 1]) {
      for (let i = -2; i <= 2; i++)
        p.box(steel, x + (i * w) / 4, 2.53, s * 2.42, 0.085, 1.88, 0.14);
      for (let i = -2; i <= 2; i++)
        p.box(steel, x + (s * w) / 2, 2.53, i * 1.18, 0.16, 1.88, 0.085);
      p.box(cream, x, 1.66, s * 2.46, w + 0.24, 0.16, 0.22);
    }
    p.box(steel, x, 3.53, 0, w + 0.76, 0.48, 5.64);
    p.box(0xa8a9a2, x, 3.83, 0, w + 0.98, 0.18, 5.86);
    p.box(0xffe8af, x, 3.25, 2.64, w - 0.4, 0.08, 0.21);
    p.box(steel, x, 0.73, 0, w + 0.28, 0.56, 5);
    for (let k = 0; k < 6; k++)
      p.box(0xc7c8bb, x, 3.947, k * 0.84 - 2.1, w + 0.93, 0.07, 0.068);
    p.box(0x7f9295, x, 2.82, 2.49, w - 0.16, 0.06, 0.075);
  }
  for (const x of lanes) {
    for (const s of [-1, 1]) {
      p.box(cream, x + s * 4.5, 0.56, 0, 0.44, 0.22, 11);
      for (let k = 0; k < 6; k++)
        p.box(0xf1e7bd, x + s * 3.7, 0.47, k * 2 - 5, 0.11, 0.04, 1.13);
      p.post(steel, x + s * 4.4, 1.05, 3, 0.12, 1.1);
      p.post(gold, x + s * 4.4, 1.51, 3, 0.14, 0.15);
    }
    for (let k = -3; k <= 3; k++)
      p.box(0xe9e6d8, x + k, 0.47, 6, 0.45, 0.04, 2.25);
    for (let k = 0; k < 3; k++) {
      const u = x + (wide ? Math.sign(x) : 1) * (1.8 + k * 0.93);
      p.box(steel, u, 1.07, -0.3, 0.33, 1.26, 1.68);
      p.box(0xb7ccce, u, 1.72, -0.3, 0.37, 0.08, 1.74);
    }
    if (race && x < 0) continue;
    p.box(0xe0b456, x, 0.98, 1.1, 0.44, 1.1, 0.47);
    p.box(cream, x, 2.97, 1.1, 0.12, 3.07, 0.15);
    for (let k = 0; k < 5; k++)
      p.box(0xc6503e, x, 1.73 + k * 0.58, 1.1, 0.14, 0.23, 0.18);
  }
}
// Swept tiled hip roofs, with upturned corners and individual ribs.
function roof(
  p: Parts,
  x: number,
  z: number,
  y: number,
  r: number,
  top: number,
  rise: number,
) {
  const verts: number[] = [];
  for (let side = 0; side < 4; side++) {
    const at = (a: number, t: number) => {
      const w = r + (top - r) * t;
      const q = new V(
        a * w,
        y + rise * (0.55 * t + 0.45 * t * t) + 0.052 * r * a ** 8 * (1 - t),
        w,
      );
      return q
        .applyAxisAngle(new V(0, 1, 0), (side * Math.PI) / 2)
        .add(new V(x, 0, z));
    };
    const count = y === 6 ? 40 : Math.ceil(r * 6);
    for (let i = 0; i < count; i++) {
      const a = (i * 2) / count - 1,
        b = ((i + 1) * 2) / count - 1;
      for (let k = 0; k < 5; k++) {
        const u = at(a, k / 5),
          v = at(b, k / 5),
          w = at(b, (k + 1) / 5),
          q = at(a, (k + 1) / 5);
        for (const t of [u, v, w, u, w, q]) verts.push(...t.toArray());
        p.beam(i === 0 ? 0x77838a : 0x607d92, u, q, i === 0 ? 0.18 : 0.063);
      }
      const l = at(a, 0),
        right = at(b, 0);
      p.beam(cream, l, right, 0.22, 0.41);
      p.beam(
        0x536c7e,
        l.clone().setY(l.y + 0.22),
        right.clone().setY(right.y + 0.22),
        0.26,
        0.085,
      );
      if (i === 0 || (y === 6 && (i === 9 || i === 31)))
        p.post(0x647780, l.x, l.y + 0.31, l.z, 0.079, 0.26);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  p.group.add(
    new T.Mesh(
      g,
      new T.MeshStandardMaterial({ color: tile, side: T.DoubleSide }),
    ),
  );
  p.box(tile, x, y + rise, z, 2 * top, 0.16, 2 * top);
}
// 0653 top view: four short hipped projections, separate from the four main hips.
function porchRoof(p: Parts, theta: number) {
  const verts: number[] = [];
  const point = (x: number, y: number, z: number) =>
    new V(x, y, z).applyAxisAngle(new V(0, 1, 0), theta);
  const at = (a: number, t: number) =>
    point(
      a * (4.17 - 1.85 * t),
      5.86 + 1.43 * (0.43 * t + 0.57 * t * t) + 0.56 * Math.pow(a, 8) * (1 - t),
      9.64 - 3.15 * t,
    );
  const quad = (a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) => {
    for (const v of [a, b, c, a, c, d]) verts.push(...v.toArray());
  };
  for (let j = 0; j < 32; j++) {
    const a = j / 16 - 1,
      b = (j + 1) / 16 - 1;
    for (let m = 0; m < 5; m++) {
      const u = m / 5,
        v = (m + 1) / 5;
      quad(at(a, u), at(b, u), at(b, v), at(a, v));
      p.beam(0x506e80, at(a, u), at(a, v), 0.054);
    }
    const u = at(a, 0),
      v = at(b, 0);
    p.beam(cream, u, v, 0.24, 0.39);
    p.beam(
      tile,
      u.clone().add(new V(0, 0.22, 0)),
      v.clone().add(new V(0, 0.22, 0)),
      0.29,
      0.1,
    );
  }
  for (const s of [-1, 1]) {
    for (let m = 0; m < 5; m++) {
      const u = m / 5,
        v = (m + 1) / 5;
      const inner = (t: number) =>
        point(s * (4.17 - 1.85 * t), 6.02 + 1.27 * t, 5.53);
      quad(at(s, u), at(s, v), inner(v), inner(u));
      p.beam(0x82959c, at(s, u), at(s, v), 0.17);
    }
    p.beam(cream, at(s, 0), point(s * 4.17, 6.02, 5.53), 0.23, 0.35);
    const edge = at(s, 0);
    p.post(steel, edge.x, edge.y + 0.29, edge.z, 0.081, 0.32);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  p.group.add(
    new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color: tile, side: T.DoubleSide }),
    ),
  );
}
// Axis of the front stairs is local -Z. Existing placement and gallery anchors stay fixed.
function lotusTerrace(p: Parts) {
  const ash = 0xd6cdbb,
    cap = 0xede7d7;
  const b = p.box.bind(p);
  b(stone, 0, 0.61, -17.75, 12, 0.39, 11.5);
  b(ash, 0, 0.835, -17.75, 12.08, 0.09, 11.58);
  for (let i = -5; i <= 5; i++)
    b(0xb3aea2, i, 0.886, -17.75, 0.018, 0.012, 11.46);
  for (let i = -5; i <= 5; i++)
    b(0xb3aea2, 0, 0.886, -17.75 + i, 11.95, 0.012, 0.018);
  for (const x of [-5.68, 0, 5.68])
    for (const z of [-12.32, -17.75, -23.17])
      b(stone, x, 0.21, z, 0.39, 0.63, 0.39);
  function rail(x: number, z: number, u: number, v: number, n: number) {
    const pt = (t: number, y: number) =>
      new V(x + t * (u - x), y, z + t * (v - z));
    for (let j = 0; j <= n; j++) {
      const q = pt(j / n, 1.43);
      b(ash, q.x, 1.41, q.z, 0.19, 1.14, 0.19);
      b(cap, q.x, 2.01, q.z, 0.25, 0.1, 0.25);
      if (j === n) break;
      for (const h of [1.01, 1.78])
        p.beam(cap, pt(j / n, h), pt((j + 1) / n, h), 0.14, 0.13);
      p.beam(ash, pt(j / n, 1.26), pt((j + 1) / n, 1.26), 0.106, 0.33);
      for (const t of [0.22, 0.78]) {
        const a = pt((j + t) / n, 1.55);
        b(ash, a.x, 1.55, a.z, 0.123, 0.35, 0.123);
      }
    }
  }
  rail(-5.88, -23.36, 5.88, -23.36, 6);
  for (const s of [-1, 1]) {
    rail(s * 5.88, -23.36, s * 5.88, -12.14, 6);
    rail(s * 5.88, -12.14, s * 1.45, -12.14, 2);
    p.beam(
      cap,
      new V(s * 1.45, 2.45, -8.33),
      new V(s * 1.45, 1.83, -12.22),
      0.16,
      0.15,
    );
    for (let k = 0; k <= 4; k++)
      b(ash, s * 1.45, 1.9 - k * 0.15, -8.45 - k * 0.91, 0.145, 1.1, 0.145);
  }
  for (let k = 0; k < 5; k++)
    b(ash, 0, 1.37 - 0.15 * k, -8.83 - k * 0.706, 3.08, 0.235, 0.75);
}

function pavilion(p: Parts, place: Building) {
  const ivory = 0xe2d8c6,
    teak = 0xa25a32,
    dark = 0x573326,
    honey = 0xbc7943;
  lotusTerrace(p);
  const lit = new T.InstancedMesh(
    unit,
    new T.MeshStandardMaterial({ color: 0x59463a, roughness: 0.31 }),
    32,
  );
  lit.material.name = "officeLit";
  let li = 0;
  p.group.add(lit);
  // Raised stone deck, open below the slab.
  p.box(stone, 0, 1.23, 0, 17, 0.38, 17);
  p.box(ivory, 0, 1.44, 0, 17.12, 0.1, 17.12);
  for (let i = -2; i <= 2; i++)
    for (let k = -2; k <= 2; k++)
      p.box(stone, i * 3.97, 0.48, k * 3.97, 0.48, 1.2, 0.48);
  for (const [y, r, top, h] of [
    [6, 7.54, 5.15, 1.64],
    [10.82, 7.05, 3.52, 1.27],
    [13.34, 4.21, 2.12, 0.72],
    [14.33, 2.79, 0.09, 1.13],
  ])
    roof(p, 0, 0, y, r, top, h);
  p.post(steel, 0, 15.66, 0, 0.084, 0.54);
  p.post(bronze, 0, 15.63, 0, 0.143, 0.12);
  p.box(wood, 0, 14.12, 0, 4.24, 0.5, 4.24);
  p.box(dark, 0, 12.63, 0, 6.94, 1.48, 6.94);
  p.box(ivory, 0, 13.16, 0, 7.25, 0.36, 7.25);
  p.box(wood, 0, 8.84, 0, 10.3, 4.02, 10.3);
  p.box(teak, 0, 3.79, 0, 10.1, 4.58, 10.1);
  for (let j = 0; j < 4; j++) {
    const angle = (j * Math.PI) / 2;
    porchRoof(p, angle);
    const pt = (x: number, y: number, z: number) =>
      new V(x, y, z).applyAxisAngle(new V(0, 1, 0), angle);
    const box = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: number,
    ) => {
      const q = pt(x, y, z);
      p.box(c, q.x, y, q.z, w, h, d, angle);
    };
    // Open central bay toward the gallery. Stone parapet with recessed panels.
    for (let k = -4; k < 4; k++) {
      const x = k * 2.05;
      if (k === 0) continue;
      box(x, 2.08, 8.2, 0.23, 1.22, 0.24, ivory);
      box(x, 2.72, 8.2, 0.26, 0.1, 0.26, cream);
      if (k === 0 || k === -1) continue;
      box(x + 1.025, 1.96, 8.2, 1.9, 0.46, 0.145, ivory);
      box(x + 1.025, 2.4, 8.2, 1.92, 0.12, 0.2, cream);
      for (const dx of [0.6, 1.45])
        box(x + dx, 2.26, 8.2, 0.14, 0.23, 0.15, ivory);
    }
    for (const [r, b, h] of [
      [7.14, 1.49, 4.45],
      [5.24, 7.45, 3.29],
      [3.56, 12, 1.25],
    ]) {
      for (let k = -2; k < 2; k++) {
        if (r < 4 && k !== -2) continue;
        if (r > 7 && k === 0) continue;
        const q = pt((k * r) / 2, b, r);
        p.post(ivory, q.x, b + h / 2, q.z, r < 4 ? 0.19 : 0.17, h);
        p.post(stone, q.x, b + 0.14, q.z, 0.23, 0.28);
        box((k * r) / 2, b + h - 0.18, r, 0.62, 0.28, 0.55, dark);
        box((k * r) / 2, b + h - 0.05, r, 0.96, 0.16, 0.68, teak);
      }
      box(0, b + h, r, 2 * r + 0.34, 0.27, 0.42, ivory);
    }
    // Window heads and projecting bracket blocks visible in 0680.
    box(0, 5.5, 7.14, 7.05, 0.54, 0.22, dark);
    for (let n = -8; n <= 8; n++) {
      box(n * 0.397, 5.5, 7.29, 0.055, 0.43, 0.09, honey);
      box(
        n * 0.397,
        5.5 + (n % 2 ? 0.09 : -0.09),
        7.29,
        0.37,
        0.04,
        0.093,
        honey,
      );
    }
    for (const side of [-1, 1]) {
      box(side * 3.57, 5.78, 7.48, 0.51, 0.21, 1.17, ivory);
      box(side * 3.57, 5.9, 7.66, 0.72, 0.15, 1.38, teak);
    }
    // Lattice band below the upper double eaves.
    for (let k = -13; k <= 13; k++)
      for (const sign of [-1, 1])
        p.beam(
          0xb39a75,
          pt(k * 0.245 - 0.23 * sign, 12.09, 3.49),
          pt(k * 0.245 + 0.23 * sign, 12.98, 3.49),
          0.038,
        );
    for (const [r, base, h] of [
      [5.08, 1.5, 4.24],
      [5.17, 7.52, 3.12],
    ]) {
      for (let k = -2; k < 2; k++) {
        const x = ((k + 0.5) * r) / 2;
        lit.setMatrixAt(
          li++,
          new T.Matrix4().compose(
            pt(x, base + h * 0.59, r),
            new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), angle),
            new V(r / 2 - 0.12, h * 0.64, 0.105),
          ),
        );
        for (let n = -3; n <= 3; n++)
          box(
            x + n * 0.3,
            base + h * 0.17,
            r + 0.109,
            0.019,
            h * 0.23,
            0.03,
            teak,
          );
        for (const t of [0.36, 0.83])
          for (let n = -2; n <= 2; n++) {
            box(
              x + n * 0.41,
              base + h * t,
              r + 0.16,
              0.31,
              0.033,
              0.054,
              ivory,
            );
            box(
              x + n * 0.41 + 0.14,
              base + h * t + 0.075,
              r + 0.16,
              0.035,
              0.18,
              0.054,
              honey,
            );
          }
        box(x, base + h * 0.17, r + 0.055, r / 2 - 0.22, h * 0.24, 0.09, honey);
        for (let m = -3; m <= 3; m++)
          box(
            x + (m * r) / 16,
            base + h * 0.59,
            r + 0.09,
            m % 2 ? 0.052 : 0.095,
            h * 0.66,
            0.085,
            m % 2 ? honey : teak,
          );
        for (const t of [0.27, 0.35, 0.81, 0.9])
          box(x, base + h * t, r + 0.14, r / 2, 0.08, 0.095, honey);
        box((k * r) / 2, base + h * 0.5, r + 0.13, 0.145, h, 0.18, teak);
      }
    }
    // Freestanding moon gate with diagonal timberwork clipped to the opening.
    if (j === 0 || j === 2 || j === 3) {
      const radius = 1.83,
        cy = 3.24;
      for (let k = 0; k < 48; k++) {
        const rim = (a: number) =>
          pt(radius * Math.sin(a), cy + radius * Math.cos(a), 7.14);
        p.beam(
          dark,
          rim((k * Math.PI) / 24),
          rim(((k + 1) * Math.PI) / 24),
          0.18,
        );
      }
      for (const sign of [-1, 1])
        for (let k = -16; k <= 16; k++) {
          const c = k * 0.31;
          const lo = sign * (3.52 - cy) - 2,
            hi = sign * (3.52 - cy) + 2;
          const line = (a: number, b: number) => {
            a = Math.max(a, -3.42, lo - sign * c);
            b = Math.min(b, 3.42, hi - sign * c);
            if (b > a)
              p.beam(
                dark,
                pt(a, cy + c + sign * a, 7.14),
                pt(b, cy + c + sign * b, 7.14),
                0.055,
              );
          };
          const mid = (-sign * c) / 2,
            half = Math.sqrt(Math.max(0, 2 * radius ** 2 - c * c)) / 2;
          line(-3.42, mid - half);
          line(mid + half, 3.42);
        }
    }
  }
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 132;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#643720";
    ctx.fillRect(0, 0, 384, 132);
    ctx.fillStyle = "#dbb584";
    ctx.fillRect(8, 8, 368, 116);
    ctx.fillStyle = "#39271b";
    ctx.font = "bold 94px KaiTi, serif";
    ctx.textAlign = "center";
    ctx.fillText("福友阁", 192, 99);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const plaque = new T.Mesh(
      new T.PlaneGeometry(2.42, 0.83),
      new T.MeshStandardMaterial({ map }),
    );
    plaque.rotation.y = Math.PI;
    plaque.position.set(0, 9.82, -5.67);
    p.box(wood, 0, 9.82, -5.53, 2.54, 0.94, 0.25);
    p.group.add(plaque);
  }
  // 0649 overhead, 0667 shore view. All coordinates in the tower's local frame.
  const ridge = 0x285679,
    trim = 0x5d3625;
  function walk(
    x: number,
    z: number,
    u: number,
    v: number,
    start: number,
    end: number,
  ) {
    const a = new V(x, 0, z),
      delta = new V(u - x, 0, v - z),
      len = delta.length() - start - end;
    const dir = delta.normalize(),
      side = new V(dir.z, 0, -dir.x);
    const at = (t: number, y: number, d = 0) =>
      a
        .clone()
        .addScaledVector(dir, start + t)
        .addScaledVector(side, d)
        .setY(y);
    const run = (color: number, y: number, d: number, w: number, h: number) =>
      p.beam(color, at(0, y, d), at(len, y, d), w, h);
    run(stone, 1.22, 0, 4.45, 0.53);
    run(ridge, 5.91, 0, 0.24, 0.22);
    const n = Math.ceil(len / 3.4);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 12; k++)
        run(
          k % 3 ? tile : ridge,
          5.83 - k * 0.09,
          s * (k + 0.5) * 0.21,
          0.24,
          0.19,
        );
      run(cream, 4.8, s * 2.5, 0.14, 0.16);
      run(ivory, 1.88, s * 1.93, 0.15, 0.39);
      run(cream, 2.36, s * 1.93, 0.18, 0.14);
      for (const h of [4.23, 4.53, 4.71]) run(trim, h, s * 1.93, 0.13, 0.1);
      for (let k = 0; k <= n; k++) {
        const t = (len * k) / n,
          q = at(t, 0, 1.93 * s);
        p.post(cream, q.x, 3.1, q.z, 0.14, 3.26);
        p.post(stone, q.x, 0.49, q.z, 0.24, 1.42);
        p.beam(trim, at(t, 4.64), at(t, 4.64, s * 2.25), 0.15, 0.17);
        p.beam(trim, at(t, 5.65), at(t, 4.67, s * 2.28), 0.12, 0.14);
        if (k === n) continue;
        for (let j = 1; j < 6; j++) {
          const r = at(t + (len * j) / (6 * n), 0, s * 1.93);
          p.post(trim, r.x, 4.46, r.z, 0.041, 0.44);
          if (j % 2) p.post(ivory, r.x, 2.18, r.z, 0.07, 0.32);
        }
      }
    }
  }
  // Each landing leaves the two adjoining sides unobstructed.
  function turn(x: number, z: number, sx: number, sz: number) {
    p.box(stone, x, 1.22, z, 4.46, 0.53, 4.46);
    for (const s of [-1, 1]) {
      p.box(ivory, x + 1.95 * sx, 1.94, z + s, 0.2, 0.85, 2);
      if (x !== -51) p.box(ivory, x + s, 1.94, z + 1.95 * sz, 2, 0.85, 0.2);
    }
    p.post(cream, x + 1.93 * sx, 2.96, z + 1.93 * sz, 0.16, 3.62);
    p.post(stone, x + 1.93 * sx, 0.52, z + 1.93 * sz, 0.24, 1.3);
    for (let k = 0; k < 12; k++)
      p.box(
        tile,
        x,
        4.84 + k * 0.09,
        z,
        5.12 - k * 0.42,
        0.19,
        5.12 - k * 0.42,
      );
  }
  walk(8.5, 0, 16, 0, 0, 2.22);
  for (let i = 0; i < 3; i++) {
    const x = 16 + i * 7,
      z = -6 * i;
    turn(x, z, 1, 1);
    walk(x, z, x, z - 6, 2.22, 2.22);
    turn(x, z - 6, -1, -1);
    walk(x, z - 6, x + 7, z - 6, 2.22, 2.22);
  }
  turn(37, -18, 1, 1);
  walk(37, -18, 37, -22, 2.22, 0);
  p.box(ivory, 37, 1.94, -21.9, 4, 0.85, 0.2);
  p.box(stone, 37, 2.4, -21.9, 4, 0.09, 0.26);
  walk(-8.5, 0, -51, 0, 0, 2.22);
  turn(-51, 0, -1, 1);
  walk(-51, 0, -51, -7, 2.22, 0);
  // Timber waterside room, long ridge parallel to straight gallery.
  const X = -51,
    Z = -11;
  p.box(stone, X, 1.22, Z, 14, 0.54, 9);
  p.box(teak, X, 3.49, Z, 11, 4, 6);
  for (const s of [-1, 1]) {
    for (let k = -3; k <= 3; k++) {
      const x = X + k * 1.78;
      p.post(stone, x, 0.6, Z + s * 3.72, 0.24, 1.42);
      p.post(cream, x, 3.58, Z + s * 3.72, 0.125, 4.24);
      if (k === 3) continue;
      p.box(0x664531, x + 0.89, 3.85, Z + s * 3.02, 1.65, 2.7, 0.1);
      for (let j = 0; j < 7; j++)
        p.box(
          0xc68848,
          x + 0.14 + j * 0.25,
          3.85,
          Z + s * 3.1,
          0.055,
          2.75,
          0.08,
        );
      for (const h of [2.5, 3.3, 4.7, 5.14])
        p.box(wood, x + 0.89, h, Z + s * 3.13, 1.78, 0.08, 0.08);
      if (s < 0 || Math.abs(x + 0.89) > 2.5)
        p.box(ivory, x + 0.89, 1.94, Z + s * 4.32, 1.78, 0.86, 0.16);
    }
    for (let k = 0; k < 21; k++)
      p.box(
        k % 4 ? tile : ridge,
        X,
        7.22 - k * 0.08,
        Z + s * (k + 0.5) * 0.22,
        13.5,
        0.18,
        0.25,
      );
    p.box(cream, X, 5.57, Z + s * 4.62, 13.65, 0.15, 0.13);
    for (let k = 0; k < 14; k++)
      p.box(wood, X + s * 5.44, 5.53 + k * 0.12, Z, 0.15, 0.13, 6 - k * 0.42);
    p.box(ivory, X + s * 6.85, 1.94, Z, 0.19, 0.86, 8.8);
  }
  p.box(ridge, X, 7.33, Z, 13.8, 0.22, 0.25);
  // Rear access and bank planting, keeping stair axis clear.
  for (const x of [0, -51]) {
    const start = x === 0 ? 8.5 : 2.23;
    const z = x === 0 ? 25.6 : 20.4;
    p.box(stone, x, 1.23, (start + z) / 2, 3.92, 0.52, z - start);
    for (const side of [-1, 1]) {
      const u = x + 1.87 * side;
      p.box(ivory, u, 2.4, (start + z) / 2, 0.16, 0.13, z - start);
      p.box(ivory, u, 1.82, (start + z) / 2, 0.15, 0.42, z - start);
      for (let j = 0; j <= 10; j++) {
        const v = start + ((z - start) * j) / 10;
        p.box(cream, u, 2, v, 0.18, 1.13, 0.18);
        if (j % 2 === 0) p.post(stone, u, 0.53, v, 0.21, 1.3);
      }
    }
    for (let i = 0; i < 9; i++) {
      const h = 1.49 - i * 0.165;
      p.box(stone, x, h / 2, z + 0.19 + i * 0.38, 3.9, h, 0.39);
    }
    for (const s of [-1, 1])
      p.beam(
        ivory,
        new V(x + s * 1.88, 2.35, z),
        new V(x + s * 1.88, 1, z + 3.4),
        0.19,
        0.23,
      );
  }
}
export function landmarks(bs: Building[], d: any, invalidate: () => void) {
  const selectable = new T.Group();
  bs.forEach((b, i) => {
    if (b.feature !== "gate" && b.feature !== "pavilion") return;
    const p = new Parts();
    if (b.feature === "gate") gate(p, b, invalidate);
    else pavilion(p, b);
    const g = p.finish();
    g.name = b.id;
    g.position.set(b.x, 0, b.z);
    g.rotation.y = b.angle!;
    g.traverse((o) => (o.userData.i = i));
    selectable.add(g);
  });
  const site = new Parts();
  for (const [id, width, points] of d.bridges) {
    if (id === 837820377 || id === 837821912) continue;
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [u, v] = points[i];
      const a = new V(x, 0, z),
        b = new V(u, 0, v),
        side = new V(v - z, 0, x - u).normalize();
      const L = a.distanceTo(b),
        n = Math.ceil(L / 2);
      site.beam(
        width > 7 ? 0x7f8585 : 0xc2b9a7,
        a.clone().setY(0.38),
        b.clone().setY(0.38),
        width,
        0.25,
      );
      for (const s of [-1, 1]) {
        const at = (t: number, y: number) =>
          a
            .clone()
            .lerp(b, t)
            .addScaledVector(side, s * (width / 2 - 0.16))
            .setY(y);
        for (const y of [0.55, 1.03, 1.53])
          site.beam(
            y === 0.55 ? stone : cream,
            at(0, y),
            at(1, y),
            y === 0.55 ? 0.43 : 0.13,
            0.15,
          );
        for (let j = 0; j <= n; j++) {
          const pt = at(j / n, 1.05);
          site.box(cream, pt.x, pt.y, pt.z, 0.16, 1.24, 0.16);
        }
      }
    }
  }
  // Fill the foreground on the lake-facing side. Keep the channel by the arcade open.
  const pads: number[][] = d.lotus.slice();
  const margin = (ring: number[][], x: number, z: number) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i],
        [u, v] = ring[j];
      if (b > z !== v > z && x < a + ((z - b) * (u - a)) / (v - b))
        inside = !inside;
    }
    return inside;
  };
  const lake = (x: number, z: number) =>
    d.water.some((poly: number[][][]) =>
      poly.reduce((wet, ring) => wet !== margin(ring, x, z), false),
    );
  let seed = 538;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1800; i++) {
    const x = 1313 + 24 * rnd(),
      z = 1525 + 39 * rnd();
    if (
      ((x - 1326) / 12) ** 2 + ((z - 1546) / 18) ** 2 >
        1 + 0.14 * Math.sin(z * 0.7) ||
      z > 1558 - (x - 1337) * 0.46
    )
      continue;
    if (
      !lake(x, z) ||
      !lake(x - 0.65, z) ||
      !lake(x, z - 0.65) ||
      !lake(x, z + 0.65) ||
      !lake(x + 0.65, z)
    )
      continue;
    pads.push([x, z, 0.26 + 0.36 * rnd()]);
  }
  const house = bs.find((b) => b.feature === "pavilion");
  const axis = house?.angle ?? 0,
    c = Math.cos(axis),
    s = Math.sin(axis);
  if (house) {
    for (let i = 0; i < 380; i++) {
      const a = -47 + 37 * rnd(),
        b = 3 + 5 * rnd(),
        x = house.x + c * a + s * b,
        z = house.z - s * a + c * b;
      if (lake(x, z)) pads.push([x, z, 0.24 + 0.22 * rnd()]);
    }
    for (let i = 0; i < 155; i++) {
      const a = -46 + 36 * rnd(),
        b = 26.5 + 1.6 * rnd() + Math.min(0, a + 30) * 0.21,
        x = house.x + c * a + s * b,
        z = house.z - s * a + c * b;
      if (!lake(x, z))
        site.put(
          foliage,
          i % 5 ? 0x63823a : 0x91374d,
          x,
          0.48,
          z,
          0.45 + rnd() * 0.48,
          0.35 + rnd() * 0.47,
          0.55,
        );
    }
  }
  // Cupped lotus leaves: raised scalloped margins with a narrow radial notch.
  const pad = new T.BufferGeometry();
  const verts: number[] = [];
  const leaf = (k: number, r: number) => {
    const a = 0.115 + (k * (Math.PI * 2 - 0.23)) / 16;
    return [
      Math.sin(a) * r,
      0.14 * r * r + 0.053 * r * r * Math.sin(5 * a),
      Math.cos(a) * r,
    ];
  };
  for (let k = 0; k < 16; k++)
    verts.push(0, 0, 0, ...leaf(k, 1), ...leaf(k + 1, 1));
  pad.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  pad.computeVertexNormals();
  if (house)
    for (let j = 0; j < 1900; j++) {
      const a = rnd() * 83 - 54,
        b = rnd() * 26 - 29;
      if (b < -23 + 3 * Math.cos(a * 0.14) && rnd() > 0.19) continue;
      const x = house.x + c * a + s * b,
        z = house.z - s * a + c * b;
      if (
        lake(x, z) &&
        lake(x + 0.6, z) &&
        lake(x - 0.6, z) &&
        lake(x, z + 0.6) &&
        lake(x, z - 0.6)
      )
        pads.push([x, z, 0.26 + rnd() * 0.32]);
    }
  for (let i = 0; i < pads.length; i++) {
    const [x, z, r] = pads[i];
    if (house) {
      const dx = x - house.x,
        dz = z - house.z,
        a = c * dx - s * dz,
        b = s * dx + c * dz;
      if (
        (Math.abs(a) < 2 + r && b > 8 && b < 29 + r) ||
        (a < -43.9 + r && a > -58.1 - r && b > -15.6 - r && b < -6.4 + r) ||
        (a < -8 && a > -53.3 - r && Math.abs(b) < 2.3 + r) ||
        (Math.abs(a + 51) < 2.3 + r && b >= -7 && b < 24 + r) ||
        (a > 8 &&
          a < 39.3 + r &&
          b >= -22 - r &&
          [0, 1, 2, 3].some(
            (i) =>
              (Math.abs(a - 16 - 7 * i) < 2.3 + r &&
                b <= -6 * i + 2.3 + r &&
                b >= -6 * i - 8.3 - r) ||
              (a >= (i ? 9 + 7 * i : 8) - r &&
                a <= 16 + 7 * i + r &&
                Math.abs(b + 6 * i) < 2.3 + r),
          )) ||
        (Math.abs(a) < 6.1 + r && b >= -23.6 - r && b <= -11.9 + r) ||
        (Math.abs(a) < 1.6 + r && b >= -12.5 - r && b <= -8 + r) ||
        (Math.abs(a) < 8.65 + r && Math.abs(b) < 8.65 + r)
      )
        continue;
    }
    const y = 0.41 + 0.204 * (1 + Math.sin(i * 4));
    site.post(0x557435, x, (y + 0.22) / 2, z, 0.017, y - 0.22);
    site.put(
      pad,
      [0x669436, 0x628c56, 0x41753c, 0x8caa44][i % 4],
      x,
      y,
      z,
      r,
      r,
      r * 0.89,
      new T.Quaternion().setFromEuler(
        new T.Euler(0.22 * Math.sin(i), i, 0.2 * Math.cos(i)),
      ),
    );
    if (i % 16 === 0) {
      site.post(0x5b7036, x, 0.65, z, 0.034, 0.86);
      for (let k = 0; k < 7; k++) {
        const a = (k * Math.PI * 2) / 7;
        site.put(
          foliage,
          k % 2 ? 0xff95ab : 0xffd2dc,
          x + 0.16 * Math.sin(a),
          1.07,
          z + 0.16 * Math.cos(a),
          0.135,
          0.23,
          0.115,
          new T.Quaternion().setFromEuler(new T.Euler(0.72, a, 0, "YXZ")),
        );
      }
      site.post(gold, x, 1.2, z, 0.088, 0.1);
    }
  }
  const median = new Parts();
  const [[x, z], [u, v]] = d.avenue;
  const a = new V(x, 0, z),
    b = new V(u, 0, v),
    side = new V(v - z, 0, x - u).normalize();
  const pt = (t: number, h: number, w = 0) =>
    a.clone().lerp(b, t).addScaledVector(side, w).setY(h);
  // Paired promenades flanking a rhythm of rectangular flower beds.
  median.beam(0xd2c7b4, pt(0.05, 0.51), pt(1, 0.51), 20, 0.12);
  for (let k = 1; k < 14; k++) {
    const t = k / 14;
    median.beam(0x86a64d, pt(t - 0.031, 0.68), pt(t + 0.031, 0.68), 9.7, 0.29);
    for (const sign of [-1, 1]) {
      const l = pt(t - 0.031, 0.86, sign * 4.37),
        r = pt(t + 0.031, 0.86, sign * 4.37);
      median.beam(0x608039, l, r, 0.82, 0.52);
    }
    for (let j = 0; j < 5; j++)
      median.beam(
        j % 2 ? 0xb44157 : 0xead483,
        pt(t - 0.021 + j * 0.003, 1, -3.9),
        pt(t - 0.009 + j * 0.003, 1, 3.9),
        0.83,
        0.36,
      );
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 32; i++) {
      const q = pt(0.078 + i * 0.029, 0.6, s * 10.8);
      median.post(bronze, q.x, 3.12, q.z, 0.19, 5.48);
      for (let k = 0; k < 5; k++) {
        const angle = i * 3 + k * 2.4;
        median.put(
          foliage,
          [0x42683d, 0x658d43, 0x88a24c, 0x558045, 0x759d48][k],
          q.x + 1.26 * Math.cos(angle),
          5.9 + k * 0.54,
          q.z + 1.26 * Math.sin(angle),
          2.31,
          2.24,
          2.48,
        );
      }
      if (i % 3 === 0) {
        const l = pt(0.093 + i * 0.029, 0, s * 7.98);
        median.post(steel, l.x, 2.94, l.z, 0.082, 4.81);
        median.post(0xffe6a3, l.x, 5.46, l.z, 0.24, 0.54);
      }
    }
  const grounds = site.finish();
  const boulevard=median.finish(); boulevard.name="east-median"; grounds.add(boulevard);
  grounds.traverse((o) => {
    if (o instanceof T.InstancedMesh && o.geometry === pad)
      o.material.side = T.DoubleSide;
  });
  return { selectable, site: grounds };
}

