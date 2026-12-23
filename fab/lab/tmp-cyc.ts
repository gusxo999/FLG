import { readFileSync } from 'node:fs';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
const c = modCatalog();
for (const l of readFileSync('lab/out/cross-mods.jsonl', 'utf8').trim().split('\n')) {
  const x = JSON.parse(l); if (x.theirs >= 0.99) continue;
  const r = c.recipes.get(x.recipe)!, name = (r.out.find((o) => !r.in.some((y) => y.name === o.name)) ?? r.out[0]).name, make = makeOf(c, r, name, Number(x.depth)); make.set(name, r.name);
  const s = { ...kitOf(c, x.tier as Kit, placeOf(c, r), make), make }, ls = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, job = toJob(c, { ...s, target: [{ name, rate: 6 / sum(ls) }] });
  console.log(x.recipe, x.tier, x.depth, '잰 비', x.theirs.toFixed(4), '| 만드는 틱', job.cycle.map((v) => v.toFixed(2)).join(' · '), '| 주기/(주기+1)', job.cycle.map((v) => (v / (Math.ceil(v) + 1)).toFixed(4)).join(' · '));
}
