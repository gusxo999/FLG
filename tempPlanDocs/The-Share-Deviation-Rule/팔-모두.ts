// 모든 팔(머신→벨트 싣기 · 벨트→머신 집기)이 옮긴 양 — 시간 셈 안에서. 잣대로만(2026-12-05 · 팔마다-읽기.ts 는 싣는 팔만 읽는다).
// 쓰는 법(저장소 뿌리에서): npx vite-node tempPlanDocs/The-Share-Deviation-Rule/팔-모두.ts <items|amount> <버릴 초> <잴 초> <배치 이름…>
import { FlowSim, TICKS_PER_SECOND } from '../../src/analysis/flow/simulate';
import { gridFromPayload, prototypesOf } from '../../src/layoutLink/codec';
import { readFileSync } from 'node:fs';
const [unit, warm, span, ...names] = process.argv.slice(2);
for (const name of names) {
  const raw = JSON.parse(readFileSync(`.factoriolayoutgen/layouts/${name}.json`, 'utf8'));
  const payload = raw.payload ?? raw;
  const grid = gridFromPayload(payload);
  const ctx = { ...prototypesOf(payload), inserterOverrides: payload.inserterOverrides, interiorBbox: payload.interiorBbox ?? null };
  const sim = new FlowSim(grid, ctx as never, { unit: unit as 'items' | 'amount' });
  const W = Number(warm) * TICKS_PER_SECOND, T = Number(span) * TICKS_PER_SECOND;
  for (let t = 0; t < W; t++) sim.step();
  const arms = sim.g.arms.map((a, k) => ({ a, k })).filter(({ a }) => a.to.kind === 'belt' || a.from.kind === 'belt');
  const moved = new Float64Array(sim.g.arms.length);
  for (let t = 0; t < T; t++) { sim.step(); for (const { k } of arms) moved[k] += sim.armMoved[k]; }
  console.log(`=== ${name} (${unit} · ${warm}s 뒤 ${span}s)`);
  for (const { a, k } of arms.sort((p, q) => p.a.y - q.a.y || p.a.x - q.a.x)) {
    const end = a.to.kind === 'belt' ? a.from : a.to;
    const m = sim.g.machines[(end as { m: number }).m];
    console.log(`  ${a.to.kind === 'belt' ? '싣기' : '집기'} 머신 (${m.x},${m.y}) 팔 ${a.name} (${a.x},${a.y})  ${(moved[k] / Number(span)).toFixed(3)}/s`);
  }
}
