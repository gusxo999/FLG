/**
 * 움직임의 걸음 세기 — 프레임마다 빠르기 × 지난 시간 × 60 걸음, 소수 몫은 다음 프레임으로(계획 움직임.md §6 의 3-3).
 */
import { describe, expect, it } from 'vitest';
import { stepsForFrame } from './simPlayerStore';

describe('프레임마다 돌릴 걸음 수', () => {
  it.each([1, 4, 16])('빠르기 %i 배로 60 프레임(1 초 · 60fps)이면 %i × 60 걸음', (speed) => {
    let carry = 0, total = 0;
    for (let f = 0; f < 60; f++) {
      const r = stepsForFrame(speed, 1000 / 60, carry);
      carry = r.carry;
      total += r.steps;
    }
    expect(total).toBe(speed * 60);
  });
  it('프레임이 고르지 않아도(144fps · 30fps 섞임) 1 초면 60 걸음', () => {
    let carry = 0, total = 0;
    const frames = [...Array(72).fill(1000 / 144), ...Array(15).fill(1000 / 30)];
    for (const dt of frames) {
      const r = stepsForFrame(1, dt, carry);
      carry = r.carry;
      total += r.steps;
    }
    expect(total).toBe(60);
  });
});
