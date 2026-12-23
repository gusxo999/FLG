/**
 * 고체 재료가 일곱 가지가 넘는 레시피를, 면에 붙은 세로줄을 지하벨트로 나눠 쓰는 꼴로 줄지어 세울 수 있나 — 기존 앱의 가동률 계산기로 잰다.
 *   npx vite-node lab/boards/braid.ts [기계 수] [놓기 파일로 적을 레시피] — `data/local/k2se-export.json` 이 있어야 한다
 *
 * 꼴 하나로 모두 짓는다. 기계를 세로로 붙여 세우고, 양쪽 면마다 가까운 세로줄 하나를 줄 K 개가 나눠 쓴다. 줄마다 기계 한 대 앞에서 두 칸(출구 · 입구)만 땅 위에 있고
 * 나머지는 땅속으로 지나간다. 그래서 K = ⌊(기계 높이 − 1) ÷ 2⌋ 이고, 남는 한 칸에는 긴 팔이 앉는다. 왼쪽 먼 세로줄로 산출이 나가고, 오른쪽 먼 세로줄은 남는 재료를 댄다.
 * 벨트 하나에 재료를 둘까지(레인마다 하나) 싣는다. 같은 세로줄의 줄끼리는 지하벨트의 종류가 달라야 한다.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { cellsOfPlacements, gridFromPayload, prototypesOf, type LayoutLinkPayload, type Placement } from "../../../src/layoutLink/codec";
import { simulateLayout } from "../../../src/analysis/flow/simulate";
import { isFluid, placeOf } from "../../src/recipe/catalog";
import { toJob } from "../../src/recipe/job";
import { kept, kitOf, modCatalog } from "../modset";

const want = Number(process.argv[2] ?? 3), save = process.argv[3], c = modCatalog();
const raw = JSON.parse(readFileSync("data/local/k2se-export.json", "utf8")) as { entities: { name: string; belt_speed?: number; max_underground_distance?: number }[] };
const kit = JSON.parse(readFileSync("../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json", "utf8")) as { entities: { name: string }[] };
const proto = (n: string) => raw.entities.find((e) => e.name === n)!;
const KINDS = {
  land: ["kr-superior", "kr-advanced", "express", "fast"].map((k) => [`${k}-transport-belt`, `${k}-underground-belt`]),
  space: ["black", "white", "red", "blue"].map((k) => [`se-deep-space-transport-belt-${k}`, `se-deep-space-underground-belt-${k}`]),
};
let id = 1000, all = 0, full = 0;
for (const r of kept(c).filter((x) => x.in.filter((i) => !isFluid(c, i.name)).length >= 7)) {
  const place = placeOf(c, r), out = r.out[0].name, s = { ...kitOf(c, "high", place, new Map([[out, r.name]])), make: new Map([[out, r.name]]), target: [{ name: out, rate: 1 }] }, job = toJob(c, s), t = job.work.tasks[0], H = t.h;
  const goods = t.takes.filter((f) => !job.work.fluid[f.good]).map((f) => ({ name: job.goods[f.good], rate: f.rate })).sort((a, b) => b.rate - a.rate);
  const kinds = KINDS[place].filter(([, u]) => proto(u) && proto(u).max_underground_distance! >= H - 1), lane = (k: number) => proto(kinds[k][0]).belt_speed! * 240;
  const K = Math.min(Math.floor((H - 1) / 2), kinds.length);
  // 빠른 종류의 줄부터 양이 많은 재료를 싣는다. 레인 하나로 모자라면 레인을 더 쓰고, 그래도 모자라면 기계를 줄이고, 한 대로도 안 되면 덜 돌린다
  let N = want, run = 1, lines: { side: 0 | 1; k: number; a: string; b: string }[] = [], far: string[] = [], done = false;
  while (!done) {
    const slots = [...Array(K).keys()].flatMap((k) => [0, 1].flatMap((side) => [0, 1].map(() => ({ side, k, cap: lane(k), good: null as string | null })))), away = [0, 1].map(() => ({ side: 1, k: -1, cap: 22, good: null as string | null }));
    done = true;
    // 재료마다 한 레인씩 먼저 — 그다음 모자란 만큼 더
    const need = goods.map((g) => ({ name: g.name, left: g.rate * N * run }));
    for (const g of need) { const l = [...slots, ...away].find((x) => !x.good); if (!l) { done = false; break; } l.good = g.name; g.left -= l.cap; }
    for (const g of need) while (done && g.left > 1e-9) { const l = [...slots, ...away].find((x) => !x.good); if (!l) { done = false; break; } l.good = g.name; g.left -= l.cap; }
    if (done) {
      lines = []; for (let i = 0; i < slots.length; i += 2) if (slots[i].good) lines.push({ side: slots[i].side as 0 | 1, k: slots[i].k, a: slots[i].good!, b: slots[i + 1].good ?? slots[i].good! });
      far = away.filter((x) => x.good).map((x) => x.good!);
    } else if (N > 1) N--; else run -= 0.02;
  }
  const labels: { x: number; y: number; text: string }[] = [], ko = (n: string) => c.goods.get(n)?.ko ?? n, both = (a: string, b: string) => (a === b ? ko(a) : `${ko(a)} · ${ko(b)}`);
  const p: Placement[] = [], W = t.w, x3 = 6, put = (x: number, y: number, name: string, more: Partial<Placement> = {}) => p.push({ x, y: y + 2 * K + 2, name, ...more } as Placement);
  /** 줄의 첫 칸에 두 재료를 레인 하나씩 */
  const feed = (x: number, y: number, left: string, right: string) => { put(x - 1, y, "inserter", { dir: "W" }); put(x - 2, y, "infinity-chest", { supply: [left] }); put(x + 1, y, "inserter", { dir: "E" }); put(x + 2, y, "infinity-chest", { supply: [right] }); };
  for (let m = 0; m < N; m++) put(x3, m * H, job.tasks[0].machine.name, { recipe: "braid" });
  for (const side of [0, 1] as const) {
    const near = side ? x3 + W + 1 : x3 - 2, arm = side ? x3 + W : x3 - 1, dir = side ? "E" : "W";
    lines.filter((l) => l.side === side).forEach((l, i) => {
      const [belt, ug] = kinds[l.k], start = i ? -2 * i - 1 : -1;
      put(near, start, belt, { dir: "S" }); feed(near, start, l.a, l.b); labels.push({ x: near, y: start + 2 * K + 2, text: `재료 줄: ${both(l.a, l.b)}` });
      if (i) put(near, start + 1, ug, { dir: "S", ug: "input" });
      for (let m = 0; m < N; m++) {
        const y = m * H + 2 * i;
        if (m || i) put(near, y, ug, { dir: "S", ug: "output" }); else put(near, y, belt, { dir: "S" });
        put(near, y + 1, ug, { dir: "S", ug: "input" });
        for (const d of [0, 1]) put(arm, y + d, "kr-superior-inserter", { dir });
      }
    });
    // 먼 세로줄 — 왼쪽은 산출이 아래로 나가고, 오른쪽은 재료가 아래에서 올라온다
    const away = side ? x3 + W + 2 : x3 - 3, seat = 2 * lines.filter((l) => l.side === side).length, end = N * H;
    if (!side) {
      for (let y = 0; y < end + 4; y++) put(away, y, kinds[0][0], { dir: "S" });
      labels.push({ x: away, y: 2 * K + 2, text: `산출 줄: ${ko(out)}` });
      for (let m = 0; m < N; m++) for (let y = seat; y < H; y++) put(arm, m * H + y, "kr-superior-long-inserter", { dir: "E" });
      for (let y = end; y < end + 4; y++) { put(away - 1, y, "inserter", { dir: "E" }); put(away - 2, y, "infinity-chest", { sink: true } as never); }
    } else if (far.length) {
      for (let y = 0; y <= end + 1; y++) put(away, y, kinds[0][0], { dir: "N" });
      feed(away, end + 1, far[0], far[1] ?? far[0]); labels.push({ x: away, y: end + 1 + 2 * K + 2, text: `재료 줄: ${both(far[0], far[1] ?? far[0])}` });
      for (let m = 0; m < N; m++) for (let y = seat; y < H; y++) put(arm, m * H + y, "kr-superior-long-inserter", { dir: "E" });
    }
  }
  const recipe = { id: id++, name: "braid", localised_name: r.ko, category: r.category, energy_required: r.time, enabled: true, ingredients: r.in.filter((x) => !isFluid(c, x.name)).map((x) => ({ name: x.name, amount: x.amount, type: "item" })), products: [{ name: out, amount: r.out[0].amount, type: "item" }] };
  const names = new Set(p.map((x) => x.name)), entities = [...raw.entities.filter((e) => names.has(e.name) && e.name !== "inserter"), ...kit.entities.filter((e) => names.has(e.name) && (e.name === "inserter" || !proto(e.name)))].map((e, i) => ({ id: i + 1, localised_name: e.name, ...e }));
  const inserterOverrides = { inserter: { throughput: 200 }, "kr-superior-inserter": { throughput: 45 }, "kr-superior-long-inserter": { throughput: 45 } };
  const merged = { v: 1, entities, recipes: [recipe], modules: [], cells: [] } as unknown as LayoutLinkPayload, lookup = prototypesOf(merged), { cells, problems } = cellsOfPlacements(p, lookup.entityMap);
  if (problems.length) { console.log("못 놓음", r.name, problems.slice(0, 3)); continue; }
  const sim = simulateLayout(gridFromPayload({ ...merged, cells }), { ...lookup, inserterOverrides, interiorBbox: null }, { maxSeconds: 3600, window: Math.max(60, Math.min(900, 4 * job.cycle[0] / 60)) }), u = sim.machines.map((m) => m.u ?? NaN), low = Math.min(...u), ok = low >= run - 0.01;
  all++; if (ok) full++;
  const box = [Math.max(...lines.map((l) => (l.side ? 2 : 0))) + W + 5, N * H + 2 * K];
  console.log(`${ok ? "된다  " : "모자람"} ${r.name} — 재료 ${goods.length}${r.in.length > goods.length ? ` (유체 ${r.in.length - goods.length} 은 안 봄)` : ""} · 기계 ${W}×${H} ${N}대 · 엮은 줄 ${lines.filter((l) => !l.side).length}+${lines.filter((l) => l.side).length}${far.length ? " · 먼 줄 하나" : ""} · 가동 ${(100 * low).toFixed(1)}%${run < 1 ? ` (바란 것 ${(100 * run).toFixed(0)}%)` : ""} · 바닥 ${box[0]}×${box[1]}`);
  if (save === r.name) writeFileSync("lab/out/braid.json", JSON.stringify({ title: `${r.ko} — 재료 ${goods.length}가지를 지하벨트로 엮어 줄지어 세움`, entities, recipes: [recipe], inserterOverrides, place: p, labels }));
}
console.log(`재료가 일곱 가지가 넘는 레시피 ${all} · 엮은 꼴로 바란 만큼 도는 것 ${full}`);
