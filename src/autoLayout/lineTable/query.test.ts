/**
 * split belt 후보 목록 · 추가정보표 1 의 셈 — 머신 칸 · 받는 합 · 줄 상한 · 작은 몫의 머신은 하류 끝(C3)을 지키는 split belt 후보를 늘어놓는다
 * (사용자 2026-11-11 — 보류한 요구는 걷었다 · 2026-11-12 — split belt 후보는 줄마다 From · To 의 머신과 차례로 가른다).
 *
 * 수의 기준값은 옛 셈(작은 몫으로 가른 split belt 후보 — 2026-11-10 초안의 evaluator, 격자 위에서 누적 자리를 다 찍어 할당 표를 모으는 손 셈과
 * 맞춰 본 것)에서 출발했다. 2026-11-12 에 그 옛 셈에서 충돌(한 줄의 한 끝에 작은 몫 둘)을 빼고, 자유인 끝을 두 차례로 펼치고, 짓는 정보가 같은 것을
 * 합친 수와 견줬다 — 수가 같고, 짓는 정보마다 Cumulative 의 범위가 옛 split belt 후보들의 범위를 합친 것과 같았다(스크래치 셈 · 12 판).
 */
import { describe, expect, it } from "vitest";
import { amountsOf, cutsOf, extraInfo1Of, flowOf, linesTouching, listCandidates, minLineCount, smallsOf, straddlesOf } from "./query";
import { candidateName } from "./group";
import { lineRecord, undefinedSmalls } from "./record";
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
  it("가장 적은 줄 수에 split belt 후보가 없을 수 있다 — U11(부모 15/s × 3 · 자식 9/s × 5) 은 줄 셋에 없고 줄 넷에 있다", () => {
    const u11 = spec(3, 15, 9);
    expect(listCandidates(u11, 3).keptCount).toBe(0);
    expect(listCandidates(u11, 4).keptCount).toBe(94);
  });
});

describe("split belt 후보 수", () => {
  it.each([
    [one, 2, 40],
    [one, 3, 600],
    [spec(8, 2.5, 10, 7.5), 3, 16],
    [spec(4, 5, 10), 2, 18],
    [spec(4, 5, 10), 3, 92],
    [spec(6, 4, 11), 2, 48],
  ] as const)("%o · 줄 %i → %i", (s, L, n) => {
    const res = listCandidates(s, L);
    expect(res.keptCount).toBe(n);
    expect(res.candidates).toHaveLength(n);
    expect(res.keptTruncated).toBe(false);
  });
  it("줄 하나 — 받는 합이 줄 상한 안이면 머신이 한 대씩일 때 하나 · 여럿인 끝은 두 차례", () => {
    expect(listCandidates(spec(1, 15, 15), 1).keptCount).toBe(1);
    expect(listCandidates(one, 1).keptCount).toBe(0);
    const two = listCandidates(spec(2, 5, 10, 15, 1), 1);
    expect(two.candidates.map((c) => lineRecord(c.lines, null))).toEqual([
      "줄 1: { From: 1, To: 1 to 2 }",
      "줄 1: { From: 1, To: 2 to 1 }",
    ]);
  });
  it("자식이 모자라면 split belt 후보가 없다", () => {
    expect(listCandidates(spec(8, 2.5, 10, 15, 1), 2).keptCount).toBe(0);
  });
  it("담는 한도를 넘으면 멈추고 알린다", () => {
    const res = listCandidates(one, 3, { kept: 10 });
    expect(res.candidates).toHaveLength(10);
    expect(res.keptTruncated).toBe(true);
  });
  it("split belt 후보 목록의 행은 짓는 정보만 든다 — 이름 · 줄 수 · 줄마다 From · To(양은 추가정보표 1 에)", () => {
    for (const c of listCandidates(one, 2).candidates) {
      expect(Object.keys(c).sort()).toEqual(["id", "lineCount", "lines"]);
      for (const ln of c.lines) expect(Object.keys(ln).sort()).toEqual(["from", "line", "to"]);
    }
  });
  it("추가정보표 1 의 행은 짝인 split belt 후보의 이름을 들고, 범위가 비지 않는다", () => {
    for (const [s, L] of [[one, 3], [spec(6, 4, 11), 2], [spec(3, 15, 9), 4]] as const) {
      for (const c of listCandidates(s, L).candidates) {
        const x = extraInfo1Of(s, c);
        expect(x.id).toBe(c.id);
        for (const b of [...x.cumulative, ...x.lines]) expect(b.lo).toBeLessThanOrEqual(b.hi + 1e-9);
      }
    }
  });
  it("짓는 정보(줄마다 From · To 의 머신과 차례)가 같은 split belt 후보는 둘이 없다", () => {
    for (const [s, L] of [[one, 3], [spec(6, 4, 11), 2], [spec(3, 15, 9), 4]] as const) {
      const keys = listCandidates(s, L).candidates.map((c) => lineRecord(c.lines, null));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});

describe("차례 — 작은 몫의 머신이 그 줄의 하류 끝(마지막)이다", () => {
  it("판 1 · 보기 2 의 품목 X · U11 — 모든 split belt 후보에서 작은 몫을 받을 수 있는 줄은 그 머신을 마지막에 지난다", () => {
    for (const [s, L] of [[one, 2], [one, 3], [spec(6, 4, 11), 2], [spec(3, 15, 9), 4]] as const) {
      for (const c of listCandidates(s, L).candidates) {
        for (const sh of smallsOf(s, c)) {
          const lastOf = (line: number) => {
            const order = c.lines[line - 1][sh.end === "child" ? "from" : "to"];
            return order[order.length - 1];
          };
          if (sh.onUpper) expect(lastOf(sh.upper)).toBe(sh.machine);
          if (sh.onLower) expect(lastOf(sh.upper + 1)).toBe(sh.machine);
          expect(sh.onUpper || sh.onLower).toBe(true);
        }
      }
    }
  });
});

const side = (c: Cut["parent"]) => (c.kind === "boundary" ? `B${c.i}` : `S${c.i}${c.small[0]}`);
const keyOf = (cuts: Cut[]) => cuts.map((c) => `${side(c.parent)}|${side(c.child)}`).join(" ");

describe("U11 배치 2(줄 1 · 2 · 3 까지의 품목 누적 양 4.5 · 18 · 30) — split belt 후보로 있다", () => {
  const s = spec(3, 15, 9);
  const res = listCandidates(s, 4);
  // 부모 1 안(작은 몫 위 줄) · 자식 1 안 / 부모 2 안 · 자식 2·3 사이 / 부모 2·3 사이 · 자식 4 안(작은 몫 위 줄)
  // 자식 1 은 줄 1 의 한 대뿐이라 늘 줄 1 의 하류 끝이다. 줄 2 의 자식 쪽이 아래로(1 to 2)면 자식 1 은 줄 2 의 상류 끝이라 작은 몫은 줄 1(u),
  // 위로(2 to 1)면 두 줄 다 하류 끝이라 작은 몫이 어느 줄이어도 된다(b)
  const down = res.candidates.find((c) => keyOf(cutsOf(c)) === "S0u|S0u S1b|B2 B2|S3u");
  const up = res.candidates.find((c) => keyOf(cutsOf(c)) === "S0u|S0b S1b|B2 B2|S3u");

  it("줄 2 의 자식 쪽 차례마다 split belt 후보가 있다", () => {
    expect(lineRecord(down!.lines, null).split("\n")[1]).toBe("줄 2: { From: 1 to 2, To: 1 to 2 }");
    expect(lineRecord(up!.lines, null).split("\n")[1]).toBe("줄 2: { From: 2 to 1, To: 1 to 2 }");
  });
  it("양 — 아래로면 줄 1 은 3 ~ 4.5(자식 1 의 작은 몫이 줄 1 · 줄 2 의 상한이 3 을 막는다), 위로면 3 ~ 7.5(두 반쪽을 합친 하나의 범위)", () => {
    const a = amountsOf(s, down!);
    expect(a.lines).toEqual([[3, 4.5], [13.5, 15], [12, 12], [15, 15]]);
    expect(a.cumulative.at(-1)).toEqual([45, 45]);
    expect(amountsOf(s, up!).lines[0]).toEqual([3, 7.5]);
    expect(a.machines.get("2:parent:2")).toEqual([3, 3]);
    expect(a.machines.get("3:parent:2")).toEqual([12, 12]);
    expect(a.machines.get("3:child:4")).toEqual([3, 3]);
  });
  it("작은 몫(셈한 칸) — 위로인 쪽은 자식 1 의 작은 몫이 양에 따라 줄 1 · 줄 2 로 갈린다", () => {
    const child1 = (c: typeof down) => smallsOf(s, c!).find((x) => x.end === "child" && x.machine === 1)!;
    expect(child1(down)).toMatchObject({ upper: 1, onUpper: true, onLower: false });
    expect(child1(up)).toMatchObject({ upper: 1, onUpper: true, onLower: true });
    // 부모 2 — 줄 2 의 한 끝(1 to 2)의 마지막이고 줄 3 의 한 대다. 두 줄 다 하류 끝이지만 양이 18 로 정해져 줄 2(3)가 작은 몫
    expect(smallsOf(s, down!).find((x) => x.end === "parent" && x.machine === 2)).toMatchObject({ upper: 2, onUpper: true, onLower: false });
  });
  it("흐름 — 줄 2 의 부모 쪽은 아래로(부모 2 를 마지막에 지난다)", () => {
    expect(flowOf(down!.lines[1].to)).toBe("아래로");
    expect(flowOf(down!.lines[1].from)).toBe("아래로");
    expect(flowOf(up!.lines[1].from)).toBe("위로");
  });
});

describe("줄 셋 이상과 주고받는 머신 — 작은 몫이 정의되지 않는다", () => {
  const res = listCandidates(one, 3);
  it("판 1 줄 셋 — 자식 한 대가 줄 셋과 주고받는 split belt 후보가 있고, 그 머신은 작은 몫(셈한 칸)에 들지 않는다", () => {
    const three = res.candidates.filter((c) => c.lines.some((l) => undefinedSmalls(c, l.line).length > 0));
    expect(three.length).toBeGreaterThan(0);
    for (const c of three) {
      const u = new Set(c.lines.flatMap((l) => undefinedSmalls(c, l.line)));
      const shares = smallsOf(one, c);
      expect(shares.some((x) => u.has(`${x.end === "child" ? "자식" : "부모"} ${x.machine}`))).toBe(false);
    }
  });
  it("걸친 머신 수는 두 줄 이상과 주고받는 머신의 수", () => {
    for (const c of res.candidates) {
      const touch = new Set(c.lines.flatMap((l) => [
        ...l.from.filter((m) => linesTouching(c, "from", m).length >= 2).map((m) => `c${m}`),
        ...l.to.filter((m) => linesTouching(c, "to", m).length >= 2).map((m) => `p${m}`),
      ]));
      expect(straddlesOf(c)).toBe(touch.size);
    }
  });
});

describe("추가정보표 1 — 양의 부등식 · 끝을 넣나 빼나까지 · 묶임", () => {
  it("판 1 줄 둘 — 줄 1 까지가 5 < x ≤ 6.25 · 6.25 ≤ x < 7.5 · 5 < x < 7.5(부모 3 이 두 줄의 하류 끝) 인 split belt 후보가 있다", () => {
    const firsts = listCandidates(one, 2).candidates.map((c) => extraInfo1Of(one, c).cumulative[0]);
    expect(firsts).toContainEqual({ lo: 5, hi: 6.25, loIn: false, hiIn: true });
    expect(firsts).toContainEqual({ lo: 6.25, hi: 7.5, loIn: true, hiIn: false });
    expect(firsts).toContainEqual({ lo: 5, hi: 7.5, loIn: false, hiIn: false });
  });
  it("양 칸은 Cumulative 의 차 — 줄 둘이면 줄 2 는 받는 합 − 줄 1 까지 · 마지막 줄의 Cumulative 는 받는 합 하나", () => {
    for (const c of listCandidates(one, 2).candidates) {
      const bounds = extraInfo1Of(one, c);
      expect(bounds.lines[0]).toEqual(bounds.cumulative[0]);
      expect(bounds.lines[1].lo).toBeCloseTo(20 - bounds.cumulative[0].hi);
      expect(bounds.lines[1].hi).toBeCloseTo(20 - bounds.cumulative[0].lo);
      expect(bounds.cumulative[1]).toEqual({ lo: 20, hi: 20, loIn: true, hiIn: true });
    }
  });
  it("판 2(줄 상한 7.5) 줄 셋 — 옛 셈에서 묶였던 둘은 한 줄의 한 끝에 작은 몫이 둘이라 split belt 후보가 아니다", () => {
    const s = spec(8, 2.5, 10, 7.5);
    expect(listCandidates(s, 3).candidates.filter((c) => extraInfo1Of(s, c).ties.length > 0)).toHaveLength(0);
  });
  it("판 1 줄 셋 — 묶인 split belt 후보가 44, 묶임의 보기는 칸마다는 맞지만 묶인 조건을 어긴다", () => {
    const tied = listCandidates(one, 3).candidates.map((c) => extraInfo1Of(one, c)).filter((l) => l.ties.length > 0);
    expect(tied).toHaveLength(44);
    for (const l of tied) {
      for (const t of l.ties) {
        const { a, b } = t.example;
        expect(a).toBeGreaterThanOrEqual(l.cumulative[t.from - 1].lo);
        expect(b).toBeLessThanOrEqual(l.cumulative[t.to - 1].hi);
        if (t.max) expect(b - a).toBeGreaterThan(t.max.v);
        else expect(b - a).toBeLessThan(t.min!.v);
      }
    }
  });
  it("줄 하나 — Cumulative 와 양이 다 받는 합 하나", () => {
    const s = spec(1, 15, 15);
    const bounds = extraInfo1Of(s, listCandidates(s, 1).candidates[0]);
    expect(bounds.cumulative).toEqual([{ lo: 15, hi: 15, loIn: true, hiIn: true }]);
    expect(bounds.lines).toEqual([{ lo: 15, hi: 15, loIn: true, hiIn: true }]);
  });
});

describe("지금 split belt 후보 목록의 행은 *계획한 양으로는* 다 돌릴 수 있는 짓는 법이다 — 게임에서 다 돈다는 뜻이 아니다(사용자 2026-11-13)", () => {
  it("U11 의 제안 배치(배치-2-문제 §1.1 — 게임에서 부모 1 83% · 자식 5 72%)가 줄 수 4 - 74 로 목록에 있다 · 계획한 양은 15 · 3 · 12 · 15 한 점", () => {
    const s = spec(3, 15, 9);
    const c = listCandidates(s, 4).candidates.find((x) => candidateName(4, x.id) === "줄 수 4 - 74")!;
    expect(lineRecord(c.lines, amountsOf(s, c))).toBe([
      "줄 1: { From: 1 to 2, To: 1, 양: 15 }",
      "줄 2: { From: 2, To: 2, 양: 3 }",
      "줄 3: { From: 3 to 4, To: 2, 양: 12 }",
      "줄 4: { From: 4 to 5, To: 3, 양: 15 }",
    ].join("\n"));
  });
});
