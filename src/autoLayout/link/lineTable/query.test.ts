/**
 * 줄 표의 셈 — `끊는-길.cjs`(정한 규칙의 셈)와 같은 답을 내나, 그리고 빠진 행이 까닭을 들고 남나.
 *
 * 남는 행 수의 기준값은 그 스크립트로 잰 것이다(`node 끊는-길.cjs 판 <N> <d> <p> <L>` 의 *양 끝을 볼 때 split belt 후보*).
 * 스크립트는 C4 · R18 을 늘어놓으며 쳐냈고 여기는 빠진 후보를 까닭과 함께 남긴다 — 남는 수가 같아야 한다.
 */
import { describe, expect, it } from "vitest";
import { amountsOf, lineCountBounds, queryLineTable } from "./query";
import type { Cut, LinkSpec } from "./types";

const spec = (N: number, d: number, p: number, cap = 15): LinkSpec => ({
  parentCount: N, parentRate: d, childCount: Math.ceil((N * d) / p - 1e-9), childRate: p, lineCap: cap,
});
const kept = (s: LinkSpec, L: number) => queryLineTable(s, L).candidates.filter((c) => c.removed.length === 0);

describe("남는 행 수 — 끊는-길.cjs 와 같다", () => {
  it.each([
    [6, 4, 11, 2, 12],   // 흐름.md 보기 2 의 품목 X
    [9, 5, 9, 4, 8],     // 흐름.md 보기 1
    [3, 15, 9, 3, 0],    // U11 — 줄 셋
    [3, 15, 9, 4, 0],    // U11 — 줄 넷
    [6, 7.5, 9, 3, 0],   // 정의 3판 §5.3 의 보기 — 줄 셋은 안 선다
    [6, 7.5, 9, 4, 16],
  ])("부모 %i × %f · 자식 × %f · 줄 %i → %i", (N, d, p, L, n) => {
    expect(kept(spec(N, d, p), L)).toHaveLength(n);
  });
});

const side = (c: Cut["parent"]) => (c.kind === "boundary" ? `B${c.i}` : `S${c.i}${c.small[0]}`);
const keyOf = (cuts: Cut[]) => cuts.map((c) => `${side(c.parent)}|${side(c.child)}`).join(" ");

describe("U11 배치 2(줄 1 · 2 · 3 까지의 품목 누적 양 4.5 · 18 · 30) — 늘어놓기에 있고 C4 로 빠진다", () => {
  const s = spec(3, 15, 9);
  const res = queryLineTable(s, 4);
  // 부모 1 안(작은 몫 위 줄) · 자식 1 안(정확히 반 — 두 읽기) / 부모 2 안(위 줄) · 자식 2·3 사이 / 부모 2·3 사이 · 자식 4 안(위 줄)
  const up = res.candidates.find((c) => keyOf(c.cuts) === "S0u|S0u S1u|B2 B2|S3u");
  const down = res.candidates.find((c) => keyOf(c.cuts) === "S0u|S0d S1u|B2 B2|S3u");

  it("두 읽기가 다 행으로 있다", () => {
    expect(up).toBeDefined();
    expect(down).toBeDefined();
  });
  it("자식 1 의 반을 줄 1 로 읽으면 줄 1 이, 줄 2 로 읽으면 줄 2 가 작은 몫을 둘 받는다", () => {
    expect(up!.removed.map((r) => [r.rule, r.line])).toEqual([["C4", 1]]);
    expect(down!.removed.map((r) => [r.rule, r.line])).toEqual([["C4", 2]]);
    expect(up!.removed[0].text).toContain("부모 1 · 자식 1");
    expect(down!.removed[0].text).toContain("부모 2 · 자식 1");
  });
  it("양 — 줄 1 은 3 ~ 4.5(작은 몫이 위 줄인 읽기 · 줄 2 의 상한이 3 을 막는다), 부모 2 는 줄 2 에서 3 · 줄 3 에서 12", () => {
    const a = amountsOf(s, 4, up!.cuts);
    expect(a.lines).toEqual([[3, 4.5], [13.5, 15], [12, 12], [15, 15]]);
    expect(amountsOf(s, 4, down!.cuts).lines[0]).toEqual([4.5, 7.5]);
    expect(a.machines.get("2:parent:2")).toEqual([3, 3]);
    expect(a.machines.get("3:parent:2")).toEqual([12, 12]);
    expect(a.machines.get("3:child:4")).toEqual([3, 3]);
  });
  it("흐름 — 줄 2 의 부모 쪽은 아래로(부모 2 의 작은 몫이 줄 2), 자식 쪽은 C4 가 빼서 충돌일 수 있다", () => {
    const l2 = res.lines.find((l) => l.candidate === up!.id && l.line === 2)!;
    expect(l2.parentFlow).toBe("아래로");
  });
});

describe("빼는 절이 읽는 값이 칸에 있다 — 판정과 칸이 같다", () => {
  it.each([
    [6, 7.5, 9, 4], [3, 15, 9, 4], [9, 5, 9, 4],
  ] as const)("부모 %i × %f · 자식 × %f · 줄 %i", (N, d, p, L) => {
    const res = queryLineTable(spec(N, d, p), L);
    for (const c of res.candidates) {
      const rows = res.lines.filter((l) => l.candidate === c.id);
      expect(rows.map((l) => l.line)).toEqual(Array.from({ length: L }, (_, i) => i + 1));
      // 줄마다 작은 몫 하나 — 칸의 작은 몫 수가 둘 이상인 줄 = 그 절에 걸린 줄
      expect(rows.filter((l) => l.smalls.length > 1).map((l) => l.line))
        .toEqual(c.removed.filter((r) => r.rule === "C4").map((r) => r.line));
      // 머신마다 줄 둘 — 칸의 주고받는 줄이 셋인 머신이 있다 = 그 절에 걸렸다
      const three = rows.some((l) => [...l.child, ...l.parent].some((m) => m.lines.length > 2));
      expect(three).toBe(c.removed.some((r) => r.rule === "R18"));
    }
  });
});

describe("빠진 행도 남는다", () => {
  it("담은 빠진 행은 까닭이 꼭 하나다", () => {
    const res = queryLineTable(spec(3, 15, 9), 4);
    expect(res.candidates.every((c) => c.removed.length <= 1)).toBe(true);
    expect(res.candidates.filter((c) => c.removed.length === 1)).toHaveLength(res.nearMissCount);
  });
  it("U11 줄 셋 — 남는 행은 없고, 까닭이 하나뿐인 빠진 행은 다 줄 2 의 C4 다", () => {
    const res = queryLineTable(spec(3, 15, 9), 3);
    expect(res.keptCount).toBe(0);
    expect(res.nearMissCount).toBeGreaterThan(0);
    expect(res.candidates.every((c) => c.removed.some((r) => r.rule === "C4" && r.line === 2))).toBe(true);
  });
});

describe("입력 범위", () => {
  it("줄 수는 가장 적은 것부터 2 × min(N, M) 까지", () => {
    expect(lineCountBounds(spec(3, 15, 9))).toEqual({ min: 3, max: 6 });
  });
});
