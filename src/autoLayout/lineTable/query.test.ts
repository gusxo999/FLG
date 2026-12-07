/**
 * 줄 표의 작은 셈 — 가장 적은 줄 수 · 두 범위 표에서 이어진 The Belt Line 들의 합 읽기 · 묶임 · 줄 기록.
 * The Split Belt Candidate 를 만드는 셈의 수는 [ruler/ruler.test.ts](./ruler/ruler.test.ts)(시험 전용 잣대)가 재고, 식의 수는 [make/formula.test.ts](./make/formula.test.ts) 가 잰다.
 */
import { describe, expect, it } from "vitest";
import { allCandidates } from "./ruler/build"; // 시험 전용 잣대(2026-12-07)
import { rangesOf } from "./make/amount";
import { ruleTable } from "./ruler/rules";
import { minLineCount, sumRangeOf, tiesOf } from "./query";
import { lineRecord, orderText } from "./record";
import type { AmountRangeRow, CumulativeRow, LinkSpec } from "./types";

const spec = (N: number, d: number, p: number, cap = 15, M = Math.ceil((N * d) / p - 1e-9)): LinkSpec => ({
  parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap,
});
/** 판 1 — 2026-11-08 의 물음에 쓴 판(부모 8 대 × 2.5/s · 자식 2 대 × 10/s · 줄 하나 15/s) */
const one = spec(8, 2.5, 10);
const all = (s: LinkSpec, L: number) => allCandidates({ itemLink: "x", childModule: "x", parentModule: "p", spec: s }, L, ruleTable());

describe("가장 적은 줄 수 — 받는 합 ÷ 줄 상한을 올림", () => {
  it.each([
    [one, 2], [spec(8, 2.5, 10, 7.5), 3], [spec(1, 15, 15), 1], [spec(3, 15, 9), 3],
  ] as const)("%o → %i", (s, n) => {
    expect(minLineCount(s)).toBe(n);
  });
});

describe("두 범위 표에서 읽기 · 묶임", () => {
  const b = (lo: number, hi: number) => ({ lo, hi, loIn: true, hiIn: true });
  // The Belt Line 1 은 0 ~ 10 · 1 ~ 2 는 5 ~ 15 인데 The Belt Line 2 혼자는 2 ~ 6 — 1 부터 더한 두 값의 범위만으로는 2 의 범위가 −5 ~ 15
  const amount: AmountRangeRow[] = [{ line: 1, ...b(0, 10) }, { line: 2, ...b(2, 6) }, { line: 3, ...b(4, 8) }];
  const cumulative: CumulativeRow[] = [{ first: 1, last: 2, ...b(5, 15) }, { first: 1, last: 3, ...b(20, 20) }, { first: 2, last: 3, ...b(10, 12) }];
  it("이어진 The Belt Line 들의 합은 하나면 The range of Amount Table, 둘 이상이면 The Cumulative Table 에서 읽는다 — 없는 행은 던진다", () => {
    expect(sumRangeOf(amount, cumulative, 2, 2)).toBe(amount[1]);
    expect(sumRangeOf(amount, cumulative, 2, 3)).toBe(cumulative[2]);
    expect(() => sumRangeOf(amount, cumulative, 1, 4)).toThrow();
  });
  it("묶임 — 차의 범위(The Belt Line 2)가 두 값의 범위만으로 셈한 것보다 좁다 · 보기는 값마다는 맞지만 묶인 조건을 어긴다", () => {
    const ties = tiesOf(amount, cumulative);
    expect(ties).toHaveLength(1);
    const t = ties[0];
    expect([t.from, t.to, t.max?.v, t.min?.v]).toEqual([1, 2, 6, 2]);
    expect(t.example.b - t.example.a).toBeGreaterThan(6);
  });
  it("고른 것들의 묶임도 보기가 조건을 어긴다 — 판 1 의 The Belt Line 셋", () => {
    for (const c of all(one, 3)) {
      const r = rangesOf(one, c.lines, false)!;
      for (const t of tiesOf(r.amount, r.cumulative)) {
        const { a, b: bb } = t.example;
        expect(a).toBeGreaterThanOrEqual(sumRangeOf(r.amount, r.cumulative, 1, t.from).lo);
        expect(bb).toBeLessThanOrEqual(sumRangeOf(r.amount, r.cumulative, 1, t.to).hi);
        if (t.max) expect(bb - a).toBeGreaterThan(t.max.v);
        else expect(bb - a).toBeLessThan(t.min!.v);
      }
    }
  });
});

describe("줄 기록", () => {
  it("child · parent 는 벨트가 들르는 차례대로 다 적은 목록 — [1, 2, 3] 과 [1, 3] 이 갈린다", () => {
    expect([orderText([2]), orderText([2, 1]), orderText([1, 2, 3]), orderText([1, 3]), orderText([3, 1, 2])]).toEqual(["[2]", "[2, 1]", "[1, 2, 3]", "[1, 3]", "[3, 1, 2]"]);
  });
  it("U11 의 제안 배치(배치-2-문제 §1.1 — 게임에서 부모 1 83% · 자식 5 72%)가 남는 경우에 있다 · 계획한 양은 15 · 3 · 12 · 15 한 점", () => {
    const s = spec(3, 15, 9);
    const want = [[[1, 2], [1]], [[2], [2]], [[3, 4], [2]], [[4, 5], [3]]];
    const c = all(s, 4).find((x) => JSON.stringify(x.lines.map((l) => [l.child, l.parent])) === JSON.stringify(want))!;
    expect(lineRecord(c.lines, rangesOf(s, c.lines, false)!.amounts)).toBe([
      "줄 1: { child: [1, 2], parent: [1], 양: 15 }",
      "줄 2: { child: [2], parent: [2], 양: 3 }",
      "줄 3: { child: [3, 4], parent: [2], 양: 12 }",
      "줄 4: { child: [4, 5], parent: [3], 양: 15 }",
    ].join("\n"));
  });
});
