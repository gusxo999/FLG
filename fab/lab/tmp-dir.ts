import { readFileSync } from 'node:fs';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
const c = modCatalog();
for (const l of readFileSync('lab/out/cross-mods.jsonl', 'utf8').trim().split('\n')) {
  const x = JSON.parse(l); if (x.theirs >= 0.99 && x.tier !== 'high') continue;
  const r = c.recipes.get(x.recipe)!, name = (r.out.find((o) => !r.in.some((y) => y.name === o.name)) ?? r.out[0]).name, make = makeOf(c, r, name, Number(x.depth)); make.set(name, r.name);
  const s = { ...kitOf(c, x.tier as Kit, placeOf(c, r), make), make }, ls = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, size = Number(x.depth) ? 12 : 6, job = toJob(c, { ...s, target: [{ name, rate: size / sum(ls) }] }), w = job.work, d = design(w);
  console.log(`${x.theirs < 0.99 ? '×' : '○'} ${x.recipe} ${x.tier} ${x.theirs.toFixed(3)} 기계 ${d.ents.filter((e) => e.kind === 'machine').length}`, d.seats.map((st) => { const p = st.block.plan; return p ? `일${st.part.task} ` + [p.X, p.Y].map((f, i) => f.lines.map((l, k) => `${l.dir} ${l.rateA.toFixed(0)}${l.b === null ? '' : '+' + l.rateB.toFixed(0)}/초·대 팔 ${f.arms.map((a) => a[k]).join('|')}${l.lot ? ` 한 번에 ${l.lot}` : ''}`).join(' , ') + (i ? '' : ' // ')).join('') : '섬'; }).join(' ## ').slice(0, 260));
}
