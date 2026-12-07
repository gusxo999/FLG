// The-Share-Deviation-Rule(옛 계획 작은-몫-규칙-고치기에서 옮김) — 팔마다 옮긴 양과, 놓는 칸의 레인이 멈춰 있던(밀림이 닿은) 몫을 시간 셈 안에서 읽는다 — 조건.md §11 의 판이 정말 범위의 끝에 서는지 보려고.
// 쓰는 법(저장소 뿌리에서): npx vite-node tempPlanDocs/The-Share-Deviation-Rule/팔마다-읽기.ts <items|amount> <앞에 버릴 초> <잴 초> <배치 이름…>
// 배치 이름은 `node factoriolayoutgen.mjs place … --as <이름>` 으로 둔 것. 놓는 칸이 멈춤 = 그 팔이 놓는 레인 칸에 물건이 있는데 벨트가 안 옮긴 걸음의 몫(2% 안팎은 놓는 걸음의 잡음).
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
  const W = Number(warm) * TICKS_PER_SECOND, S = Number(span) * TICKS_PER_SECOND;
  for (let t = 0; t < W; t++) sim.step();
  const arms = sim.g.arms.map((a, k) => ({ a, k })).filter(({ a }) => a.to.kind === 'belt' && a.from.kind === 'machine');
  const moved = new Float64Array(sim.g.arms.length), jam = new Float64Array(sim.g.arms.length), hold = new Float64Array(sim.g.arms.length);
  for (let t = 0; t < S; t++) {
    sim.step();
    for (const { a, k } of arms) {
      moved[k] += sim.armMoved[k];
      if (sim.armHand[k] > 1e-9) hold[k]++;
      const d = a.dropLane;
      if (sim.laneTotal[d] > 1e-9 && !sim.laneMoved[d]) jam[k]++;
    }
  }
  console.log(`=== ${name} (${unit} · ${warm}s 뒤 ${span}s)`);
  for (const { a, k } of arms.sort((p, q) => p.a.y - q.a.y)) {
    const m = sim.g.machines[(a.from as { m: number }).m];
    const line = a.name.startsWith('long') ? '줄 2' : '줄 1';
    console.log(`  자식 (${m.x},${m.y}) ${line} 팔 (${a.x},${a.y})  옮김 ${(moved[k] / Number(span)).toFixed(2)}/s  · 놓는 칸이 멈춤 ${(100 * jam[k] / S).toFixed(1)}% · 들고 기다림 ${(100 * hold[k] / S).toFixed(1)}%`);
  }
}
