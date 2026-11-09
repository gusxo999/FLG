/**
 * 날 표에서 절을 하나씩 걸기 — 절을 다 건 끝이 줄 표의 셈(`queryLineTable` · `firstStandingLineCount`)과 같나,
 * 줄 수의 내력(막은 절)이 손으로 센 것과 같나, 값이 안 정해진 절은 안 걸리나.
 *
 * 막은 절의 기준값은 스크래치로 센 것이다(2026-11-02 — 계획서 1-3 의 표). 줄 하나는 15/s(고속 운송 벨트 30/s ÷ 2)로 놓았다.
 */
import { describe, expect, it } from "vitest";
import { firstStandingLineCount, queryLineTable } from "./query";
import { lineTableSteps, type LinkValues } from "./steps";

const values = (N: number, d: number, p: number, cap: number | null = 15): LinkValues => ({
  parent: { count: N, rate: d }, child: { count: Math.ceil((N * d) / p - 1e-9), rate: p }, lineCap: cap,
});
const last = <T>(xs: T[]) => xs[xs.length - 1];
const history = (v: LinkValues) =>
  last(lineTableSteps(v)).history.map((h) => [h.lineCount, [...h.blockers].sort()]);

describe("날 표 — 값이 하나도 안 정해졌다", () => {
  const steps = lineTableSteps({ parent: null, child: null, lineCap: null });
  it("날 표만 걸리고 줄 1 이 선다 — 머신 칸을 몰라 표는 값 없이", () => {
    expect(steps.map((s) => [s.meta.id, s.decided])).toEqual([
      ["FROM", true], ["C1", false], ["U10", false], ["C4", false], ["R18", false], ["C2", false],
    ]);
    expect(steps.every((s) => s.lineCount === 1 && s.table === null && s.applied.length === 0)).toBe(true);
  });
});

describe("값이 정해지는 차례 — 보기 1(부모 5/s × 9 · 자식 9/s × 5)", () => {
  it("벨트를 고르기 전에는 줄 1 이 선다 — 양은 부모 합 45", () => {
    const steps = lineTableSteps(values(9, 5, 9, null));
    expect(steps.map((s) => s.lineCount)).toEqual([1, 1, 1, 1, 1, 1]);
    expect(last(steps).decided).toBe(false);
    expect(last(steps).applied).toEqual(["C1", "U10", "C4", "R18"]);
  });
  it("벨트를 고르면 줄 4 · 남는 split belt 후보 8 — 줄 1 · 2 는 벨트가, 줄 3 은 벨트와 작은 몫이 함께 막는다", () => {
    const steps = lineTableSteps(values(9, 5, 9));
    expect(steps.map((s) => s.lineCount)).toEqual([1, 1, 1, 1, 1, 4]);
    expect(last(steps).table!.keptCount).toBe(8);
    expect(history(values(9, 5, 9))).toEqual([[1, ["C2"]], [2, ["C2"]], [3, ["C2", "C4"]]]);
  });
});

describe("U11 판(부모 15/s × 3 · 자식 9/s × 5)", () => {
  it("줄마다 작은 몫 하나(정의 3판) — 위 끝(6)까지 안 선다 · 줄 5 · 6 은 작은 몫만 막는다", () => {
    const end = last(lineTableSteps(values(3, 15, 9)));
    expect(end.lineCount).toBeNull();
    expect(end.stop).toEqual({ kind: "upper-bound", max: 6 });
    expect(history(values(3, 15, 9))).toEqual([
      [1, ["C2"]], [2, ["C2"]], [3, ["C2", "C4"]], [4, ["C2", "C4"]], [5, ["C4"]], [6, ["C4"]],
    ]);
  });
});

describe("절을 다 건 끝은 줄 표의 셈과 같다", () => {
  it.each([
    [6, 4, 11], [9, 5, 9], [3, 15, 9], [6, 7.5, 9], [12, 2.5, 5], [5, 9, 15],
  ])("부모 %i × %f · 자식 × %f", (N, d, p) => {
    const v = values(N, d, p);
    const end = last(lineTableSteps(v));
    const spec = { parentCount: N, parentRate: d, childCount: v.child!.count, childRate: p, lineCap: 15 };
    const L = firstStandingLineCount(spec);
    expect(end.lineCount).toBe(L);
    if (L !== null) {
      const want = queryLineTable(spec, L);
      expect(end.table!.keptCount).toBe(want.keptCount);
      expect(end.table!.nearMissCount).toBe(want.nearMissCount);
    }
  });
});

describe("멈추는 곳", () => {
  it("자식이 모자라면 자식 한 대는 낼 수 있는 양까지에서 멈춘다 — 줄 수와 상관없다", () => {
    const steps = lineTableSteps({ parent: { count: 3, rate: 15 }, child: { count: 2, rate: 9 }, lineCap: 15 });
    expect(steps.map((s) => s.stop?.kind ?? null)).toEqual([null, null, "children-short", "blocked-before", "blocked-before", "blocked-before"]);
  });
  it("자식 쪽 값을 모르면 줄 하나가 막힌 뒤 줄 둘부터는 셈하지 않는다", () => {
    const end = last(lineTableSteps({ parent: { count: 9, rate: 5 }, child: null, lineCap: 15 }));
    expect(end.applied).toEqual(["C1", "C2"]);
    expect(end.stop).toEqual({ kind: "child-unknown" });
    expect(end.history).toEqual([{ lineCount: 1, blockers: ["C2"] }]);
  });
});
