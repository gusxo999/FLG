/**
 * 레인 하나에 기계 n 대가 나란히 싣는다. 팔이 얼마나 바쁘고 레인이 얼마나 차면 기계가 밀리기 시작하나.
 *
 * 식: 끝 기계 앞을 지나는 빈자리는 1초에 `레인 − (전체 − r)`. 팔이 도는 동안(전체 시간의 u) 지나간 빈자리는 못 쓴다.
 * 그래서 `전체 ≤ 레인 − r·u/(1−u)` 여야 밀리지 않는다 (r 한 대의 양 · u 팔이 바쁜 비율).
 */
import type { Ent } from '../src/layout/block';
import type { Task } from '../src/layout/work';
import { simulate } from '../src/check/sim';

const belt = 30, lane = belt / 2;
function run(n: number, r: number, stack: number, ticks: number, cycle: number): number {
  const task: Task = { w: 3, h: 3, ports: [], powered: true, takes: [{ good: 0, rate: r }], gives: [{ good: 1, rate: r }] };
  const ents: Ent[] = [], boxes: { x: number; y: number; gives?: number }[] = [];
  for (let i = 0; i < n; i++) {
    ents.push({ kind: 'machine', x: 3 * i, y: 2, w: 3, h: 3, dir: 0, task: 0 }, { kind: 'arm', x: 3 * i + 1, y: 5, w: 1, h: 1, dir: 2 });
    for (let k = 0; k < 3; k++) { ents.push({ kind: 'arm', x: 3 * i + k, y: 1, w: 1, h: 1, dir: 2 }); boxes.push({ x: 3 * i + k, y: 0, gives: 0 }); }
  }
  for (let x = 0; x < 3 * n; x++) ents.push({ kind: 'belt', x, y: 6, w: 1, h: 1, dir: 1 });
  const gate = { good: 1, fluid: false, out: true, flow: 0, x: 3 * n - 1, y: 6, dir: 1 as const, net: 0 };
  const res = simulate({ ents, gates: [gate], work: { tasks: [task], fluid: [false, false] }, belt, arms: [{ ticks, stack }, { ticks, stack }], cycle: [cycle], beltHop: 5, pipeHop: 10 }, { ticks: 60 * 300, window: 60 * 200, boxes });
  return [...res.use.values()].reduce((a, b) => a + b, 0) / n;
}
console.log('u     s  n  레인참  안전식  한대평균가동');
let agree = 0, safeOk = 0, safe = 0, all = 0;
// 한 번에 p 개씩 만드는 기계 — 게임의 레시피는 한 번에 하나 이상을 낸다
const makes = [1, 2, 3, 5];
for (const u of [0.3, 0.5, 0.7, 0.8, 0.9, 0.97]) for (const stack of [1, 3]) {
  const ticks = stack === 1 ? 50 : 24, r = (u * stack * 60) / ticks, line: string[] = [];
  for (let n = 1; n * r <= lane * 1.0001; n++) {
    const total = n * r, limit = lane - (r * u) / (1 - u), ok = total <= limit + 1e-9;
    const use = Math.min(...makes.map((p) => run(n, r, stack, ticks, (60 * p) / r)));
    const full = use >= 0.985; all++;
    if (ok) { safe++; if (full) safeOk++; }
    if (ok === full) agree++;
    line.push(`${(total / lane * 100).toFixed(0)}%${ok ? '○' : '×'}${(use * 100).toFixed(0)}`);
  }
  console.log(u, stack, line.slice(-9).join('  '));
}
console.log(`식이 안전하다고 한 ${safe} 가운데 실제로 다 돈 것 ${safeOk} · 식과 실제가 같은 것 ${agree}/${all}`);
