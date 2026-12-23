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
      const t = task(ins, outs), count = (mixing: boolean) => plansOf(t, Array(ins + outs).fill(false), tools(far ? 1.1 : 0), mixing).length > 0;
      expect([ins, outs, count(false)]).toEqual([ins, outs, tryAll(ins, outs, lines)]);
      // 닫힌 꼴 — 산출은 한 줄씩, 재료는 둘에 한 줄
      expect(count(false)).toBe(outs + Math.ceil(ins / 2) <= lines);
      // 산출을 섞어 실으면 — 산출이 몇이든 한 줄
      expect([ins, outs, count(true)]).toEqual([ins, outs, tryAll(ins, 1, lines)]);
      expect(count(true)).toBe(1 + Math.ceil(ins / 2) <= lines);
    }
  });

  it('섞어 싣는 꼴과 옆면의 유체는 그것 없이는 꼴이 없을 때만 쓴다', () => {
    const wet = (ports: Task['ports'], outs: number): Task => ({ ...task(2, outs), ports, takes: [...task(2, outs).takes, ...ports.map((p) => ({ good: p.good, rate: 1 }))] });
    const see = (t: Task) => { const l = plansOf(t, [false, false, false, false, false, false, true, true, true], tools(1.1)); return { n: l.length, mix: l.some((p) => [...p.X.lines, ...p.Y.lines].some((x) => x.rest)), wall: l.some((p) => [...p.X.taps, ...p.Y.taps].some((x) => x.wall)) }; };
    expect(see(wet([{ good: 6, side: 0, at: 1 }, { good: 7, side: 2, at: 1 }], 1))).toMatchObject({ mix: false, wall: false });
    // 90도 돌리면 위아래로 온다
    expect(see(wet([{ good: 6, side: 1, at: 1 }, { good: 7, side: 3, at: 1 }], 1))).toMatchObject({ mix: false, wall: false });
    expect(see(wet([{ good: 6, side: 0, at: 1 }, { good: 7, side: 3, at: 1 }], 1))).toMatchObject({ mix: false, wall: true });
    expect(see(wet([], 4))).toMatchObject({ mix: true, wall: false });
    // 한 옆면의 두 관이 닿거나, 한 옆면에서 셋을 쓰면 어느 쪽으로 돌려도 꼴이 없다
    const both = (at: number[]) => [...at.map((a, i) => ({ good: 6 + i, side: 3 as const, at: a })), { good: 8, side: 0 as const, at: 0 }, { good: 8, side: 2 as const, at: 0 }];
    expect(see(wet(both([0, 1]), 1)).n).toBeGreaterThan(0); // 돌리면 닿는 둘이 윗면으로 간다
    expect(see(wet([...both([0, 1]), { good: 6, side: 0, at: 2 }, { good: 7, side: 0, at: 1 }], 1)).n).toBe(0);
  });

  it('안에서 만든 물건은 벨트의 한 레인에만 실려 온다고 보고 팔을 센다', () => {
    const quick: Tools = { ...tools(40.5), belt: 90, arm: [40.5, 40.5], hand: [12, 12] };
    const arms = (rate: number, inside: boolean) => plansOf({ ...task(1, 1), takes: [{ good: 0, rate }] }, [false, false], quick, true, () => inside).map((p) => [p.X, p.Y].find((f) => f.lines.length === 1 && f.lines[0].a === 0)?.arms[0][0]).find((n) => n);
    expect([arms(20, false), arms(20, true)]).toEqual([1, 2]);
    // 레인 하나로 못 대는 양은 어차피 두 레인을 다 채워 보낸다
    expect(arms(50, true)).toBe(arms(50, false));
  });

  it('지하 관이 벨트 밑을 한 번에 건너지 못하는 꼴은 만들지 않는다', () => {
    const t: Task = { ...task(2, 1), ports: [{ good: 3, side: 0, at: 1 }, { good: 4, side: 2, at: 1 }], takes: [...task(2, 1).takes, { good: 3, rate: 1 }, { good: 4, rate: 1 }] };
    const most = (pipeHop: number) => Math.max(0, ...plansOf(t, [false, false, false, true, true], { ...tools(1.1), pipeHop }).flatMap((p) => [p.X, p.Y].map((f) => (f.taps.length ? f.lines.length : 0))));
    expect([most(1), most(2), most(3), most(10)]).toEqual([0, 1, 2, 2]);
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
