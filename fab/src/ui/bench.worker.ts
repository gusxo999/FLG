import { judge } from '../check/judge';
import type { Arm } from '../check/sim';
import { design, type Design, type Options } from '../layout/design';
import { LayoutError, type Work } from '../layout/work';

/**
 * 배치를 짓는 일꾼. **받는 것은 번호와 수뿐이다** — 레시피도 이름도 이 문을 넘어오지 않는다.
 */
export interface Ask { work: Work; arms: [Arm, Arm]; cycle: number[]; options: Options }
/** 판정을 화면으로 옮긴 꼴 — 기계마다의 값은 `ents` 의 번호로 적는다 */
export interface Report {
  ok: boolean;
  minutes: number;
  goods: { good: number; want: number; got: number }[];
  /** 놓인 것마다 — 돈 비율 · 재료를 기다린 비율 · 산출이 막힌 비율. 기계가 아니면 NaN */
  use: Float32Array;
  dry: Float32Array;
  full: Float32Array;
  /** 기다린 기계마다 가장 오래 기다린 물건 */
  lack: Int32Array;
  /** 드나드는 곳(`gates` 의 차례)마다 1초에 나간 양 */
  out: Float32Array;
  faults: { rule: string; x: number; y: number }[];
}
export type Tell =
  | { kind: 'design'; design: Design }
  | { kind: 'running'; minutes: number; done: number }
  | { kind: 'report'; report: Report; ms: number }
  | { kind: 'fail'; code: string; task: number };

const tell = (t: Tell) => (self as unknown as Worker).postMessage(t);

self.onmessage = ({ data: { work, arms, cycle, options } }: MessageEvent<Ask>) => {
  try {
    const d = design(work, options), t0 = performance.now();
    tell({ kind: 'design', design: d });
    const v = judge(d, work, { arms, cycle, hold: true, onSpan: (minutes, done) => tell({ kind: 'running', minutes, done }) });
    const by = (m: Map<unknown, number>) => Float32Array.from(d.ents, (e) => m.get(e) ?? NaN);
    const lack = Int32Array.from(d.ents, (e) => { const l = v.sim.lack.get(e); return l ? [...l].sort((a, b) => b[1] - a[1])[0][0] : -1; });
    tell({
      kind: 'report', ms: performance.now() - t0,
      report: { ok: v.ok, minutes: v.minutes, goods: v.goods, use: by(v.sim.use), dry: by(v.sim.starved), full: by(v.sim.blocked), lack, out: Float32Array.from(d.gates, (g) => v.sim.out.get(g) ?? NaN), faults: v.faults.map(({ rule, x, y }) => ({ rule, x, y })) },
    });
  } catch (e) {
    if (e instanceof LayoutError) tell({ kind: 'fail', code: e.code, task: e.task });
    else { tell({ kind: 'fail', code: 'input', task: -1 }); throw e; }
  }
};
