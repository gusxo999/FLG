/**
 * 면에 붙은 세로줄 하나를 줄 몇 개가 나눠 쓸 수 있나 — 칸을 세어 나온 위 끝 ⌊H/2⌋ + 1 을 실제로 놓고, 기존 앱의 가동률 계산기로 잰다.
 *   npx vite-node lab/boards/braid3.ts [많아야 기계 몇 대] [높이] [놓기 파일로 적을 레시피] — `data/local/k2se-export.json` 이 있어야 한다
 *
 * 벨트 하나에는 재료 하나만 싣는다. 기계를 세로로 붙여 세우고, 줄 L 개가 같은 세로줄에서 번갈아 땅 위로 올라온다. 기계 수는 벨트가 4% 의 여유를 두고 댈 수 있는 만큼까지만 세운다.
 * 여유가 없으면 마지막 기계가 모자란다(se-space-probe-rocket-silo: 60/s 벨트로 20/s 씩 세 대 → 100 100 82%, 두 대면 100 100%).
 * 바라는 가동률은 넷이 정한다: 벨트가 대는 양, 줄마다 서는 팔의 양(걸친 두 줄은 기계마다 하나, 나머지는 둘), 산출을 내는 긴 팔 하나의 양, 산출 벨트의 레인 하나(팔은 먼 레인에만 놓는다).
 *   첫째 · 둘째 줄   두 기계의 경계에 걸쳐 두 칸(출구 · 입구)만 올라온다. 첫째는 홀수 번째 경계, 둘째는 짝수 번째 경계를 쓴다. 기계마다 한 칸씩이다
 *   나머지 줄        기계 한 대 앞마다 두 칸씩 올라온다
 * 기계 한 대의 칸 H 에 1 + 1 + 2(L − 2) 가 들어가므로 L = ⌊H/2⌋ + 1 이고, H 가 홀수면 한 칸이 남는다. 남는 칸에는 긴 팔이 앉아 먼 세로줄로 산출을 낸다.
 * 줄마다 지하벨트의 종류가 다르다 — 같은 종류면 남의 출구와 짝이 된다. 첫째 · 둘째 줄은 2H − 1 칸을 건너므로 계산기는 사거리를 늘린 사본을 쓴다(`reach.ts`).
 */
import { readFileSync, writeFileSync } from "node:fs";
import { cellsOfPlacements, gridFromPayload, prototypesOf, type LayoutLinkPayload, type Placement } from "../../../src/layoutLink/codec";
import { isFluid, placeOf } from "../../src/recipe/catalog";
import { toJob } from "../../src/recipe/job";
import { kept, kitOf, modCatalog } from "../modset";
import { reaching } from "./reach";

const simulateLayout = await reaching(17), most = Number(process.argv[2] ?? 4), H = Number(process.argv[3] ?? 5), save = process.argv[4], c = modCatalog(), L = Math.floor(H / 2) + 1;
const raw = JSON.parse(readFileSync("data/local/k2se-export.json", "utf8")) as { entities: { name: string; belt_speed?: number; max_underground_distance?: number }[] };
const kit = JSON.parse(readFileSync("../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json", "utf8")) as { entities: { name: string }[] };
const proto = (n: string) => raw.entities.find((e) => e.name === n)!;
const KINDS = {
  land: ["kr-superior-", "kr-advanced-", "express-", "fast-", ""].map((k) => [`${k}transport-belt`, `${k}underground-belt`]),
  space: ["black", "white", "red", "blue"].map((k) => [`se-deep-space-transport-belt-${k}`, `se-deep-space-underground-belt-${k}`]),
};
let id = 1000, all = 0, full = 0, few = 0, short = 0;
const sizes = new Map<number, number>(), ARM = 45, SPARE = 1.04;
for (const r of kept(c)) {
  const solid = r.in.filter((i) => !isFluid(c, i.name)), outs = r.out.filter((i) => !isFluid(c, i.name));
  // 산출 하나를 먼 세로줄로 내고, 재료는 벨트마다 하나씩 — 한 면에 세 줄은 되어야 엮는 뜻이 있다
  if (outs.length !== 1 || solid.length < 5 || solid.length > 2 * L) continue;
  const place = placeOf(c, r), out = r.out[0].name, make = new Map([[out, r.name]]), job = toJob(c, { ...kitOf(c, "high", place, make), make, target: [{ name: out, rate: 1 }] }), t = job.work.tasks[0], W = t.w;
  if (t.h !== H) continue;
  const goods = t.takes.filter((f) => !job.work.fluid[f.good]).map((f) => ({ name: job.goods[f.good], rate: f.rate })).sort((a, b) => b.rate - a.rate);
  const reach = (k: string[]) => proto(k[1])?.max_underground_distance ?? 0, rate = (k: string[]) => proto(k[0]).belt_speed! * 480;
  const kinds = KINDS[place].filter((k) => reach(k) >= H - 1), perFace = Math.ceil(goods.length / 2);
  all++;
  if (kinds.length < perFace || kinds.filter((k) => reach(k) >= 2 * H - 1).length < 2) { few++; continue; }
  // 양이 많은 재료부터 빠른 종류의 줄에, 양쪽 면에 번갈아. 두 칸을 쓰는 셋째 줄부터가 팔을 둘 세울 수 있다
  const faces = [0, 1].map((s) => goods.filter((_, i) => i % 2 === s));
  // 멀리 가는 두 종류를 경계에 걸치는 두 줄에 준다
  const orders = faces.map((l) => { const use = kinds.slice(0, l.length), far = use.filter((k) => reach(k) >= 2 * H - 1).slice(0, 2); return [...far, ...use.filter((k) => !far.includes(k))]; });
  // 팔이 받쳐 주는 가동률 — 걸친 두 줄은 기계마다 팔이 하나, 나머지 줄은 둘, 산출은 긴 팔 하나
  const made = t.gives.find((f) => !job.work.fluid[f.good])!.rate, arms = Math.min(1, ARM / made, ...faces.flatMap((l) => l.map((g, i) => (ARM * (i < 2 ? 1 : 2)) / g.rate)));
  // 벨트가 그렇게 도는 기계 몇 대까지 대나 — 재료마다 벨트 하나, 산출은 레인 하나. 한 대도 다 못 대면 한 대를 세우고 벨트가 대는 만큼 도는지 본다
  const feeds = Math.min(rate(kinds[0]) / 2 / made, ...faces.flatMap((l, s) => l.map((g, i) => rate(orders[s][i]) / g.rate))) / arms, N = Math.max(1, Math.min(most, Math.floor(feeds / SPARE))), run = arms * Math.min(1, feeds / N);
  sizes.set(N, (sizes.get(N) ?? 0) + 1);
  const p: Placement[] = [], x3 = 6, top = 2 * L + 2, put = (x: number, y: number, name: string, more: Partial<Placement> = {}) => p.push({ x, y: y + top, name, ...more } as Placement);
  for (let m = 0; m < N; m++) put(x3, m * H, job.tasks[0].machine.name, { recipe: "braid" });
  for (const side of [0, 1]) {
    const near = side ? x3 + W + 1 : x3 - 2, arm = side ? x3 + W : x3 - 1, dir = side ? "E" : "W", order = orders[side];
    faces[side].forEach((g, i) => {
      const [belt, ug] = order[i];
      /** 올라오는 두 칸의 첫 칸 — 첫째 줄은 기계 0|1 · 2|3 의 경계, 둘째 줄은 기계 0 의 앞과 1|2 · 3|4 의 경계 */
      const ups = i < 2 ? [...Array(N + 1).keys()].filter((b) => b % 2 === (i ? 0 : 1)).map((b) => b * H - 1) : [...Array(N).keys()].map((m) => m * H + 1 + 2 * (i - 2));
      // 둘째 줄이 가장 아래에서, 그 위로 셋째 줄부터, 맨 위에서 첫째 줄이 들어온다
      const start = i === 1 ? -2 : i === 0 ? -2 * faces[side].length : -2 * i;
      const seats: number[] = [];
      put(near, start, belt, { dir: "S" });
      for (const d of [-1, 1]) { put(near + d, start, "inserter", { dir: d < 0 ? "W" : "E" }); put(near + 2 * d, start, "infinity-chest", { supply: [g.name] }); }
      if (i === 1) put(near, -1, belt, { dir: "S" }); else put(near, start + 1, ug, { dir: "S", ug: "input" });
      // 마지막에 올라온 두 칸의 둘째 칸도 입구다 — 짝이 없는 입구에서 줄이 끝난다. 벨트를 놓으면 바로 아래 줄의 출구로 흘러 들어간다
      for (const y of ups) {
        if (y >= 0) { put(near, y, ug, { dir: "S", ug: "output" }); seats.push(y); }
        if (y + 1 < N * H) { put(near, y + 1, ug, { dir: "S", ug: "input" }); seats.push(y + 1); }
      }
      for (const y of seats) put(arm, y, "kr-superior-inserter", { dir });
    });
  }
  // 산출 — 왼쪽 먼 세로줄, 기계마다 남는 칸 하나에 긴 팔
  const away = x3 - 3, end = N * H;
  for (let y = 0; y < end + 4; y++) put(away, y, kinds[0][0], { dir: "S" });
  for (let m = 0; m < N; m++) { const taken = new Set(p.filter((q) => q.x === x3 - 1 && q.name === "kr-superior-inserter").map((q) => q.y - top)), y = [...Array(H).keys()].map((k) => m * H + k).find((k) => !taken.has(k)); if (y !== undefined) put(x3 - 1, y, "kr-superior-long-inserter", { dir: "E" }); }
  for (let y = end; y < end + 4; y++) { put(away - 1, y, "inserter", { dir: "E" }); put(away - 2, y, "infinity-chest", { sink: true } as never); }
  const recipe = { id: id++, name: "braid", localised_name: r.ko, category: r.category, energy_required: r.time, enabled: true, ingredients: solid.map((x) => ({ name: x.name, amount: x.amount, type: "item" })), products: [{ name: out, amount: r.out[0].amount, type: "item" }] };
  const names = new Set(p.map((x) => x.name)), entities = [...raw.entities.filter((e) => names.has(e.name) && e.name !== "inserter"), ...kit.entities.filter((e) => names.has(e.name) && (e.name === "inserter" || !proto(e.name)))].map((e, i) => ({ id: i + 1, localised_name: e.name, ...e }));
  const inserterOverrides = { inserter: { throughput: 200 }, "kr-superior-inserter": { throughput: ARM }, "kr-superior-long-inserter": { throughput: ARM } };
  const merged = { v: 1, entities, recipes: [recipe], modules: [], cells: [] } as unknown as LayoutLinkPayload, lookup = prototypesOf(merged), { cells, problems } = cellsOfPlacements(p, lookup.entityMap);
  if (problems.length) { console.log("못 놓음", r.name, problems.slice(0, 3)); continue; }
  const sim = simulateLayout(gridFromPayload({ ...merged, cells }), { ...lookup, inserterOverrides, interiorBbox: null }, { maxSeconds: 20000, window: Math.max(60, Math.ceil((20 * job.cycle[0]) / 60 / run)) }), u = sim.machines.map((m) => m.u ?? NaN), low = Math.min(...u), ok = low >= run - 0.01;
  if (ok) full++; if (run < 1 - 1e-9) short++;
  console.log(`${ok ? "된다  " : "모자람"} ${r.name} — 재료 ${goods.length} · 기계 ${W}×${H} ${N}대 · 한 면에 엮은 줄 ${faces[0].length}+${faces[1].length} · 가동 ${u.map((v) => (100 * v).toFixed(0)).join(" ")}%${run < 1 - 1e-9 ? ` (벨트와 팔이 대는 양으로는 ${(100 * run).toFixed(0)}%)` : ""}`);
  if (save === r.name) writeFileSync("lab/out/braid3.json", JSON.stringify({ title: `${r.ko} — 재료 ${goods.length}가지를 한 줄에 하나씩, 한 면에 ${faces[0].length}줄을 엮음`, entities, recipes: [recipe], inserterOverrides, place: p }));
}
console.log(`기계 높이 ${H} · 한 면에 많아야 ${L}줄 · 재료 5가지부터 ${2 * L}가지까지인 레시피 ${all} · 놓아 본 것 ${all - few} · 바란 만큼 도는 것 ${full} · 지하벨트의 종류가 모자란 것 ${few} · 벨트나 팔이 기계 한 대도 다 못 대는 것 ${short} · 기계 수 ${[...sizes].sort((a, b) => b[0] - a[0]).map(([n, k]) => `${n}대 ${k}개`).join(" · ")}`);
