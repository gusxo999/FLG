import { describe, expect, it } from 'vitest';
import { crew, drop, lift, pick, plansOf } from './face';
import type { Task, Tools } from './work';

const tools = (far: number): Tools => ({ belt: 30, beltHop: 7, pipeHop: 10, arm: [2.2, far], hand: [1, 1], pole: null });
const task = (ins: number, outs: number, w = 3): Task => ({
  w, h: w, powered: true, ports: [],
  takes: Array.from({ length: ins }, (_, i) => ({ good: i, rate: 0.5 })), gives: Array.from({ length: outs }, (_, i) => ({ good: ins + i, rate: 0.5 })),
});

/** 레인마다 하나씩 놓아 보며 되는 꼴이 하나라도 있나 — 산출은 벨트 한 줄을 다 쓴다 */
function tryAll(ins: number, outs: number, lines: number): boolean {
  const lanes = Array.from({ length: lines }, () => [false, false]);
  const go = (k: number): boolean => {
    if (k === ins + outs) return true;
    for (const l of lanes) {
      if (k < outs) { if (!l[0] && !l[1]) { l[0] = l[1] = true; const ok = go(k + 1); l[0] = l[1] = false; if (ok) return true; } continue; }
      for (const i of [0, 1]) if (!l[i]) { l[i] = true; const ok = go(k + 1); l[i] = false; if (ok) return true; }
    }
    return false;
  };
  return go(0);
}

describe('한 면에 들어가는 물건의 수', () => {
  it.each([[true, 4], [false, 2]])('긴 팔 %s — 늘어놓아 찾은 답과 세어 낸 답이 같다', (far, lines) => {
    for (let ins = 0; ins <= 9; ins++) for (let outs = 1; outs <= 4; outs++) {
      const t = task(ins, outs), counted = plansOf(t, Array(ins + outs).fill(false), tools(far ? 1.1 : 0)).length > 0;
      expect([ins, outs, counted]).toEqual([ins, outs, tryAll(ins, outs, lines)]);
      // 닫힌 꼴 — 산출은 한 줄씩, 재료는 둘에 한 줄
      expect(counted).toBe(outs + Math.ceil(ins / 2) <= lines);
    }
  });

  it('팔이 나르는 양은 레인이 찰수록 · 손이 클수록 줄어든다', () => {
    expect(drop(2, 6)).toBeCloseTo(1.5); // 빈자리를 기다리는 시간이 더해진다
    expect(drop(2, 0)).toBe(0);
    expect(pick(2.5, 1, 30, 1)).toBeCloseTo(2.5); // 한 번에 하나면 기다리지 않는다
    expect(pick(30, 12, 45, 1)).toBeLessThan(18); // 열둘을 들려면 벨트가 가져오기를 기다린다
    expect(crew(3, 2.5, 1, 30, 2)).toBeCloseTo(7.5); // 기다리지 않는 팔은 서로 막지 않는다
    expect(crew(3, 27, 12, 45, 2)).toBeLessThan(3 * pick(27, 12, 45, 1)); // 한 레인을 함께 기다리면 셋이 셋 몫을 못 한다
    expect(lift(1, 10, 12, 1)).toBeCloseTo(1.25); // 하나씩 나오는 기계 앞에서 큰 손은 비어 간다
    expect(lift(2, 10, 12, 4)).toBeCloseTo(7.5); // 먼저 온 팔이 가져가므로 둘째 팔은 절반만 더 나른다
    expect(lift(3, 2, 1, 1)).toBeCloseTo(6); // 하나씩 드는 팔은 저마다 제 몫을 한다
  });
});
