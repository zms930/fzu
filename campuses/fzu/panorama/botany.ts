import * as T from "three";

// 中楼木棉花_02. The count and spacing follow the previous planting axis.
// Reuse one ring of foliage for all trees. Bake a darker underside into it.
export function clippedCrown() {
  const g = new T.LatheGeometry(
    [
      [0, -0.83],
      [0.46, -0.84],
      [0.78, -0.69],
      [0.94, -0.34],
      [1, 0.08],
      [0.94, 0.56],
      [0.73, 0.86],
      [0.42, 0.96],
      [0, 1],
    ].map(([r, y]) => new T.Vector2(r, y)),
    19,
  );
  const p = g.getAttribute("position"),
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)),
      y = p.getY(i);
    const k =
      1 + 0.034 * Math.sin(7 * a + 4 * y) + 0.023 * Math.cos(5 * a - 6 * y);
    p.setXYZ(
      i,
      p.getX(i) * k,
      y + 0.04 * Math.sin(6 * a) * p.getX(i),
      p.getZ(i) * k,
    );
    const shade = 0.71 + 0.26 * y + 0.08 * Math.cos(8 * a + y);
    colors.push(shade * 0.93, shade, shade * 0.95);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

// Five curved, overlapping petals modelled on 中楼木棉花_04/07.
export function kapokBloom() {
  const g = new T.BufferGeometry(),
    pts: number[] = [],
    indices: number[] = [],
    colors: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5,
      start = pts.length / 3;
    for (let j = 0; j < 5; j++) {
      const t = j / 4,
        r = 0.09 + t * 0.91,
        w = [0.1, 0.27, 0.35, 0.32, 0.11][j];
      for (let k = -1; k <= 1; k++) {
        const v = k * w + 0.1 * t;
        pts.push(
          r * Math.cos(a) - v * Math.sin(a),
          0.03 + 0.54 * t * t + 0.13 * k * k + 0.07 * Math.cos(i),
          r * Math.sin(a) + v * Math.cos(a),
        );
        colors.push(0.45 + 0.55 * t, 0.22 + 0.66 * t, 0.12 + 0.53 * t);
        if (j && k > -1) {
          const n = start + 3 * j + k + 1;
          indices.push(n - 4, n - 3, n, n - 4, n, n - 1);
        }
      }
    }
  }
  g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
