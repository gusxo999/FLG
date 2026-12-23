import { describe, expect, it } from 'vitest';
import { design } from '../layout/design';
import { randomJob } from '../layout/random';
import { guessArms, judge } from './judge';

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
});
