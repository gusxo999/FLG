import { appendFileSync } from 'node:fs';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { machinesFor, vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
import { design as before } from './tmp-old/layout/design';
import { vanillaCatalog as oldCatalog } from './tmp-old/recipe/catalog';
import { defaultMake as oldMake, tierSettings as oldTier, toJob as oldJob } from './tmp-old/recipe/job';
/** 바닐라의 배치가 새 코드에서도 같은가 — 놓인 것을 하나하나 견준다: tmp-same.ts <갈래> 0 <간격> <파일> */
const [from, , by] = process.argv.slice(2, 5).map(Number), file = process.argv[5], c = vanillaCatalog(), o = oldCatalog();
const list = (['low', 'mid', 'high'] as Tier[]).flatMap((tier) => (['one', 'basic', 'raw'] as Depth[]).flatMap((depth) => [...c.recipes.values()].filter((r) => machinesFor(c, r).length).map((r) => ({ r, tier, depth, size: depth === 'one' ? 6 : 25 }))));
let same = 0, other = 0, bad = 0;
for (let i = from; i < list.length; i += by) {
  const { r, tier, depth, size } = list[i], name = r.out[0].name;
  const make = defaultMake(c, [name], depth); make.set(name, r.name);
  const s = { ...tierSettings(c, tier, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work), rate = l ? size / sum(l) : 1, job = toJob(c, { ...s, target: [{ name, rate }] });
  const make2 = oldMake(o, [name], depth); make2.set(name, r.name);
  const job2 = oldJob(o, { ...oldTier(o, tier, make2), make: make2, target: [{ name, rate }] } as never);
  let a: string, b: string;
  try { a = JSON.stringify(design(job.work).ents); } catch (e) { a = (e as Error).message; }
  try { b = JSON.stringify(before(job2.work).ents); } catch (e) { b = (e as Error).message; }
  const key = `${r.name} ${tier} ${depth}`;
  if (a === b) same++; else if (a[0] !== '[') { bad++; console.log('실패', key, a); } else { other++; appendFileSync(file, `${key}\n`); }
}
console.log(`@같음 ${same}`); console.log(`@다름 ${other}`); console.log(`@실패 ${bad}`);
