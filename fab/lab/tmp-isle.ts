import { islandBlock, islandUse } from '../src/layout/island';
import { cut } from '../src/layout/cut';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog } from './modset';
const c = modCatalog(), rn = process.argv[2], r = c.recipes.get(rn)!, name = r.out[0].name, make = makeOf(c, r, name, 0), s = { ...kitOf(c, (process.argv[3] ?? 'low') as 'low', placeOf(c, r), make), make };
const l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work), job = toJob(c, { ...s, target: [{ name, rate: 6 / sum(l!) }] }), t = job.work.tasks[0];
console.log(r.ko, r.in.map((x) => `${x.name} ${x.amount}`).join(' · '), r.time, job.tasks[0].machine.name, t.w, t.h);
console.log(JSON.stringify(job.work.tools), JSON.stringify(t.takes), JSON.stringify(t.gives));
const n = cut(job.work); console.log(n.parts.length, n.parts.map((p) => p.load.toFixed(3)).join(' '), islandUse(t, job.work.fluid, job.work.tools));
for (const load of [1, 0.857, 0.7, 0.5, 0.3, 0.1]) {
  const b = islandBlock(job.work, 0, load), b2 = islandBlock({ ...job.work, tools: { ...job.work.tools, pole: null as never } }, 0, load);
  console.log(load, !!b, '전봇대 없이', !!b2, b2?.ents.filter((e) => e.kind === 'arm').length);
}
