import { describe, expect, it } from 'vitest';
import { guessArms, judge } from '../check/judge';
import { faults } from '../check/rules';
import { design } from './design';
import { randomJob } from './random';

describe('묶음 밖을 찾지 않고 짓기', () => {
  it('지어낸 일감을 지어도 규칙을 어기지 않는다', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { work } = randomJob(seed, 6);
      let d;
      try { d = design(work, { wiring: 'rule' }); } catch (e) { expect((e as Error).message, `씨앗 ${seed}`).toMatch(/^slots/); continue; }
      expect(d.ruled).toBe(true);
      expect(faults(d, work), `씨앗 ${seed}`).toEqual([]);
    }
  });
  it('제 양을 낸다', () => {
    for (const seed of [1, 2, 5]) {
      const { work, cycle } = randomJob(seed, 6);
      expect(judge(design(work, { wiring: 'rule' }), work, { arms: guessArms(work), cycle }).ok, `씨앗 ${seed}`).toBe(true);
    }
  });
  it('배선을 찾다가 막히면 규칙으로 짓는다', () => {
    const { work } = randomJob(9, 6);
    expect(() => design(work, { patience: 0, wiring: 'search' })).toThrow('route');
    const d = design(work, { patience: 0 });
    expect(d.ruled).toBe(true);
    expect(faults(d, work)).toEqual([]);
    expect(design(work).ruled).toBe(false);
  });
});
