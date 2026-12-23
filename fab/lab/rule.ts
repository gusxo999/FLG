import { appendFileSync } from 'node:fs';
import { judge } from '../src/check/judge';
import { faults } from '../src/check/rules';
import { design } from '../src/layout/design';
import { LayoutError, loadsOf, sum } from '../src/layout/work';
import { machinesFor, vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';

/**
 * 모듈 밖의 일(자리와 배선)을 찾지 않고 규칙만으로 지을 수 있나: rule.ts <갈래> 0 <간격> <단계들> <깊이들> <깊이마다 기계 수> [기록할 파일] [레시피]
 * 짓는 법은 `src/layout/rule.ts` 에 있다. `MIN` 은 한 배치를 가장 오래 돌릴 게임 시간(분)이다. 0 이면 돌리지 않고 규칙만 본다.
 * `HOW=search` 면 묶음의 차례만 앱처럼 찾는다.
 */
const [from, , by] = process.argv.slice(2, 5).map(Number), [tiers, depths, sizes, file, only] = process.argv.slice(5), c = vanillaCatalog();
const list = tiers.split(',').flatMap((tier) => depths.split(',').flatMap((depth, k) => [...c.recipes.values()].filter((r) => machinesFor(c, r).length && (!only || r.name === only)).map((r) => {
  const name = r.out[0].name, make = defaultMake(c, [name], depth as Depth), size = Number(sizes.split(',')[k]); make.set(name, r.name);
  const s = { ...tierSettings(c, tier as Tier, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work), rate = l ? size / sum(l) : 1;
  return { r, tier, depth, rate, job: toJob(c, { ...s, target: [{ name, rate }] }) };
})));
list.sort((p, q) => p.rate - q.rate);
for (let i = from; i < list.length; i += by) {
  const { r, tier, depth, job } = list[i], t0 = performance.now(), base = { recipe: r.name, tier, depth };
  let row: Record<string, unknown>;
  try {
    const d = design(job.work, { how: process.env.HOW === 'search' ? 'search' : 'given', wiring: 'rule' }), ms = Math.round(performance.now() - t0), v = process.env.MIN === '0' ? { faults: faults(d, job.work), ok: true, goods: [{ got: 1, want: 1 }], minutes: 0, filling: false } : judge(d, job.work, { arms: job.arms, cycle: job.cycle, limit: Number(process.env.MIN ?? 600) });
    row = { ...base, state: v.faults.length ? '규칙' : v.ok ? '좋음' : '모자람', parts: d.net.parts.length, w: d.w, h: d.h, width: d.channel.w, crowd: d.crowd, belts: d.ents.filter((e) => e.kind === 'belt' || e.kind === 'ug' || e.kind === 'splitter').length, got: Math.min(...v.goods.map((g) => g.got / g.want)), minutes: v.minutes, filling: v.filling, ms, fault: v.faults[0] ?? null };
    if (row.state !== '좋음') console.log(row.state, `${tier}/${depth}`, r.name, `${((row.got as number) * 100).toFixed(1)}%`, `모듈 ${row.parts}`, `${v.minutes.toFixed(0)}분`, v.filling ? '채우는 중' : '', JSON.stringify(v.faults.slice(0, 3)));
  } catch (e) { row = { ...base, state: e instanceof LayoutError ? e.message : '오류', ms: Math.round(performance.now() - t0) }; console.log('실패', `${tier}/${depth}`, r.name, (e as Error).message, e instanceof LayoutError ? '' : (e as Error).stack?.split('\n')[1]); }
  console.log(`@${row.state}`);
  if (file && file !== '-') appendFileSync(file, JSON.stringify(row) + '\n');
}
