import { begin } from '../src/check/sim';
import type { Ent } from '../src/layout/block';
import type { Task } from '../src/layout/work';
import { crew } from '../src/layout/face';
/** 한 레인에만 실린 한 물건을 팔 n 개가 집는다. side 0 = 왼쪽 레인, 1 = 오른쪽 레인. tail = 마지막 팔 뒤로 벨트가 몇 칸 더 있나. flip 이면 벨트가 반대로 흐른다 */
function got(n: number, side: 0 | 1, tail: number, belt: number, ticks: number, hand: number, flip: boolean): number {
  const task: Task = { w: 5, h: 3, ports: [], powered: true, takes: [{ good: 0, rate: Math.ceil(belt) }], gives: [] };
  const ents: Ent[] = [{ kind: 'machine', x: 0, y: 0, w: 5, h: 3, dir: 0, task: 0 }];
  for (let i = 0; i < n; i++) ents.push({ kind: 'arm', x: flip ? 4 - (5 - n) + 0 - i + 0 : i + (5 - n), y: 3, w: 1, h: 1, dir: 0 } as Ent);
  const y = 4, from = flip ? 10 : -6, dir = flip ? 3 : 1, last = flip ? 0 - tail : 4 + tail;
  // 팔은 흐름의 끝쪽에 모여 있다
  if (flip) { ents.splice(1); for (let i = 0; i < n; i++) ents.push({ kind: 'arm', x: i, y: 3, w: 1, h: 1, dir: 0 } as Ent); }
  for (let x = from; flip ? x >= last : x <= last; x += flip ? -1 : 1) ents.push({ kind: 'belt', x, y, w: 1, h: 1, dir: dir as 1 });
  // 옆에서 들어와 한 레인만 채운다 — 흐름의 오른쪽에서 들어오면 오른쪽 레인. 곧게 받치는 빈 벨트가 있어야 옆 진입이 된다
  ents.push({ kind: 'belt', x: from - (flip ? -1 : 1), y, w: 1, h: 1, dir: dir as 1 });
  const up = (side === 0) !== flip; // 동쪽으로 흐르면 왼쪽 레인은 북쪽
  for (let k = 1; k <= 3; k++) ents.push({ kind: 'belt', x: from, y: up ? y - k : y + k, w: 1, h: 1, dir: up ? 2 : 0 });
  const gate = { good: 0, fluid: false, out: false, flow: belt, x: from, y: up ? y - 3 : y + 3, dir: (up ? 2 : 0) as 0 | 2, net: 0 };
  const arm = { ticks, stack: hand }, run = begin({ ents, gates: [gate], work: { tasks: [task], fluid: [false] }, belt, arms: [arm, arm], cycle: [60], beltHop: 5, pipeHop: 10 });
  run(60 * 60); const r = run(60 * 200);
  return [...r.use.values()][0] * Math.ceil(belt);
}
const [belts, ts, hands] = process.argv.slice(2).map((s) => s.split(',').map(Number));
for (const belt of belts) for (const t of ts) for (const hand of hands) {
  const raw = (hand * 60) / t;
  for (const n of [1, 2, 3, 4]) {
    const say = Math.min(belt / 2, crew(n, raw * 0.9, hand, belt, 1, 1));
    const cells: string[] = [];
    for (const flip of [false, true]) for (const side of [0, 1] as const) for (const tail of [0, 1]) cells.push(got(n, side, tail, belt, t, hand, flip).toFixed(1));
    console.log(`벨트 ${belt} 팔 ${t}틱 손 ${hand} × ${n} (쉬지 않으면 ${(n * raw).toFixed(0)}): 셈 ${say.toFixed(1)} | 잰 것 ${cells.join(' ')}`);
  }
}
