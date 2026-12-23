import { describe, expect, it } from 'vitest';
import { guessArms, judge } from '../check/judge';
import { faults } from '../check/rules';
import { design } from './design';
import { randomJob } from './random';
import type { Work } from './work';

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
  it('지하 관이 지하벨트보다 짧거나 도구가 아무 값이어도 규칙을 어기지 않는다', () => {
    let short = 0;
    for (let seed = 1; seed <= 16; seed++) {
      const { work } = randomJob(seed, 3, true), d = design(work, { wiring: 'rule' });
      if (work.tools.pipeHop <= work.tools.beltHop && d.net.nets.some((n) => n.fluid)) short++;
      expect(faults(d, work), `씨앗 ${seed}`).toEqual([]);
    }
    expect(short).toBeGreaterThan(1);
  });
  it('내는 높이의 바로 옆에서 제 산출을 되받아도 짓고, 제 양을 낸다', () => {
    const work: Work = {
      fluid: [false, true, true], maker: [0, -1, -1], want: [{ good: 0, rate: 0.5 }],
      tasks: [{ w: 7, h: 7, powered: true, takes: [{ good: 1, rate: 0.8 }, { good: 2, rate: 0.8 }, { good: 0, rate: 0.03 }], gives: [{ good: 0, rate: 0.08, lot: 5 }], ports: [{ good: -1, side: 2, at: 3 }, { good: 1, side: 0, at: 3 }, { good: 2, side: 1, at: 3 }, { good: -1, side: 3, at: 3 }] }],
      tools: { belt: 90, beltHop: 40, pipeHop: 30, arm: [40.5, 40.5], hand: [12, 12], pole: { cover: 4, wire: 9.75 } },
    };
    const d = design(work, { wiring: 'rule' });
    expect(faults(d, work)).toEqual([]);
    expect(judge(d, work, { arms: guessArms(work), cycle: [3750] }).ok).toBe(true);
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
