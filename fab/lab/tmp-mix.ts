import { guessArms, judge } from '../src/check/judge';
import { design } from '../src/layout/design';
import type { Task, Work } from '../src/layout/work';
const outs = process.argv[2].split(',').map(Number), n = 2 + outs.length;
const task: Task = { w: 5, h: 5, takes: [{ good: 0, rate: 1 }, { good: 1, rate: 1 }], gives: outs.map((rate, i) => ({ good: 2 + i, rate, lot: Math.max(1, rate) })), ports: [], powered: true };
const w: Work = { fluid: Array(n).fill(false), tasks: [task], maker: [-1, -1, ...outs.map(() => 0)], want: [{ good: 2, rate: 5 * outs[0] }], tools: { belt: 30, beltHop: 7, pipeHop: 10, arm: [6, 3], hand: [3, 3], pole: { cover: 3, wire: 9 } } };
const d = design(w), v = judge(d, w, { arms: guessArms(w), cycle: [60] });
console.log('외딴', d.seats.map((s) => s.block.open), '좋음', v.ok, v.goods, v.minutes, v.faults, v.sim.strays, '가동', [...v.sim.use.values()].map((x) => x.toFixed(2)).join(' '), '막힘', [...v.sim.blocked.values()].map((x) => x.toFixed(2)).join(' '), '묶음', d.net.parts.map((p) => p.load), '줄', d.net.nets.map((x) => `${x.good}:${x.flow}`).join(' '), JSON.stringify(d.seats[0].block.plan?.Y), guessArms(w));
