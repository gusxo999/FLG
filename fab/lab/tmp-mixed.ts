import { readFileSync } from 'node:fs';
import { cut } from '../src/layout/cut';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
const c = modCatalog();
for (const f of ['d1', 'd2']) for (const l of readFileSync(`lab/out/mods-${f}.jsonl`, 'utf8').trim().split('\n').map((x) => JSON.parse(x))) {
  const r = c.recipes.get(l.recipe)!, name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name, make = makeOf(c, r, name, l.depth), s = { ...kitOf(c, l.tier as Kit, placeOf(c, r), make), make };
  const net = cut(toJob(c, { ...s, target: [{ name, rate: l.rate }] }).work);
  if (net.nets.some((n) => n.mix)) console.log(`@\t${l.recipe}\t${l.depth}`);
}
