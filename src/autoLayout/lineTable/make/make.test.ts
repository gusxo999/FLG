/**
 * The Split Belt Candidate 만들기 — Table 초안 6(https://claude.ai/artifact/CRwPrEVpArvDDT33hFXnMW)의 수와 같다.
 * 다만 2026-11-25 에 `Forced Zero Pick` 의 정의를 고쳐(The-State §6.3 단계 5) 품목 줄 c 의 세 The Rule 행과 The State 수가 초안 6 과 달라졌다 —
 * 고친 수는 경우마다 1 차식 부등식을 선형 계획법으로 직접 푼 수와 같다(줄 셋 23,961 개 · 줄 넷 100,440 개를 모두 견줬다).
 * 2026-11-26 부터 *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 …* 의 Field 를 두지 않아(The-State §6.2 곁 사실) The State 수도 초안 6 과 다르다 —
 * 남은 경우의 수(Result Table : The Remaining Count Table)는 그대로다.
 * 2026-11-27 부터 `makeItemLink` 는 머신 하나를 Unit 으로 본다(보는 Unit 넓히기 — machine.ts · 계획 tempPlanDocs/머신-차례-셈/ Step 2). 남은 경우의 수는 그대로이고
 * (The Small Share Rule 3 은 이제 늘 다 센다), The State 수는 뜻이 바뀌었고(가장 많은 Unit 의 가짓수), 꺼낸 하나는 품목 줄 c 에서 달라졌다.
 * `stateCtx` · `forward` · `backward` 를 부르는 시험은 옛 셈(state.ts — The Belt Line 하나가 Unit)을 잰다 — 새 셈이 견주는 잣대다.
 * 값 한 벌은 초안의 시험 레시피 넷 — 품목 줄 a: The parent 3 × 12/s · The child 3 × 12/s, b: 3 × 6/s · 2 × 9/s, c: 3 × 15/s · 5 × 9/s(U11). The Belt Line Cap 15/s.
 * 끝의 describe 둘은 docs/auto-layout/lineTable/The-State.md · The-Extracting.md 의 보기(The parent 2 × 16/s · The child 3 × 12/s)에서 문서가 적은 수를 잰다 —
 * 시험 이름의 맨 § 는 The-State.md 의 절이고, *The-Extracting §* 는 The-Extracting.md 의 절이다.
 */
import { describe, expect, it } from "vitest";
import type { LinkSpec } from "../types";
import { sharesHold } from "./amount";
import { allCandidates, makeItemLink, remainingRange } from "./build";
import { DEFAULT_COUNT_SETTING, ruleTable } from "./rules";
import { widen, type MachineRules } from "./machine";
import { backward, forward, stateCtx } from "./state";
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
    const r = makeItemLink(link("0.0", spec(3, 12, 3, 12)));
    expect(r.beltLineCount).toBe(3);
    expect(counts(r, 3)).toEqual(row([1771561, 1771561, 531441, 238383, 106929, 2401, 2401, 1372, 64, 48, 14]));
    expect(stateCounts(r, 3)).toEqual({ lastChild: 64, lastParent: 54, sameOrder: 10, adjacent: 10, parentAll: 10, childCap: 27, lineCap: 24, shares: 24 });
  });
  it("품목 줄 b — The Belt Line 둘", () => {
    const r = makeItemLink(link("0.1", spec(3, 6, 2, 9)));
    expect(r.beltLineCount).toBe(2);
    expect(counts(r, 2)).toEqual(row([1936, 1936, 1296, 1134, 826, 175, 175, 77, 31, 31, 19]));
    expect(stateCounts(r, 2)).toEqual({ lastChild: 16, lastParent: 15, sameOrder: 7, adjacent: 7, parentAll: 7, childCap: 9, lineCap: 9, shares: 11 });
  });
  it("품목 줄 c(U11) — The Belt Line 셋에는 The Small Share Rule 3 이 다 지우고, 넷에서 처음 남는다(행은 둘 다)", () => {
    const r = makeItemLink(link("0.2", spec(3, 15, 5, 9)));
    expect(r.beltLineCount).toBe(4);
    // 세 The Rule 행 — 고치기 전에는 80 · 1,209(해가 없는 76 · 711 개를 남겼다)
    expect(counts(r, 3)).toEqual(row([246491883, 246491883, 11390625, 3091689, 1386807, 23961, 23961, 13692, 727, 4, 0]));
    expect(counts(r, 4)).toEqual(row([154550410641, 154550410641, 2562890625, 282129561, 70048629, 100440, 100440, 65720, 3458, 498, 74]));
    expect(stateCounts(r, 4)).toEqual({ lastChild: 256, lastParent: 189, sameOrder: 13, adjacent: 13, parentAll: 13, childCap: 288, lineCap: 108, shares: 242 });
  });
  it("행 사이의 식 — The Small Share Rule 3 도 The State 로 세어 모든 행이 다 센 수다(옛 셈은 앞 행이 4,000 을 넘으면 하나를 찾고 멈췄다)", () => {
    const rules = ruleTable({ contiguous: false, sameOrder: false, adjacent: false });
    const s = spec(2, 12, 3, 10);
    const r = makeItemLink(link("x", s), rules, DEFAULT_COUNT_SETTING, { maxBeltLineCount: 3 });
    expect(r.beltLineCount).toBe(2);
    const at2 = counts(r, 2);
    expect([at2.lineCap, at2.shares]).toEqual([456, 272]);
    const i = r.remaining.findIndex((x) => x.beltLineCount === 2 && x.rule === "shares");
    expect(remainingRange(r.remaining, i)).toEqual({ full: true, lo: 272, hi: 272 });
    expect(rules.find((x) => x.id === "shares")!.countingMethod).toBe("The State 로 셈");
  });
});

describe("Result Table : The Chosen Split Belt Candidate Table · 두 범위 표 — 초안 6 과 같다", () => {
  it("품목 줄 a — Visit Sequence 번호가 작은 값부터 고른 하나 · The Belt Line 마다 12", () => {
    const r = makeItemLink(link("0.0", spec(3, 12, 3, 12)));
    expect(r.chosen.map((c) => [c.beltLine, c.module, c.visitSequence])).toEqual([[1, "0.0", 1], [1, "0", 1], [2, "0.0", 2], [2, "0", 2], [3, "0.0", 3], [3, "0", 3]]);
    expect(r.amount.map((b) => [b.line, b.lo, b.hi])).toEqual([[1, 12, 12], [2, 12, 12], [3, 12, 12]]);
    expect(r.cumulative.map((b) => [b.first, b.last, b.lo, b.hi])).toEqual([[1, 2, 24, 24], [1, 3, 36, 36], [2, 3, 24, 24]]);
  });
  it("품목 줄 c — 머신 Unit 차례로 꺼낸 하나 · The Amount 가 하나로 정해진다(2026-11-27 부터 — 옛 셈은 Belt Line 2 가 [1, 2] · [1, 2] 였다)", () => {
    const r = makeItemLink(link("0.2", spec(3, 15, 5, 9)));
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
  const rules = ruleTable({ contiguous: false, sameOrder: false, adjacent: false });
  const CS = visitSequences(3), PS = visitSequences(2);
  const off = { lastChild: false, lastParent: false, sameOrder: false, adjacent: false, amount: false };
  const sizes = (lv: ReturnType<typeof forward>) => lv.slice(1).map((m) => m.size);
  it("§2 — 식으로 나오는 가장 작은 수 3(올림(32 ÷ 15))에서 시작하고, 남는 경우가 있어 3 에서 멈춘다 · 앱의 기본(The Interim Rule 을 켠다)도 3", () => {
    const r = makeItemLink(link("x", s), rules);
    expect([...new Set(r.remaining.map((x) => x.beltLineCount))]).toEqual([3]);
    expect(r.beltLineCount).toBe(3);
    expect(counts(r, 3)).toEqual({ linesCap: 85184, childSum: 85184, lastChild: 37056, lastParent: 25476, parentAll: 24318, childCap: 15048, lineCap: 9936, shares: 4368 });
    expect(stateCounts(r, 3)).toEqual({ lastChild: 64, lastParent: 63, parentAll: 63, childCap: 347, lineCap: 294, shares: 692 });
    expect(r.candidate!.lines.map((l) => [l.child, l.parent])).toEqual([[[1], [1]], [[2], [2]], [[3], [1, 2]]]);
    const d = makeItemLink(link("x", s));
    expect([d.beltLineCount, counts(d, 3).shares]).toEqual([3, 18]);
  });
  it("§6.1 · §6.2 — The Rule 하나만 켜고 자리를 붙인 뒤의 The State 수", () => {
    const at = (r: Partial<typeof off>) => sizes(forward(stateCtx(s, CS, PS, { ...off, ...r }), 3));
    expect(at({ lastParent: true })).toEqual([3, 4, 4]);
    expect(at({ lastChild: true })).toEqual([6, 8, 8]);
    expect(at({ sameOrder: true })).toEqual([6, 6, 6]);
    expect(at({ adjacent: true })).toEqual([21, 217, 259]);
  });
  it("§6.3 — 세 The Rule 만 켜면 The State 21 · 150 · 176 가지 · 마지막 판정", () => {
    const ctx = stateCtx(s, CS, PS, { ...off, amount: true });
    const lv = forward(ctx, 3);
    expect(sizes(lv)).toEqual([21, 150, 176]);
    const tally = [0, 0, 0, 0], states = [0, 0, 0, 0];
    for (const { count, s: st } of lv[3].values()) { const j = ctx.judge(st); tally[j] += count; states[j]++; }
    expect(tally).toEqual([2662, 17226, 16632, 48664]);
    expect(states).toEqual([32, 132, 11, 1]);
  });
  it("The-Extracting §1 · §3.1 — The Small Share Rule 1 · 2 와 세 The Rule 을 함께 켜고 앞에서부터 · 뒤에서부터 센다", () => {
    const ctx = stateCtx(s, CS, PS, { ...off, lastChild: true, lastParent: true, amount: true });
    const lv = forward(ctx, 3);
    expect(sizes(lv)).toEqual([44, 431, 1156]);
    const down = backward(ctx, lv);
    expect([down[0].get(ctx.keyOf(ctx.root)), down[2].size, down[3].size]).toEqual([9936, 339, 24]);
  });
  it("The-Extracting §4 — The Small Share Rule 3 까지 지키는 것은 4,368 개 · 같은 The State 에 든 두 경우의 판정이 갈린다", () => {
    expect(allCandidates(link("x", s), 3, rules).length).toBe(4368);
    expect(sharesHold(s, [{ child: [3], parent: [1] }, { child: [2], parent: [2] }, { child: [1, 2], parent: [1, 2] }])).toBe(true);
    expect(sharesHold(s, [{ child: [3], parent: [1] }, { child: [1], parent: [2] }, { child: [1, 2], parent: [1, 2] }])).toBe(false);
  });
});

describe("The-State.md 의 보기 — 켜는 The Rule 을 바꿔 가며(2판에서 더한 수)", () => {
  const s = spec(2, 16, 3, 12);
  const CS = visitSequences(3), PS = visitSequences(2);
  const cc = CS.filter((v) => v.contiguous), pc = PS.filter((v) => v.contiguous);
  const off = { lastChild: false, lastParent: false, sameOrder: false, adjacent: false, amount: false };
  const all = { lastChild: true, lastParent: true, sameOrder: true, adjacent: true, amount: true };
  type Seq = number[];
  const opt = (cs: typeof CS, ps: typeof PS, c: Seq, p: Seq) => {
    const o = { c: cs.find((v) => v.seq.join() === c.join()), p: ps.find((v) => v.seq.join() === p.join()) };
    if (!o.c || !o.p) throw new Error(`[${c}] | [${p}]`);
    return o as { c: (typeof CS)[number]; p: (typeof PS)[number] };
  };
  const total = (lv: ReturnType<typeof forward>) => lv.slice(1).map((m) => [...m.values()].reduce((a, e) => a + e.count, 0));
  const sizes = (lv: ReturnType<typeof forward>) => lv.slice(1).map((m) => m.size);
  const machines = (mask: number) => [1, 2, 3, 4].filter((m) => mask & (1 << (m - 1)));

  it("§4.3 — 같은 The State 의 뜻은 켠 The Rule 에 매인다: { child: [1, 2], parent: [1] } 과 { child: [1, 3], parent: [1] } 에 뒤 1,936 가지를 붙여 판정이 갈린 수", () => {
    const at = (r: typeof off) => {
      const ctx = stateCtx(s, CS, PS, r);
      const A = ctx.step(ctx.root, opt(CS, PS, [1, 2], [1]))!, B = ctx.step(ctx.root, opt(CS, PS, [1, 3], [1]))!;
      const ok = (s0: typeof A, o2: (typeof ctx.options)[number], o3: (typeof ctx.options)[number]) => {
        const s2 = ctx.step(s0, o2); if (!s2) return false;
        const s3 = ctx.step(s2, o3); if (!s3) return false;
        return r.amount ? ctx.judge(s3) === 3 : true;
      };
      let diff = 0;
      for (const o2 of ctx.options) for (const o3 of ctx.options) if (ok(A, o2, o3) !== ok(B, o2, o3)) diff++;
      return [ctx.keyOf(A) === ctx.keyOf(B), diff];
    };
    expect(at({ ...off, lastChild: true })).toEqual([true, 0]);
    expect(at({ ...off, lastParent: true })).toEqual([true, 0]);
    expect(at({ ...off, sameOrder: true })).toEqual([false, 42]);
    expect(at({ ...off, adjacent: true })).toEqual([false, 360]);
    expect(at({ ...off, amount: true })).toEqual([false, 224]);
    expect(at(all)).toEqual([false, 10]);
  });

  it("§6.1 — Non-Last Visited Machines 를 두 끝에 함께 두면 The State 18 · 32 · 32 가지 · 채운 것 44 · 1,246 · 25,476 개", () => {
    const lv = forward(stateCtx(s, CS, PS, { ...off, lastChild: true, lastParent: true }), 3);
    expect(sizes(lv)).toEqual([18, 32, 32]);
    expect(total(lv)).toEqual([44, 1246, 25476]);
  });

  it("§6.2 곁 사실 — 두 끝에서 같은 차례를 켜면 한 머신을 나눠 갖는 … 은 더 지우지 않아 Field 를 두지 않는다(The State 도 같다) · 끄면 그대로 센다", () => {
    const one = forward(stateCtx(s, CS, PS, { ...off, sameOrder: true }), 3);
    const both = forward(stateCtx(s, CS, PS, { ...off, sameOrder: true, adjacent: true }), 3);
    expect([total(one), total(both)]).toEqual([[44, 210, 580], [44, 210, 580]]);
    // 2026-11-26 까지는 Field 셋을 두어 both 가 21 · 80 · 90 가지였다
    expect([sizes(one), sizes(both)]).toEqual([[6, 6, 6], [6, 6, 6]]);
    const alone = forward(stateCtx(s, CS, PS, { ...off, adjacent: true }), 3);
    expect([sizes(alone), total(alone)]).toEqual([[21, 217, 259], [44, 1116, 8954]]);
    const oneC = forward(stateCtx(s, cc, pc, { ...off, sameOrder: true }), 3);
    const bothC = forward(stateCtx(s, cc, pc, { ...off, sameOrder: true, adjacent: true }), 3);
    expect([total(oneC), total(bothC)]).toEqual([[36, 182, 520], [36, 182, 520]]);
  });

  it("The-Extracting §2 — The Rule 을 다 켜면(앱의 기본) 한 자리 36 가지 · The State 36 · 175 · 390 · The State 위에서 지우는 The Rule 을 다 지키는 것 40 개(The State 14) · The Small Share Rule 3 까지 18 개", () => {
    const ctx = stateCtx(s, cc, pc, all);
    expect(ctx.options.length).toBe(36);
    const lv = forward(ctx, 3);
    expect(sizes(lv)).toEqual([36, 175, 390]);
    expect(total(lv)).toEqual([36, 175, 490]);
    let n = 0, k = 0;
    for (const { count, s: st } of lv[3].values()) if (ctx.judge(st) === 3) { n += count; k++; }
    expect([n, k]).toEqual([40, 14]);
    expect(allCandidates(link("x", s), 3, ruleTable()).length).toBe(18);
  });

  it("The-Extracting §4.1 — The Rule 을 다 켜도 끝까지 지키는 The State 14 가지 가운데 12 가지에서 The Small Share Rule 3 의 판정이 갈린다", () => {
    const ctx = stateCtx(s, cc, pc, all);
    const lv = forward(ctx, 3), down = backward(ctx, lv);
    const verdicts = new Map<string, Set<boolean>>();
    const picked: (typeof ctx.options)[number][] = [];
    const walk = (k: number, st: typeof ctx.root) => {
      for (const o of ctx.options) {
        const t = ctx.step(st, o);
        if (!t || !down[k + 1].get(ctx.keyOf(t))) continue;
        picked[k] = o;
        if (k < 2) { walk(k + 1, t); continue; }
        const key = ctx.keyOf(t);
        if (!verdicts.has(key)) verdicts.set(key, new Set());
        verdicts.get(key)!.add(sharesHold(s, picked.map((p) => ({ child: p.c.seq, parent: p.p.seq }))));
      }
    };
    walk(0, ctx.root);
    expect([verdicts.size, [...verdicts.values()].filter((v) => v.size === 2).length]).toEqual([14, 12]);
    // 문서의 보기 — 켠 The Rule 의 Field 가 모두 같은데(같은 The State) 하나는 지키고 하나는 어긴다
    const keyAt = (ls: [Seq, Seq][]) => ctx.keyOf(ls.reduce((a, [c, p]) => ctx.step(a, opt(cc, pc, c, p))!, ctx.root));
    const pass: [Seq, Seq][] = [[[1], [1]], [[1, 2], [1, 2]], [[3], [2]]];
    const fail: [Seq, Seq][] = [[[1, 2], [1]], [[2], [1, 2]], [[3], [2]]];
    expect(keyAt(pass)).toBe(keyAt(fail));
    expect([pass, fail].map((ls) => sharesHold(s, ls.map(([c, p]) => ({ child: c, parent: p }))))).toEqual([true, false]);
  });

  it("The-Extracting §2 — 한 경우를 자리마다 Field 로 따라간다(두 끝에서 같은 차례 를 켜서 한 머신을 나눠 갖는 … 의 Field 셋은 비어 있다)", () => {
    const ctx = stateCtx(s, cc, pc, all);
    const lines: [Seq, Seq][] = [[[1], [1]], [[2, 3], [1, 2]], [[3], [2]]];
    const seen: unknown[] = [];
    let st = ctx.root;
    for (const [c, p] of lines) {
      st = ctx.step(st, opt(cc, pc, c, p))!;
      seen.push({
        nonLast: [machines(st.nlC), machines(st.nlP)], bottom: [st.cMax, st.pMax], previous: [machines(st.prevC), machines(st.prevP)],
        visited: [machines(st.seenC), machines(st.seenP)], neighbors: [machines(st.pairC), machines(st.pairP)], lineCount: [...st.m],
      });
    }
    // Parent-Child Pair Line Count 의 차례 — (The parent 1 · The parent 2 · The parent 1 · 2) × 고른 The child(없음 · 1 · 2 · 1 · 2 · 3 · 1 · 3 · 2 · 3, 받아야 할 양이 음수인 것은 없다)
    expect(seen).toEqual([
      { nonLast: [[], []], bottom: [1, 1], previous: [[], []], visited: [[], []], neighbors: [[], []], lineCount: [1, 0, 1, 1, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1] },
      { nonLast: [[2], [1]], bottom: [3, 2], previous: [[], []], visited: [[], []], neighbors: [[], []], lineCount: [2, 1, 1, 1, 1, 1, 1, 1, 2, 1, 2, 1, 2, 1, 1] },
      { nonLast: [[2], [1]], bottom: [3, 2], previous: [[], []], visited: [[], []], neighbors: [[], []], lineCount: [2, 1, 1, 1, 2, 1, 1, 1, 3, 2, 2, 1, 2, 1, 1] },
    ]);
    expect([[...st.f1].some(Boolean), [...st.f2].some(Boolean), ctx.judge(st)]).toEqual([false, false, 3]);
    // 3 자리에 { child: [2, 3], parent: [2] } 는 세 The Rule 이 저마다 막고, 다 켜면 3 자리에는 { child: [3], parent: [2] } 하나뿐이다
    let at2 = ctx.root;
    for (const [c, p] of lines.slice(0, 2)) at2 = ctx.step(at2, opt(cc, pc, c, p))!;
    expect(ctx.options.filter((o) => ctx.step(at2, o)).map((o) => [o.c.seq, o.p.seq])).toEqual([[[3], [2]]]);
    for (const r of [{ lastChild: true }, { sameOrder: true }, { adjacent: true }]) {
      const one = stateCtx(s, cc, pc, { ...off, ...r });
      let t = one.root;
      for (const [c, p] of lines.slice(0, 2)) t = one.step(t, opt(cc, pc, c, p))!;
      expect(one.step(t, opt(cc, pc, [2, 3], [2]))).toBeNull();
    }
  });

  it("§6.3 단계 5 — Forced Zero Pick · Forced Zero Load 의 따로 둔 보기(The parent 2 × 15/s · The child 2 × 15/s)", () => {
    const m = spec(2, 15, 2, 15), V = visitSequences(2);
    const ctx = stateCtx(m, V, V, { ...off, amount: true });
    // The Parent-Child Pair (The parent 1, The child 1) 은 차례의 둘째
    const run = (ls: [Seq, Seq][]) => {
      const st = ls.reduce((a, [c, p]) => ctx.step(a, opt(V, V, c, p))!, ctx.root);
      return [st.m[1], st.f1[1], st.f2[1], ctx.judge(st)];
    };
    expect(run([[[1], [1, 2]], [[2], [2]]])).toEqual([0, 1, 0, 1]);
    expect(run([[[1], [1]], [[1, 2], [2]]])).toEqual([0, 0, 1, 1]);
    expect(run([[[1], [1]], [[2], [2]]])).toEqual([0, 0, 0, 3]);
    // 2026-11-25 에 고친 정의가 잡는 것 — The Parent-Child Pair (The parent 2, The child 없음) 은 차례의 넷째. Belt Line 2 는 고르지 않은 The child 1 · 2 가
    // 싣지만, The parent 2 의 15 를 혼자 날라 꼭 맞으므로 The parent 1 에 주는 양이 0 이어야 한다 — 해가 없다(*The Belt Line 하나는 The Belt Line Cap 까지*)
    const st = [[[1, 2], [1]], [[2, 1], [1, 2]]].reduce((a, [c, p]) => ctx.step(a, opt(V, V, c, p))!, ctx.root);
    expect([st.m[3], st.f1[3], st.f2[3], ctx.judge(st)]).toEqual([1, 1, 0, 2]);
    expect(sharesHold(m, [{ child: [1, 2], parent: [1] }, { child: [2, 1], parent: [1, 2] }])).toBe(false);
  });
});

describe("보는 Unit 넓히기 — 머신 하나가 Unit(machine.ts · 2026-11-27)", () => {
  const s = spec(2, 16, 3, 12);
  const off: MachineRules = { contiguous: false, lastChild: false, lastParent: false, sameOrder: false, adjacent: false, parentAll: false, childCap: false, lineCap: false, shares: false };
  const total = (r: Partial<MachineRules>) => widen(s, 3, { ...off, ...r }, 1e9).total;
  const offOld = { lastChild: false, lastParent: false, sameOrder: false, adjacent: false, amount: false };
  const oldTotal = (r: Partial<typeof offOld>) => [...forward(stateCtx(s, visitSequences(3), visitSequences(2), { ...offOld, ...r }), 3)[3].values()].reduce((a, e) => a + e.count, 0);

  it("The Rule 하나씩 — 남은 경우의 수가 옛 셈(The Belt Line 하나가 Unit)과 같다", () => {
    expect(total({ lastChild: true })).toBe(oldTotal({ lastChild: true }));
    expect(total({ lastParent: true })).toBe(oldTotal({ lastParent: true }));
    expect(total({ sameOrder: true })).toBe(oldTotal({ sameOrder: true }));
    expect(total({ adjacent: true })).toBe(oldTotal({ adjacent: true }));
    expect([total({ adjacent: true }), total({ sameOrder: true, adjacent: true }), total({ contiguous: true, sameOrder: true })]).toEqual([8954, 580, 520]);
  });
  it("세 The Rule 을 하나씩 더하며 — 옛 셈의 마지막 판정(2,662 · 17,226 · 16,632 를 지운다)과 같다", () => {
    expect(total({ parentAll: true })).toBe(85184 - 2662);
    expect(total({ parentAll: true, childCap: true })).toBe(85184 - 2662 - 17226);
    expect(total({ parentAll: true, childCap: true, lineCap: true })).toBe(48664);
  });
  it("The Small Share Rule 3 을 그 머신을 볼 때 판정한다 — 옛 셈이 같은 The State 에 넣던 두 경우(The-Extracting §4.1)를 가른다", () => {
    const all = allCandidates(link("x", s), 3).map((c) => JSON.stringify(c.lines.map((l) => [l.child, l.parent])));
    expect(all).toContain(JSON.stringify([[[1], [1]], [[1, 2], [1, 2]], [[3], [2]]]));
    expect(all).not.toContain(JSON.stringify([[[1, 2], [1]], [[2], [1, 2]], [[3], [2]]]));
  });
  it("옛 셈이 메모리가 모자라 멈추던 6 × 6 판(앱의 기본) — 끝까지 지키는 것 274 개(경우를 하나씩 늘어놓아 센 수와 같다)", () => {
    const r = makeItemLink(link("x", spec(6, 6, 6, 6)));
    expect([r.beltLineCount, counts(r, 3).shares, stateCounts(r, 3).shares]).toEqual([3, 274, 126]);
  });
  it("State Count Limit 을 넘으면 멈추고 까닭을 낸다", () => {
    const r = makeItemLink(link("x", s), ruleTable(), { stateCountLimit: 5 });
    expect(r.chosen).toEqual([]);
    expect(r.stopped).toContain("State Count Limit(5)");
    expect(r.stopped).toContain("The child 1");
  });
});
