import { judge } from '../src/check/judge';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
const [rn, kit, depth, size, wiring] = process.argv.slice(2), c = modCatalog(), r = c.recipes.get(rn)!, name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name;
const make = makeOf(c, r, name, Number(depth)), s = { ...kitOf(c, kit as Kit, placeOf(c, r), make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, job = toJob(c, { ...s, target: [{ name, rate: Number(size) / sum(l) }] }), w = job.work;
const d = design(w, wiring === 'rule' ? { how: 'given', wiring: 'rule' } : {}), v = judge(d, w, { arms: job.arms, cycle: job.cycle });
console.log(JSON.stringify(w.tools), d.w, d.h, '폭', d.channel.w, '산출', v.goods.map((g) => (100 * g.got / g.want).toFixed(1)).join(' '), '분', v.minutes.toFixed(1), '채우는 중', v.filling);
w.tasks.forEach((t, i) => console.log(i, job.tasks[i].recipe.name, `${t.w}x${t.h}`, '받음', t.takes.map((f) => `${job.goods[f.good]} ${f.rate.toFixed(2)}`).join(' + '), '냄', t.gives.map((f) => `${job.goods[f.good]} ${f.rate.toFixed(2)}`).join(' + ')));
for (const p of d.net.parts) { const ms = d.ents.filter((e) => e.kind === 'machine' && e.part === p.id); console.log(`모듈 ${p.id} 일 ${p.task} 기계 ${ms.length}`, ms.map((e) => `돎 ${(100 * (v.sim.use.get(e) ?? 0)).toFixed(0)} 없음 ${(100 * (v.sim.starved.get(e) ?? 0)).toFixed(0)} 막힘 ${(100 * (v.sim.blocked.get(e) ?? 0)).toFixed(0)}`).join(' | ')); }
console.log(d.net.nets.map((n) => `${n.id}:${job.goods[n.good]} ${n.flow.toFixed(2)}/초 ${n.from.join('+')}→${n.to.join('+')}`).join('\n'));
