import { judge } from '../src/check/judge';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
/** 레시피 하나를 지어 본다 — one.ts <레시피> <단계> <깊이> <기계 수> */
const [rn, tier, depth, size] = process.argv.slice(2), c = vanillaCatalog(), r = c.recipes.get(rn)!, name = r.out[0].name;
const make = defaultMake(c, [name], (depth ?? 'basic') as Depth); make.set(name, rn);
const s = { ...tierSettings(c, (tier ?? 'mid') as Tier, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work);
const rate = l ? Number(size ?? 25) / sum(l) : 1, job = toJob(c, { ...s, target: [{ name, rate }] }), t0 = performance.now();
const d = design(job.work), t1 = performance.now(), v = judge(d, job.work, { arms: job.arms, cycle: job.cycle });
console.log(`${r.ko} ${rate.toFixed(3)}/s · 묶음 ${d.net.parts.length} · 기계 ${d.ents.filter((e) => e.kind === 'machine').length} · ${d.w}x${d.h} · 통로 ${d.channel.w}/${d.crowd} 시도 ${d.tries} · ${(t1 - t0).toFixed(0)}ms · 산출 ${(v.goods[0].got / v.goods[0].want * 100).toFixed(1)}% ${v.ok ? '좋음' : '모자람'} 규칙 ${v.faults.length} 게임 ${v.minutes.toFixed(0)}분${v.filling ? ' 채우는 중' : ''}`, JSON.stringify(v.faults[0] ?? ''));
for (const [i, t] of job.tasks.entries()) { const us = [...v.sim.use].filter(([e]) => e.task === i); if (us.length) console.log('  ', t.recipe.ko, '×', us.length, t.machine.ko, '가동', (us.reduce((a, b) => a + b[1], 0) / us.length * 100).toFixed(0) + '%', '막힘', (us.reduce((a, [e]) => a + (v.sim.blocked.get(e) ?? 0), 0) / us.length * 100).toFixed(0) + '%', '모자란 것', [...new Set(us.flatMap(([e]) => [...(v.sim.lack.get(e) ?? [])].filter(([, n]) => n > 0.05).map(([g]) => job.goods[g])))].join(' ') || '-'); }
console.log('  나가는 것', [...v.sim.out].map(([g, n]) => `${job.goods[g.good]} ${n.toFixed(3)}`).join(' · '));
