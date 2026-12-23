import { judge } from '../src/check/judge';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
/** 묶음마다 꼴과 기계마다의 가동 — part.ts <레시피> <단계> <깊이> <기계 수> */
const [rn, tier, depth, size] = process.argv.slice(2), c = vanillaCatalog(), r = c.recipes.get(rn)!, name = r.out[0].name;
const make = defaultMake(c, [name], (depth ?? 'basic') as Depth); make.set(name, rn);
const s = { ...tierSettings(c, (tier ?? 'mid') as Tier, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work);
const job = toJob(c, { ...s, target: [{ name, rate: Number(size) / sum(l!) }] }), d = design(job.work), v = judge(d, job.work, { arms: job.arms, cycle: job.cycle });
console.log('산출', (v.goods[0].got / v.goods[0].want * 100).toFixed(1), '도구', JSON.stringify(job.work.tools));
for (const { part: p, block: b } of d.seats) {
  const face = (f: NonNullable<typeof b.plan>['X']) => `[${f.lines.map((x) => `${x.dir === 'in' ? '←' : '→'}${job.goods[x.a]}@${x.rateA.toFixed(1)}${x.b !== null ? `|${job.goods[x.b]}@${x.rateB.toFixed(1)}` : ''}`).join(' , ')} 팔 ${JSON.stringify(f.arms)}${f.taps.length ? ` 유체 ${f.taps.length}` : ''}]`;
  console.log(`#${p.id} ${job.tasks[p.task].recipe.ko} 몫 ${p.load.toFixed(2)} 기계 ${b.machines} 줄 ${b.rows} 최대 ${b.plan?.most.toFixed(2)} 가동 ${b.plan?.use.toFixed(2)}`, b.plan ? `X${face(b.plan.X)} Y${face(b.plan.Y)}` : '홀로');
  for (const e of d.ents) if (e.kind === 'machine' && e.part === p.id) console.log(`   (${e.x},${e.y}) 돎 ${(v.sim.use.get(e)! * 100).toFixed(0)} 없음 ${(v.sim.starved.get(e)! * 100).toFixed(0)} 막힘 ${(v.sim.blocked.get(e)! * 100).toFixed(0)}`, [...(v.sim.lack.get(e) ?? [])].map(([g, n]) => `${job.goods[g]}:${(n * 100).toFixed(0)}`).join(' '));
}
for (const n of d.net.nets) console.log(`줄 ${job.goods[n.good]} ${n.flow.toFixed(2)}/s ${n.from.join('+')} → ${n.to.join('+')}`);
