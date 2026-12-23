/**
 * 경우의 수 식(formula.ts) — 지금은 이어진 번호 · 한 끝에서 겹치지 않는다 · 두 끝 사이에서 교차하지 않는다 · 번호만 다른 것은 하나로(2026-12-09 · 뜻마다 나눈 것은 2026-12-10)가 있다고 놓는다(2026-12-07 — The Interim Rule 셋을 `Apply Order` 앞으로 옮겨 The Small Share Rule 1 의 정의를 걷었다).
 * The Interim Rule 은 늘 켠다(2026-12-07). 대조: 식의 값은 셈(시험 전용 잣대 ../ruler/machine.ts 의 `widen` 에서 그 The Rule 들만 켠 수)과 같아야 한다.
 * 보기는 계획서의 둘 — 교육 보기(The child 2 · The parent 2 · The Belt Line 둘)와 원본 보기(The child 3 · The parent 2 · The Belt Line 셋).
 */
import { describe, expect, it } from "vitest";
import type { LinkSpec } from "../types";
import { calcTables, chainRows, crossAll, crossItems, crossPairs, crossRows, formulaSteps, formulaText, formulaValue, makeCase, overlapItems, overlapRows, pairFormCount, pairFormItems, PAIR_FORMS, pairItems, pairRows, PAIR_KEPT, runSets, stretchItems, valueOf, type ChainItem, type Expr, type FormulaStep, type MadeLine } from "./formula";
import { widen, type MachineRules } from "../ruler/machine";
import { visitSequences } from "./visit";

const spec = (N: number, M: number): LinkSpec => ({ parentCount: N, parentRate: 10, childCount: M, childRate: 12, lineCap: 15 });
const OFF: MachineRules = { contiguous: false, lastChild: false, lastParent: false, sameOrder: false, parentAll: false, childCap: false, lineCap: false, shares: false };

describe("처음 식", () => {
  it("교육 보기 — (4^2) × (4^2) = 256 · 지수는 The Belt Line 수 L · s 는 n + 2 × (2^n − 1 − n)", () => {
    const [start] = formulaSteps(spec(2, 2), 2);
    expect(formulaText(start.formula)).toBe("(4^2) × (4^2)");
    expect(formulaValue(start.formula)).toBe(256n);
    expect(start.formula.numbers.get("s.c")!.def).not.toBeNull();
  });
  it("원본 보기 — (11^3) × (4^3) = 85,184 · 지수는 The Belt Line 수 L", () => {
    const [start] = formulaSteps(spec(2, 3), 3);
    expect(formulaText(start.formula)).toBe("(11^3) × (4^3)");
    // 지수는 맨 수가 아니라 장부의 The Belt Line 수다 — 화면에서 줄 수에서 왔다는 것이 보인다(2026-12-17)
    expect(start.formula.kind === "ends" && start.formula.child.kind === "pow" && start.formula.child.exp).toEqual({ kind: "num", id: "L" });
    expect(formulaValue(start.formula)).toBe(85184n);
  });
});

describe("이어진 번호 — 끝마다 인수에서 지운 모음 수 × 차례 수를 뺀다(s − g × 2 · 남는 수는 n²)", () => {
  it("원본 보기 — ((11 − 1 × 2)^3) × ((4 − 0 × 2)^3) · 지운 것이 0 이어도 뺄셈이 남는다", () => {
    const [, ct] = formulaSteps(spec(2, 3), 3);
    expect(ct.rule).toBe("contiguous");
    expect(formulaText(ct.formula)).toBe("((11 − 1 × 2)^3) × ((4 − 0 × 2)^3)");
    expect(formulaValue(ct.formula)).toBe(9n ** 3n * 4n ** 3n);
  });
  it("식의 값은 셈(이어진 번호만 켬)과 같다", () => {
    for (const [N, M, L] of [[2, 3, 2], [3, 3, 2], [3, 4, 2], [1, 5, 3]]) {
      const [, ct] = formulaSteps(spec(N, M), L);
      expect(formulaValue(ct.formula), `N ${N} · M ${M} · L ${L}`).toBe(BigInt(widen(spec(N, M), L, { ...OFF, contiguous: true }, 1e7).total));
    }
  });
});

/** 이어진 번호의 값 표 — 들르는 머신 수로 묶은 모음 */
const setsOf = (s: FormulaStep) => {
  if (s.values?.kind !== "sets") throw new Error("이어진 번호의 값 표가 아니다");
  return s.values;
};

describe("이어진 번호가 읽는 값과 지운 값 — 끝마다 들르는 머신 수로 묶은 표(2026-12-09 — 늘어놓지 않고 조건제시법으로)", () => {
  it("The child 3 대 — 남기는 모음의 조건제시법 {t, t+1} 은 {1, 2} · {2, 3} · 지우는 모음 하나 · 표의 수가 식 속 수와 같다", () => {
    const [, ct] = formulaSteps(spec(2, 3), 2);
    const c = setsOf(ct).ends.find((e) => e.key === "c")!;
    expect(c.rows.map((r) => [r.size, r.keptCount, r.goneCount, r.orders])).toEqual([[1, 3, 0, 1], [2, 2, 1, 2], [3, 1, 0, 2]]);
    expect(runSets(3, 2)).toEqual([[1, 2], [2, 3]]);
    expect(c.rows[1].allCount - c.rows[1].keptCount).toBe(c.rows[1].goneCount);
    expect(ct.formula.numbers.get(c.goneId)!.value).toBe(1n);
  });
  it("조건제시법과 전부 − 남김의 닫힌 식이 늘어놓아 센 수와 같고, 합이 식 속 수(지운 모음 · 남는 Visit Sequence)와 같다 · 머신 1 ~ 12 대", () => {
    for (let n = 1; n <= 12; n++) {
      const [, ct] = formulaSteps(spec(n, n), 1);
      // 잣대 — 모음을 모두 늘어놓아 묶음마다 센다(시험만 늘어놓는다)
      const sets: number[][] = [];
      for (let mask = 1; mask < 1 << n; mask++) sets.push(Array.from({ length: n }, (_, m) => m + 1).filter((m) => mask & (1 << (m - 1))));
      for (const e of setsOf(ct).ends) {
        for (const r of e.rows) {
          const k = r.size, mine = sets.filter((x) => x.length === k), gone = mine.filter((x) => !isContiguous(x));
          const at = `n ${n} · k ${k}`;
          expect(runSets(n, k), at).toEqual(mine.filter(isContiguous));
          expect([r.allCount, r.keptCount, r.goneCount], at).toEqual([mine.length, mine.length - gone.length, gone.length]);
        }
        const g = ct.formula.numbers.get(e.goneId)!.value;
        expect(BigInt(e.rows.reduce((a, r) => a + r.goneCount, 0)), `n ${n}`).toBe(g);
        expect(BigInt(e.rows.reduce((a, r) => a + r.keptCount * r.orders, 0)), `n ${n}`).toBe(BigInt(n * n));
      }
    }
  });
});

/** 잣대 — 규칙을 식 코드와 따로 판정한다 */
const isContiguous = (seq: number[]) => Math.max(...seq) - Math.min(...seq) + 1 === seq.length;
const isVisit = (n: number, seq: number[]) => visitSequences(n).some((v) => v.seq.join() === seq.join());
/** 한 끝에서 이웃한 두 줄 — 앞 줄의 가장 아래 머신 ≤ 뒤 줄의 가장 위 머신(줄 번호 차례로 사슬인가 — 잣대 ruler/machine.ts 의 판정을 그 끝에만 구간으로 쓴 것) */
const chained = (lines: number[][]) => lines.every((l, b) => b === 0 || Math.max(...lines[b - 1]) <= Math.min(...l));
const perms = (L: number): number[][] => (L <= 1 ? [Array.from({ length: L }, (_, i) => i)] : perms(L - 1).flatMap((p) => Array.from({ length: L }, (_, i) => [...p.slice(0, i), L - 1, ...p.slice(i)])));
/** 차례 o 로 늘어놓으면 사슬인가 */
const chainIn = (lines: number[][], o: number[]) => o.every((b, i) => i === 0 || Math.max(...lines[o[i - 1]]) <= Math.min(...lines[b]));
/** 한 끝에서 겹치지 않는가 — 그 끝에서 사슬이 되는 차례가 있다 */
const apart = (lines: number[][]) => perms(lines.length).some((o) => chainIn(lines, o));
/** 교차하지 않는가 — 두 끝에서 함께 사슬이 되는 차례가 있다 */
const uncrossed = (made: MadeLine[]) => perms(made.length).some((o) => chainIn(made.map((l) => l.child), o) && chainIn(made.map((l) => l.parent), o));
/** 이어진 Visit Sequence 를 줄마다 늘어놓은 L 짝 전부(시험만 늘어놓는다) */
const tuples = (n: number, L: number): number[][][] => {
  const V = visitSequences(n).filter((v) => v.contiguous).map((v) => v.seq), out: number[][][] = [];
  const go = (acc: number[][]) => { if (acc.length === L) { out.push(acc); return; } for (const q of V) go([...acc, q]); };
  go([]);
  return out;
};
/** 번호를 뗀 배치 — 줄마다 두 끝의 Visit Sequence 를 모아 줄 번호와 상관없이 */
const layoutKey = (made: MadeLine[]) => made.map((l) => `${l.child}|${l.parent}`).sort().join(";");

describe("만드는 법(임시용어) — 번호마다 서로 다른 경우를 만들고, 만든 것은 확인하지 않아도 규칙을 지킨다", () => {
  it("작은 판 — 번호를 다 만들면 서로 다르고 수가 식의 값과 같다 · The child 2 ~ 4 대 × The parent 3 대 × The Belt Line 1 ~ 3", () => {
    for (let n = 2; n <= 4; n++) for (let L = 1; L <= 3; L++) {
      const steps = formulaSteps(spec(3, n), L);
      steps.forEach((step, si) => {
        const label = `n ${n} · L ${L} · 걸음 ${si}`, f = step.formula;
        if (f.kind === "joint") {
          // 두 끝을 함께 센 걸음(교차하지 않는다) — 번호를 그대로 두 끝의 만드는 법에
          const all = valueOf(f.joint, f.numbers);
          if (all > 20000n) return;
          const keys = new Set<string>();
          for (let i = 0n; i < all; i++) {
            const made = makeCase(step, i);
            expect(made.length, label).toBe(L);
            for (const l of made) expect(isContiguous(l.child) && isContiguous(l.parent) && isVisit(n, l.child) && isVisit(3, l.parent), label).toBe(true);
            expect(uncrossed(made), `${label} · 교차하지 않는다`).toBe(true);
            keys.add(JSON.stringify(made));
          }
          expect(BigInt(keys.size), `${label} · 서로 다름`).toBe(all);
          return;
        }
        const cv = valueOf(f.child, f.numbers), pv = valueOf(f.parent, f.numbers);
        for (const [who, v, pick, m] of [["만드는 쪽", cv, step.making.child!, n], ["쓰는 쪽", pv, step.making.parent!, 3]] as const) {
          if (v > 20000n) continue;
          const keys = new Set<string>();
          for (let i = 0n; i < v; i++) {
            const lines = pick(i);
            expect(lines.length, label).toBe(L);
            for (const seq of lines) {
              expect(isVisit(m, seq), label).toBe(true);
              if (si >= 1) expect(isContiguous(seq), `${label} · ${who} 이어진 번호`).toBe(true);
            }
            if (si >= 2) expect(apart(lines), `${label} · ${who} 겹치지 않는다`).toBe(true);
            if (si >= 4) expect(chained(lines), `${label} · ${who} 번호가 차례대로`).toBe(true);
            keys.add(JSON.stringify(lines));
          }
          expect(BigInt(keys.size), `${label} · ${who} 서로 다름`).toBe(v);
        }
      });
    }
  });
  it("큰 판도 만든다 — The child 12 대 · The parent 12 대 · The Belt Line 다섯, 번호 0 · 가운데 · 마지막", () => {
    const [, ct, no, nx, ln] = formulaSteps(spec(12, 12), 5);
    expect(formulaValue(ct.formula)).toBe(144n ** 10n);
    expect(formulaValue(no.formula)).toBe(298698412n ** 2n);
    expect(formulaValue(nx.formula)).toBe(898850236307024n);
    expect(formulaValue(ln.formula)).toBe(2743104n ** 2n);
    for (const step of [ct, no, nx, ln]) {
      const all = formulaValue(step.formula);
      for (const i of [0n, all / 2n, all / 3n, all - 1n]) {
        const made = makeCase(step, i), at = `${step.rule} · 번호 ${i}`;
        expect(made.length).toBe(5);
        for (const l of made) { expect(isContiguous(l.child), at).toBe(true); expect(isContiguous(l.parent), at).toBe(true); }
        if (step === no) { expect(apart(made.map((l) => l.child)), at).toBe(true); expect(apart(made.map((l) => l.parent)), at).toBe(true); }
        if (step === nx) expect(uncrossed(made), at).toBe(true);
        if (step === ln) { expect(chained(made.map((l) => l.child)), at).toBe(true); expect(chained(made.map((l) => l.parent)), at).toBe(true); }
      }
    }
  });
});

describe("계산 표 — 표 나의 수는 표 가 · 다 · 라 · 마에서 셈하고, 식과 같다", () => {
  it("원본 보기(The child 3 · The parent 2 · 줄 3) — 갈래의 모음 수와 걸음마다의 수", () => {
    const t = calcTables(spec(2, 3), 3, formulaSteps(spec(2, 3), 3));
    expect(t.L).toBe(3);
    const counts = (k: "c" | "p") => t.classes.filter((c) => c.end === k).map((c) => [c.kind, Number(c.count), Number(c.orders), c.removedBy]);
    expect(counts("c")).toEqual([["one", 3, 1, null], ["run", 3, 2, null], ["gap", 1, 2, "contiguous"]]);
    expect(counts("p")).toEqual([["one", 2, 1, null], ["run", 1, 2, null], ["gap", 0, 2, "contiguous"]]);
    const vals = t.steps.map((s) => [s.rule, ...(s.ends ? s.ends.map((x) => Number(x.value)) : [Number(s.joint)])]);
    expect(vals).toEqual([[null, 11, 4], ["contiguous", 9, 4], ["noOverlap", 231, 32], ["noCross", 2706], ["lineNumber", 52, 10]]);
    // 겹치지 않는다 — 끝마다 표 다의 (j, f) 행을 더한다(제곱하지 않는다)
    const no = t.steps[2].ends!;
    expect(no.map((x) => [x.key, x.perLine, x.rows?.table])).toEqual([["c", false, "다"], ["p", false, "다"]]);
    expect(t.overlap.filter((r) => r.end === "p").map((r) => [r.j, r.f, Number(r.count)])).toEqual([[0, 2, 8], [1, 2, 24]]);
    // 교차하지 않는다 — 두 끝을 함께 센 수 하나 · 표 라의 번호 붙인 수와 번호를 뗀 수
    expect([t.steps[3].ends, Number(t.cross.reduce((a, r) => a + r.count, 0n)), Number(t.cross.reduce((a, r) => a + r.layouts, 0n))]).toEqual([null, 2706, 520]);
    // 번호만 다른 것은 하나로 — 끝마다 표 마의 j 행(사슬)
    expect(t.chains.filter((r) => r.end === "p").map((r) => Number(r.count))).toEqual([4, 6, 0, 0]);
    expect(t.chains.filter((r) => r.end === "c").map((r) => Number(r.count))).toEqual([10, 30, 12, 0]);
    // 이어진 번호는 앞 걸음의 수에서 지운 갈래(번호 사이가 빔)의 몫을 뺀다 — 지운 모음이 0 이어도 뺄셈이 남는다
    const p = t.steps[1].ends!.find((x) => x.key === "p")!;
    expect([Number(p.base), p.terms.map((x) => [x.kind, Number(x.count)])]).toEqual([4, [["gap", 0]]]);
  });
  it("머신 1 ~ 12 대 — 원점은 s, 이어진 번호 뒤는 n² (식과 다르면 calcTables 가 던진다)", () => {
    for (let n = 1; n <= 12; n++) {
      const t = calcTables(spec(n, n), 2, formulaSteps(spec(n, n), 2));
      const [origin, ct] = t.steps.map((s) => Number(s.ends?.[0].value ?? 0));
      expect(origin, `n ${n}`).toBe(visitSequences(n).length);
      expect(ct, `n ${n}`).toBe(n * n);
    }
  });
});

describe("한 끝에서 겹치지 않는다 — 끝마다 j 의 항에서 자리를 Σ_f j! × C(f − 1, j) × C(n − f + j − 1, j − 1) × f^(L − j) 로 바꾼다(2026-12-10)", () => {
  it("원본 보기 — 46,656 → 231 × 32 = 7,392 · 다시 쓴 꼴은 받은 식과 값이 같고, j = 0 의 항은 바뀌지 않는다", () => {
    const [, ct, no] = formulaSteps(spec(2, 3), 3);
    expect(no.rule).toBe("noOverlap");
    expect(formulaValue(ct.formula)).toBe(46656n);
    expect(formulaValue(no.formula)).toBe(7392n);
    if (no.formula.kind !== "ends" || no.regrouped?.kind !== "ends") throw new Error("두 끝의 인수의 곱이 아니다");
    expect(formulaValue(no.regrouped)).toBe(46656n);
    expect(formulaText(no.formula).startsWith("(C(3, 0) × 2^0 × 3^0 × 3^3 + C(3, 1) × 2^1 × (1! × C(1, 1) × C(1, 0) × 2^2 + 1! × C(2, 1) × C(0, 0) × 3^2)")).toBe(true);
    const ov = no.values?.kind === "overlap" ? no.values : null;
    expect(ov?.ends.map((e) => e.js.map((x) => Number(x.count)))).toEqual([[27, 132, 72, 0], [8, 24, 0, 0]]);
  });
  it("식의 값은 끝마다 늘어놓아 센 겹치지 않는 줄 조합 수와 같다 · 머신 1 ~ 4 × The Belt Line 1 ~ 4, 머신 5 × The Belt Line 1 ~ 3", () => {
    for (let n = 1; n <= 5; n++) for (let L = 1; L <= (n === 5 ? 3 : 4); L++) {
      const [, , no] = formulaSteps(spec(n, n), L);
      if (no.formula.kind !== "ends") throw new Error("두 끝의 인수의 곱이 아니다");
      const want = BigInt(tuples(n, L).filter(apart).length);
      expect(valueOf(no.formula.child, no.formula.numbers), `n ${n} · L ${L}`).toBe(want);
    }
  });
  it("(j, f) 행을 펼친 줄 조합 — 서로 다르고 겹치지 않으며, 머신 둘 이상을 들르는 줄 · 자유 머신이 행과 맞고, 수가 행과 같다 · 머신 1 ~ 5 · 줄 1 ~ 3", () => {
    for (let n = 1; n <= 5; n++) for (let L = 1; L <= 3; L++) for (const r of overlapRows(n, L)) {
      const at = `n ${n} · L ${L} · j ${r.j} · f ${r.f}`, items = overlapItems(n, L, r, 1e6);
      expect(BigInt(items.length), at).toBe(r.count / r.orders);
      expect(new Set(items.map((it) => JSON.stringify(it.seqs))).size, `${at} · 서로 다름`).toBe(items.length);
      for (const it of items) {
        expect(apart(it.seqs), at).toBe(true);
        expect(it.free.length, at).toBe(r.f);
        it.seqs.forEach((q, b) => {
          expect(q.length > 1, `${at} · 줄 ${b + 1}`).toBe(it.lines.includes(b + 1));
          expect(q.every((m, k) => k === 0 || m === q[k - 1] + 1), `${at} · 커지는 쪽`).toBe(true);
        });
        const inner = new Set(it.seqs.flatMap((q) => q.slice(1, -1)));
        expect(Array.from({ length: n }, (_, m) => m + 1).filter((m) => !inner.has(m)), `${at} · 자유 머신`).toEqual(it.free);
      }
    }
  });
});

/** 잣대 — 두 줄의 관계를 규칙의 문장대로 가른다: 함께 들르는 머신은 많아야 하나이고, 그 머신은 두 줄 모두의 가장 위나 가장 아래다 */
const relationOf = (a: number[], b: number[]): "apart" | "touch" | "share" | "inside" => {
  const both = a.filter((m) => b.includes(m));
  if (both.length === 0) return "apart";
  if (both.length > 1) return "share";
  const end = (q: number[]) => both[0] === Math.min(...q) || both[0] === Math.max(...q);
  return end(a) && end(b) ? "touch" : "inside";
};
/** C(a, b) — 시험의 셈 */
const binomT = (a: number, b: number): bigint => { let r = 1n; if (b < 0 || b > a) return 0n; for (let i = 1; i <= b; i++) r = (r * BigInt(a - b + i)) / BigInt(i); return r; };
const pairKept = (lines: number[][]) => lines.every((a, i) => lines.every((b, k) => k <= i || PAIR_KEPT[relationOf(a, b)]));

describe("한 끝에서 겹치지 않는다가 읽는 값 — 두 줄 사이의 관계 넷 · 꼴 열넷(2026-12-10 · 조건제시법)", () => {
  it("꼴마다 펼친 짝은 서로 다르고 관계가 꼴과 같으며 수가 꼴의 수(× C(n, k))와 같고, 꼴 열넷이 두 줄의 짝을 빠짐없이 한 번씩 덮는다 · 머신 1 ~ 7", () => {
    for (let n = 1; n <= 7; n++) {
      const all = new Set<string>();
      for (let a0 = 1; a0 <= n; a0++) for (let a1 = a0; a1 <= n; a1++) for (let b0 = 1; b0 <= n; b0++) for (let b1 = b0; b1 <= n; b1++) all.add(`${a0}-${a1}|${b0}-${b1}`);
      expect(BigInt(all.size), `n ${n}`).toBe(binomT(n + 1, 2) ** 2n);
      const seen = new Set<string>();
      for (const r of pairRows(n)) {
        const items = pairItems(n, r.shape, 1e6), at = `n ${n} · ${r.shape.rel} · k ${r.shape.k} · ${r.shape.a} · ${r.shape.b}`;
        expect(BigInt(items.length), at).toBe(r.count);
        for (const [qa, qb] of items) {
          const key = `${qa[0]}-${qa[qa.length - 1]}|${qb[0]}-${qb[qb.length - 1]}`;
          expect(seen.has(key), `${at} · 한 번만`).toBe(false);
          seen.add(key);
          expect(relationOf(qa, qb), at).toBe(r.shape.rel);
          expect([qa, qb].filter((q) => q.length > 1).length, at).toBe(r.multi);
        }
      }
      expect(seen, `n ${n} · 빠짐없이`).toEqual(all);
    }
  });
  it("관계마다의 짝 수는 닫힌 식과 같다 — 떨어짐 2·C(n + 2, 4) · 경계 하나 n + 4·C(n, 2) + 2·C(n, 3) · 둘 이상 C(n, 2) + 4·C(n, 3) + 4·C(n, 4) · 안쪽 2·C(n, 3) · 머신 3 이면 10 · 17 · 7 · 2", () => {
    const B = binomT;
    for (let n = 1; n <= 9; n++) {
      const by = (rel: string) => pairRows(n).filter((r) => r.shape.rel === rel).reduce((s, r) => s + r.count, 0n);
      expect([by("apart"), by("touch"), by("share"), by("inside")], `n ${n}`).toEqual([
        2n * B(n + 2, 4), BigInt(n) + 4n * B(n, 2) + 2n * B(n, 3), B(n, 2) + 4n * B(n, 3) + 4n * B(n, 4), 2n * B(n, 3),
      ]);
    }
    expect(pairRows(3).map((r) => Number(r.count))).toEqual([6, 2, 2, 0, 3, 6, 6, 2, 3, 2, 2, 0, 0, 2]);
  });
  it("관계마다의 조건제시법(2026-12-16) — 글자 값마다 펼친 놓임은 서로 다르고 관계가 그 조건제시법의 관계와 같으며 수가 원소 수의 식과 같고, 다섯이 두 구간의 놓임(줄 번호를 보지 않음)을 빠짐없이 한 번씩 덮는다 · 놓임을 줄 a · 줄 b 로 나누면 꼴 열넷의 짝 수와 같다 · 머신 1 ~ 8", () => {
    for (let n = 1; n <= 8; n++) {
      const spans: [number, number][] = [];
      for (let a0 = 1; a0 <= n; a0++) for (let a1 = a0; a1 <= n; a1++) spans.push([a0, a1]);
      const all = new Set<string>();
      for (let i = 0; i < spans.length; i++) for (let k = i; k < spans.length; k++) all.add([spans[i], spans[k]].map((q) => q.join("-")).sort().join("|"));
      const seen = new Set<string>(), byRel = new Map<string, bigint>();
      for (const f of PAIR_FORMS) for (let v = f.lo; v <= f.hi(n); v++) {
        const items = pairFormItems(f.id, n, v, 1e6), at = `n ${n} · ${f.id} · ${f.letter} = ${v}`;
        expect(BigInt(items.length), at).toBe(pairFormCount(f.id, n, v));
        byRel.set(f.rel, (byRel.get(f.rel) ?? 0n) + BigInt(items.length));
        for (const [a, b] of items) {
          const key = [a, b].map((q) => q.join("-")).sort().join("|");
          expect(seen.has(key), `${at} · 한 번만 · ${key}`).toBe(false);
          seen.add(key);
          const span = ([x, z]: [number, number]) => Array.from({ length: z - x + 1 }, (_, i) => x + i);
          expect(relationOf(span(a), span(b)), at).toBe(f.rel);
        }
      }
      expect(seen, `n ${n} · 빠짐없이`).toEqual(all);
      // 줄 a · 줄 b 로 나누면 — 같은 구간 둘은 한 짝, 다른 구간 둘은 두 짝
      for (const rel of ["apart", "touch", "share", "inside"] as const) {
        const same = rel === "touch" ? BigInt(n) : rel === "share" ? binomT(n, 2) : 0n;
        const shapes = pairRows(n).filter((r) => r.shape.rel === rel).reduce((x, r) => x + r.count, 0n);
        expect(2n * (byRel.get(rel) ?? 0n) - same, `n ${n} · ${rel}`).toBe(shapes);
      }
    }
  });
  it("줄 L 개의 조합은 모든 짝이 남기는 관계일 때만 남는다 — 그 수가 식의 값 · 사슬이 되는 차례가 있는 수와 같다 · 줄이 둘이면 남기는 꼴마다 짝 수 × 2^(머신 둘 이상을 들르는 줄 수) 의 합과도 같다 · 머신 1 ~ 5 · 줄 1 ~ 3", () => {
    for (let n = 1; n <= 5; n++) for (let L = 1; L <= 3; L++) {
      const [, , no] = formulaSteps(spec(n, n), L), at = `n ${n} · L ${L}`;
      if (no.formula.kind !== "ends" || no.values?.kind !== "overlap") throw new Error("두 끝의 인수의 곱이 아니다");
      const ts = tuples(n, L), kept = ts.filter(pairKept);
      expect(BigInt(kept.length), at).toBe(valueOf(no.formula.child, no.formula.numbers));
      expect(kept.length, at).toBe(ts.filter(apart).length);
      if (L === 2) {
        const end = no.values.ends[0];
        expect(end.pairs.filter((r) => PAIR_KEPT[r.shape.rel]).reduce((s, r) => s + r.count * 2n ** BigInt(r.multi), 0n), at).toBe(end.js.reduce((s, x) => s + x.count, 0n));
      }
    }
  });
});

describe("두 끝 사이에서 교차하지 않는다 — 두 끝을 함께 센 식 하나(2026-12-10 · 뺄셈 없는 꼴)", () => {
  it("식의 값은 늘어놓아 센 *끝마다 겹치지 않고 두 끝에서 함께 늘어놓을 차례가 있는* 번호 붙인 경우와 같다 — 원본 보기 2,706", () => {
    for (const [N, M, L] of [[2, 3, 3], [3, 3, 2], [2, 2, 3], [3, 2, 3], [2, 2, 2], [1, 4, 3], [3, 1, 2]]) {
      const cs = tuples(M, L).filter(apart), ps = tuples(N, L).filter(apart);
      let want = 0;
      for (const c of cs) {
        const oc = perms(L).filter((o) => chainIn(c, o));
        for (const p of ps) if (oc.some((o) => chainIn(p, o))) want++;
      }
      const [, , , nx] = formulaSteps(spec(N, M), L), at = `N ${N} · M ${M} · L ${L}`;
      expect(nx.formula.kind, at).toBe("joint");
      expect(formulaValue(nx.formula), at).toBe(BigInt(want));
      if (N === 2 && M === 3 && L === 3) expect(want, "원본 보기").toBe(2706);
    }
  });
  it("행을 차례로 다 만들면 — 번호 붙인 경우는 서로 다르고 교차하지 않으며, 번호를 뗀 배치는 배치마다 하나이고 번호가 두 끝의 차례대로다", () => {
    for (const [N, M, L] of [[2, 3, 3], [3, 3, 2], [2, 2, 3], [3, 2, 2]]) {
      const at = `N ${N} · M ${M} · L ${L}`, [, , , nx, ln] = formulaSteps(spec(N, M), L);
      const labelled = crossAll(M, N, L, "count"), layouts = crossAll(M, N, L, "layouts");
      expect(BigInt(labelled.length), at).toBe(formulaValue(nx.formula));
      expect(new Set(labelled.map((x) => JSON.stringify(x))).size, `${at} · 서로 다름`).toBe(labelled.length);
      for (const made of labelled) expect(uncrossed(made), at).toBe(true);
      expect(BigInt(layouts.length), at).toBe(formulaValue(ln.formula));
      expect(new Set(layouts.map(layoutKey)).size, `${at} · 배치마다 하나`).toBe(layouts.length);
      expect(new Set(layouts.map(layoutKey)), `${at} · 번호 붙인 경우의 배치와 같다`).toEqual(new Set(labelled.map(layoutKey)));
      for (const made of layouts) expect(chained(made.map((l) => l.child)) && chained(made.map((l) => l.parent)), `${at} · 번호가 차례대로`).toBe(true);
    }
  });
  it("행을 펼친 경우(crossItems)는 들르는 쪽이 커지는 쪽만이고 수가 행 ÷ 들르는 쪽과 같다 · 원본 보기", () => {
    for (const r of crossRows(3, 2, 3)) for (const labels of ["count", "layouts"] as const) {
      const items = crossItems(3, 2, 3, r, labels, 1e6);
      expect(BigInt(items.length)).toBe(r[labels] / r.dirs);
      for (const made of items) for (const l of made) for (const q of [l.child, l.parent]) expect(q.every((m, k) => k === 0 || m === q[k - 1] + 1)).toBe(true);
    }
  });
  it("두 줄의 관계(판정 나무 — 겹침 · 교차 없음 · 교차, 교차 없음의 펼침 셋 · 2026-12-14) — 끝마다 늘어놓는 차례의 가짓수로 갈라 센 짝 수가 crossPairs 와 같고, 0 가지는 한 끝에서 겹치지 않는다가 지운 짝, 교차 없음(펼침 셋)은 교차하지 않는 짝이다 · 머신 1 ~ 5 × 1 ~ 5", () => {
    const ivs = (n: number) => { const o: number[][] = []; for (let a = 1; a <= n; a++) for (let b = a; b <= n; b++) o.push(Array.from({ length: b - a + 1 }, (_, i) => a + i)); return o; };
    const orders = (a: number[], b: number[]) => [chainIn([a, b], [0, 1]), chainIn([a, b], [1, 0])];
    for (let nc = 1; nc <= 5; nc++) for (let np = 1; np <= 5; np++) {
      const got = { same: 0n, cross: 0n, oneEnd: 0n, cell: 0n, gone: 0n }, at = `n_c ${nc} · n_p ${np}`;
      let notStep4 = 0, notCross = 0;
      for (const ca of ivs(nc)) for (const cb of ivs(nc)) for (const pa of ivs(np)) for (const pb of ivs(np)) {
        const oc = orders(ca, cb), op = orders(pa, pb), kc = oc.filter(Boolean).length, kp = op.filter(Boolean).length;
        if ((kc === 0) !== !PAIR_KEPT[relationOf(ca, cb)] || (kp === 0) !== !PAIR_KEPT[relationOf(pa, pb)]) notStep4++;
        const leaf = kc === 0 || kp === 0 ? "gone" : kc === 1 && kp === 1 ? (oc[0] === op[0] ? "same" : "cross") : kc === 2 && kp === 2 ? "cell" : "oneEnd";
        got[leaf]++;
        if (leaf !== "gone" && uncrossed([{ child: ca, parent: pa }, { child: cb, parent: pb }]) !== (leaf !== "cross")) notCross++;
      }
      const { same, cross, oneEnd, cell, gone } = crossPairs(nc, np);
      expect(got, at).toEqual({ same, cross, oneEnd, cell, gone });
      expect([notStep4, notCross], at).toEqual([0, 0]);
    }
  });
});

describe("번호만 다른 것은 하나로 — 같은 묶음에서 번호를 붙이는 인수 둘만 바꾸고, 두 끝이 사슬의 곱으로 다시 나뉜다(2026-12-10)", () => {
  it("원본 보기 — 2,706 → 52 × 10 = 520 · 두 끝을 함께 쓴 꼴과 곱의 값이 같다", () => {
    const [, , , nx, ln] = formulaSteps(spec(2, 3), 3);
    expect(ln.rule).toBe("lineNumber");
    expect(formulaValue(nx.formula)).toBe(2706n);
    const childChain = "C(3, 0) × 2^0 × C(5, 3) + C(3, 1) × 2^1 × C(5, 4) + C(3, 2) × 2^2 × C(5, 5) + C(3, 3) × 2^3 × C(5, 6)";
    expect(formulaText(ln.formula)).toBe(`(${childChain}) × (C(3, 0) × 2^0 × C(4, 3) + C(3, 1) × 2^1 × C(4, 4) + C(3, 2) × 2^2 × C(4, 5) + C(3, 3) × 2^3 × C(4, 6))`);
    expect(formulaValue(ln.formula)).toBe(520n);
    expect(valueOf(ln.jointForm!, ln.formula.numbers)).toBe(520n);
    // 두 끝을 함께 쓴 꼴은 받은 식과 같은 묶음이다 — 같은 자리의 인수만 다르다
    if (nx.formula.kind !== "joint") throw new Error("두 끝을 함께 센 식이 아니다");
    const shape = (e: Expr): unknown => (e.kind === "num" ? "n" : e.kind === "add" ? ["add", shape(e.first), e.rest.map((x) => shape(x.e))] : e.kind === "mul" ? ["mul", e.factors.length] : e.kind);
    expect(shape(ln.jointForm!)).toEqual(shape(nx.formula.joint));
  });
  it("세 걸음을 다 건 값은 셈(이어진 번호 · 두 끝에서 같은 차례만 켬)과 같다 — The child 1 ~ 5 · The parent 1 ~ 4 · The Belt Line 1 ~ 3", () => {
    for (let M = 1; M <= 5; M++) for (let N = 1; N <= 4; N++) for (let L = 1; L <= 3; L++) {
      const steps = formulaSteps(spec(N, M), L), ln = steps[4], at = `N ${N} · M ${M} · L ${L}`;
      expect(formulaValue(ln.formula), at).toBe(BigInt(widen(spec(N, M), L, { ...OFF, contiguous: true, sameOrder: true }, 1e7).total));
      expect(valueOf(ln.jointForm!, ln.formula.numbers), at).toBe(formulaValue(ln.formula));
    }
  });
  it("사슬의 자리는 받은 자리보다 크지 않고, 받은 꼴의 행을 다 더하면 n²^L 이다 · 머신 1 ~ 12 · The Belt Line 1 ~ 5", () => {
    for (let n = 1; n <= 12; n++) for (let L = 1; L <= 5; L++) {
      const rows = chainRows(n, L);
      expect(rows.reduce((a, r) => a + r.lines * r.orders * r.freePlaces, 0n), `n ${n} · L ${L}`).toBe(BigInt(n * n) ** BigInt(L));
      for (const r of rows) expect(r.places <= r.freePlaces, `n ${n} · L ${L} · j ${r.j}`).toBe(true);
    }
  });
});

describe("값 표의 j 행을 펼친 사슬(stretchItems) — 서로 다르고 번호가 차례대로이며 수가 행과 같다", () => {
  it("머신 1 ~ 5 · 줄 1 ~ 4", () => {
    const check = (n: number, L: number, it: ChainItem, at: string) => {
      expect(it.seqs.length, at).toBe(L);
      it.seqs.forEach((q, b) => {
        expect(q.every((m, k) => m >= 1 && m <= n && (k === 0 || m === q[k - 1] + 1)), `${at} · 줄 ${b + 1} 은 커지는 구간`).toBe(true);
        expect(q.length > 1, `${at} · 줄 ${b + 1} 여러 머신`).toBe(it.lines.includes(b + 1));
      });
      expect(chained(it.seqs), `${at} · 번호가 차례대로`).toBe(true);
    };
    for (let n = 1; n <= 5; n++) for (let L = 1; L <= 4; L++) for (const r of chainRows(n, L)) {
      const at = `n ${n} · L ${L} · j ${r.j}`;
      const st = stretchItems(n, L, r.j, 1e6);
      expect(BigInt(st.length), at).toBe(r.lines * r.places);
      st.forEach((it) => check(n, L, it, at));
      expect(BigInt(new Set(st.map((it) => JSON.stringify(it.seqs))).size), `${at} · 서로 다름`).toBe(r.lines * r.places);
    }
  });
});
