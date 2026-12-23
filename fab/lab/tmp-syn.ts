import { design as was } from './tmp-old2/layout/design';
import { design as now } from './tmp-new/layout/design';
import { judge } from '../src/check/judge';
import type { Task, Work } from '../src/layout/work';
const task = (takes: [number, number][], good: number, rate: number, lot: number): Task => ({ w: 5, h: 5, ports: [], powered: true, takes: takes.map(([g, r]) => ({ good: g, rate: r })), gives: [{ good, rate, lot }] });
for (const rate of [4.43, 4.8, 5.2, 5.6]) for (const inner of [false, true]) {
  const w: Work = {
    fluid: Array(8).fill(false), maker: [0, 1, -1, -1, 2, -1, inner ? 3 : -1, -1], want: [{ good: 0, rate }],
    tasks: [task([[1, 80], [3, 10], [4, 80], [6, 40]], 0, 10, 1), task([[2, 10]], 1, 20, 2), task([[5, 10]], 4, 20, 2), ...(inner ? [task([[7, 5]], 6, 2.5, 1)] : [])],
    tools: { belt: 90, beltHop: 40, pipeHop: 30, arm: [40.5, 40.5], hand: [12, 12], pole: { cover: 4, wire: 9.75 } },
  };
  for (const [n, f] of [['전', was], ['뒤', now]] as const) for (const how of [{}, { how: 'given', wiring: 'rule' }] as const) {
    const d = f(w, how), v = judge(d, w, { arms: [{ ticks: 16, stack: 12 }, { ticks: 16, stack: 12 }], cycle: [6, 6, 6, 24].slice(0, w.tasks.length), hold: true });
    const st = d.seats.find((x) => x.part.task === 0)!, m = d.ents.find((e) => e.kind === 'machine' && e.task === 0)!, arms = d.ents.filter((e) => e.kind === 'arm' && e.part === st.part.id).map((e) => `${e.x - m.x},${e.y < m.y ? '위' : '아래'}${e.far ? '긴' : ''}${e.filter === undefined ? '' : '거' + e.filter}${e.good === undefined ? '' : '냄'}`).join(' ');
    console.log(rate, inner ? '빔도 안에서' : '', n, 'wiring' in how ? '규칙' : '찾기', v.goods.map((g) => (100 * g.got / g.want).toFixed(1)).join(), v.ok, '|', arms);
  }
}
