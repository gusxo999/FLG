import { rowBlock } from '../src/layout/block';
import { cut } from '../src/layout/cut';
import type { Plan } from '../src/layout/face';
import { loadsOf, sum } from '../src/layout/work';
import { machinesFor, vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
/**
 * 세어서 고른 형태를 묶음의 벽 안쪽에 실제로 놓을 때 실패하나: walls.ts
 * 바닐라 모든 레시피의 묶음마다, 고를 수 있는 형태를 모두 놓아 본다. 기계 사이를 띄우지 않고 먼저 놓고, 안 되면 기계 둘마다 한 칸,
 * 그래도 안 되면 기계마다 한 칸을 띄운다. 셋 다 안 되는 것은 놓기 전에 산출 레인을 세어 거른 것이다.
 */
const c = vanillaCatalog(), list = [...c.recipes.values()].filter((r) => machinesFor(c, r).length), all = { parts: 0, tight: 0, some: 0, every: 0, lanes: 0 };
for (const tier of ['low', 'mid', 'high'] as Tier[]) for (const depth of ['basic', 'raw', 'one'] as Depth[]) for (const r of list) {
  const name = r.out[0].name, make = defaultMake(c, [name], depth); make.set(name, r.name);
  const s = { ...tierSettings(c, tier, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!;
  const w = toJob(c, { ...s, target: [{ name, rate: (depth === 'one' ? 6 : 25) / sum(l) }] }).work, seen = new Set<string>();
  for (const p of cut(w).parts) {
    const k = `${p.task}:${p.load.toFixed(6)}`; if (seen.has(k)) continue; seen.add(k); all.parts++;
    const plans = new Map<string, Plan>(), sig = (q: Plan) => JSON.stringify([q.turned, q.X.lines.map((x) => [x.dir, x.b !== null]), q.Y.lines.map((x) => [x.dir, x.b !== null])]);
    for (const q of p.plans) if (!plans.has(sig(q)) || plans.get(sig(q))!.most < q.most) plans.set(sig(q), q);
    for (const plan of plans.values()) for (let rows = 1; rows <= 10; rows++) for (const phase of [0, 1] as const) {
      const at = ([0, 1, 2] as const).find((gap) => rowBlock(w, p.task, p.load, { plan, rows, phase, gap }));
      if (at !== undefined) all[(['tight', 'some', 'every'] as const)[at]]++;
      else if (rows === 1 || rowBlock({ ...w, tools: { ...w.tools, belt: 1e6 } }, p.task, p.load, { plan, rows, phase, gap: 2 })) all.lanes++;
    }
  }
}
console.log(`묶음 ${all.parts} · 놓은 형태 ${all.tight + all.some + all.every} = 띄우지 않고 ${all.tight} + 기계 둘마다 한 칸 ${all.some} + 기계마다 한 칸 ${all.every} · 산출 레인이 모자라 놓기 전에 거른 것 ${all.lanes}`);
