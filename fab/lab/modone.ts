import { judge } from '../src/check/judge';
import { design } from '../src/layout/design';
import { plansOf } from '../src/layout/face';
import { LayoutError, loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
/** 모드 레시피 하나를 지어 자세히 본다: modone.ts 0 0 1 <단계> <깊이> <기계 수> <레시피> … */
const [kit, depth, size, ...names] = process.argv.slice(5), c = modCatalog(process.env.DATA);
for (const rn of names) {
  const r = c.recipes.get(rn)!, name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name, make = makeOf(c, r, name, Number(depth)), place = placeOf(c, r), s = { ...kitOf(c, kit as Kit, place, make), make };
  const l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work), rate = l ? Number(size) / sum(l) : 1, job = toJob(c, { ...s, target: [{ name, rate }] }), { tools } = job.work, ko = (g: number) => c.goods.get(job.goods[g])?.ko ?? job.goods[g];
  console.log(`■ ${r.ko} (${rn}) ${rate.toFixed(3)}/s · 벨트 ${tools.belt}/s · 팔 ${tools.arm.map((a) => a.toFixed(1)).join(' · ')}/s`);
  job.work.tasks.forEach((t, i) => { const p = plansOf(t, job.work.fluid, tools), top = Math.max(0, ...p.map((x) => x.use)); console.log(`   ${job.tasks[i].recipe.ko} · ${job.tasks[i].machine.ko} ${t.w}×${t.h} · 받음 ${t.takes.map((f) => `${ko(f.good)} ${f.rate.toFixed(2)}`).join(' · ')} · 냄 ${t.gives.map((f) => `${ko(f.good)} ${f.rate.toFixed(2)}`).join(' · ')} · 꼴 ${p.length}개 가동 ${top.toFixed(2)} 담는 양 ${Math.max(0, ...p.filter((x) => x.use >= top - 1e-6).map((x) => x.most)).toFixed(2)}대`); });
  try {
    const t0 = performance.now(), d = design(job.work), t1 = performance.now(), v = judge(d, job.work, { arms: job.arms, cycle: job.cycle }), ms = d.ents.filter((e) => e.kind === 'machine');
    console.log(`   묶음 ${d.net.parts.length} · 기계 ${ms.length} · 줄 ${d.net.nets.length} · ${d.w}×${d.h} · 통로 ${d.channel.w}/${d.crowd} 시도 ${d.tries} · ${(t1 - t0).toFixed(0)}ms · 산출 ${(100 * Math.min(...v.goods.map((g) => g.got / g.want))).toFixed(1)}% ${v.ok ? '좋음' : '모자람'} · 규칙 ${v.faults.length} · 게임 ${v.minutes.toFixed(0)}분${v.filling ? ' 채우는 중' : ''}`, JSON.stringify(v.faults[0] ?? ''));
    for (const [i, t] of job.tasks.entries()) { const us = [...v.sim.use].filter(([e]) => e.task === i), avg = (f: (e: (typeof ms)[number]) => number) => (100 * us.reduce((a, [e]) => a + f(e), 0)) / us.length; if (us.length) console.log(`     ${t.recipe.ko} × ${us.length} · 가동 ${avg((e) => v.sim.use.get(e)!).toFixed(0)}% · 재료 기다림 ${avg((e) => v.sim.starved.get(e) ?? 0).toFixed(0)}% · 산출 막힘 ${avg((e) => v.sim.blocked.get(e) ?? 0).toFixed(0)}% · 모자란 것 ${[...new Set(us.flatMap(([e]) => [...(v.sim.lack.get(e) ?? [])].filter(([, n]) => n > 0.03).map(([g]) => ko(g))))].join(' · ') || '-'}`); }
    for (const st of d.seats.slice(0, 3)) if (st.block.plan) console.log(`     꼴: 위 ${st.block.plan.X.lines.map((x) => `${x.dir} ${ko(x.a)}${x.b === null ? '' : `+${ko(x.b)}`}`).join(' / ') || '-'} (팔 ${JSON.stringify(st.block.plan.X.arms)}) · 아래 ${st.block.plan.Y.lines.map((x) => `${x.dir} ${ko(x.a)}${x.b === null ? '' : `+${ko(x.b)}`}`).join(' / ') || '-'} (팔 ${JSON.stringify(st.block.plan.Y.arms)}) · 맡은 일 ${st.part.load.toFixed(2)}대 · 놓은 기계 ${st.block.machines}`); else console.log('     따로 놓은 기계');
  } catch (e) { console.log('   실패', e instanceof LayoutError ? `${e.code} #${e.task}` : (e as Error).stack); }
}
