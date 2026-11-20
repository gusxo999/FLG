/**
 * The Split Belt Candidate 만들기 — Table 초안 6(https://claude.ai/artifact/CRwPrEVpArvDDT33hFXnMW)의 수와 같다.
 * 값 한 벌은 초안의 시험 레시피 넷 — 품목 줄 a: The parent 3 × 12/s · The child 3 × 12/s, b: 3 × 6/s · 2 × 9/s, c: 3 × 15/s · 5 × 9/s(U11). The Belt Line Cap 15/s.
 */
import { describe, expect, it } from "vitest";
import type { LinkSpec } from "../types";
import { sharesHold } from "./amount";
import { makeItemLink, remainingRange } from "./build";
import { DEFAULT_COUNT_SETTING, ruleTable } from "./rules";
import type { ItemLinkInput, RuleId } from "./types";
import { visitSequences } from "./visit";

const spec = (N: number, d: number, M: number, p: number, cap = 15): LinkSpec => ({ parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap });
const link = (itemLink: string, s: LinkSpec): ItemLinkInput => ({ itemLink, childModule: itemLink, parentModule: "0", spec: s });
const ORDER: RuleId[] = ["linesCap", "childSum", "contiguous", "lastChild", "lastParent", "sameOrder", "adjacent", "parentAll", "childCap", "lineCap", "shares"];
const counts = (r: ReturnType<typeof makeItemLink>, L: number) =>
  Object.fromEntries(r.remaining.filter((x) => x.beltLineCount === L).map((x) => [x.rule, x.confirmedCount]));
const stateCounts = (r: ReturnType<typeof makeItemLink>, L: number) =>
  Object.fromEntries(r.states.filter((x) => x.beltLineCount === L).map((x) => [x.rule, x.stateCount]));
const row = (vals: number[]) => Object.fromEntries(ORDER.map((id, i) => [id, vals[i]]));

describe("Option Table : The Visit Sequence Table", () => {
  it("머신 셋이면 11 가지 — 이어진 번호가 1 to 3 · 3 to 1 을 지워 9 가지(번호는 비어 있다)", () => {
    const all = visitSequences(3);
    expect(all.map((s) => s.seq.join(" to "))).toEqual(["1", "2", "3", "1 to 2", "2 to 1", "1 to 3", "3 to 1", "2 to 3", "3 to 2", "1 to 2 to 3", "3 to 2 to 1"]);
    const r = makeItemLink(link("0.0", spec(3, 12, 3, 12)));
    const childNos = [...new Set(r.visit.filter((v) => v.module === "0.0").map((v) => v.visitSequence))];
    expect(childNos).toEqual([1, 2, 3, 4, 5, 8, 9, 10, 11]);
    expect(r.visit.filter((v) => v.module === "0.0" && v.visitSequence === 10).map((v) => [v.visitOrder, v.machineNumber])).toEqual([[1, 1], [2, 2], [3, 3]]);
  });
});

describe("Result Table : The Remaining Count Table · The Remaining State Count Table — 초안 6 과 같다", () => {
  it("품목 줄 a — The Belt Line 셋", () => {
    const r = makeItemLink(link("0.0", spec(3, 12, 3, 12)));
    expect(r.beltLineCount).toBe(3);
    expect(counts(r, 3)).toEqual(row([1771561, 1771561, 531441, 238383, 106929, 2401, 2401, 1372, 64, 48, 14]));
    expect(stateCounts(r, 3)).toEqual({ lastChild: 8, lastParent: 64, sameOrder: 121, adjacent: 841, parentAll: 1315, childCap: 55, lineCap: 39 });
  });
  it("품목 줄 b — The Belt Line 둘", () => {
    const r = makeItemLink(link("0.1", spec(3, 6, 2, 9)));
    expect(r.beltLineCount).toBe(2);
    expect(counts(r, 2)).toEqual(row([1936, 1936, 1296, 1134, 826, 175, 175, 77, 31, 31, 19]));
    expect(stateCounts(r, 2)).toEqual({ lastChild: 4, lastParent: 32, sameOrder: 44, adjacent: 175, parentAll: 77, childCap: 31, lineCap: 31 });
  });
  it("품목 줄 c(U11) — The Belt Line 셋에는 The Small Share Rule 3 이 다 지우고, 넷에서 처음 남는다(행은 둘 다)", () => {
    const r = makeItemLink(link("0.2", spec(3, 15, 5, 9)));
    expect(r.beltLineCount).toBe(4);
    expect(counts(r, 3)).toEqual(row([246491883, 246491883, 11390625, 3091689, 1386807, 23961, 23961, 13692, 727, 80, 0]));
    expect(counts(r, 4)).toEqual(row([154550410641, 154550410641, 2562890625, 282129561, 70048629, 100440, 100440, 65720, 3458, 1209, 74]));
    expect(stateCounts(r, 4)).toEqual({ lastChild: 32, lastParent: 256, sameOrder: 627, adjacent: 9454, parentAll: 62220, childCap: 2626, lineCap: 791 });
  });
  it("행 사이의 식 — 다 센 행은 범위가 한 점 · 앞 행이 Full Count Limit 을 넘으면 하나를 찾고 멈춰 1 ~ 앞 행의 수", () => {
    const rules = ruleTable({ contiguous: false, sameOrder: false, adjacent: false });
    // The parent 2 × 12 · The child 3 × 10 · The Belt Line 셋을 억지로 — The Small Share Rule 3 앞이 15,048 개라 다 세지 않는다
    const s = spec(2, 12, 3, 10);
    const r = makeItemLink(link("x", s), rules, DEFAULT_COUNT_SETTING, { maxBeltLineCount: 3 });
    expect(r.beltLineCount).toBe(2);
    const at2 = counts(r, 2);
    expect([at2.lineCap, at2.shares]).toEqual([456, 272]);
    const i = r.remaining.findIndex((x) => x.beltLineCount === 2 && x.rule === "shares");
    expect(remainingRange(r.remaining, i, rules, DEFAULT_COUNT_SETTING)).toEqual({ full: true, lo: 272, hi: 272 });
    const r3 = makeItemLink(link("x", s), rules, { fullCountLimit: 100, buildTryLimit: 3000 }, { maxBeltLineCount: 2 });
    const j = r3.remaining.findIndex((x) => x.rule === "shares");
    expect(r3.remaining[j].confirmedCount).toBe(1);
    expect(remainingRange(r3.remaining, j, rules, { fullCountLimit: 100, buildTryLimit: 3000 })).toEqual({ full: false, lo: 1, hi: 456 });
  });
});

describe("Result Table : The Chosen Split Belt Candidate Table · 두 범위 표 — 초안 6 과 같다", () => {
  it("품목 줄 a — Visit Sequence 번호가 작은 값부터 고른 하나 · The Belt Line 마다 12", () => {
    const r = makeItemLink(link("0.0", spec(3, 12, 3, 12)));
    expect(r.chosen.map((c) => [c.beltLine, c.module, c.visitSequence])).toEqual([[1, "0.0", 1], [1, "0", 1], [2, "0.0", 2], [2, "0", 2], [3, "0.0", 3], [3, "0", 3]]);
    expect(r.amount.map((b) => [b.line, b.lo, b.hi])).toEqual([[1, 12, 12], [2, 12, 12], [3, 12, 12]]);
    expect(r.cumulative.map((b) => [b.first, b.last, b.lo, b.hi])).toEqual([[1, 2, 24, 24], [1, 3, 36, 36], [2, 3, 24, 24]]);
  });
  it("품목 줄 c — Belt Line 1 은 3 ~ 4.5 · Belt Line 2 는 13.5 ~ 15 · Cumulative 2 ~ 3 은 25.5 ~ 27", () => {
    const r = makeItemLink(link("0.2", spec(3, 15, 5, 9)));
    expect(r.chosen.filter((c) => c.module === "0.2").map((c) => c.visitSequence)).toEqual([1, 6, 16, 24]);
    expect(r.chosen.filter((c) => c.module === "0").map((c) => c.visitSequence)).toEqual([1, 4, 2, 3]);
    expect(r.amount.map((b) => [b.lo, b.hi])).toEqual([[3, 4.5], [13.5, 15], [12, 12], [15, 15]]);
    expect(r.cumulative.find((b) => b.first === 2 && b.last === 3)).toMatchObject({ lo: 25.5, hi: 27, loIn: true, hiIn: true });
    expect(r.candidate!.lines.map((l) => [l.child, l.parent])).toEqual([[[1], [1]], [[1, 2], [1, 2]], [[3, 4], [2]], [[4, 5], [3]]]);
    expect(r.amounts!.cumulative.at(-1)).toEqual([45, 45]);
  });
  it("The Small Share Rule 3 — 같은 The State 에 든 두 경우의 판정이 갈린다(용어 사전 §2 의 보기)", () => {
    const s = spec(2, 12, 3, 10);
    expect(sharesHold(s, [{ child: [1], parent: [1] }, { child: [1], parent: [2] }, { child: [2, 3], parent: [1, 2] }])).toBe(true);
    expect(sharesHold(s, [{ child: [1], parent: [1] }, { child: [1], parent: [1] }, { child: [2, 3], parent: [1, 2] }])).toBe(false);
  });
  it("The child 가 모자라면 The Belt Line 수와 상관없이 멈추고 까닭을 낸다", () => {
    const r = makeItemLink(link("x", spec(3, 12, 2, 10)));
    expect(r.chosen).toEqual([]);
    expect(r.stopped).toContain("The child 가 낼 수 있는");
  });
});
