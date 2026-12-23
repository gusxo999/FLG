import { design } from '../src/layout/design';
import { faults } from '../src/check/rules';
import { judge } from '../src/check/judge';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog } from './modset';
const c = modCatalog(), r = c.recipes.get(process.argv[2])!, depth = Number(process.argv[3]), size = Number(process.argv[4]), name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name, make = makeOf(c, r, name, depth), s = { ...kitOf(c, 'high', placeOf(c, r), make), make };
const l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, job = toJob(c, { ...s, target: [{ name, rate: size / sum(l) }] });
console.log(JSON.stringify(job.work.tools), job.tasks.map((t) => `${t.recipe.ko} ${t.machine.w}×${t.machine.h}`).join(' · '));
for (const wiring of ['search', 'rule'] as const) { const t0 = performance.now(); try { const d = design(job.work, wiring === 'rule' ? { wiring } : {}), f = faults(d, job.work); console.log(wiring, '됨', d.w, d.h, '통로', d.channel.w, '규칙', f.length, f[0] ?? '', `${Math.round(performance.now() - t0)}ms`); if (wiring === 'rule') { const v = judge(d, job.work, { arms: job.arms, cycle: job.cycle }); console.log('판정', v.ok, v.goods.map((g) => (100 * g.got / g.want).toFixed(1)).join(' '), v.minutes); } } catch (e) { console.log(wiring, '안 됨', String(e).slice(0, 200), `${Math.round(performance.now() - t0)}ms`); } }
