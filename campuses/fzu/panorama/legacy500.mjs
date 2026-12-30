export const version = "east-500-v1",
  goal = 500,
  hz = 90;
export const commands = ["left", "right", "up", "down"];
// Same fixed layout for every player. l = -1 / 0 / 1. k = marshal, hurdle, bar or badge.
export function course() {
  const rows = [];
  for (const [z, k, l] of [
    [38, 0, -1],
    [66, 1, -1],
    [94, 2, 0],
    [124, 0, 1],
    [153, 2, 1],
    [182, 1, 0],
    [216, 0, -1],
    [248, 1, 0],
    [282, 0, 1],
    [313, 2, 1],
    [348, 0, -1],
    [382, 1, -1],
    [416, 2, 0],
    [449, 0, 1],
    [478, 1, 0],
  ]) {
    for (const a of [-1, 0, 1])
      if (k !== 0 || (z < 220 ? a === 0 : a !== l)) rows.push({ z, k, l: a });
    for (let i = 0; i < 4; i++) rows.push({ z: z - 13 + 3 * i, k: 3, l });
  }
  return rows;
}
export function sprint() {
  const rows = course(),
    inputs = [];
  let t = 0,
    x = 0,
    lane = 0,
    jump = 0,
    slide = 0,
    meters = 0,
    coins = 0,
    miss = 0,
    boost = 0,
    slow = 0;
  function input(k) {
    if (!commands.includes(k) || meters >= goal || inputs.length >= 512) return;
    inputs.push([t, k]);
    if (k === "left" || k === "right")
      lane = Math.min(1, Math.max(-1, lane + (k === "left" ? -1 : 1)));
    if (k === "up" && !jump) {
      jump = 0.88;
      slide = 0;
    }
    if (k === "down") {
      slide = 0.82;
      jump = 0;
    }
  }
  const speed = () =>
    Math.min(17, 9 + meters * 0.018) * (slow ? 0.35 : boost ? 1.18 : 1);
  function step() {
    if (meters >= goal) return;
    t++;
    meters = Math.min(goal, meters + speed() / hz);
    if (slow) slow--;
    if (boost) boost--;
    x +=
      Math.sign(lane * 2.8 - x) * Math.min(15 / hz, Math.abs(lane * 2.8 - x));
    jump = Math.max(0, jump - 1 / hz);
    slide = Math.max(0, slide - 1 / hz);
    for (const r of rows) {
      if (
        r.done ||
        Math.abs(r.z - meters) > 0.85 ||
        Math.abs(x - r.l * 2.8) > (r.k === 0 ? 1.12 : 1.41)
      )
        continue;
      if (r.k === 3) {
        coins++;
        r.done = true;
        boost = 80;
        continue;
      }
      if (
        (r.k === 1 && Math.sin((jump / 0.88) * Math.PI) > 0.35) ||
        (r.k === 2 && slide > 0)
      ) {
        r.done = true;
        continue;
      }
      for (const a of rows) if (a.z === r.z) a.done = true;
      miss++;
      slow = 144;
      boost = 0;
    }
  }
  return {
    step,
    input,
    rows,
    inputs,
    speed,
    state: () => ({
      t,
      x,
      lane,
      jump,
      slide,
      meters,
      coins,
      miss,
      boost,
      slow,
      ms: Math.round((t * 1000) / hz),
    }),
  };
}
export function replay(log) {
  if (!Array.isArray(log) || log.length > 512) throw Error("记录过长");
  const game = sprint();
  for (const pair of log) {
    if (!Array.isArray(pair) || pair.length !== 2) throw Error("操作格式");
    const [t, key] = pair;
    if (
      !Number.isInteger(t) ||
      t < game.state().t ||
      t >= hz * 100 ||
      !commands.includes(key)
    )
      throw Error("操作无效");
    while (game.state().t < t && game.state().meters < goal) game.step();
    if (game.state().meters >= goal) throw Error("终点后操作");
    game.input(key);
  }
  while (game.state().meters < goal && game.state().t < hz * 100) game.step();
  if (game.state().meters !== goal) throw Error("未完赛");
  return game.state();
}
