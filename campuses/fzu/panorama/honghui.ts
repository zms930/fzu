import * as T from "three";
// Local +Z faces the paved approach on the northwest side.
export function honghui(index: number, x: number, z: number) {
  const g = new T.Group();
  g.position.set(x, 0.25, z);
  g.rotation.y = -2.16;
  const pale = "#d2d1c9",
    edge = "#faf8ed",
    dark = "#454842",
    glass = "#233542";
  const batches = new Map<string, T.Matrix4[]>(),
    o = new T.Object3D();
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
  ) {
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.updateMatrix();
    if (!batches.has(color)) batches.set(color, []);
    batches.get(color)!.push(o.matrix.clone());
  }
  box(0, 6.1, 0, 44, 12, 29, pale);
  box(0, 12.12, 0, 42, 0.32, 28, "#dededc");
  for (let j = -20; j <= 20; j += 2) box(j, 12.3, 0, 0.04, 0.04, 28, "#b8b9bb");
  box(0, 12.75, -14.45, 44, 1.5, 0.25, edge);
  box(0, 12.75, 14.45, 44, 1.5, 0.25, edge);
  for (const s of [-1, 1]) {
    box(s * 21.85, 12.75, 0, 0.3, 1.5, 29, edge);
    box(s * 20.3, 12.33, 0, 2.5, 0.16, 27, "#767577");
    for (let j = -5; j <= 5; j++)
      box(s * 20.35, 12.65, j * 2.2, 1.08, 0.63, 1.22, "#c6c4bd");
  }
  const mesh = new T.BufferGeometry(),
    pos: number[] = [],
    colors: number[] = [];
  function triangle(a: number[], b: number[], c: number[], color: string) {
    pos.push(...a, ...b, ...c);
    const rgb = new T.Color(color).toArray();
    colors.push(...rgb, ...rgb, ...rgb);
  }
  function facet(
    a: number[],
    b: number[],
    c: number[],
    d: number[],
    t: string,
    u: string,
  ) {
    triangle(a, b, c, t);
    triangle(a, c, d, u);
  }
  for (const s of [-1, 1]) {
    const A = [s * 24, 0, 18],
      B = [s * 22, 13.6, 14.6],
      C = [s * 7, 0, 17.9],
      D = [s * 5, 11.6, 14.65],
      E = [s * 9, 6, 17.1];
    triangle(A, B, E, "#b3b4b3");
    triangle(E, B, D, "#c8c9c8");
    triangle(A, C, E, "#d0d1cf");
    triangle(C, E, D, "#adafae");
    facet(A, B, [s * 22, 13.6, -14.6], [s * 24, 0, -17], "#cacbc9", "#b9bbba");
    facet(
      [s * 24, 0, -17],
      [s * 22, 13.6, -14.6],
      [0, 13.6, -14.6],
      [0, 0, -17],
      "#c1c2c1",
      "#d6d6d3",
    );
    for (const [offset, h] of [
      [0, 7],
      [2, 4.6],
      [4, 3.4],
      [13, 3.2],
      [15, 3.2],
    ]) {
      const xx = s * (20 - offset);
      if (Math.abs(xx) < 8) continue;
      // Project each slit onto the two triangular facade planes.
      const d = (y: number) => {
        const u = Math.abs(xx),
          edge = 24 - (15 * y) / 6;
        return (
          0.07 +
          (u < edge
            ? 18 - ((24 - u) * 0.1) / 17 - (y * (0.9 - (15 * 0.1) / 17)) / 6
            : 18 -
              ((0.9 * 13.6 - 6 * 3.4) * (24 - u)) / (15 * 13.6 - 12) -
              (y * (3.4 * 15 - 2 * 0.9)) / (15 * 13.6 - 12))
        );
      };
      facet(
        [xx - 0.34, 1, d(1)],
        [xx + 0.34, 1, d(1)],
        [xx + 0.34, h + 1, d(h + 1)],
        [xx - 0.34, h + 1, d(h + 1)],
        glass,
        glass,
      );
    }
    for (let j = -4; j <= 4; j++) {
      const X = (y: number) => s * (24.08 - y * 0.147),
        zz = j * 2.6;
      facet(
        [X(1), 1, zz],
        [X(1), 1, zz + 0.56],
        [X(5), 5, zz + 0.56],
        [X(5), 5, zz],
        glass,
        glass,
      );
    }
    facet(
      [s * 7, 0, 18],
      [s * 5, 11.6, 14.65],
      [s * 5, 11.6, 14],
      [s * 5, 0, 14],
      dark,
      dark,
    );
    facet(
      [s * 7, 5.2, 20],
      [s * 5, 8.4, 14.65],
      [0, 8.4, 14.65],
      [0, 5.2, 20],
      "#cccac6",
      "#e4e3de",
    );
    facet(
      [s * 7, 5.2, 20],
      [s * 5, 8.4, 14.65],
      [s * 7, 0, 18],
      [s * 7.5, 0, 19],
      pale,
      "#aeb0af",
    );
  }
  mesh.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  mesh.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  mesh.computeVertexNormals();
  g.add(
    new T.Mesh(
      mesh,
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.79,
      }),
    ),
  );
  box(0, 5.5, 14.6, 13, 11, 0.16, glass);
  for (let i = -5; i <= 5; i++) box(i, 4, 14.78, 0.09, 8, 0.12, "#787a7c");
  box(0, 5, 19.89, 14, 0.45, 0.3, edge);
  for (let i = 0; i < 4; i++)
    box(0, 0.08 + i * 0.13, 20 - i * 0.39, 14, 0.17, 0.42, pale);
  box(0, 0.26, 16.53, 14, 0.55, 3.92, pale);
  box(0, 0.015, 31, 17, 0.12, 22, "#d0c8ba");
  for (let i = 0; i < 11; i++)
    box(0, 0.082, 21 + i * 2, 17, 0.012, 0.042, "#878178");
  for (let i = -4; i <= 4; i++)
    box(i * 2, 0.083, 31, 0.045, 0.012, 22, "#878178");
  const cube = new T.BoxGeometry();
  for (const [color, ms] of batches) {
    const m = new T.InstancedMesh(
      cube,
      new T.MeshStandardMaterial({ color }),
      ms.length,
    );
    ms.forEach((mat, i) => m.setMatrixAt(i, mat));
    g.add(m);
  }
  g.traverse((m) => {
    m.castShadow = m.receiveShadow = true;
    m.userData.i = index;
  });
  return g;
}
