import { createServer } from "vite";
import { readFileSync, writeFileSync } from "node:fs";
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const { places } = await server.ssrLoadModule("/places.ts");
  const data = (n) => JSON.parse(readFileSync("public/" + n + ".json", "utf8"));
  const rows = places(data("buildings"), data("terrain")).map(
    ({ id, n, x, z }) => ({ id, n, x, z }),
  );
  for (const [id, n, u, v] of [
    ["library-clock", "图书馆钟塔", -42.5, 41.5],
    ["library-entry", "图书馆博学厅入口", 0, 48],
    ["library-stairs", "图书馆日晷侧台阶", -32, -32],
  ]) {
    const b = rows.find((v) => v.n === "图书馆");
    const a = Math.atan2(0.893, -0.45);
    rows.push({
      id,
      n,
      x: +(b.x + u * Math.cos(a) - v * Math.sin(a)).toFixed(3),
      z: +(b.z + u * Math.sin(a) + v * Math.cos(a)).toFixed(3),
    });
  }
  if (new Set(rows.map((b) => b.id)).size !== rows.length)
    throw Error("Duplicate place IDs");
  writeFileSync("places.registry.json", JSON.stringify(rows, null, 2));
  console.log(rows.length);
} finally {
  await server.close();
}
