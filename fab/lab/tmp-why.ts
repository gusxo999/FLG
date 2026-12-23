
import { rowBlock } from './tmp-block';
import { cut } from '../src/layout/cut';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog } from './modset';
const c = modCatalog(), rn = process.argv[2], r = c.recipes.get(rn)!, name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name, make = makeOf(c, r, name, 0), s = { ...kitOf(c, (process.argv[3] ?? 'high') as 'high', placeOf(c, r), make), make };
const l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work), job = toJob(c, { ...s, target: [{ name, rate: 6 / sum(l!) }] }), n = cut(job.work);
console.log(JSON.stringify(job.work.tools), JSON.stringify(job.work.tasks[0].ports));
for (const p of n.parts.slice(0, 1)) { const m = new Map<string, number>(); console.log('묶음', n.parts.length, '맡은 일', p.load, '꼴', p.plans.length);
  for (const plan of p.plans) for (let rows = 1; rows <= 4; rows++) for (const phase of [0, 1] as const) for (const gap of [0, 1, 2] as const) { const b = rowBlock(job.work, p.task, p.load, { plan, rows, phase, gap }); const k = `${rows}줄 앞뒤${phase} 틈${gap} ${b ? '됨' : 'block.ts:' + (globalThis as any).why}`; m.set(k, (m.get(k) ?? 0) + 1); }
  for (const [k, v] of m) console.log(k, v); console.log(JSON.stringify(p.plans[0])); }
