import { appendFileSync, readFileSync } from 'node:fs';
import { judge } from '../src/check/judge';
import { design } from '../src/layout/design';
import { LayoutError, loadsOf, sum } from '../src/layout/work';
import { machinesFor, vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
/**
 * 바닐라의 모든 레시피를 지어 본다: all.ts <갈래> 0 <간격> <단계들> <깊이들> <깊이마다 기계 수> [기록할 파일]
 * 단계 · 깊이 · 기계 수는 쉼표로 잇는다. 양은 기계가 모두 합해 그 수쯤 필요하게 정한다. `MIN` 은 한 배치를 가장 오래 돌릴 게임 시간(분),
 * `ONLY` 는 지을 것만 적은 파일("레시피 단계 깊이" 의 배열).
 */
const [from, , by] = process.argv.slice(2, 5).map(Number), [tiers, depths, sizes, file] = process.argv.slice(5), c = vanillaCatalog();
const only = process.env.ONLY ? new Set(JSON.parse(readFileSync(process.env.ONLY, 'utf8')) as string[]) : null;
const list = tiers.split(',').flatMap((tier) => depths.split(',').flatMap((depth, k) => [...c.recipes.values()].filter((r) => machinesFor(c, r).length && (!only || only.has(`${r.name} ${tier} ${depth}`))).map((r) => {
  const name = r.out[0].name, make = defaultMake(c, [name], depth as Depth), size = Number(sizes.split(',')[k]); make.set(name, r.name);
  const s = { ...tierSettings(c, tier as Tier, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work), rate = l ? size / sum(l) : 1;
  return { r, tier, depth, size, rate, job: toJob(c, { ...s, target: [{ name, rate }] }) };
})));
// 드물게 나오는 물건이 오래 걸린다 — 갈래마다 고르게 나눠 먼저 한다
list.sort((a, b) => a.rate - b.rate);
for (let i = from; i < list.length; i += by) {
  const { r, tier, depth, size, rate, job } = list[i], t0 = performance.now(), base = { recipe: r.name, tier, depth, rate, tasks: job.tasks.length };
  let row: Record<string, unknown>;
  try {
    const d = design(job.work), t1 = performance.now(), v = judge(d, job.work, { arms: job.arms, cycle: job.cycle, limit: Number(process.env.MIN ?? 600) }), ms = d.ents.filter((e) => e.kind === 'machine');
    row = { ...base, state: v.faults.length ? '규칙' : v.ok ? '좋음' : '모자람', parts: d.net.parts.length, nets: d.net.nets.length, machines: ms.length, need: size, w: d.w, h: d.h, core: sum(ms.map((e) => e.w * e.h)), width: d.channel.w, crowd: d.crowd, tries: d.tries, laid: d.laid, islands: d.seats.filter((x) => x.block.open).length, got: Math.min(...v.goods.map((g) => g.got / g.want)), minutes: v.minutes, filling: v.filling, ms: Math.round(t1 - t0), fault: v.faults[0] ?? null };
    if (row.state !== '좋음') console.log(row.state, `${tier}/${depth}`, r.name, `${((row.got as number) * 100).toFixed(1)}%`, `묶음 ${row.parts}`, `${v.minutes.toFixed(0)}분`, v.filling ? '채우는 중' : '', JSON.stringify(v.faults[0] ?? ''));
  } catch (e) { row = { ...base, state: e instanceof LayoutError ? e.code : '오류', ms: Math.round(performance.now() - t0) }; console.log('실패', `${tier}/${depth}`, r.name, (e as Error).message); }
  console.log(`@${row.state}`);
  if (file) appendFileSync(file, JSON.stringify(row) + '\n');
}
