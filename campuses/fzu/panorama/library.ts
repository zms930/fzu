import * as T from "three";
const V = T.Vector3;
// World-size ashlar joints, projected in local metres on the Blender meshes.
export function stonework(model: T.Object3D) {
  const el = document.createElement("canvas");
  el.width = 1024;
  el.height = 512;
  const ctx = el.getContext("2d")!;
  ctx.fillStyle = "#a19791";
  ctx.fillRect(0, 0, 1024, 512);
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 8; i++) {
      const k = 248 + Math.round(6 * Math.sin(i * 34 + j * 27));
      ctx.fillStyle = "rgb(" + [k, k - 1, k - 2].join(",") + ")";
      ctx.fillRect(i * 128 + 1, j * 64 + 1, 126, 62);
      ctx.fillStyle = "#fff";
      ctx.fillRect(i * 128 + 1, j * 64 + 1, 126, 1);
    }
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 8;
  model.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || obj.material.name !== "stone") return;
    const g = obj.geometry,
      p = g.attributes.position,
      n = g.attributes.normal;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const nx = n.getX(i),
        nz = n.getZ(i);
      uv[2 * i] =
        (Math.abs(n.getY(i)) > 0.8
          ? p.getX(i)
          : p.getX(i) * nz - p.getZ(i) * nx) / 8.7;
      uv[2 * i + 1] =
        (Math.abs(n.getY(i)) > 0.8 ? p.getZ(i) : p.getY(i)) / 4.35;
    }
    g.setAttribute("uv", new T.BufferAttribute(uv, 2));
    obj.material = obj.material.clone();
    obj.material.map = tex;
    obj.material.color.set(
      /^[EW][123]_/.test(obj.name) ? "#d7ac8b" : "#d2b7a4",
    );
    obj.material.needsUpdate = true;
  });
}
export class Details {
  group = new T.Group();
  private data = new Map<string, T.Matrix4[]>();
  private o = new T.Object3D();
  add(c: string) {
    this.o.updateMatrix();
    if (!this.data.has(c)) this.data.set(c, []);
    this.data.get(c)!.push(this.o.matrix.clone());
  }
  box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    this.o.position.set(x, y, z);
    this.o.scale.set(w, h, d);
    this.o.rotation.set(0, angle, 0);
    this.add(c);
  }
  beam(c: string, a: T.Vector3, b: T.Vector3, w: number, d = w) {
    this.o.position.lerpVectors(a, b, 0.5);
    this.o.scale.set(w, a.distanceTo(b), d);
    this.o.quaternion.setFromUnitVectors(
      new V(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
    this.add(c);
  }
  finish(i: number) {
    const cube = new T.BoxGeometry();
    for (const [color, ms] of this.data) {
      const m = new T.InstancedMesh(
        cube,
        new T.MeshStandardMaterial({ color, roughness: 0.64 }),
        ms.length,
      );
      // Keep full CPU bounds. At panorama distances skip sub-pixel profiles.
      const broad: T.Matrix4[] = [],
        fine: T.Matrix4[] = [];
      const scale = new T.Vector3();
      for (const v of ms) {
        scale.setFromMatrixScale(v);
        const medium =
          scale.x +
          scale.y +
          scale.z -
          Math.max(scale.x, scale.y, scale.z) -
          Math.min(scale.x, scale.y, scale.z);
        (medium >= 0.37 ? broad : fine).push(v);
      }
      broad.concat(fine).forEach((v, j) => m.setMatrixAt(j, v));
      m.computeBoundingSphere();
      m.userData.farCount = broad.length;
      if (
        [
          "#66818c",
          "#627985",
          "#224459",
          "#365364",
          "#405868",
          "#304858",
        ].includes(color)
      ) {
        m.material.name = ["#66818c", "#627985"].includes(color)
          ? "officeLit"
          : "officeGlass";
        m.material.roughness = 0.23;
        m.material.metalness = 0.24;
      }
      this.group.add(m);
    }
    this.group.traverse((m) => {
      m.castShadow = m.receiveShadow = true;
      m.userData.i = i;
    });
    return this.group;
  }
}
export function library(i: number) {
  const p = new Details(),
    box = p.box.bind(p),
    beam = p.beam.bind(p);
  const frame = "#ede0d0",
    dark = "#303947",
    glass = "#224459",
    metal = "#869095",
    steel = "#c5ccca",
    joint = "#917d72";
  // Three nine-bay reading wings. Upper solar screens and deep projecting shades.
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI]) {
    const B = (
      c: string,
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
    ) =>
      box(
        c,
        u * Math.cos(a) + v * Math.sin(a),
        y,
        v * Math.cos(a) - u * Math.sin(a),
        w,
        h,
        d,
        a,
      );
    for (let k = -4; k <= 4; k++) {
      const x = k * 8.1;
      // Orbit 0924 at 5s and 15s: raised balustrade with doubled horizontal rails.
      B(dark, x, 22.1, 50.1, 8.1, 0.27, 1.06);
      for (const y of [22.53, 23.04]) B(steel, x, y, 50.47, 8.1, 0.058, 0.074);
      for (let j = 0; j < 9; j++)
        B(metal, x - 4.05 + j * 0.9, 22.62, 50.47, 0.058, 0.91, 0.074);
      for (let j = 0; j < 4; j++) {
        const h = j * 4.35;
        B(dark, x, h + 3.91, 49.98, 7.12, 0.145, 0.71);
        B(steel, x, h + 3.99, 50.31, 7.17, 0.08, 0.19);
        B(metal, x, h + 2.44, 49.45, 7.13, 0.064, 0.15);
        for (let q = -2; q <= 2; q++)
          B(steel, x + q * 1.18, h + 2.48, 49.47, 0.063, 2.51, 0.16);
      }
      for (let j = 0; j < 15; j++)
        B(steel, x, 18.17 + j * 0.235, 50.05, 7.18, 0.085, 0.41);
      for (let f = 1; f <= 4; f++) {
        for (let j = 0; j < 3; j++)
          B(metal, x, f * 4.35 + 0.17 + j * 0.22, 49.89, 7.18, 0.075, 0.43);
        B(steel, x, f * 4.35 + 1.11, 49.96, 7.18, 0.1, 0.57);
        B(steel, x, f * 4.35 + 2.08, 49.37, 7.18, 0.065, 0.13);
      }
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++)
        B(dark, 37.3 * s, 3.5 + 4.35 * j, 49.37, 1.06, 3.07, 0.13);
      for (let j = 1; j < 6; j++)
        B(joint, 37 * s, 4.35 * j, 49.12, 1.9, 0.13, 0.16);
    }
  }
  // Frames in the diagonal stair recesses. Leave the opening to the dial free.
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      if (sx < 0 && sz > 0) continue;
      for (let k = 0; k < 6; k++) {
        const v = 32.7 + k * 2.78;
        const at = (
          u: number,
          y: number,
          d: number,
          w: number,
          h: number,
          l: number,
          c: string,
        ) => {
          const a = Math.atan2(sz, sx);
          box(
            c,
            sx * v + u * Math.cos(a) - (d * sx) / Math.SQRT2,
            y,
            sz * (v - 11) + u * Math.sin(a) + (d * sz) / Math.SQRT2,
            w,
            h,
            l,
            -a,
          );
        };
        for (let j = 0; j < 5; j++) {
          const y = j * 4.35 + 2.44;
          at(0, y, 0.06, 2.64, 2.55, 0.14, dark);
          at(0, y, 0.15, 2.37, 2.32, 0.085, glass);
          at(0, y + 0.45, 0.21, 2.46, 0.063, 0.09, steel);
          at(0, y, 0.22, 0.07, 2.36, 0.09, steel);
          at(0, y - 1.27, 0.26, 2.84, 0.14, 0.54, frame);
        }
      }
    }
  const stair = (u: number, v: number, y: number) =>
    new V((u - v) / Math.SQRT2, y, (-u - v) / Math.SQRT2);
  for (const side of [-1, 1]) {
    for (const lift of [0.57, 0.968]) {
      const start = stair(side * 6.65, 41.82, 4.4325 + lift);
      const end = stair(side * 6.65, 51.5, 0.3075 + lift);
      beam(steel, start, end, 0.079);
      beam(steel, start, stair(side * 6.65, 41.42, start.y), 0.079);
      beam(steel, end, stair(side * 6.65, 51.87, end.y), 0.079);
    }
  }
  // 0435, 0436: glazed landing and the recess above the side stair.
  const landing = (
    u: number,
    v: number,
    y: number,
    w: number,
    d: number,
    h: number,
    c: string,
  ) => {
    const q = stair(u, v, y);
    box(c, q.x, q.y, q.z, w, h, d, Math.PI / 4);
  };
  for (let k = -5; k <= 5; k++) {
    landing(
      k * 1.39,
      33.05,
      15.11,
      1.37,
      0.115,
      9.89,
      k % 4 === 0 ? "#627985" : glass,
    );
    landing(k * 1.39 - 0.68, 33.19, 15.11, 0.08, 0.19, 9.97, steel);
  }
  for (let k = 0; k <= 6; k++)
    landing(0, 33.21, 10.2 + k * 1.65, 15.38, 0.17, 0.087, metal);
  for (let k = -4; k <= 4; k++) {
    const x = k * 1.62;
    landing(x, 34.82, 7.86, 1.5, 0.089, 0.98, "#627985");
    landing(x, 34.93, 7.33, 1.61, 0.17, 0.076, steel);
    landing(x, 34.93, 5.99, 0.065, 0.12, 2.66, metal);
    for (const s of [-1, 1])
      landing(x + s * 0.14, 35.05, 5.83, 0.05, 0.054, 0.81, steel);
  }
  landing(0, 39.66, 9.34, 15.8, 0.15, 1.15, "#727d78");
  for (let k = -4; k <= 4; k++)
    landing(k * 1.75, 39.75, 9.31, 0.031, 0.065, 1.14, metal);
  for (const s of [-1, 1]) {
    landing(s * 5.57, 39.3, 5.02, 1.43, 1.43, 0.78, joint);
    for (let k = -2; k <= 2; k++)
      landing(
        s * 5.57 + k * 0.24,
        39.3,
        5.68,
        0.37,
        1.04,
        0.57 + 0.14 * Math.cos(k),
        k % 2 ? "#65854a" : "#78904d",
      );
    for (let k = 0; k <= 10; k++) {
      const v = 41.82 + k * 0.948;
      landing(s * 7.36, v, 4.1 - 0.404 * k, 0.54, 0.036, 0.19, metal);
    }
  }
  // Thin frame around the auditorium doors, a planted edge and the arc above.
  for (let bay = -3; bay < 3; bay++) {
    const x = (bay + 0.5) * 7.7;
    for (let k = -2; k <= 2; k++) {
      const u = x + k * 1.21;
      box(k % 2 ? "#405868" : glass, u, 1.94, 49.48, 1.15, 3.33, 0.1);
      box(steel, u + 0.6, 1.94, 49.53, 0.057, 3.38, 0.13);
      box(metal, u, 3.07, 49.56, 1.21, 0.064, 0.073);
      box(steel, u + 0.43, 1.6, 49.68, 0.045, 0.87, 0.049);
      for (const y of [1.23, 1.98])
        box(steel, u + 0.43, y, 49.62, 0.051, 0.051, 0.15);
    }
    box(steel, x, 3.65, 49.84, 6.81, 0.09, 0.8);
    box(joint, x, 8.34, 49.55, 6.78, 0.06, 0.12);
    for (let j = -2; j <= 2; j++)
      box(joint, x + j * 1.26, 9.31, 49.548, 0.025, 1.86, 0.042);
  }
  for (const side of [-1, 1]) {
    box(frame, side * 16, 0.44, 51.94, 13, 0.6, 1.44);
    for (let j = 0; j < 17; j++)
      box(
        j % 2 ? "#50733c" : "#62894c",
        side * (10 + j * 0.75),
        0.99 + 0.055 * Math.cos(j * 4),
        51.94,
        0.85,
        0.6,
        1.27,
      );
    // Horizontal seams wrap the two low returns.
    for (let j = 0; j < 9; j++)
      box(joint, side * 30.2, 1.02 + j * 1.02, 49.022, 13.25, 0.035, 0.055);
  }
  const arc: T.Vector3[] = [new V(-7, 10.64, 24.6), new V(7, 10.64, 24.6)];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    arc.push(
      new V(
        19.4 * Math.cos(Math.PI * t),
        10.64,
        37.45 + 8.72 * Math.sin(Math.PI * t),
      ),
    );
  }
  const surface = new T.Shape(arc.map((q) => new T.Vector2(q.x, -q.z)));
  const terrace = new T.Mesh(
    new T.ShapeGeometry(surface),
    new T.MeshStandardMaterial({
      color: "#65a997",
      roughness: 0.55,
      side: T.DoubleSide,
    }),
  );
  terrace.rotation.x = -Math.PI / 2;
  terrace.position.y = 10.64;
  p.group.add(terrace);
  for (let j = 0; j < arc.length; j++) {
    const a = arc[j],
      b = arc[(j + 1) % arc.length];
    const up = (q: T.Vector3, h: number) => q.clone().add(new V(0, h, 0));
    beam(dark, up(a, 0.03), up(b, 0.03), 0.3);
    for (const h of [0.35, 0.99]) beam(metal, up(a, h), up(b, h), 0.068);
    const n = Math.ceil(a.distanceTo(b) / 1.55);
    for (let k = 0; k < n; k++) {
      const q = a.clone().lerp(b, k / n);
      beam(steel, q, up(q, 1.01), 0.066);
    }
    if (j >= 3 && j <= 36 && j % 2 === 0) {
      const t = (j - 2) / 36,
        x = 20.6 * Math.cos(Math.PI * t),
        z = 37.45 + 9.61 * Math.sin(Math.PI * t);
      box("#816755", x, 10.78, z, 0.67, 0.63, 0.64);
      box("#568346", x, 11.26, z, 0.94, 0.6, 0.82, t * Math.PI);
      if (j % 4 === 0)
        box("#c86e87", x, 11.61, z, 0.64, 0.21, 0.55, t * Math.PI);
    }
  }
  // Exposed deep soffit along the high reading room, behind the garden.
  for (let j = -6; j <= 6; j++) {
    const x = j * 3.48;
    box(
      dark,
      x,
      Math.abs(x) < 14 ? 16.44 : 11.28,
      25.96,
      0.22,
      Math.abs(x) < 14 ? 11.98 : 22.3,
      0.22,
    );
    box(steel, x, 22.66, 24.08, 0.11, 0.18, 5.55);
    for (const side of [-1, 1])
      beam(
        steel,
        new V(x, 20.8, 25.96),
        new V(x + side * 1.5, 22.64, 25.96),
        0.089,
      );
  }
  box(dark, 0, 22.45, 26.73, 44.6, 0.32, 0.34);
  box("#9bbbc0", 0, 22.84, 24.4, 44.58, 0.18, 4.91);
  for (let j = -11; j <= 11; j++)
    box(steel, j * 2, 22.97, 24.33, 0.072, 0.12, 5.09);
  for (let j = 0; j <= 3; j++)
    box(steel, 0, 22.98, 22 + j * 1.64, 44.6, 0.115, 0.09);
  // Stair tower corner in 0477: alternating narrow slit and triple window.
  const returnBay = (
    u: number,
    y: number,
    d: number,
    w: number,
    h: number,
    t: number,
    c: string,
  ) => {
    box(
      c,
      -42.5 + (u + d) / Math.SQRT2,
      y,
      41.5 + (d - u) / Math.SQRT2,
      w,
      h,
      t,
      Math.PI / 4,
    );
  };
  for (let f = 0; f < 5; f++) {
    const y = 2.36 + f * 4.35;
    for (const x of [-5.87, -4.7, 1.6, 3.2, 4.8]) {
      returnBay(x, y, 0.065, 1.08, 2.79, 0.17, dark);
      returnBay(x, y, 0.15, 0.85, 2.51, 0.096, glass);
      returnBay(x, y + 0.37, 0.22, 0.92, 0.067, 0.067, metal);
      returnBay(x, y - 1.35, 0.2, 1.24, 0.13, 0.49, frame);
    }
    returnBay(0, y + 1.8, 0.079, 18.34, 0.126, 0.22, joint);
  }
  // Narrow end of the adjacent wing behind the tower, and glazed service links.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = side * (22.8 + i * 1.18);
      box(metal, x, 9.45, 20.21, 0.073, 18.92, 0.22);
      for (let k = 0; k < 5; k++)
        box(steel, x, k * 4.23 + 1.36, 20.24, 1.18, 0.085, 0.18);
    }
    for (let z = 0; z < 3; z++) {
      const x = side * (25.2 + 1.85 * z);
      box(steel, x, 19.76, 18.85, 1.39, 1.03, 0.63);
      box(dark, x, 19.8, 19.18, 1.17, 0.69, 0.057);
      for (let j = -2; j <= 2; j++)
        box(metal, x, 19.8 + j * 0.115, 19.24, 1.18, 0.038, 0.065);
    }
  }
  // The planting rim is set inside the curved edge, outside the glazed hall.
  for (let i = 0; i < 48; i++) {
    const t = (Math.PI * (i + 0.5)) / 48;
    box(
      i % 3 ? "#536d32" : "#739747",
      20.48 * Math.cos(t),
      10.91,
      37.4 + 9.54 * Math.sin(t),
      1.34,
      0.45,
      0.57,
      Math.atan2(9.54 * Math.cos(t), 20.48 * Math.sin(t)),
    );
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const x = side * (11.6 + 2.12 * j),
        z = 25.8 + 2.12 * j;
      box(frame, x, 10.71, z, 2.98, 0.41, 0.88, (-side * Math.PI) / 4);
      box(
        j % 3 ? "#66874f" : "#819850",
        x,
        11.06,
        z,
        2.93,
        0.43,
        0.71,
        (-side * Math.PI) / 4,
      );
    }
  }
  // The two short faces and the diagonal front use the same estimated
  // local wall normals as the Blender tower. Hands follow the still photo.
  const standOff = 0.32;
  for (const [x, z, a] of [
    [-42.5, 35 - standOff, Math.PI],
    [-49 - standOff, 41.5, -Math.PI / 2],
    [-42.5 + standOff / Math.SQRT2, 41.5 + standOff / Math.SQRT2, Math.PI / 4],
  ]) {
    const P = (u: number, v: number, y: number) =>
      new V(
        x + u * Math.cos(a) + v * Math.sin(a),
        38.4 + y,
        z + v * Math.cos(a) - u * Math.sin(a),
      );
    for (let j = 0; j < 12; j++) {
      const t = (j * Math.PI) / 6;
      beam(
        dark,
        P(1.54 * Math.sin(t), 0, 1.54 * Math.cos(t)),
        P(1.91 * Math.sin(t), 0, 1.91 * Math.cos(t)),
        j % 3 === 0 ? 0.24 : 0.16,
        0.14,
      );
    }
    beam(dark, P(-0.25, 0.12, 0.08), P(1.07, 0.12, -0.34), 0.15);
    beam(dark, P(-0.18, 0.16, 0.18), P(1.15, 0.16, -1.21), 0.095);
    box(dark, x, 38.4, z, 0.35, 0.35, 0.35, a);
  }
  return p.finish(i);
}
