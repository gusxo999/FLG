/**
 * 벨트 한 줄에서 팔 여럿이 기계 한 대에 재료를 대면 얼마나 대나.
 *
 * 기계는 몇 번 만들 만큼만 재료를 받는다. 빨리 만드는 일은 그 한도가 팔이 한 번에 드는 수보다 작을 수 있어서, 손이 커도 다 채우지 못한다.
 * 벨트에는 재료가 가득하고 산출은 막히지 않는다. feed.ts run [단계들] — 칸마다 *잰 가동률/셈한 가동률* 이고, 셈이 크면 ✗ 를 붙인다.
 */
import type { Ent } from '../src/layout/block';
import { armsFor, type Line } from '../src/layout/face';
import type { Task } from '../src/layout/work';
import { simulate } from '../src/check/sim';
import { vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Tier } from '../src/recipe/job';

/** `counts` 는 한 번 만드는 데 드는 수(하나면 두 레인에 같은 것, 둘이면 레인마다 하나). `own` 은 팔마다 집을 물건을 정할 때 */
export function fed(n: number, far: boolean, arms: [{ ticks: number; stack: number }, { ticks: number; stack: number }], belt: number, counts: number[], cycle: number, own?: (i: number) => number): number {
  const task: Task = { w: 5, h: 3, ports: [], powered: true, takes: counts.map((k, i) => ({ good: i, rate: (k * 60) / cycle })), gives: [] };
  const ents: Ent[] = [{ kind: 'machine', x: 0, y: 0, w: 5, h: 3, dir: 0, task: 0 }], y = far ? 5 : 4;
  for (let i = 0; i < n; i++) ents.push({ kind: 'arm', x: i, y: 3, w: 1, h: 1, dir: 0, ...(far ? { far: true } : {}), ...(own ? { filter: own(i) } : {}) } as Ent);
  // 두 물건이면 위아래에서 옆으로 들어와 레인을 하나씩 쓴다
  const x0 = -6, two = counts.length > 1;
  for (let x = x0; x < 5; x++) ents.push({ kind: 'belt', x, y, w: 1, h: 1, dir: 1 });
  if (two) for (let k = 1; k <= 3; k++) ents.push({ kind: 'belt', x: x0, y: y - k, w: 1, h: 1, dir: 2 }, { kind: 'belt', x: x0, y: y + k, w: 1, h: 1, dir: 0 });
  const gates = two ? [{ good: 0, fluid: false, out: false, flow: belt / 2, x: x0, y: y - 3, dir: 2 as const, net: 0 }, { good: 1, fluid: false, out: false, flow: belt / 2, x: x0, y: y + 3, dir: 0 as const, net: 1 }] : [{ good: 0, fluid: false, out: false, flow: belt, x: x0, y, dir: 1 as const, net: 0 }];
  const res = simulate({ ents, gates, work: { tasks: [task], fluid: counts.map(() => false) }, belt, arms, cycle: [cycle], beltHop: 5, pipeHop: 10 }, { ticks: 60 * 400, window: 60 * 300 });
  return [...res.use.values()][0];
}
if (process.argv[2] === 'run') {
  const c = vanillaCatalog(), make = defaultMake(c, ['iron-gear-wheel'], 'one');
  for (const tier of (process.argv[3] ?? 'low,mid,high').split(',') as Tier[]) {
    const { arms, work } = toJob(c, { ...tierSettings(c, tier, make), make, target: [{ name: 'iron-gear-wheel', rate: 1 }] }), { tools } = work;
    console.log(`${tier}: 가까운 팔 ${JSON.stringify(arms[0])} 먼 팔 ${JSON.stringify(arms[1])} 벨트 ${tools.belt}`);
    for (const counts of [[1], [2], [4], [3, 1], [1, 1], [10, 2]]) for (const cycle of [12, 24, 40, 60, 120]) {
      const line: Line = { dir: 'in', a: 0, b: counts.length > 1 ? 1 : null, rateA: (counts[0] * 60) / cycle, rateB: ((counts[1] ?? 0) * 60) / cycle };
      const cells = [false, true].map((far) => [1, 2, 3].map((n) => {
        const v = fed(n, far, arms, tools.belt, counts, cycle), k = far ? 1 : 0, one = { ...tools, arm: [tools.arm[k], 0] as [number, number], hand: [tools.hand[k], 1] as [number, number] };
        // 팔 n 개로 낼 수 있다고 셈한 가동률. 레인이 나르는 양을 넘을 수는 없다
        const lane = tools.belt / (counts.length > 1 ? 2 * Math.max(line.rateA, line.rateB) : line.rateA), say = Math.min(lane, armsFor([line], n, one).use);
        return `${(v * 100).toFixed(0)}/${(say * 100).toFixed(0)}${v < say * 0.97 ? '✗' : ''}`;
      }).join(' '));
      console.log(`  재료 ${counts.join('+')} · ${cycle}틱: 가까운 팔 1·2·3개 ${cells[0]} | 먼 팔 ${cells[1]}`);
    }
  }
}
