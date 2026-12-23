import { appendFileSync } from 'node:fs';
import { judge } from '../src/check/judge';
import { faults } from '../src/check/rules';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { machinesFor, vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
import type { Seating } from '../src/layout/place';
/**
 * 묶음의 차례를 찾지 않아도 배치가 되나: order.ts <갈래> 0 <간격> <단계> <깊이> <기계 수> <search|given|random> [기록할 파일]
 * `QUICK=1` 이면 시간으로 돌려 보지 않고 규칙만 본다.
 */
const [from, , by] = process.argv.slice(2, 5).map(Number), [tier, depth, size, how, file] = process.argv.slice(5);
const c = vanillaCatalog(), list = [...c.recipes.values()].filter((r) => machinesFor(c, r).length).sort((a, b) => a.name < b.name ? -1 : 1);
for (let i = from; i < list.length; i += by) {
  const r = list[i], name = r.out[0].name, make = defaultMake(c, [name], depth as Depth); make.set(name, r.name);
  const s = { ...tierSettings(c, tier as Tier, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work);
  const job = toJob(c, { ...s, target: [{ name, rate: l ? Number(size) / sum(l) : 1 }] }), t0 = performance.now();
  let row: Record<string, unknown> = { recipe: r.name, tier, depth, how };
  try {
    const d = design(job.work, { how: how as Seating, wiring: 'search' }), ms = performance.now() - t0, v = process.env.QUICK ? { faults: faults(d, job.work), ok: true, goods: [], minutes: 0 } : judge(d, job.work, { arms: job.arms, cycle: job.cycle });
    row = { ...row, state: v.faults.length ? '규칙' : v.ok ? '좋음' : '모자람', parts: d.net.parts.length, w: d.w, h: d.h, width: d.channel.w, crowd: d.crowd, tries: d.tries, laid: d.laid, got: Math.min(...v.goods.map((g) => g.got / g.want)), minutes: v.minutes, ms: Math.round(ms) };
    if (row.state !== '좋음') console.log(JSON.stringify(row), JSON.stringify(v.faults[0] ?? ''));
  } catch (e) { row = { ...row, state: String((e as Error).message), ms: Math.round(performance.now() - t0) }; console.log(JSON.stringify(row)); }
  console.log(`@${row.state}`);
  if (file) appendFileSync(file, JSON.stringify(row) + '\n');
}
