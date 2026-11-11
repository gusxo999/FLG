/**
 * 줄 표 기본값의 셈 — 머신 칸 · 받는 합 · 줄 상한을 지키는 split belt 후보를 늘어놓는다
 * (사용자 2026-11-11 — 보류한 요구는 걷었다).
 *
 * 후보 수의 기준값은 따로 지은 손 셈(격자 위에서 누적 자리를 다 찍어 할당 표를 모으는 셈 — 2026-11-10 초안의 evaluator)과 맞춰 본 것이다.
 * 두 셈은 길이 다르다 — 이 셈은 칸마다의 조합을 부등식으로 거르고, 손 셈은 자리를 촘촘히 찍는다. 같은 수가 나와야 한다.
 */
import { describe, expect, it } from "vitest";
import { amountsOf, boundsOf, minLineCount, queryLineTable } from "./query";
import { undefinedSmalls } from "./record";
import type { Cut, LinkSpec } from "./types";

const spec = (N: number, d: number, p: number, cap = 15, M = Math.ceil((N * d) / p - 1e-9)): LinkSpec => ({
  parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap,
});
/** 판 1 — 2026-11-08 의 물음에 쓴 판(부모 8 대 × 2.5/s · 자식 2 대 × 10/s · 줄 하나 15/s) */
const one = spec(8, 2.5, 10);

describe("가장 적은 줄 수 — 받는 합 ÷ 줄 상한을 올림", () => {
  it.each([
    [one, 2], [spec(8, 2.5, 10, 7.5), 3], [spec(1, 15, 15), 1], [spec(3, 15, 9), 3],
  ] as const)("%o → %i", (s, n) => {
    expect(minLineCount(s)).toBe(n);
  });
});

describe("후보 수 — 손 셈과 같다", () => {
  it.each([
    [one, 2, 15],
    [one, 3, 250],
    [spec(8, 2.5, 10, 7.5), 3, 13],
    [spec(4, 5, 10), 2, 9],
    [spec(4, 5, 10), 3, 66],
  ] as const)("%o · 줄 %i → %i", (s, L, n) => {
    const res = queryLineTable(s, L);
    expect(res.keptCount).toBe(n);
    expect(res.candidates).toHaveLength(n);
    expect(res.keptTruncated).toBe(false);
  });
  it("줄 하나 — 받는 합이 줄 상한 안이면 후보 하나", () => {
    expect(queryLineTable(spec(1, 15, 15), 1).keptCount).toBe(1);
    expect(queryLineTable(one, 1).keptCount).toBe(0);
  });
  it("자식이 모자라면 후보가 없다", () => {
    expect(queryLineTable(spec(8, 2.5, 10, 15, 1), 2).keptCount).toBe(0);
  });
  it("담는 한도를 넘으면 멈추고 알린다", () => {
    const res = queryLineTable(one, 3, { kept: 10 });
    expect(res.candidates).toHaveLength(10);
    expect(res.keptTruncated).toBe(true);
  });
});

const side = (c: Cut["parent"]) => (c.kind === "boundary" ? `B${c.i}` : `S${c.i}${c.small[0]}`);
const keyOf = (cuts: Cut[]) => cuts.map((c) => `${side(c.parent)}|${side(c.child)}`).join(" ");

describe("U11 배치 2(줄 1 · 2 · 3 까지의 품목 누적 양 4.5 · 18 · 30) — 후보로 있다", () => {
  const s = spec(3, 15, 9);
  const res = queryLineTable(s, 4);
  // 부모 1 안(작은 몫 위 줄) · 자식 1 안(정확히 반 — 두 읽기) / 부모 2 안(위 줄) · 자식 2·3 사이 / 부모 2·3 사이 · 자식 4 안(위 줄)
  const up = res.candidates.find((c) => keyOf(c.cuts) === "S0u|S0u S1u|B2 B2|S3u");
  const down = res.candidates.find((c) => keyOf(c.cuts) === "S0u|S0d S1u|B2 B2|S3u");

  it("두 읽기가 다 후보로 있다 — 줄마다 작은 몫은 하나까지는 걷어 빠지지 않는다", () => {
    expect(up).toBeDefined();
    expect(down).toBeDefined();
  });
  it("양 — 줄 1 은 3 ~ 4.5(작은 몫이 위 줄인 읽기 · 줄 2 의 상한이 3 을 막는다), 부모 2 는 줄 2 에서 3 · 줄 3 에서 12", () => {
    const a = amountsOf(s, 4, up!.cuts);
    expect(a.lines).toEqual([[3, 4.5], [13.5, 15], [12, 12], [15, 15]]);
    expect(a.cumulative.at(-1)).toEqual([45, 45]);
    expect(amountsOf(s, 4, down!.cuts).lines[0]).toEqual([4.5, 7.5]);
    expect(a.machines.get("2:parent:2")).toEqual([3, 3]);
    expect(a.machines.get("3:parent:2")).toEqual([12, 12]);
    expect(a.machines.get("3:child:4")).toEqual([3, 3]);
  });
  it("흐름 — 줄 2 의 부모 쪽은 아래로(부모 2 의 작은 몫이 줄 2)", () => {
    const l2 = res.lines.find((l) => l.candidate === up!.id && l.line === 2)!;
    expect(l2.parentFlow).toBe("아래로");
  });
});

describe("줄 셋 이상과 주고받는 머신 — 작은 몫이 정의되지 않는다", () => {
  const res = queryLineTable(one, 3);
  it("판 1 줄 셋 — 자식 한 대가 줄 셋과 주고받는 후보가 있고, 그 머신은 작은 몫을 받지 않는다", () => {
    const three = res.candidates.filter((c) => res.lines.some((l) => l.candidate === c.id && undefinedSmalls(l).length > 0));
    expect(three.length).toBeGreaterThan(0);
    for (const c of three) {
      for (const l of res.lines.filter((x) => x.candidate === c.id)) {
        const u = new Set(undefinedSmalls(l));
        expect(l.smalls.some((x) => u.has(`${x.end === "child" ? "자식" : "부모"} ${x.machine}`))).toBe(false);
      }
    }
  });
  it("걸친 머신 수는 두 줄 이상과 주고받는 머신의 수", () => {
    for (const c of res.candidates) {
      const touch = new Set(res.lines.filter((l) => l.candidate === c.id).flatMap((l) => [
        ...l.child.filter((m) => m.lines.length >= 2).map((m) => `c${m.machine}`),
        ...l.parent.filter((m) => m.lines.length >= 2).map((m) => `p${m.machine}`),
      ]));
      expect(c.straddles).toBe(touch.size);
    }
  });
});

describe("split belt 후보의 부등식 — 끝을 넣나 빼나까지 · 묶임", () => {
  it("판 1 줄 둘 — 줄 1 까지가 5 < x ≤ 6.25 인 후보와 6.25 ≤ x < 7.5 인 후보가 있다", () => {
    const firsts = queryLineTable(one, 2).candidates.map((c) => boundsOf(one, 2, c.cuts).cumulative[0]);
    expect(firsts).toContainEqual({ lo: 5, hi: 6.25, loIn: false, hiIn: true });
    expect(firsts).toContainEqual({ lo: 6.25, hi: 7.5, loIn: true, hiIn: false });
  });
  it("양 칸은 Cumulative 의 차 — 줄 둘이면 줄 2 는 받는 합 − 줄 1 까지 · 마지막 줄의 Cumulative 는 받는 합 하나", () => {
    for (const c of queryLineTable(one, 2).candidates) {
      const bounds = boundsOf(one, 2, c.cuts);
      expect(bounds.lines[0]).toEqual(bounds.cumulative[0]);
      expect(bounds.lines[1].lo).toBeCloseTo(20 - bounds.cumulative[0].hi);
      expect(bounds.lines[1].hi).toBeCloseTo(20 - bounds.cumulative[0].lo);
      expect(bounds.cumulative[1]).toEqual({ lo: 20, hi: 20, loIn: true, hiIn: true });
    }
  });
  it("판 2(줄 상한 7.5) 줄 셋 — 묶인 후보가 둘, 묶임은 줄 2 의 양 ≤ 7.5", () => {
    const s = spec(8, 2.5, 10, 7.5);
    const tied = queryLineTable(s, 3).candidates.map((c) => boundsOf(s, 3, c.cuts)).filter((l) => l.ties.length > 0);
    expect(tied).toHaveLength(2);
    for (const l of tied) {
      expect(l.ties[0]).toMatchObject({ from: 1, to: 2, max: { v: 7.5 } });
      // 보기는 칸마다는 맞지만 묶인 조건을 어긴다
      const { a, b } = l.ties[0].example;
      expect(a).toBeGreaterThanOrEqual(l.cumulative[0].lo);
      expect(b).toBeLessThanOrEqual(l.cumulative[1].hi);
      expect(b - a).toBeGreaterThan(7.5);
    }
  });
  it("줄 하나 — Cumulative 와 양이 다 받는 합 하나", () => {
    const s = spec(1, 15, 15);
    const bounds = boundsOf(s, 1, queryLineTable(s, 1).candidates[0].cuts);
    expect(bounds.cumulative).toEqual([{ lo: 15, hi: 15, loIn: true, hiIn: true }]);
    expect(bounds.lines).toEqual([{ lo: 15, hi: 15, loIn: true, hiIn: true }]);
  });
});
