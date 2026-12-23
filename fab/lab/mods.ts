import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { judge } from '../src/check/judge';
import { design } from '../src/layout/design';
import { dice, LayoutError, loadsOf, sum } from '../src/layout/work';
import { isFluid, placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kept, kitOf, makeOf, modCatalog, type Kit } from './modset';
/**
 * 모드 레시피를 배치해 본다: mods.ts <갈래> 0 <간격> <단계들> <깊이들> <깊이마다 기계 수> [기록할 파일]
 * 단계는 low · mid · high, 깊이는 0(그 레시피만) · 1(바로 받는 재료까지) …. `DATA` 는 데이터 이름(k2se), `ONLY` 는 지을 것만 적은 파일("레시피 단계 깊이" 의 배열), `MIN` 은 가장 오래 돌릴 게임 시간(분), `LUCK` 은 들쭉날쭉한 산출을 뽑을 씨앗(없으면 늘 평균만큼 나온다). `WIRING=rule` 이면 묶음 밖을 찾지 않고 규칙만으로 짓는다. `HOLD=1` 이면 합격한 뒤에도 그때까지 걸린 만큼을 더 돌려, 그동안에도 99% 이상인지 본다.
 */
const [from, , by] = process.argv.slice(2, 5).map(Number), [kits, depths, sizes, file] = process.argv.slice(5), c = modCatalog(process.env.DATA);
const only = process.env.ONLY ? new Set(JSON.parse(readFileSync(process.env.ONLY, 'utf8')) as string[]) : null;
// `MUCH` 가 씨앗이면 만들 양을 0.3 ~ 3 배 사이에서 아무렇게나 정한다 — 셈이 경계에서도 맞나 본다
const roll = process.env.MUCH ? dice(Number(process.env.MUCH)) : null, much = () => (roll ? 0.3 + 2.7 * roll() : 1);
const list = kits.split(',').flatMap((kit) => depths.split(',').map(Number).flatMap((depth, k) => kept(c).filter((r) => !only || only.has(`${r.name} ${kit} ${depth}`)).map((r) => {
  // 만들 것 — 재료이면서 나오는 것보다는 새로 생기는 것을 고른다
  const name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name, make = makeOf(c, r, name, depth), place = placeOf(c, r), size = Number(sizes.split(',')[k]) * much();
  const s = { ...kitOf(c, kit as Kit, place, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work), rate = l ? size / sum(l) : 1;
  return { r, kit, depth, place, size, rate, job: toJob(c, { ...s, target: [{ name, rate }] }) };
})));
// 드물게 나오는 것일수록 오래 돌려야 한다. `QUICK=1` 이면 빨리 끝나는 것부터 본다
list.sort((a, b) => (process.env.QUICK ? b.rate - a.rate : a.rate - b.rate));
// `SKIP=1` 이면 이미 기록한 것은 건너뛴다 — 끊긴 뒤에 이어서 잰다
const had = new Set(process.env.SKIP && file && existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => { const x = JSON.parse(l); return `${x.recipe} ${x.tier} ${x.depth}`; }) : []);
for (let i = from; i < list.length; i += by) {
  if (had.has(`${list[i].r.name} ${list[i].kit} ${list[i].depth}`)) continue;
  const { r, kit, depth, place, size, rate, job } = list[i], t0 = performance.now(), top = job.work.tasks[0], solid = (l: { good: number }[]) => l.filter((f) => !job.work.fluid[f.good]).length;
  const base = { recipe: r.name, tier: kit, depth, place, rate, tasks: job.tasks.length, machine: job.tasks[0].machine.name, w: 0, h: 0, mw: top.w, mh: top.h, ins: solid(top.takes), outs: solid(top.gives), fluids: [...r.in, ...r.out].filter((x) => isFluid(c, x.name)).length, sides: [...new Set(top.ports.filter((p) => p.good >= 0).map((p) => p.side))].sort().join(''), most: Math.max(0, ...[...top.takes, ...top.gives].filter((f) => !job.work.fluid[f.good]).map((f) => f.rate)) / (job.work.tools.belt / 2) };
  let row: Record<string, unknown>;
  try {
    const d = design(job.work, process.env.WIRING === 'rule' ? { how: 'given', wiring: 'rule' } : {}), t1 = performance.now(), v = judge(d, job.work, { arms: job.arms, cycle: job.cycle, limit: Number(process.env.MIN ?? 600), hold: !!process.env.HOLD, ...(process.env.LUCK ? { luck: job.luck, seed: Number(process.env.LUCK) } : {}) }), ms = d.ents.filter((e) => e.kind === 'machine');
    const use = ms.map((e) => v.sim.use.get(e) ?? 0);
    row = { ...base, state: v.faults.length ? '규칙' : v.ok ? '좋음' : '모자람', parts: d.net.parts.length, nets: d.net.nets.length, machines: ms.length, need: size, w: d.w, h: d.h, core: sum(ms.map((e) => e.w * e.h)), width: d.channel.w, crowd: d.crowd, tries: d.tries, laid: d.laid, islands: d.seats.filter((x) => x.block.open).length, got: Math.min(...v.goods.map((g) => g.got / g.want)), low: Math.min(...use), minutes: v.minutes, filling: v.filling, ms: Math.round(t1 - t0), sim: Math.round(performance.now() - t1), fault: v.faults[0] ?? null };
  } catch (e) { row = { ...base, state: e instanceof LayoutError ? e.code : '오류', ms: Math.round(performance.now() - t0), ...(e instanceof LayoutError ? { at: e.task } : { why: String((e as Error).stack).slice(0, 300) }) }; }
  console.log(`@${kit}/${depth} ${row.state}`);
  if (file) appendFileSync(file, JSON.stringify(row) + '\n');
}
