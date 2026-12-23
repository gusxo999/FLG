import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { begin } from '../src/check/sim';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { machinesFor, vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';

/**
 * 제 양을 낸다고 판정한 배치를 오래 재어도 그런가: long.ts <갈래> 0 <간격> <all.ts 의 결과> <기록할 파일>
 *
 * 판정은 완제품 열 개가 나올 시간을 잰다. 드물게 나오는 완제품은 그 안에 하나가 더 나왔느냐로 1할이 갈린다. 여기서는 판정이 끝난
 * 때부터 다섯 개가 나올 만큼 더 돌려 두고, 이어서 서른 개가 나올 시간(적어도 20분)을 이백 토막으로 나눠 쌓인 양을 잰다. 빠르기는 쌓인
 * 양에 맞춘 직선의 기울기다 — 처음과 끝에 하나가 걸렸느냐로 갈리지 않는다. `HOW=rule` 이면 규칙만으로 지은 배치를 잰다.
 * 게임 시간으로 `MAX` 분(없으면 120)이 넘게 걸릴 것은 재지 않는다.
 * `AGAIN=1` 이면 기록한 파일에서 99% 에 못 미친 것만 여섯 배 뒤로 미뤄 다시 재고 그 줄을 고친다 — 아직 채우는 중이었는지 본다.
 */
const [from, , by] = process.argv.slice(2, 5).map(Number), [source, file] = process.argv.slice(5), c = vanillaCatalog(), sizes = { basic: 25, raw: 25, one: 6 };
type Row = { recipe: string; tier: Tier; depth: Depth; state: string; minutes: number; got: number };
const lines = <T,>(f: string) => readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as T), key = (r: { recipe: string; tier: string; depth: string }) => `${r.recipe}|${r.tier}|${r.depth}`;
const past = process.env.AGAIN ? lines<Row & { was: number; first?: number; after: number }>(file) : [], short = new Map(past.filter((r) => r.got < 0.99).map((r) => [key(r), r]));
const rows = lines<Row>(source).filter((r) => !process.env.AGAIN || short.has(key(r))).map((r) => (process.env.AGAIN ? { ...r, minutes: r.minutes * 6 } : r));
const jobs = rows.filter((r) => machinesFor(c, c.recipes.get(r.recipe)!).length && r.minutes).map((row) => {
  const r = c.recipes.get(row.recipe)!, name = r.out[0].name, make = defaultMake(c, [name], row.depth); make.set(name, r.name);
  const s = { ...tierSettings(c, row.tier, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work), job = toJob(c, { ...s, target: [{ name, rate: l ? sizes[row.depth] / sum(l) : 1 }] });
  return { row, job, long: row.minutes + 5 / job.work.want[0].rate / 60 + Math.max(20, 30 / job.work.want[0].rate / 60) };
}).filter((j) => process.env.AGAIN || j.long <= Number(process.env.MAX ?? 120)).sort((a, b) => b.long - a.long);
for (let i = from; i < jobs.length; i += by) {
  const { row, job } = jobs[i], w = job.work, d = design(w, process.env.HOW === 'rule' ? { how: 'given', wiring: 'rule' } : {}), t0 = performance.now(), want = w.want[0];
  const run = begin({ ents: d.ents, gates: d.gates, work: w, belt: w.tools.belt, arms: job.arms, cycle: job.cycle, beltHop: w.tools.beltHop, pipeHop: w.tools.pipeHop });
  run(Math.ceil((row.minutes + 5 / want.rate / 60) * 3600));
  const K = 200, step = Math.max(6 * 60, Math.ceil(1800 / want.rate / K)), span = K * step;
  let sum0 = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (let k = 0; k < K; k++) {
    const sim = run(step);
    for (const [e, u] of sim.use) { const t = w.tasks[e.task!]; for (const f of t.gives) if (f.good === want.good) sum0 += (u * f.rate * step) / 60; if (w.maker[want.good] === e.task) for (const f of t.takes) if (f.good === want.good) sum0 -= (u * f.rate * step) / 60; }
    const x = ((k + 1) * step) / 60; sx += x; sy += sum0; sxx += x * x; sxy += x * sum0;
  }
  const got = (K * sxy - sx * sy) / (K * sxx - sx * sx);
  const out = { recipe: row.recipe, tier: row.tier, depth: row.depth, was: row.got, got: got / want.rate, after: row.minutes, span: span / 3600, sec: Math.round((performance.now() - t0) / 1000) };
  console.log(`@${out.got >= 0.99 ? '좋음' : '모자람'}`); if (out.got < 0.99) console.log(`${row.tier}/${row.depth} ${row.recipe} ${(row.got * 100).toFixed(1)}% → ${(out.got * 100).toFixed(1)}% (${out.span.toFixed(0)}분)`);
  const old = short.get(key(row));
  if (old) { Object.assign(old, { ...out, was: old.was, first: old.first ?? old.got, again: true }); writeFileSync(file, past.map((r) => JSON.stringify(r)).join('\n') + '\n'); } else appendFileSync(file, JSON.stringify(out) + '\n');
}
