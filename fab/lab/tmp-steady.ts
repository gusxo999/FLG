import { begin } from '../src/check/sim';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
/** 오래 돌린 뒤의 빠르기와, 모듈마다 돎 · 없음 · 막힘 · 무엇이 없나: tmp-steady.ts <레시피> <단계> <깊이> <기계 수> <데우는 분> <재는 분> */
const [rn, kit, depth, size, warm, span] = process.argv.slice(2), c = modCatalog(), r = c.recipes.get(rn)!, name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name;
const make = makeOf(c, r, name, Number(depth)); make.set(name, r.name);
const s = { ...kitOf(c, kit as Kit, placeOf(c, r), make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, job = toJob(c, { ...s, target: [{ name, rate: Number(size) / sum(l) }] }), w = job.work, d = design(w), t0 = performance.now();
const run = begin({ ents: d.ents, gates: d.gates, work: w, belt: w.tools.belt, arms: job.arms, cycle: job.cycle, beltHop: w.tools.beltHop, pipeHop: w.tools.pipeHop });
run.go(Number(warm) * 3600); const parts = 5, got: number[] = [];
let sim = run(1);
for (let k = 0; k < parts; k++) { sim = run(Math.round((Number(span) * 3600) / parts)); let g = 0; for (const [e, u] of sim.use) for (const f of w.tasks[e.task!].gives) if (f.good === w.want[0].good) g += u * f.rate; got.push((100 * g) / w.want[0].rate); }
console.log(rn, `1초에 ${w.want[0].rate.toExponential(3)}개 · 재는 동안 ${(w.want[0].rate * Number(span) * 60).toFixed(1)}개 몫`, '토막마다', got.map((v) => v.toFixed(2)).join(' '), '평균', (got.reduce((a, b) => a + b, 0) / parts).toFixed(2), `${((performance.now() - t0) / 1000).toFixed(0)}초`);
const pct = (v: number) => (100 * v).toFixed(1);
for (const p of d.net.parts) {
  const ms = d.ents.filter((e) => e.kind === 'machine' && e.part === p.id), t = w.tasks[p.task], avg = (f: Map<typeof ms[number], number>) => pct(ms.reduce((a, e) => a + (f.get(e) ?? 0), 0) / ms.length), lack = new Map<number, number>();
  for (const e of ms) for (const [g, n] of sim.lack.get(e) ?? []) lack.set(g, (lack.get(g) ?? 0) + n / ms.length);
  console.log(`모듈 ${p.id} ${job.goods[t.gives[0].good]} 기계 ${ms.length} 몫 ${p.load.toFixed(3)} 한 번 ${job.cycle[p.task].toFixed(1)}틱 · 돎 ${avg(sim.use)} 없음 ${avg(sim.starved)} 막힘 ${avg(sim.blocked)} · 없는 것 ${[...lack].map(([g, n]) => `${job.goods[g]} ${pct(n)}`).join(', ')}`);
}
