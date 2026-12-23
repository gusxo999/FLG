import { readFileSync } from 'node:fs';
import { cut } from '../src/layout/cut';
import { loadsOf, sum, up } from '../src/layout/work';
import { vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
/** 묶음 경계에서만 나누는 값 — 바닐라 모든 레시피(기계 25대 몫)에서 기계와 벨트가 가장 적은 수보다 얼마나 더 드나: cost.ts [결과 파일] */
const c = vanillaCatalog(), rows = readFileSync(process.argv[2] ?? 'lab/out/all.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l)), tot = { m: 0, m0: 0, b: 0, b0: 0, row: 0, isle: 0, tasks: 0 };
for (const tier of ['low', 'mid', 'high'] as Tier[]) for (const depth of ['basic', 'raw'] as Depth[]) {
  const got = new Map(rows.filter((x) => x.machines && x.tier === tier && x.depth === depth).map((x) => [x.recipe, x]));
  const s = { m: 0, m0: 0, b: 0, b0: 0, row: 0, isle: 0, tasks: 0, n: 0 };
  for (const r of c.recipes.values()) {
    const row = got.get(r.name); if (!row) continue;
    const name = r.out[0].name, make = defaultMake(c, [name], depth); make.set(name, r.name);
    const set = { ...tierSettings(c, tier, make), make }, l = loadsOf(toJob(c, { ...set, target: [{ name, rate: 1 }] }).work); if (!l) continue;
    const job = toJob(c, { ...set, target: [{ name, rate: 25 / sum(l) }] }), w = job.work, n = cut(w);
    // 가장 적은 기계 — 일마다 몫을 올림한 것. 팔이 모자라 덜 도는 기계는 그 가동률로 나눈다
    const load = w.tasks.map((_, t) => sum(n.parts.filter((p) => p.task === t).map((p) => p.load)));
    const use = w.tasks.map((_, t) => { const p = n.parts.find((x) => x.task === t); return p ? Math.max(...p.plans.map((x) => x.use), p.plans.length ? 0 : 1) : 1; });
    s.m += row.machines; s.m0 += sum(load.map((v, t) => up(v / use[t])));
    // 가장 적은 벨트 — 물건마다 흐르는 양을 벨트 한 줄로 나눠 올림한 것
    const flow = new Map<string, number>();
    for (const x of n.nets) if (!x.fluid) { const k = `${x.good}${x.from.includes('edge') ? 'i' : ''}`; flow.set(k, (flow.get(k) ?? 0) + x.flow); s.b++; }
    s.b0 += sum([...flow.values()].map((v) => up(v / w.tools.belt)));
    for (const [t] of w.tasks.entries()) { const p = n.parts.find((x) => x.task === t); if (p) { s.tasks++; if (p.plans.length) s.row++; else s.isle++; } }
    s.n++;
  }
  console.log(`${tier}/${depth} 배치 ${s.n} · 기계 ${s.m} / 가장 적게 ${s.m0} (+${(100 * (s.m / s.m0 - 1)).toFixed(1)}%) · 벨트 줄 ${s.b} / ${s.b0} (+${(100 * (s.b / s.b0 - 1)).toFixed(1)}%) · 줄지어 놓은 일 ${s.row}/${s.tasks} · 한 대씩 ${s.isle}`);
  for (const k of ['m', 'm0', 'b', 'b0', 'row', 'isle', 'tasks'] as const) tot[k] += s[k];
}
console.log(`합 기계 ${tot.m} / ${tot.m0} (+${(100 * (tot.m / tot.m0 - 1)).toFixed(1)}%) · 벨트 줄 ${tot.b} / ${tot.b0} (+${(100 * (tot.b / tot.b0 - 1)).toFixed(1)}%) · 줄지어 놓은 일 ${tot.row}/${tot.tasks} · 한 대씩 ${tot.isle}`);
