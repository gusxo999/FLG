/**
 * The Split Belt Candidate 만들기 — Table 초안 6(https://claude.ai/artifact/CRwPrEVpArvDDT33hFXnMW)의 수와 같다.
 * 다만 2026-11-25 에 `Forced Zero Pick` 의 정의를 고쳐(The-State §6.3 단계 5) 품목 줄 c 의 세 The Rule 행과 The State 수가 초안 6 과 달라졌다 —
 * 고친 수는 경우마다 1 차식 부등식을 선형 계획법으로 직접 푼 수와 같다(줄 셋 23,961 개 · 줄 넷 100,440 개를 모두 견줬다).
 * 2026-11-26 부터 *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 …* 의 Field 를 두지 않아(The-State §6.2 곁 사실) The State 수도 초안 6 과 다르다 —
 * 남은 경우의 수(Result Table : The Remaining Count Table)는 그대로다.
 * 2026-11-27 부터 머신 하나를 Unit 으로 본다(보는 Unit 넓히기 — machine.ts). 남은 경우의 수는 그대로이고(The Small Share Rule 3 은 이제 늘 다 센다),
 * The State 수는 뜻이 바뀌었고(가장 많은 Unit 의 가짓수), 꺼낸 하나는 품목 줄 c 에서 달라졌다. 옛 셈(state.ts — The Belt Line 하나가 Unit)은 걷었다(커밋 a520962 까지).
 * 같은 날 앱의 기본은 The Small Share Rule 3 을 껐다(rules.ts — 다시 켜는 때는 인서터 운반량을 받아 다루기 시작할 때). 초안 6 과 두 문서의 수는 이 The Rule 을
 * 켠 수라, 그 수를 재는 시험은 `SR3`(이 The Rule 까지 켠 The Rule Table)로 센다 — 끈 앱의 기본은 *앱의 기본* describe 가 잰다.
 * 값 한 벌은 초안의 시험 레시피 넷 — 품목 줄 a: The parent 3 × 12/s · The child 3 × 12/s, b: 3 × 6/s · 2 × 9/s, c: 3 × 15/s · 5 × 9/s(U11). The Belt Line Cap 15/s.
 * 아래의 describe 둘은 docs/auto-layout/lineTable/The-State.md(3판) · The-Extracting.md 의 보기(The parent 2 × 16/s · The child 3 × 12/s)에서 문서가 적은 수를 잰다 —
 * 시험 이름의 맨 § 는 그 describe 가 가리키는 문서의 절이다.
 * 파일 끝의 describe 들은 교육용 문서(education/auto-layout/lineTable/ 의 글들)의 보기(만드는 기계 2 × 12/s · 쓰는 기계 2 × 10/s)에서 그 글이 적은 수를 잰다 —
 * 수가 바뀌면 그 글도 고친다(education/CLAUDE.md).
 */
import { describe, expect, it } from "vitest";
import type { LinkSpec } from "../types";
import { rangesOf, sharesHold } from "./amount";
import { allCandidates, makeItemLink } from "./build";
import { DEFAULT_COUNT_SETTING, ruleTable } from "./rules";
import { downCounts, machineCtx, widen, type MachineRules } from "./machine";
import { canonical, feasibleOpen, keyOfIneqs, reduce } from "./region";
import { removedOf } from "./removed";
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
/** The Small Share Rule 3 까지 켠 The Rule Table — 앱의 기본은 이것을 끈다(2026-11-27) */
const SR3 = ruleTable({ shares: true });

describe("Option Table : The Visit Sequence Table", () => {
  it("머신 셋이면 11 가지 — 이어진 번호가 [1, 3] · [3, 1] 을 지워 9 가지(번호는 비어 있다)", () => {
    const all = visitSequences(3);
    expect(all.map((s) => s.seq)).toEqual([[1], [2], [3], [1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [1, 2, 3], [3, 2, 1]]);
    const r = makeItemLink(link("0.0", spec(3, 12, 3, 12)));
    const childNos = [...new Set(r.visit.filter((v) => v.module === "0.0").map((v) => v.visitSequence))];
    expect(childNos).toEqual([1, 2, 3, 4, 5, 8, 9, 10, 11]);
    expect(r.visit.filter((v) => v.module === "0.0" && v.visitSequence === 10).map((v) => [v.visitOrder, v.machineNumber])).toEqual([[1, 1], [2, 2], [3, 3]]);
  });
});

describe("Result Table : The Remaining Count Table · The Remaining State Count Table — 남은 경우의 수는 초안 6 과 같다", () => {
  // *한 머신을 나눠 갖는 …* 의 행은 앞 행(*두 끝에서 같은 차례*)과 남은 경우의 수도 The State 수도 같다 — Field 를 두지 않는다(2026-11-26)
  it("품목 줄 a — The Belt Line 셋", () => {
    const r = makeItemLink(link("0.0", spec(3, 12, 3, 12)), SR3);
    expect(r.beltLineCount).toBe(3);
    expect(counts(r, 3)).toEqual(row([1771561, 1771561, 531441, 238383, 106929, 2401, 2401, 1372, 64, 48, 14]));
    expect(stateCounts(r, 3)).toEqual({ lastChild: 64, lastParent: 54, sameOrder: 10, adjacent: 10, parentAll: 10, childCap: 27, lineCap: 24, shares: 24 });
  });
  it("품목 줄 b — The Belt Line 둘", () => {
    const r = makeItemLink(link("0.1", spec(3, 6, 2, 9)), SR3);
    expect(r.beltLineCount).toBe(2);
    expect(counts(r, 2)).toEqual(row([1936, 1936, 1296, 1134, 826, 175, 175, 77, 31, 31, 19]));
    expect(stateCounts(r, 2)).toEqual({ lastChild: 16, lastParent: 15, sameOrder: 7, adjacent: 7, parentAll: 7, childCap: 9, lineCap: 9, shares: 11 });
  });
  it("품목 줄 c(U11) — The Belt Line 셋에는 The Small Share Rule 3 이 다 지우고, 넷에서 처음 남는다(행은 둘 다)", () => {
    const r = makeItemLink(link("0.2", spec(3, 15, 5, 9)), SR3);
    expect(r.beltLineCount).toBe(4);
    // 세 The Rule 행 — 고치기 전에는 80 · 1,209(해가 없는 76 · 711 개를 남겼다)
    expect(counts(r, 3)).toEqual(row([246491883, 246491883, 11390625, 3091689, 1386807, 23961, 23961, 13692, 727, 4, 0]));
    expect(counts(r, 4)).toEqual(row([154550410641, 154550410641, 2562890625, 282129561, 70048629, 100440, 100440, 65720, 3458, 498, 74]));
    expect(stateCounts(r, 4)).toEqual({ lastChild: 256, lastParent: 189, sameOrder: 13, adjacent: 13, parentAll: 13, childCap: 288, lineCap: 108, shares: 242 });
  });
  it("The Small Share Rule 3 도 The State 로 세어 모든 행이 다 센 수다(옛 셈은 앞 행이 4,000 을 넘으면 하나를 찾고 멈췄다)", () => {
    const rules = ruleTable({ contiguous: false, sameOrder: false, adjacent: false, shares: true });
    const s = spec(2, 12, 3, 10);
    const r = makeItemLink(link("x", s), rules, DEFAULT_COUNT_SETTING, { maxBeltLineCount: 3 });
    expect(r.beltLineCount).toBe(2);
    const at2 = counts(r, 2);
    expect([at2.lineCap, at2.shares]).toEqual([456, 272]);
    expect(rules.find((x) => x.id === "shares")!.countingMethod).toBe("The State 로 셈");
  });
});

describe("Result Table : The Chosen Split Belt Candidate Table · 두 범위 표 — 초안 6 과 같다", () => {
  it("품목 줄 a — Visit Sequence 번호가 작은 값부터 고른 하나 · The Belt Line 마다 12", () => {
    const r = makeItemLink(link("0.0", spec(3, 12, 3, 12)), SR3);
    expect(r.chosen.map((c) => [c.beltLine, c.module, c.visitSequence])).toEqual([[1, "0.0", 1], [1, "0", 1], [2, "0.0", 2], [2, "0", 2], [3, "0.0", 3], [3, "0", 3]]);
    expect(r.amount.map((b) => [b.line, b.lo, b.hi])).toEqual([[1, 12, 12], [2, 12, 12], [3, 12, 12]]);
    expect(r.cumulative.map((b) => [b.first, b.last, b.lo, b.hi])).toEqual([[1, 2, 24, 24], [1, 3, 36, 36], [2, 3, 24, 24]]);
  });
  it("품목 줄 c — 머신 Unit 차례로 꺼낸 하나 · The Amount 가 하나로 정해진다(2026-11-27 부터 — 옛 셈은 Belt Line 2 가 [1, 2] · [1, 2] 였다)", () => {
    const r = makeItemLink(link("0.2", spec(3, 15, 5, 9)), SR3);
    expect(r.chosen.filter((c) => c.module === "0.2").map((c) => c.visitSequence)).toEqual([1, 10, 16, 24]);
    expect(r.chosen.filter((c) => c.module === "0").map((c) => c.visitSequence)).toEqual([1, 5, 2, 3]);
    expect(r.candidate!.lines.map((l) => [l.child, l.parent])).toEqual([[[1], [1]], [[2, 3], [2, 1]], [[3, 4], [2]], [[4, 5], [3]]]);
    expect(r.amount.map((b) => [b.lo, b.hi])).toEqual([[9, 9], [13.5, 13.5], [7.5, 7.5], [15, 15]]);
    expect(r.cumulative.find((b) => b.first === 2 && b.last === 3)).toMatchObject({ lo: 21, hi: 21, loIn: true, hiIn: true });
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

describe("The-State.md 의 보기 — The parent 2 × 16/s · The child 3 × 12/s · The Belt Line Cap 15/s · 따로 말하지 않으면 The Interim Rule 을 끈다", () => {
  const s = spec(2, 16, 3, 12);
  const rules = ruleTable({ contiguous: false, sameOrder: false, adjacent: false, shares: true });
  const off: MachineRules = { contiguous: false, lastChild: false, lastParent: false, sameOrder: false, adjacent: false, parentAll: false, childCap: false, lineCap: false, shares: false };
  const amount: Partial<MachineRules> = { parentAll: true, childCap: true, lineCap: true };
  const run = (r: Partial<MachineRules>) => widen(s, 3, { ...off, ...r }, 1e9);
  const sizes = (w: ReturnType<typeof run>) => w.levels.slice(1).map((l) => l.size);
  const filled = (w: ReturnType<typeof run>) => w.levels.slice(1).map((l) => [...l.values()].reduce((a, e) => a + e.count, 0));

  it("§2 — 식으로 나오는 가장 작은 수 3(올림(32 ÷ 15))에서 시작하고, 남는 경우가 있어 3 에서 멈춘다 · 앱의 기본(The Interim Rule 을 켜고 The Small Share Rule 3 을 끈다)도 3", () => {
    const r = makeItemLink(link("x", s), rules);
    expect([...new Set(r.remaining.map((x) => x.beltLineCount))]).toEqual([3]);
    expect(r.beltLineCount).toBe(3);
    expect(counts(r, 3)).toEqual({ linesCap: 85184, childSum: 85184, lastChild: 37056, lastParent: 25476, parentAll: 24318, childCap: 15048, lineCap: 9936, shares: 4368 });
    expect(stateCounts(r, 3)).toEqual({ lastChild: 64, lastParent: 63, parentAll: 63, childCap: 303, lineCap: 294, shares: 692 });
    expect(r.candidate!.lines.map((l) => [l.child, l.parent])).toEqual([[[1], [1]], [[2], [2]], [[3], [1, 2]]]);
    const d = makeItemLink(link("x", s));
    expect([d.beltLineCount, counts(d, 3).lineCap, counts(d, 3).shares]).toEqual([3, 40, undefined]);
  });
  it("§4.1 — The child 1 Unit 에 올 수 있는 값은 64 가지 · The Small Share Rule 1 을 켜면 54 가지", () => {
    for (const [r, n] of [[off, 64], [{ ...off, lastChild: true }, 54]] as const) {
      const ctx = machineCtx(s, 3, r);
      expect(ctx.valuesAt(ctx.root, 0).filter((c) => ctx.view(ctx.root, 0, c)).length).toBe(n);
    }
  });
  it("§4.2 · §4.3 — The Small Share Rule 2 만 켜면 The parent 1 Unit 에서 지운다 · 아무것도 켜지 않아도 The State 는 하나가 아니다", () => {
    const sr2 = run({ lastParent: true });
    expect([filled(sr2), sizes(sr2)]).toEqual([[64, 1331, 1331, 71874, 58564], [64, 64, 1, 54, 1]]);
    const none = run({});
    expect([filled(none), sizes(none)]).toEqual([[64, 1331, 1331, 85184, 85184], [64, 64, 1, 64, 1]]);
  });
  it("§7 — The Rule 마다 남은 경우와 Unit 마다 The State 수", () => {
    const at = (r: Partial<MachineRules>) => { const w = run(r); return [w.total, sizes(w)]; };
    expect(at({ lastChild: true })).toEqual([37056, [54, 63, 1, 64, 1]]);
    expect(at({ sameOrder: true })).toEqual([580, [10, 10, 1, 10, 1]]);
    expect(at({ adjacent: true })).toEqual([8954, [55, 298, 1, 55, 1]]);
    expect(at(amount)).toEqual([48664, [63, 459, 29, 44, 1]]);
    expect(at({ ...amount, lastChild: true, lastParent: true })).toEqual([9936, [53, 294, 29, 34, 1]]);
    expect(at({ ...amount, lastChild: true, lastParent: true, shares: true })).toEqual([4368, [53, 384, 65, 692, 1]]);
    const all: MachineRules = { contiguous: true, lastChild: true, lastParent: true, sameOrder: true, adjacent: true, parentAll: true, childCap: true, lineCap: true, shares: true };
    const w = widen(s, 3, all, 1e9);
    expect([w.total, sizes(w), filled(w)]).toEqual([18, [9, 32, 20, 22, 1], [9, 32, 20, 29, 18]]);
  });
  it("§7 마지막 Unit 바로 앞 — 영역을 남기지 않고 들르는 상태만 든다(The Small Share Rule 3 을 끄면) · 켜면 영역을 남긴다", () => {
    const lastButOne = (r: Partial<MachineRules>) => { const w = run(r); return [...w.levels[w.units.length - 1].values()].map((x) => x.s); };
    const sr3Off = lastButOne({ ...amount, lastChild: true, lastParent: true });
    expect(sr3Off.every((x) => x.ineqs!.length === 0)).toBe(true);
    expect(new Set(sr3Off.map((x) => x.st.join("") + "|" + x.prev)).size).toBe(sr3Off.length);
    expect(lastButOne({ ...amount, lastChild: true, lastParent: true, shares: true }).some((x) => x.ineqs!.length > 0)).toBe(true);
  });
  it("§7 — 양을 읽는 셋을 하나씩 더하면 2,662 · 17,226 · 16,632 를 지운다(옛 셈의 마지막 판정과 같다)", () => {
    expect([run({ parentAll: true }).total, run({ parentAll: true, childCap: true }).total]).toEqual([85184 - 2662, 85184 - 2662 - 17226]);
  });
  it("§6.3 — 머신이 달라도 같은 The State(나 · 나′ 를 The child 2 까지) · 가 는 남은 합으로 The child 2 에서 지운다", () => {
    const ctx = machineCtx(s, 3, { ...off, ...amount, lastChild: true, lastParent: true, shares: true });
    const go = (codes: number[][]) => codes.reduce<ReturnType<typeof ctx.view>>((S, c, t) => (S ? ctx.view(S, t, c) : null), ctx.root);
    const na = go([[0, 1, 0], [1, 0, 0]]), na2 = go([[1, 0, 0], [0, 1, 0]]);
    expect(ctx.keyOf(na!)).toBe(ctx.keyOf(na2!));
    expect(go([[1, 1, 0]])).not.toBeNull();
    expect(go([[1, 1, 0], [0, 0, 0]])).toBeNull();
  });
  it("§8 — The Small Share Rule 3 이 The Belt Line 셋을 한 머신에서 묶으면 영역에 2 × ② + ③ ≤ 12 · ② + 2 × ③ ≤ 12 가 생긴다(방향 {−1, 0, 1} 밖)", () => {
    const ctx = machineCtx(s, 3, { ...off, ...amount, lastChild: true, lastParent: true, shares: true });
    const S = ctx.view(ctx.view(ctx.root, 0, [2, 1, 1])!, 1, [5, 0, 0])!;
    const faces = S.ineqs!.map((q) => `${q.a.slice(0, 3).map((x) => Math.round(x * 1000) / 1000).join(",")}|${Math.round(q.b * 1000) / 1000}`);
    expect(faces).toContain("0,1,0.5|6");
    expect(faces).toContain("0,0.5,1|6");
  });
  it("The-Extracting §4 — The Small Share Rule 3 까지 지키는 것은 4,368 개(경우마다 선형 계획법으로 센 수와 같다) · 같은 The State 에 들던 두 경우", () => {
    const all = allCandidates(link("x", s), 3, rules);
    expect(all.length).toBe(4368);
    expect(all.every((c) => sharesHold(s, c.lines))).toBe(true);
    expect(sharesHold(s, [{ child: [3], parent: [1] }, { child: [2], parent: [2] }, { child: [1, 2], parent: [1, 2] }])).toBe(true);
    expect(sharesHold(s, [{ child: [3], parent: [1] }, { child: [1], parent: [2] }, { child: [1, 2], parent: [1, 2] }])).toBe(false);
  });
});

describe("The-Extracting.md 의 보기 — The Rule 을 다 켬(The Small Share Rule 3 까지 — 앱의 기본은 2026-11-27 부터 이것을 끈다)", () => {
  const s = spec(2, 16, 3, 12);
  const all: MachineRules = { contiguous: true, lastChild: true, lastParent: true, sameOrder: true, adjacent: true, parentAll: true, childCap: true, lineCap: true, shares: true };

  it("§1 — The Rule 을 차례로 켜 가며 센 수", () => {
    const r = makeItemLink(link("x", s), SR3);
    expect(counts(r, 3)).toEqual(row([85184, 85184, 46656, 20928, 14388, 490, 490, 392, 104, 40, 18]));
    expect(stateCounts(r, 3)).toEqual({ lastChild: 64, lastParent: 54, sameOrder: 10, adjacent: 10, parentAll: 10, childCap: 27, lineCap: 24, shares: 32 });
  });
  it("§2 · §3 — 뒤에서부터 센 수가 0 이 아닌 The State 1 · 5 · 15 · 15 · 15 · 1 · 꺼낸 하나는 The Amount 8 · 12 · 12", () => {
    const w = widen(s, 3, all, 1e9), down = downCounts(w);
    expect([down.map((m) => m.size), [...down[0].values()][0]]).toEqual([[1, 5, 15, 15, 15, 1], 18]);
    const root = w.levels[0].values().next().value!;
    expect(root.edges.map((e) => down[1].get(e.next) ?? 0)).toEqual([0, 0, 0, 0, 6, 4, 4, 3, 1]);
    const r = makeItemLink(link("x", s), SR3);
    expect(r.candidate!.lines.map((l) => [l.child, l.parent])).toEqual([[[1], [1]], [[2], [1, 2]], [[3], [2]]]);
    expect(r.amount.map((b) => [b.lo, b.hi])).toEqual([[8, 8], [12, 12], [12, 12]]);
  });
  it("§4 — The Small Share Rule 3 을 그 머신을 볼 때 판정한다: 어기는 경우는 The parent 1 에서 지우고, 이 The Rule 을 끄면 두 경우가 같은 The State 가 된다", () => {
    const pass = [[1, 2, 0], [0, 5, 0], [0, 0, 1], [1, 2, 0], [0, 5, 1]], fail = [[2, 0, 0], [5, 1, 0], [0, 0, 1], [1, 2, 0], [0, 5, 1]];
    const go = (r: MachineRules, codes: number[][], upto: number) => {
      const ctx = machineCtx(s, 3, r);
      const S = codes.slice(0, upto).reduce<ReturnType<typeof ctx.view>>((st, c, t) => (st ? ctx.view(st, t, c) : null), ctx.root);
      return S ? ctx.keyOf(S) : null;
    };
    expect(go(all, pass, 5)).not.toBeNull();
    expect([go(all, fail, 3) !== null, go(all, fail, 4)]).toEqual([true, null]);
    const noShares = { ...all, shares: false };
    expect(go(noShares, pass, 4)).toBe(go(noShares, fail, 4));
    const list = allCandidates(link("x", s), 3, SR3).map((c) => JSON.stringify(c.lines.map((l) => [l.child, l.parent])));
    expect(list).toContain(JSON.stringify([[[1], [1]], [[1, 2], [1, 2]], [[3], [2]]]));
    expect(list).not.toContain(JSON.stringify([[[1, 2], [1]], [[2], [1, 2]], [[3], [2]]]));
  });
});

describe("보는 Unit 넓히기 — 큰 판 · 한도", () => {
  it("옛 셈이 메모리가 모자라 멈추던 6 × 6 판(The Rule 을 다 켬) — 끝까지 지키는 것 274 개(경우를 하나씩 늘어놓아 센 수와 같다)", () => {
    const r = makeItemLink(link("x", spec(6, 6, 6, 6)), SR3);
    expect([r.beltLineCount, counts(r, 3).shares, stateCounts(r, 3).shares]).toEqual([3, 274, 124]); // The State 124 — 같은 영역을 한 가지로 적어 둘이 묶였다(2026-11-27 · 옛 126)
  });
  it("State Count Limit 을 넘으면 멈추고 까닭을 낸다", () => {
    const r = makeItemLink(link("x", spec(2, 16, 3, 12)), ruleTable(), { stateCountLimit: 5 });
    expect(r.chosen).toEqual([]);
    expect(r.stopped).toContain("State Count Limit(5)");
    expect(r.stopped).toContain("The child 1");
  });
});

describe("앱의 기본 — The Small Share Rule 3 을 꺼 둔다(2026-11-27 · 다시 켜는 때는 인서터 운반량을 받아 다루기 시작할 때)", () => {
  const doc = spec(2, 16, 3, 12);
  it("Parameter Table : The Rule Table 의 Enabled — The Small Share Rule 3 만 껐다 · 켜면 센다", () => {
    expect(ruleTable().filter((r) => !r.enabled).map((r) => r.id)).toEqual(["shares"]);
    expect(ruleTable({ shares: true }).every((r) => r.enabled)).toBe(true);
    expect(ruleTable({ contiguous: false }).filter((r) => !r.enabled).map((r) => r.id)).toEqual(["contiguous", "shares"]);
  });
  it("문서의 보기 판 — 행은 *The Belt Line 하나는 The Belt Line Cap 까지* 의 40 에서 끝난다 · 꺼낸 답은 켠 때와 같고 The Amount 는 8 ~ 12 로 움직인다", () => {
    const r = makeItemLink(link("x", doc));
    expect(counts(r, 3)).toEqual(Object.fromEntries(Object.entries(row([85184, 85184, 46656, 20928, 14388, 490, 490, 392, 104, 40, 0])).filter(([id]) => id !== "shares")));
    expect(r.candidate!.lines.map((l) => [l.child, l.parent])).toEqual([[[1], [1]], [[2], [1, 2]], [[3], [2]]]);
    expect(r.amount.map((b) => [b.lo, b.hi])).toEqual([[8, 12], [8, 12], [8, 12]]);
  });
  it("품목 줄 c(U11) — The Belt Line 셋에서 남는다(켜면 다 지웠다) · 꺼낸 답은 The Small Share Rule 3 을 어긴다(The child 2 가 The Belt Line 1 에 6 이상 · 2 에 3 이하)", () => {
    const s = spec(3, 15, 5, 9);
    const r = makeItemLink(link("0.2", s));
    expect([r.beltLineCount, counts(r, 3).lineCap]).toEqual([3, 4]);
    const lines = r.candidate!.lines.map((l) => ({ child: l.child, parent: l.parent }));
    expect(lines.map((l) => [l.child, l.parent])).toEqual([[[1, 2], [1]], [[2, 3, 4], [2]], [[4, 5], [3]]]);
    expect(r.amount.map((b) => [b.lo, b.hi])).toEqual([[15, 15], [15, 15], [15, 15]]);
    expect(sharesHold(s, lines)).toBe(false);
  });
  it("두 범위 표는 끈 The Rule 을 식에 넣지 않는다 — The Small Share Rule 3 을 어기는 답도 범위가 있다(The-Extracting §4 의 어기는 경우)", () => {
    const fail = [{ child: [1, 2], parent: [1] }, { child: [2], parent: [1, 2] }, { child: [3], parent: [2] }];
    expect(rangesOf(doc, fail, false)).not.toBeNull();
    expect(rangesOf(doc, fail, true)).toBeNull();
  });
  it("개발용 시간 한도 — 넘으면 멈추고 까닭을 낸다(Field 가 아니라 코드 안의 수 · 시험은 0 초를 넘긴다)", () => {
    const r = makeItemLink(link("x", doc), ruleTable(), DEFAULT_COUNT_SETTING, { timeLimitMs: 0 });
    expect(r.chosen).toEqual([]);
    expect(r.stopped).toContain("개발용");
    expect(r.stopped).toContain("The child 1");
  });
});

describe("education/auto-layout/lineTable/The-State-교육.md 의 보기 — 만드는 기계 2 대 × 12/s · 쓰는 기계 2 대 × 10/s · 벨트 줄 한도 15/s · 벨트 줄 둘", () => {
  const s = spec(2, 10, 2, 12);
  const off: MachineRules = { contiguous: false, lastChild: false, lastParent: false, sameOrder: false, adjacent: false, parentAll: false, childCap: false, lineCap: false, shares: false };
  /** 6 장의 셈 — 양 규칙 셋과 작은 몫 규칙 1 · 2 */
  const edu: MachineRules = { ...off, lastChild: true, lastParent: true, parentAll: true, childCap: true, lineCap: true };
  const steps = (r: MachineRules) => {
    const w = widen(s, 2, r, 1e9);
    return { total: w.total, seen: w.levels.slice(1).map((m) => [...m.values()].reduce((a, n) => a + n.count, 0)), states: w.levels.slice(1).map((m) => m.size) };
  };
  const ctx = machineCtx(s, 2, edu);
  /** 만드는 기계 Unit 들의 표시(줄 A · 줄 B)를 차례로 본 The State — 어기면 null */
  const after = (...codes: number[][]) => codes.reduce<ReturnType<typeof ctx.view>>((S, c, t) => (S ? ctx.view(S, t, c) : null), ctx.root);
  /** 줄 B 의 양 b 가 이 값일 수 있나 */
  const bCan = (S: NonNullable<ReturnType<typeof ctx.view>>, b: number) =>
    feasibleOpen([...S.ineqs!, { a: [0, 1], b, strict: false }, { a: [0, -1], b: -b, strict: false }], 2);

  it("2.4 · 4 장 — 들르는 순서는 기계 2 · 3 · 6 · 12 대에서 4 · 11 · 120 · 8,178 가지, 경우는 256 개", () => {
    expect([2, 3, 6, 12].map((n) => visitSequences(n).length)).toEqual([4, 11, 120, 8178]);
    expect(steps(off).total).toBe(256);
  });
  it("5.3 · 6.3 — 지운 넷과 지운 때: A [2] B [2] · A [1, 2] B [1, 2] 는 만드는 기계 1, A [1] B [1] · A [2, 1] B [2, 1] 은 만드는 기계 2", () => {
    expect(ctx.valuesAt(ctx.root, 0).filter((c) => !ctx.view(ctx.root, 0, c))).toEqual([[0, 0], [2, 2]]);
    expect([after([1, 1]) !== null, after([1, 1], [0, 0])]).toEqual([true, null]);
    expect([after([3, 3]) !== null, after([3, 3], [5, 5])]).toEqual([true, null]);
  });
  it("6.3 — 만드는 기계를 다 본 열두 가지가 The State 넷(가 · 나 · 다 · 라)으로 묶인다", () => {
    const key = (...c: number[][]) => ctx.keyOf(after(...c)!);
    const ga = [key([1, 0], [0, 1]), key([0, 1], [1, 0])];
    const na = [key([1, 2], [0, 5]), key([1, 3], [0, 5]), key([0, 2], [1, 5]), key([0, 3], [1, 5])];
    const da = [key([2, 1], [5, 0]), key([2, 0], [5, 1]), key([3, 1], [5, 0]), key([3, 0], [5, 1])];
    const ra = [key([2, 3], [5, 5]), key([3, 2], [5, 5])];
    expect([ga, na, da, ra].map((g) => new Set(g).size)).toEqual([1, 1, 1, 1]);
    expect(new Set([ga[0], na[0], da[0], ra[0]]).size).toBe(4);
  });
  it("6.3 · 8.2 — 네 The State 의 양의 범위(a + b = 20): 가 8 ≤ b ≤ 12 · 나 8 < b ≤ 15 · 다 5 ≤ b < 12 · 라 5 ≤ b ≤ 15", () => {
    const at = (S: NonNullable<ReturnType<typeof ctx.view>>, bs: number[]) => bs.map((b) => bCan(S, b));
    expect(at(after([1, 0], [0, 1])!, [7.9, 8, 12, 12.1])).toEqual([false, true, true, false]);
    expect(at(after([1, 2], [0, 5])!, [8, 8.1, 15, 15.1])).toEqual([false, true, true, false]);
    expect(at(after([2, 1], [5, 0])!, [4.9, 5, 11.9, 12])).toEqual([false, true, true, false]);
    expect(at(after([2, 3], [5, 5])!, [4.9, 5, 15, 15.1])).toEqual([false, true, true, false]);
  });
  it("6.4 — 단계마다 살아남은 것과 The State: 규칙을 켜면 14 · 12 · 156 · 144 와 14 · 4 · 13 · 1, 끄면 16 · 16 · 256 · 256 과 16 · 1 · 16 · 1", () => {
    expect(steps(edu)).toEqual({ total: 144, seen: [14, 12, 156, 144], states: [14, 4, 13, 1] });
    expect(steps(off)).toEqual({ total: 256, seen: [16, 16, 256, 256], states: [16, 1, 16, 1] });
  });
  it("2.4 · 6.4 — 앱의 기본 설정으로 세면 벨트 줄 둘에서 25 개가 남는다", () => {
    const r = makeItemLink(link("edu", s));
    expect([r.beltLineCount, counts(r, 2).lineCap]).toEqual([2, 25]);
  });
});

describe("education/auto-layout/lineTable/The-Extracting-교육.md 의 보기 — The-State-교육 과 같은 보기 · 앱의 기본(임시 규칙 켬 · 작은 몫 규칙 3 끔)", () => {
  const s = spec(2, 10, 2, 12);
  const app: MachineRules = { contiguous: true, lastChild: true, lastParent: true, sameOrder: true, adjacent: true, parentAll: true, childCap: true, lineCap: true, shares: false };
  const interimOff = { contiguous: false, sameOrder: false, adjacent: false };

  it("2.2 — 규칙을 하나씩 켜 가며 센 표: 임시 규칙 끔 · 켬, 작은 몫 규칙 3 을 켜면 104 · 15", () => {
    const pick = (r: ReturnType<typeof makeItemLink>) => counts(r, 2);
    expect(pick(makeItemLink(link("edu", s), ruleTable(interimOff)))).toEqual({ linesCap: 256, childSum: 256, lastChild: 224, lastParent: 196, parentAll: 168, childCap: 144, lineCap: 144 });
    expect(pick(makeItemLink(link("edu", s)))).toEqual({ linesCap: 256, childSum: 256, contiguous: 256, lastChild: 224, lastParent: 196, sameOrder: 49, adjacent: 49, parentAll: 35, childCap: 25, lineCap: 25 });
    expect(pick(makeItemLink(link("edu", s), ruleTable({ ...interimOff, shares: true }))).shares).toBe(104);
    expect(pick(makeItemLink(link("edu", s), ruleTable({ shares: true }))).shares).toBe(15);
  });
  it("3.2 — 기계마다 The State 6 · 3 · 5 · 1, 끝까지 갈 수 있는 것 5 · 3 · 5 · 1, 처음의 뒤 수 25", () => {
    const w = widen(s, 2, app, 1e9), down = downCounts(w);
    expect([w.levels.slice(1).map((m) => m.size), down.slice(1).map((m) => m.size), [...down[0].values()][0]]).toEqual([[6, 3, 5, 1], [5, 3, 5, 1], 25]);
  });
  it("4.1 — 차례대로 본 표시와 끝까지 가는 수 · 꺼낸 답 A [1] → [1] · B [2] → [2]", () => {
    const w = widen(s, 2, app, 1e9), down = downCounts(w);
    let key = [...w.levels[0].keys()][0];
    const seen: string[] = [];
    for (let t = 0; t < w.units.length; t++) {
      const edges = w.levels[t].get(key)!.edges;
      seen.push(edges.map((e) => `${e.codes.join("")}:${down[t + 1].get(e.next) ?? 0}`).join(" "));
      key = edges.find((e) => (down[t + 1].get(e.next) ?? 0) > 0)!.next;
    }
    expect(seen).toEqual(["11:0 10:5 12:5 13:5 20:5 30:5", "01:5", "10:1 12:1 13:1 20:1 30:1", "01:1"]);
    const r = makeItemLink(link("edu", s));
    expect(r.candidate!.lines.map((l) => [l.child, l.parent])).toEqual([[[1], [1]], [[2], [2]]]);
  });
  it("5.1 — 꺼낸 답은 줄마다 10 · 합 20, A [1] → [1, 2] · B [2] → [2] 는 10 < a ≤ 12 · 8 ≤ b < 10", () => {
    const r = makeItemLink(link("edu", s));
    expect([r.amount.map((b) => [b.lo, b.hi]), r.cumulative.map((c) => [c.lo, c.hi])]).toEqual([[[10, 10], [10, 10]], [[20, 20]]]);
    const other = rangesOf(s, [{ child: [1], parent: [1, 2] }, { child: [2], parent: [2] }], false)!;
    expect(other.amount.map((b) => [b.lo, b.loIn, b.hi, b.hiIn])).toEqual([[10, false, 12, true], [8, true, 10, false]]);
  });
  it("6 — 작은 몫 규칙 3 이 A [1] → [1] · B [2] → [1, 2] 를 지운다(끄면 남는다)", () => {
    const lines = [{ child: [1], parent: [1] }, { child: [2], parent: [1, 2] }];
    expect([rangesOf(s, lines, false) !== null, rangesOf(s, lines, true)]).toEqual([true, null]);
  });
  it("2.3 · 2.4 — 줄과 줄의 차 · 혼자 켜면 · 앞 규칙이 먼저 지운 것 · 혼자로는 안 지워지는 것, 기계마다 지운 수", () => {
    const r = removedOf(link("edu", s), 2);
    const rows = counts(makeItemLink(link("edu", s)), 2);
    const ord = ORDER.filter((id) => id in rows);
    const table = r.overlap.filter((x) => ["lastParent", "sameOrder", "adjacent", "parentAll", "childCap", "lastChild"].includes(x.rule)).map((x) => {
      const d = rows[ord[ord.indexOf(x.rule) - 1]] - rows[x.rule];
      return [x.rule, d, x.aloneRemovedCount, x.aloneRemovedCount - (d - x.jointRemovedCount), x.jointRemovedCount];
    });
    expect(table).toEqual([
      ["lastChild", 32, 32, 0, 0], ["lastParent", 28, 32, 4, 0], ["sameOrder", 147, 207, 60, 0],
      ["adjacent", 0, 112, 112, 0], ["parentAll", 14, 32, 18, 0], ["childCap", 10, 0, 0, 10],
    ]);
    const unit = (id: RuleId) => r.removed.filter((x) => x.rule === id).map((x) => x.removedCount);
    expect(["lastChild", "lastParent", "sameOrder", "parentAll", "childCap"].map((id) => unit(id as RuleId))).toEqual([[16, 16, 0, 0], [0, 0, 14, 14], [98, 0, 49, 0], [0, 0, 14, 0], [5, 5, 0, 0]]);
  });
});

describe("education/auto-layout/lineTable/선형-계획-교육.md 의 보기 — 같은 보기 · 경우 하나의 범위", () => {
  const s = spec(2, 10, 2, 12);
  const flags = (r: NonNullable<ReturnType<typeof rangesOf>>) => r.amount.map((b) => [b.lo, b.loIn, b.hi, b.hiIn]);
  it("2.3 · 5.2 · 5.3 — A [1] → [1, 2] · B [2] → [2] 는 10 < a ≤ 12 · 8 ≤ b < 10 · a + b = 20", () => {
    const r = rangesOf(s, [{ child: [1], parent: [1, 2] }, { child: [2], parent: [2] }], false)!;
    expect([flags(r), r.cumulative.map((c) => [c.lo, c.loIn, c.hi, c.hiIn])]).toEqual([[[10, false, 12, true], [8, true, 10, false]], [[20, true, 20, true]]]);
  });
  it("4 — A [1] → [1] · B [2] → [1, 2] 는 작은 몫 규칙 3 없이 8 ≤ a < 10, 함께 놓으면 지키는 값이 없다", () => {
    const lines = [{ child: [1], parent: [1] }, { child: [2], parent: [1, 2] }];
    expect([flags(rangesOf(s, lines, false)!), rangesOf(s, lines, true)]).toEqual([[[8, true, 10, false], [10, false, 12, true]], null]);
  });
});

describe("education/auto-layout/lineTable/The-Region-Building-교육.md 의 보기 — 범위를 짓고 적는 걸음", () => {
  const q = (a: number[], b: number, strict = false) => ({ a, b, strict });
  it("2 — 만드는 기계 1 이 줄 A 에만 실으면 8 ≤ a ≤ 12 · b = 0", () => {
    const ctx = machineCtx(spec(2, 10, 2, 12), 2, { contiguous: false, lastChild: false, lastParent: false, sameOrder: false, adjacent: false, parentAll: true, childCap: true, lineCap: true, shares: false });
    const S = ctx.view(ctx.root, 0, [1, 0])!;
    const can = (a: number, b: number) => feasibleOpen([...S.ineqs!, q([1, 0], a), q([-1, 0], -a), q([0, 1], b), q([0, -1], -b)], 2);
    expect([can(7.9, 0), can(8, 0), can(12, 0), can(12.1, 0), can(10, 0.1)]).toEqual([false, true, true, false, false]);
  });
  it("4 — 같은 방향은 좁은 것 하나 · 나머지가 보장하는 것은 지운다(a + b ≤ 30 은 지우고 a + b ≤ 20 은 남긴다)", () => {
    expect(reduce([q([1, 0], 12), q([1, 0], 15), q([-1, 0], -8), q([-1, 0], 0, true)], 2).length).toBe(2);
    expect(reduce([q([1, 0], 12), q([0, 1], 12), q([1, 1], 30)], 2).length).toBe(2);
    expect(reduce([q([1, 0], 12), q([0, 1], 12), q([1, 1], 20)], 2).length).toBe(3);
  });
  it("5.2 · 5.3 — a + b = 20 위의 8 < b ≤ 15 와 5 ≤ a < 12 는 같은 열쇠, b ≥ 12 와 b > 12 는 다른 열쇠", () => {
    const plane = [q([1, 1], 20), q([-1, -1], -20)];
    const key = (xs: ReturnType<typeof q>[]) => keyOfIneqs(canonical(xs, 2), 2);
    expect(key([...plane, q([0, -1], -8, true), q([0, 1], 15)])).toBe(key([...plane, q([-1, 0], -5), q([1, 0], 12, true)]));
    expect(key([...plane, q([0, -1], -12), q([0, 1], 15)])).not.toBe(key([...plane, q([0, -1], -12, true), q([0, 1], 15)]));
  });
});

describe("education/auto-layout/lineTable/The-Forgetting-교육.md 의 보기 — 양 규칙 셋과 작은 몫 규칙 1 · 2(임시 규칙 끔)", () => {
  const s = spec(2, 10, 2, 12);
  const edu: MachineRules = { contiguous: false, lastChild: true, lastParent: true, sameOrder: false, adjacent: false, parentAll: true, childCap: true, lineCap: true, shares: false };
  /** 가장 작은 기억 — 뒤에서부터, 다음 Unit 의 값마다 닿는 묶음이 같은 The State 를 하나로(Unit 마다 묶음 수) */
  const minimalMemory = (w: ReturnType<typeof widen>) => {
    const U = w.units.length;
    let group = new Map([...w.levels[U].keys()].map((k) => [k, "end"]));
    const sizes = [1];
    for (let t = U - 1; t >= 1; t--) {
      const sig = new Map([...w.levels[t]].map(([k, n]) => [k, n.edges.map((e) => `${e.codes.join("")}>${group.get(e.next)}`).sort().join("|")]));
      const ids = new Map([...new Set(sig.values())].map((x, i) => [x, `g${i}`]));
      group = new Map([...sig].map(([k, x]) => [k, ids.get(x)!]));
      sizes.unshift(ids.size);
    }
    return sizes;
  };
  it("2.2 — 만든 The State 14 · 4 · 13 · 1, 가장 작은 기억 8 · 1 · 8 · 1", () => {
    const w = widen(s, 2, edu, 1e9);
    expect([w.levels.slice(1).map((m) => m.size), minimalMemory(w), w.total]).toEqual([[14, 4, 13, 1], [8, 1, 8, 1], 144]);
  });
  it("3.2 · 4 — 쓰는 기계 1 을 본 뒤 13 개는 모두 범위가 비고 진행 상황이 서로 다르다 · 작은 몫 규칙 3 을 켜면 범위를 남긴다", () => {
    const after = [...widen(s, 2, edu, 1e9).levels[3].values()];
    expect([after.every((n) => n.s.ineqs!.length === 0), new Set(after.map((n) => n.s.st.join(""))).size]).toEqual([true, 13]);
    expect([...widen(s, 2, { ...edu, shares: true }, 1e9).levels[3].values()].some((n) => n.s.ineqs!.length > 0)).toBe(true);
  });
});

describe("규칙이 지운 수 — The Removed Count Table · The Overlap Table(낱말은 임시 · The-Extracting.md §1.1)", () => {
  const edu = spec(2, 10, 2, 12);
  const interimOff = { contiguous: false, sameOrder: false, adjacent: false };
  /** The Rule 마다 Unit 차례로 지운 수 */
  const perUnit = (r: ReturnType<typeof removedOf>) => {
    const m: Record<string, number[]> = {};
    for (const x of r.removed) (m[x.rule] ??= []).push(x.removedCount);
    return m;
  };
  const alone = (r: ReturnType<typeof removedOf>) => Object.fromEntries(r.overlap.map((x) => [x.rule, x.aloneRemovedCount]));
  const joint = (r: ReturnType<typeof removedOf>) => Object.fromEntries(r.overlap.map((x) => [x.rule, x.jointRemovedCount]));

  it("교육 보기 · 앱의 기본 — Unit 마다 지운 수와 혼자 · 함께", () => {
    const r = removedOf(link("edu", edu), 2);
    expect(r.stopped).toBeNull();
    expect(perUnit(r)).toEqual({
      lastChild: [16, 16, 0, 0], lastParent: [0, 0, 14, 14], sameOrder: [98, 0, 49, 0], adjacent: [0, 0, 0, 0],
      parentAll: [0, 0, 14, 0], childCap: [5, 5, 0, 0], lineCap: [0, 0, 0, 0],
    });
    expect(alone(r)).toEqual({ linesCap: 0, childSum: 0, contiguous: 0, lastChild: 32, lastParent: 32, sameOrder: 207, adjacent: 112, parentAll: 32, childCap: 0, lineCap: 0 });
    expect(joint(r)).toEqual({ linesCap: 0, childSum: 0, contiguous: 0, lastChild: 0, lastParent: 0, sameOrder: 0, adjacent: 0, parentAll: 0, childCap: 10, lineCap: 0 });
    expect(r.removed.map((x) => x.unit).slice(0, 4)).toEqual(["The child 1", "The child 2", "The parent 1", "The parent 2"]);
  });
  it("교육 보기 · The Interim Rule 끔 — *The child 한 대는 …* 의 24 는 모두 함께 지운 것 · The child 를 10/s 로 바꾸면 88", () => {
    const r = removedOf(link("edu", edu), 2, ruleTable(interimOff));
    expect(perUnit(r)).toEqual({ lastChild: [16, 16, 0, 0], lastParent: [0, 0, 14, 14], parentAll: [0, 0, 28, 0], childCap: [12, 12, 0, 0], lineCap: [0, 0, 0, 0] });
    expect(joint(r).childCap).toBe(24);
    expect(joint(removedOf(link("edu10", spec(2, 10, 2, 10)), 2, ruleTable(interimOff))).childCap).toBe(88);
  });
  it("원본 보기(The Interim Rule 끔 · 켬) — 한 The Rule 의 Unit 마다 합은 앞 행 − 이 행", () => {
    const s = spec(2, 16, 3, 12);
    for (const rules of [ruleTable(interimOff), ruleTable()]) {
      const r = removedOf(link("x", s), 3, rules);
      const before = counts(makeItemLink(link("x", s), rules, undefined, { maxBeltLineCount: 3 }), 3);
      const ord = ORDER.filter((id) => id in before);
      for (const [rule, xs] of Object.entries(perUnit(r))) {
        const i = ord.indexOf(rule as RuleId);
        expect(xs.reduce((a, b) => a + b, 0)).toBe(before[ord[i - 1]] - before[rule]);
      }
    }
    expect(perUnit(removedOf(link("x", s), 3, ruleTable(interimOff))).lastChild).toEqual([15552, 21312, 11264, 0, 0]);
  });
  it("The-Extracting.md §1.1 의 표 — 원본 보기 · The Interim Rule 끔: Unit 마다 · 혼자 · 함께", () => {
    const r = removedOf(link("x", spec(2, 16, 3, 12)), 3, ruleTable(interimOff));
    expect(perUnit(r)).toEqual({
      lastChild: [15552, 21312, 11264, 0, 0], lastParent: [0, 0, 0, 5790, 5790], parentAll: [0, 0, 0, 1158, 0],
      childCap: [1848, 1806, 1764, 3852, 0], lineCap: [0, 192, 384, 4536, 0],
    });
    expect(alone(r)).toEqual({ linesCap: 0, childSum: 0, lastChild: 48128, lastParent: 26620, parentAll: 2662, childCap: 0, lineCap: 0 });
    expect(joint(r)).toEqual({ linesCap: 0, childSum: 0, lastChild: 0, lastParent: 0, parentAll: 0, childCap: 9270, lineCap: 5112 });
  });
});
