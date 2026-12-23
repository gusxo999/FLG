/**
 * 기계 한 대에서 산출을 꺼내는 팔이 여럿이면 얼마나 꺼내나.
 *
 * 기계는 두 번 만든 만큼 쌓이면 멈춘다. 빨리 만드는 물건은 팔이 한 번 도는 동안 그 한도가 차므로, 팔을 늘려도 그만큼 늘지 않는다.
 * 벨트는 비어 있고 재료는 넉넉하다. 칸마다 `실제로 꺼낸 양 ÷ 팔 하나하나가 낼 수 있는 양의 합` 이다.
 */
import type { Ent } from '../src/layout/block';
import { drop, lift } from '../src/layout/face';
import type { Task } from '../src/layout/work';
import { simulate } from '../src/check/sim';
import { vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Tier } from '../src/recipe/job';

export function out(n: number, far: boolean, arms: [{ ticks: number; stack: number }, { ticks: number; stack: number }], belt: number, lot: number, cycle: number): number {
  const rate = (lot * 60) / cycle, task: Task = { w: 3, h: 3, ports: [], powered: true, takes: [], gives: [{ good: 0, rate }] };
  const ents: Ent[] = [{ kind: 'machine', x: 0, y: 0, w: 3, h: 3, dir: 0, task: 0 }], y = far ? 5 : 4;
  for (let i = 0; i < n; i++) ents.push({ kind: 'arm', x: i, y: 3, w: 1, h: 1, dir: 2, ...(far ? { far: true } : {}) } as Ent);
  for (let x = -1; x < 6; x++) ents.push({ kind: 'belt', x, y, w: 1, h: 1, dir: 1 });
  const gate = { good: 0, fluid: false, out: true, flow: 0, x: 5, y, dir: 1 as const, net: 0 };
  const res = simulate({ ents, gates: [gate], work: { tasks: [task], fluid: [false] }, belt, arms, cycle: [cycle], beltHop: 5, pipeHop: 10 }, { ticks: 60 * 400, window: 60 * 300 });
  return [...res.use.values()][0] * rate;
}
if (process.argv[1]?.includes('vite-node')) {
  const c = vanillaCatalog();
  for (const tier of ['low', 'mid', 'high'] as Tier[]) {
    const { arms, work } = toJob(c, { ...tierSettings(c, tier, defaultMake(c, ['iron-gear-wheel'], 'one')), make: defaultMake(c, ['iron-gear-wheel'], 'one'), target: [{ name: 'iron-gear-wheel', rate: 1 }] });
    console.log(`${tier}: 가까운 팔 ${JSON.stringify(arms[0])} 먼 팔 ${JSON.stringify(arms[1])}`);
    for (const far of [false, true]) for (const lot of [1, 2, 5]) for (const cycle of [12, 24, 40, 60, 120]) {
      const a = far ? 1 : 0, rate = (lot * 60) / cycle;
      console.log(`  ${far ? '먼' : '가까운'} 팔 · 한 번에 ${lot} · ${cycle}틱 (${rate.toFixed(1)}/s): ` + [1, 2, 3].map((n) => { const v = out(n, far, arms, work.tools.belt, lot, cycle), say = Math.min(rate, drop(lift(n, work.tools.arm[a], work.tools.hand[a], lot), work.tools.belt / 2)); return `팔 ${n} → ${v.toFixed(2)} (셈 ${say.toFixed(2)}${v < say * 0.97 ? ' ✗' : ''})`; }).join(' · '));
    }
  }
}
