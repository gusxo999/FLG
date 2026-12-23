import { crew, plansOf } from '../src/layout/face';
import type { Task, Tools } from '../src/layout/work';
const tools: Tools = { belt: 90, beltHop: 20, pipeHop: 20, arm: [40.5, 40.5], hand: [12, 12], pole: null };
console.log(crew(1, 40.5, 12, 90, 1, 1).toFixed(1), crew(1, 40.5, 12, 90, 1, 2).toFixed(1));
for (const rate of [12, 16, 20, 24, 28, 32, 36, 40, 44]) {
  const t: Task = { w: 3, h: 3, ports: [], powered: true, takes: [{ good: 0, rate }], gives: [{ good: 1, rate: 1, lot: 1 }] };
  const see = (inner: boolean) => plansOf(t, [false, false], tools, true, () => inner).map((p) => { const f = [p.X, p.Y].find((x) => x.lines.some((l) => l.a === 0))!; return `${f.lines.map((l) => l.a).join('/')}:${JSON.stringify(f.arms)}@${p.use.toFixed(2)}`; }).join(' ');
  console.log(rate, '밖', see(false), '| 안', see(true));
}
