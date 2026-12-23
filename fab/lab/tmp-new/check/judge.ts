import type { Design } from '../layout/design';
import type { Work } from '../layout/work';
import { faults, type Fault } from './rules';
import { begin, type Arm, type Luck, type SimResult } from './sim';

export interface Verdict {
  faults: Fault[];
  /** 원하는 물건마다 — 만들어야 할 양과 실제로 만든 양(1초에) */
  goods: { good: number; want: number; got: number }[];
  /** 다 채웠나 — 규칙을 어긴 곳이 없고 원하는 양의 99% 이상 */
  ok: boolean;
  sim: SimResult;
  /** 게임 시간으로 몇 분 돌렸나. `hold` 로 판정해 합격했으면 원하는 양이 이어서 나오기 시작한 때 */
  minutes: number;
  /** 끝까지 벨트와 기계 속을 다 채우지 못했나 */
  filling: boolean;
}
export interface JudgeOptions { arms: [Arm, Arm]; cycle: number[]; /** 들쭉날쭉한 산출을 나올 때마다 뽑는다. 없으면 늘 평균만큼 */ luck?: Luck[][]; seed?: number; /** 게임 시간으로 가장 오래 돌려 보는 분 */ limit?: number; /** 합격한 뒤에도 그때까지 걸린 만큼을 더 돌려, 그동안의 평균도 원하는 양인지 본다 */ hold?: boolean; /** 한 번 잴 때마다 — 지난 시간(분)과 채운 비율 */ onSpan?: (minutes: number, done: number) => void }

/**
 * 배치 하나를 규칙과 시간으로 판정한다.
 *
 * 텅 빈 벨트가 차는 데 걸리는 시간은 배치마다 다르다. 그래서 정한 시간만 돌리지 않고, 원하는 양이 나오거나 어느 물건도 더 쌓이지
 * 않을 때까지 돌린다. 쌓이는 물건이 남아 있으면 아직 채우는 중이다.
 * 드물게 나오는 물건은 잠깐 재면 하나가 나왔느냐로 갈린다. 그래서 열 개가 나올 만큼의 시간을 이어서 잰다.
 * 쌓여 있던 중간재를 먼저 쓰느라 잠깐 많이 나왔다가 다시 떨어지는 배치도 있다. `hold` 면 그런 합격을 물리고 이어서 돌린다.
 */
export function judge(d: Design, work: Work, { arms, cycle, luck, seed, limit = 600, hold, onSpan }: JudgeOptions): Verdict {
  const bad = faults(d, work), run = begin({ ents: d.ents, gates: d.gates, work, belt: work.tools.belt, arms, cycle, luck, seed, beltHop: work.tools.beltHop, pipeHop: work.tools.pipeHop });
  // 가장 느린 기계가 스무 번은 돌 만큼을 한 번에 잰다
  const slow = Math.max(60, ...[...new Set(d.seats.map((s) => s.part.task))].map((t) => cycle[t])), span = Math.max(3 * 3600, Math.ceil(20 * slow));
  const keep = Math.max(1, ...work.want.map((w) => Math.ceil(600 / w.rate / span))), past: number[][] = [], most = Math.max(limit, (4 * keep * span) / 3600);
  let best = -1, still = 0, minutes = 0, had = run.stock();
  /** 원하는 양이 처음 나온 때와, 그 뒤로 잰 것의 합 */
  let since = -1, held: number[] = [], spans = 0;
  for (;;) {
    const sim = run(span);
    minutes += span / 3600;
    past.push(work.want.map((want) => {
      let got = 0;
      for (const [e, u] of sim.use) for (const f of work.tasks[e.task!].gives) if (f.good === want.good) got += u * f.rate;
      // 제가 다시 받은 몫은 뺀다
      for (const [e, u] of sim.use) for (const f of work.tasks[e.task!].takes) if (f.good === want.good && work.maker[f.good] === e.task) got -= u * f.rate;
      return got;
    }));
    if (past.length > keep) past.shift();
    const goods = work.want.map((want, i) => ({ good: want.good, want: want.rate, got: past.reduce((a, p) => a + p[i], 0) / keep }));
    const full = past.length === keep && !sim.strays.length && goods.every((g) => g.got >= g.want * 0.99);
    const done = goods.reduce((a, g) => a + Math.min(1, g.got / g.want), 0) / goods.length;
    onSpan?.(minutes, done);
    // 만든 양의 1% 넘게 쌓이는 것이 있으면 아직 벨트와 관과 기계 속을 채우는 중이다
    const has = run.stock(), made = new Map<number, number>();
    for (const [e, u] of sim.use) for (const f of work.tasks[e.task!].gives) made.set(f.good, (made.get(f.good) ?? 0) + (u * f.rate * span) / 60);
    const filling = [...made].some(([g, n]) => (has.get(g) ?? 0) - (had.get(g) ?? 0) > Math.max(0.01 * n, 0.5));
    had = has;
    if (done > best + 0.004) { best = done; still = 0; } else if (!filling) still++;
    if (hold && !bad.length) {
      if (since < 0) { if (full) { since = minutes; held = work.want.map(() => 0); spans = 0; continue; } }
      else {
        past[past.length - 1].forEach((v, i) => { held[i] += v; }); spans++;
        const kept = goods.map((g, i) => ({ ...g, got: held[i] / spans }));
        if (sim.strays.length || (spans >= keep && kept.some((g) => g.got < g.want * 0.99))) { since = -1; best = done; still = 0; }
        else if (spans < keep || minutes < 2 * since) continue;
        else return { faults: bad, goods: kept, sim, minutes: since, ok: true, filling };
      }
    }
    if ((full && !hold) || bad.length || minutes >= most || still >= 4 * keep) return { faults: bad, goods, sim, minutes, ok: !bad.length && full, filling };
  }
}

/** 지어낸 일감을 돌릴 팔 — 배치가 믿은 양보다 조금(1/0.9) 빠르다 */
export function guessArms(work: Work): [Arm, Arm] {
  const arm = (rate: number, stack: number): Arm => {
    const real = rate / 0.9;
    return { stack, ticks: Math.max(2, 2 * Math.floor((stack * 30) / Math.max(real, 0.1))) };
  };
  return [arm(work.tools.arm[0], work.tools.hand[0]), arm(work.tools.arm[1], work.tools.hand[1])];
}
