/**
 * 끝 상태(endState.ts) — 경우 하나를 판정하는 [breaks] 가 식과 같은 것을 지우나. 작은 판은 앞 걸음의 경우를 다 만들어 판정으로 거른 수가 식의 값과 같아야 한다.
 * 수는 늘 식이 내고, 판정은 화면에 보일 지운 것 하나를 고르는 데만 쓴다.
 */
import { describe, expect, it } from "vitest";
import type { LinkSpec } from "../types";
import { breaks, endStateLine } from "./endState";
import { formulaSteps, formulaValue, makeCase } from "./formula";

const spec = (N: number, M: number): LinkSpec => ({ parentCount: N, parentRate: 10, childCount: M, childRate: 12, lineCap: 15 });
/** 다 늘어놓아 보는 판 — The parent N · The child M · 줄 L */
const BOARDS: [number, number, number][] = [[1, 1, 3], [2, 2, 2], [2, 3, 2], [3, 2, 2], [2, 2, 3], [2, 3, 3], [1, 4, 3], [3, 1, 2], [3, 3, 2]];

describe("판정 — 앞 걸음의 경우를 다 만들어 The Rule 을 어기지 않는 것만 세면 식의 값과 같다", () => {
  it("이어진 번호 · 한 끝에서 겹치지 않는다 · 두 끝 사이에서 교차하지 않는다 · 번호만 다른 것은 하나로", () => {
    for (const [N, M, L] of BOARDS) {
      const steps = formulaSteps(spec(N, M), L);
      for (let k = 1; k < steps.length; k++) {
        const prev = steps[k - 1], s = steps[k], before = formulaValue(prev.formula), at = `N ${N} · M ${M} · L ${L} · ${s.rule}`;
        if (before > 300000n) continue;
        let kept = 0n;
        for (let i = 0n; i < before; i++) if (!breaks(s.rule!, makeCase(prev, i))) kept++;
        expect(kept, at).toBe(formulaValue(s.formula));
      }
    }
  });
});

/** 규칙을 만드는 기준 — docs/auto-layout/lineTable/The-Rule-Book/index.html. 만드는 법이 만든 경우 전부에 규칙을 따로 걸어 본다 */
describe("규칙을 만드는 기준 — 판정마다 새로 지우는 것만 지운다", () => {
  const RULES = ["contiguous", "noOverlap", "noCross", "lineNumber"] as const;
  const all = ([N, M, L]: readonly [number, number, number]) => {
    const start = formulaSteps(spec(N, M), L)[0];
    return Array.from({ length: Number(formulaValue(start.formula)) }, (_, i) => makeCase(start, BigInt(i)));
  };
  it("넷 가운데 하나만 빼면 남는 수가 늘어난다 — 어느 것도 나머지에 들어 있지 않다", () => {
    const ok = all([2, 3, 3]).map((made) => RULES.map((r) => !breaks(r, made)));
    const kept = (off: number) => ok.filter((x) => x.every((v, i) => v || i === off)).length;
    expect([kept(-1), ...RULES.map((_, i) => kept(i))]).toEqual([520, 1040, 4516, 1334, 2706]);
  });
  it("번호만 다른 것은 하나로 — 다른 규칙 없이 걸어도 번호만 다른 묶음마다 꼭 하나를 남긴다", () => {
    for (const b of [[2, 3, 2], [2, 2, 3], [2, 3, 3]] as const) {
      const groups = new Map<string, number>();
      for (const made of all(b)) {
        const key = made.map((l) => `${l.child}-${l.parent}`).sort().join("|");
        groups.set(key, (groups.get(key) ?? 0) + (breaks("lineNumber", made) ? 0 : 1));
      }
      expect([...groups.values()].every((n) => n === 1), String(b)).toBe(true);
    }
  });
});

describe("끝 상태 값 — 남은 것 하나는 그 걸음까지의 The Rule 을 다 지키고, 지운 것 하나는 그 걸음의 The Rule 만 어긴다", () => {
  it("작은 판들과 원본 보기", () => {
    for (const [N, M, L] of [...BOARDS, [2, 3, 3] as [number, number, number]]) {
      const steps = formulaSteps(spec(N, M), L), line = endStateLine(spec(N, M), L, steps);
      line.steps.forEach((e, k) => {
        const at = `N ${N} · M ${M} · L ${L} · 걸음 ${k}`;
        expect(e.count, at).toBe(String(formulaValue(steps[k].formula)));
        if (e.kept) for (let j = 1; j <= k; j++) expect(breaks(steps[j].rule!, e.kept), `${at} · 남은 것이 ${steps[j].rule} 를 지킨다`).toBeNull();
        if (k === 0) return;
        const filtered = formulaValue(steps[k - 1].formula) - formulaValue(steps[k].formula);
        if (filtered === 0n) { expect(e.out, at).toBeNull(); return; }
        expect(e.out, `${at} · 지운 것을 찾는다`).not.toBeNull();
        for (let j = 1; j < k; j++) expect(breaks(steps[j].rule!, e.out!.made), `${at} · 지운 것이 앞 ${steps[j].rule} 는 지킨다`).toBeNull();
        expect(e.out!.cells.length, at).toBeGreaterThan(0);
        expect(breaks(steps[k].rule!, e.out!.made), at).toEqual(e.out!.cells);
      });
    }
  });
  it("Apply Order 1 이 지우는 줄 수는 원점만 · 줄 수 × Cap 이 받는 합에 모자라면 linesCap 이 거짓", () => {
    const s = { ...spec(3, 3), lineCap: 10 }; // 받는 합 30 — 줄 3 개부터
    expect(endStateLine(s, 2).linesCap).toBe(false);
    expect(endStateLine(s, 2).steps.map((e) => e.rule)).toEqual([null]);
    expect(endStateLine(s, 3).linesCap).toBe(true);
  });
});
