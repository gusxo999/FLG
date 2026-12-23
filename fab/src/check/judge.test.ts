import { describe, expect, it } from 'vitest';
import { design } from '../layout/design';
import { randomJob } from '../layout/random';
import { guessArms, judge } from './judge';
import { simulate } from './sim';

describe('판정', () => {
  it('합격한 뒤에도 그때까지 걸린 만큼을 더 돌려 확인한다', () => {
    for (const seed of [12, 28, 46]) {
      const { work, cycle } = randomJob(seed, 6), d = design(work), arms = guessArms(work), seen: number[] = [];
      const once = judge(d, work, { arms, cycle }), kept = judge(d, work, { arms, cycle, hold: true, onSpan: (m) => seen.push(m) });
      expect(once.ok && kept.ok).toBe(true);
      expect(kept.minutes).toBeGreaterThanOrEqual(once.minutes);
      expect(seen[seen.length - 1]).toBeGreaterThanOrEqual(2 * kept.minutes);
      for (const g of kept.goods) expect(g.got).toBeGreaterThanOrEqual(0.99 * g.want);
    }
  });

  it('한 번 만드는 데 드는 틱이 정수가 아니어도 돈 시간만큼 만든다', () => {
    for (const cycle of [1.2, 2.4, 2.5, 7.2]) {
      const rate = 60 / cycle, task = { w: 3, h: 3, ports: [], powered: true, takes: [{ good: 0, rate }], gives: [{ good: 1, rate }] }, x3 = [0, 1, 2];
      const ents = [
        { kind: 'machine' as const, x: 0, y: 2, w: 3, h: 3, dir: 0 as const, task: 0 },
        ...x3.flatMap((x) => [{ kind: 'arm' as const, x, y: 1, w: 1, h: 1, dir: 2 as const }, { kind: 'arm' as const, x, y: 5, w: 1, h: 1, dir: 2 as const }, { kind: 'belt' as const, x, y: 6, w: 1, h: 1, dir: 1 as const }]),
      ];
      const gate = { good: 1, fluid: false, out: true, flow: 0, x: 2, y: 6, dir: 1 as const, net: 0 }, arm = { ticks: 8, stack: 12 };
      const r = simulate({ ents, gates: [gate], work: { tasks: [task], fluid: [false, false] }, belt: 240, arms: [arm, arm], cycle: [cycle], beltHop: 5, pipeHop: 10 }, { ticks: 7200, window: 3600, boxes: x3.map((x) => ({ x, y: 0, gives: 0 })) });
      const made = r.out.get(gate)!, said = [...r.use.values()][0] * rate;
      expect(made, `${cycle}틱`).toBeGreaterThan(0.5 * rate);
      expect(Math.abs(made - said) / said, `${cycle}틱`).toBeLessThan(0.02);
    }
  });
});
