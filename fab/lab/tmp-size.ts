import { readFileSync } from 'node:fs';
import { faults } from '../src/check/rules';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
// 규칙만으로 지은 것의 넓이와 규칙 — 판정(시간)은 하지 않는다
const [me, all] = process.argv.slice(2).map(Number), c = modCatalog(); let at = 0;
for (const f of ['d1', 'd2']) for (const l of readFileSync(`lab/out/mods-${f}.jsonl`, 'utf8').trim().split('\n').map((x) => JSON.parse(x))) {
  if (at++ % all !== me) continue;
  const r = c.recipes.get(l.recipe)!, name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name, make = makeOf(c, r, name, l.depth), s = { ...kitOf(c, l.tier as Kit, placeOf(c, r), make), make }, job = toJob(c, { ...s, target: [{ name, rate: l.rate }] });
  void loadsOf; void sum;
  try { const d = design(job.work, { how: 'given', wiring: 'rule' }), k = faults(d, job.work); console.log(['@', l.recipe, l.depth, k.length ? k[0].rule : '좋음', d.w * d.h, l.w * l.h, d.channel.w, l.width, d.net.parts.length].join('\t')); } catch (e) { console.log(['@', l.recipe, l.depth, (e as Error).message].join('\t')); }
}
