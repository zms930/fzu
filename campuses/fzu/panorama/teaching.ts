import { easternCover } from "./easternCover";
import { courtTrim } from "./courtTrim";
import { Details } from "./library";
import { wing, hall, bridges } from "./academic";
import * as T from "three";
import type { Building } from "./scene";
export function teaching(
  detail: T.Group,
  bs: Building[],
  names: Record<string, string>,
  courts: Record<string, { sign: number[]; ring: number[][] }>,
) {
  const hallId = bs.findIndex((b) => b.n === names.Hall);
  detail.add(hall(hallId), bridges(hallId));
  detail.add(
    ...easternCover(
      bs.findIndex((b) => b.n === names.E2),
      bs.findIndex((b) => b.n === names.E3),
    ),
  );
  const wings: Record<string, number[]> = {
    E1: [-65, 235, 0.28, 55],
    E2: [0, 0, 0, 0],
    E3: [0, 0, 0, 0],
    W1: [50, 221, -0.25, 76],
    W2: [101, 204, -0.47, 82],
    W3: [139, 172, -0.71, 79],
  };
  for (const [id, [x, z, a, len]] of Object.entries(wings)) {
    if (!courts[id]) {
      const extras = wing(
        id,
        len,
        bs.findIndex((b) => b.n === names[id]),
      );
      extras.position.set(x, 0, z);
      extras.rotation.y = -a;
      detail.add(extras);
    }
    // Building names are supplied by the interactive label layer only.
    if (courts[id]) {
      const index = bs.findIndex((b) => b.n === names[id]);
      if (id === "E2" || id === "E3") detail.add(courtTrim(id, index));
      const [u, v, yaw] = courts[id].sign;
      const ring = courts[id].ring.map(([x, z]) => {
        const q = detail.worldToLocal(new T.Vector3(x, 0.3, z));
        return new T.Vector2(q.x, -q.z);
      });
      const floor = new T.Mesh(
        new T.ShapeGeometry(new T.Shape(ring)),
        new T.MeshStandardMaterial({ color: "#c5bbac" }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0.18;
      floor.receiveShadow = true;
      floor.userData.i = index;
      detail.add(floor);
      const p = new Details(),
        B = p.box.bind(p);
      const extent = id === "E2" ? 12.6 : 15.15;
      B("#cfcabd", 0, 0.115, extent / 2, 14.6, 0.13, extent);
      for (let j = 1; j < extent; j++)
        B("#989288", 0, 0.187, j, 14.6, 0.012, 0.035);
      for (let j = -6; j <= 6; j++)
        B("#989288", j, 0.189, extent / 2, 0.032, 0.013, extent);
      for (const sign of [-1, 1]) {
        B("#9b9786", sign * 6.63, 0.4, 7.15, 1.2, 0.46, 5.3);
        for (let k = 0; k < 8; k++)
          B(
            k % 2 ? "#617c3d" : "#738948",
            sign * 6.63,
            0.86,
            4.88 + k * 0.65,
            1.03,
            0.59,
            0.67,
          );
        B("#637176", sign * 5.79, 1.95, 8.8, 0.13, 3.59, 0.13);
        B("#f2eddd", sign * 5.79, 3.84, 8.8, 0.36, 0.33, 0.36);
      }
      const path = p.finish(index);
      path.position.copy(detail.worldToLocal(new T.Vector3(u, 0.2, v)));
      path.rotation.y = yaw + Math.PI - detail.rotation.y;
      detail.add(path);
      const court = new Details();
      for (const side of [-1, 1]) {
        court.box("#a89c89", side * 6, 0.27, 0, 5.36, 0.34, 9.45);
        court.box("#748946", side * 6, 0.49, 0, 5.02, 0.16, 9.12);
        for (let k = 0; k < 8; k++)
          court.box(
            k % 2 ? "#5b7443" : "#65814b",
            side * 6,
            0.81,
            k * 1.08 - 3.8,
            4.58,
            0.52,
            1.08,
          );
        for (let j = -6; j <= 6; j++)
          court.box("#928e85", side * 4, 0.194, j * 1.3, 8, 0.015, 0.023);
      }
      const green = court.finish(index);
      green.position.copy(
        detail.worldToLocal(new T.Vector3(bs[index].x, 0.2, bs[index].z)),
      );
      green.rotation.y = path.rotation.y;
      detail.add(green);
    }
  }
}
