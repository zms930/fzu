import * as T from "three";
// Small synchronous preview using the same local frame and heights as jinjiang.py.
export function towerPreview(index: number) {
  const boxes: [number, T.Matrix4][] = [];
  const wall = 0xf3f2ed,
    glass = 0x263945,
    red = 0xbd192d;
  function add(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    slope = 0,
  ) {
    const m = new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z);
    m.elements[1] = slope * w;
    boxes.push([color, m]);
  }
  add(glass, 0, 44, 0, 34, 88, 34);
  for (const [lo, hi, rows] of [
    [10, 19, 2],
    [23, 36.5, 3],
    [41, 63.5, 5],
    [70, 88, 4],
  ]) {
    add(wall, 0, (lo + hi) / 2, 0, 38, hi - lo, 38);
    for (let j = 0; j < rows; j++)
      for (let k = 0; k < 8; k++) {
        const y = lo + ((j + 0.5) * (hi - lo)) / rows,
          t = (k - 3.5) * 4.65;
        for (const side of [-1, 1]) {
          add(glass, side * 19, y, t, 0.16, 2.15, 2.1);
          add(glass, t, y, side * 19, 2.1, 2.15, 0.16);
        }
      }
  }
  add(glass, 0, 83.5, 0, 38.3, 8.2, 38.3);
  add(glass, 0, 87.6, 0, 34, 8.5, 34, 0.204);
  add(wall, 0, 92.8, 0, 40, 1.5, 40, 0.204);
  add(red, 0, 93.3, 0, 15.6, 10, 22);
  add(wall, -35, 9.25, -3, 28, 18.5, 89);
  add(0x587c44, -35, 18.55, 0, 25, 0.14, 80);
  add(wall, 19, 9, -44, 80, 18, 18);
  add(wall, 50, 9.5, -14, 18, 19, 66);
  add(wall, 30, 14, 10, 22, 10, 18);
  add(red, 0, 9, 20, 38, 0.55, 1);
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.8 }),
    boxes.length,
  );
  boxes.forEach(([color, m], j) => {
    mesh.setMatrixAt(j, m);
    mesh.setColorAt(j, new T.Color(color));
  });
  mesh.userData.i = index;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
