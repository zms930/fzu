import {
  Vector3 as V,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
  DoubleSide,
} from "three";
import { Details } from "./library";
import profiles from "./courtProfiles.json";

// 0931 / 0939: the light gridded cover bridges the space between both wings.
// Its ridge and supporting lattice are inferred, the old passage stays beneath.
export function easternCover(owner: number, opposite: number) {
  const positions: number[][] = [[], []];
  const cells = [new Details(), new Details()];
  const point = (a: number[], b: number[], t: number) =>
    new V(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t);
  const { E2: a, E3: b } = profiles;
  const left = point(a[1][3], a[1][2], 0.46),
    right = point(b[1][5], b[1][0], 0.46);
  const rearL = point(a[3][1], a[3][2], 0.09),
    rearR = point(b[2][0], b[2][3], 0.09);
  function at(i: number, j: number, drop = 0) {
    const u = i / 12,
      v = j / 16;
    const q = left.clone().lerp(rearL, v).lerp(right.clone().lerp(rearR, v), u);
    q.y = 21.18 + 1.26 * Math.sin(Math.PI * u) - drop;
    return q;
  }
  const rim = "#d3dcda",
    steel = "#829398",
    shadow = "#4d626c";
  for (let i = 0; i < 12; i++) {
    const p = cells[i < 6 ? 0 : 1];
    for (let j = 0; j <= 16; j++) {
      const end = j === 0 || j === 16;
      p.beam(end ? rim : steel, at(i, j), at(i + 1, j), end ? 0.19 : 0.093);
      if (j % 4 === 0) {
        p.beam(steel, at(i, j, 0.96), at(i + 1, j, 0.96), 0.115);
        p.beam(
          rim,
          at(i, j, i % 2 ? 0.96 : 0),
          at(i + 1, j, i % 2 ? 0 : 0.96),
          0.085,
        );
        p.beam(steel, at(i, j), at(i, j, 0.96), 0.076);
      }
      if (j === 16) continue;
      // Individual glass quads follow the tapered plan and shallow crown.
      const p0 = at(i, j, 0.055),
        p1 = at(i + 1, j, 0.055),
        p2 = at(i + 1, j + 1, 0.055),
        p3 = at(i, j + 1, 0.055);
      const pts = [p0, p1, p2, p0, p2, p3];
      positions[i < 6 ? 0 : 1].push(...pts.flatMap((v) => v.toArray()));
    }
  }
  for (let i = 0; i <= 12; i++) {
    const p = cells[i < 6 ? 0 : 1];
    p.beam(rim, at(i, 0), at(i, 16), i % 6 === 0 ? 0.22 : 0.095);
  }
  for (const i of [0, 12]) {
    const p = cells[i === 0 ? 0 : 1];
    p.beam(shadow, at(i, 0, 0.36), at(i, 16, 0.36), 0.41);
    for (let j = 0; j <= 16; j += 4) {
      p.beam(steel, at(i, j, 0.02), at(i, j, 1.5), 0.24);
      const edge = i === 0 ? a[3] : b[2];
      const support = point(
        edge[i === 0 ? 2 : 3],
        edge[i === 0 ? 1 : 0],
        j / 16,
      );
      support.y = 19.7;
      p.beam(steel, support, at(i, j, 1.48), 0.29);
      p.beam(rim, support, at(i === 0 ? 1 : 11, j, 0.96), 0.17);
    }
  }
  return cells.map((p, k) => {
    const geo = new BufferGeometry();
    geo.setAttribute("position", new Float32BufferAttribute(positions[k], 3));
    geo.computeVertexNormals();
    const m = new MeshStandardMaterial({
      color: "#b4cdcf",
      roughness: 0.32,
      metalness: 0.14,
      side: DoubleSide,
    });
    m.name = "skyglass";
    p.group.add(new Mesh(geo, m));
    return p.finish(k === 0 ? owner : opposite);
  });
}
