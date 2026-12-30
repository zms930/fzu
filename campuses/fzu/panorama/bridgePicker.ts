import galleries from "./galleries.json";
import * as T from "three";

// Blender batches several bridge spans into the same mesh. Resolve only the
// exposed part of each deck, leaving the ends embedded in walls to the facade.
export function bridgePicker(
  group: T.Group,
  paths: number[][][],
  ids: Record<string, number>,
) {
  const V = T.Vector3;
  const western = [
    ["E1", "Hall"],
    ["Hall", "W1"],
    ["W1", "W2"],
    ["W2", "W3"],
  ];
  const eastern = [
    ["E1", "E2"],
    ["E2", "E3"],
    ["E2", "E3"],
  ];
  const spans = galleries.map((row, i) => {
    const [x, z, u, v] = row as [number, number, number, number, number[]];
    return {
      a: group.localToWorld(new V(x, 0, z)),
      b: group.localToWorld(new V(u, 0, v)),
      pair: western[i],
      top: i < 2 ? 12.6 : 17.8,
      owner: ids.Hall,
    };
  });
  paths.forEach(([[x, z], [u, v]], i) =>
    spans.push({
      a: new V(x, 0, z),
      b: new V(u, 0, v),
      pair: eastern[i],
      top: [16.8, 12.5, 17][i],
      owner: i === 2 ? ids.E3 : ids.E2,
    }),
  );
  return (p: T.Vector3, fallback: number) => {
    if (p.y < 7.9) return fallback;
    for (const { a, b, pair, top, owner } of spans) {
      if (fallback !== owner || p.y > top) continue;
      const dx = b.x - a.x,
        dz = b.z - a.z,
        len = Math.hypot(dx, dz);
      const along = ((p.x - a.x) * dx + (p.z - a.z) * dz) / len;
      if (along < 2 || along > len - 2) continue;
      const lateral = Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / len;
      if (lateral <= 3.18)
        return ids[pair[along < len / 2 ? 0 : 1]] ?? fallback;
    }
    return fallback;
  };
}
