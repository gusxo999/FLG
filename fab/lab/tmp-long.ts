import { begin } from '../src/check/sim';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
const [rn, kit, depth, size, wiring, mins] = process.argv.slice(2), c = modCatalog(), r = c.recipes.get(rn)!, name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name;
const make = makeOf(c, r, name, Number(depth)), s = { ...kitOf(c, kit as Kit, placeOf(c, r), make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, job = toJob(c, { ...s, target: [{ name, rate: Number(size) / sum(l) }] }), w = job.work;
const d = design(w, wiring === 'rule' ? { how: 'given', wiring: 'rule' } : {});
const run = begin({ ents: d.ents, gates: d.gates, work: w, belt: w.tools.belt, arms: job.arms, cycle: job.cycle, beltHop: w.tools.beltHop, pipeHop: w.tools.pipeHop });
const out: string[] = [];
for (let k = 0; k < Number(mins); k += 1) {
  const sim = run(3600); let got = 0;
  for (const [e, u] of sim.use) for (const f of w.tasks[e.task!].gives) if (f.good === w.want[0].good) got += u * f.rate;
  out.push((100 * got / w.want[0].rate).toFixed(1));
}
console.log(wiring, d.w, d.h, out.join(' '));
const p0 = d.seats.find((s) => s.part.id === 0)!.block.plan!;
console.log(JSON.stringify({ X: { lines: p0.X.lines, arms: p0.X.arms, own: p0.X.own }, Y: { lines: p0.Y.lines, arms: p0.Y.arms, own: p0.Y.own }, use: p0.use }), job.goods.join(','));
