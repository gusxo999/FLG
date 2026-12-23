import { begin } from '../src/check/sim';
import type { Ent } from '../src/layout/block';
import type { Task } from '../src/layout/work';
/** 한 레인(또는 두 레인)에 실린 한 물건을, `at` 칸마다 선 팔들이 집는 양 */
function got(at: number[], lanes: 1 | 2, belt: number, ticks: number, hand: number, far = false, w = 9): number {
  const task: Task = { w, h: 3, ports: [], powered: true, takes: [{ good: 0, rate: Math.ceil(belt * 1.2) }], gives: [] };
  const ents: Ent[] = [{ kind: 'machine', x: 0, y: 0, w, h: 3, dir: 0, task: 0 }], y = far ? 5 : 4;
  for (const x of at) ents.push({ kind: 'arm', x, y: 3, w: 1, h: 1, dir: 0, ...(far ? { far: true } : {}) } as Ent);
  for (let x = -7; x < w; x++) ents.push({ kind: 'belt', x, y, w: 1, h: 1, dir: 1 });
  const gates = [{ good: 0, fluid: false, out: false, flow: belt, x: -7, y, dir: 1 as 0 | 1 | 2, net: 0 }];
  if (lanes === 1) { for (let k = 1; k <= 3; k++) ents.push({ kind: 'belt', x: -6, y: y + k, w: 1, h: 1, dir: 0 }); gates[0] = { ...gates[0], x: -6, y: y + 3, dir: 0 }; }
  const arm = { ticks, stack: hand }, run = begin({ ents, gates, work: { tasks: [task], fluid: [false] }, belt, arms: [arm, arm], cycle: [60], beltHop: 5, pipeHop: 10 });
  run(60 * 60); const r = run(60 * 200);
  return [...r.use.values()][0] * task.takes[0].rate;
}
const ways: number[][] = [[4], [3, 4], [2, 4], [1, 4], [0, 4], [2, 3, 4], [0, 2, 4], [0, 1, 4], [0, 3, 4], [1, 2, 4], [1, 2, 3, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4]];
for (const at of ways) console.log(JSON.stringify(at).padEnd(14), '한 레인', got(at, 1, 90, 16, 12).toFixed(1), '· 두 레인', got(at, 2, 90, 16, 12).toFixed(1));
