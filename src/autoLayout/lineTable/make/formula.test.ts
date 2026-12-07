/**
 * 경우의 수 식(formula.ts) — 지금은 이어진 번호와 The Small Share Rule 1 만 있다고 놓는다(2026-11-30). The Interim Rule 은 늘 켠다(2026-12-07).
 * 대조는 둘이다: 식의 값은 셈(시험 전용 잣대 ../ruler/machine.ts 의 `widen` 에서 그 The Rule 들만 켠 수)과 같아야 하고,
 * 지나가는 줄 수 k 마다의 항은 작은 판에서 줄 조합을 모두 늘어놓아 센 수와 같아야 한다 — 늘어놓기는 시험의 잣대로만 쓴다.
 * 보기는 계획서의 둘 — 교육 보기(The child 2 · The parent 2 · The Belt Line 둘)와 원본 보기(The child 3 · The parent 2 · The Belt Line 셋).
 */
import { describe, expect, it } from "vitest";
import type { LinkSpec } from "../types";
import { formulaSteps, formulaText, formulaValue, lastChildStep, makeCase, passingMask, valueOf, type FormulaStep } from "./formula";
import { widen, type MachineRules } from "../ruler/machine";
import { visitSequences } from "./visit";

const spec = (N: number, M: number): LinkSpec => ({ parentCount: N, parentRate: 10, childCount: M, childRate: 12, lineCap: 15 });
const OFF: MachineRules = { contiguous: false, lastChild: false, lastParent: false, sameOrder: false, adjacent: false, parentAll: false, childCap: false, lineCap: false, shares: false };
const num = (step: FormulaStep, id: string) => step.formula.numbers.get(id)!.value;
const last = (steps: FormulaStep[]) => steps[steps.length - 1];
const C = (n: number, k: number) => { let r = 1; for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1); return r; };

/** 잣대 — 만드는 쪽 줄 조합을 모두 늘어놓고, 지나가는 줄 수 k 마다 남는 조합을 센다 */
function enumerate(n: number, L: number) {
  const V = visitSequences(n).filter((v) => v.contiguous).map((v) => passingMask(v));
  const kept = new Array<number>(L + 1).fill(0);
  const pick: number[] = [];
  const walk = (b: number) => {
    if (b === L) {
      let U = 0, ok = true;
      for (const p of pick) { if (U & p) ok = false; U |= p; }
      if (ok) kept[pick.filter((p) => p).length]++;
      return;
    }
    for (const p of V) { pick.push(p); walk(b + 1); pick.pop(); }
  };
  walk(0);
  return kept;
}

describe("처음 식", () => {
  it("교육 보기 — (4 × 4) × (4 × 4) = 256 · s 는 n + 2 × (2^n − 1 − n)", () => {
    const [start] = formulaSteps(spec(2, 2), 2);
    expect(formulaText(start.formula)).toBe("(4 × 4) × (4 × 4)");
    expect(formulaValue(start.formula)).toBe(256n);
    expect(start.formula.numbers.get("s.c")!.def).not.toBeNull();
  });
  it("원본 보기 — (11 × 11 × 11) × (4 × 4 × 4) = 85,184", () => {
    const [start] = formulaSteps(spec(2, 3), 3);
    expect(formulaText(start.formula)).toBe("(11 × 11 × 11) × (4 × 4 × 4)");
    expect(formulaValue(start.formula)).toBe(85184n);
  });
});

describe("이어진 번호 — 끝마다 인수에서 번호를 건너뛰는 것의 수를 뺀다(s − x · 남는 수는 n²)", () => {
  it("원본 보기 — ((11 − 2) × …) × ((4 − 0) × …) · 지운 것이 0 이어도 뺄셈이 남는다", () => {
    const [, ct] = formulaSteps(spec(2, 3), 3);
    expect(ct.rule).toBe("contiguous");
    expect(formulaText(ct.formula)).toBe("((11 − 2) × (11 − 2) × (11 − 2)) × ((4 − 0) × (4 − 0) × (4 − 0))");
    expect(formulaValue(ct.formula)).toBe(9n ** 3n * 4n ** 3n);
  });
  it("식의 값은 셈(이어진 번호만 켬)과 같다", () => {
    for (const [N, M, L] of [[2, 3, 2], [3, 3, 2], [3, 4, 2], [1, 5, 3]]) {
      const [, ct] = formulaSteps(spec(N, M), L);
      expect(formulaValue(ct.formula), `N ${N} · M ${M} · L ${L}`).toBe(BigInt(widen(spec(N, M), L, { ...OFF, contiguous: true }, 1e7).total));
    }
  });
});

describe("The Small Share Rule 1 — s^L 을 지나가는 줄 수 k 로 펼쳐 항마다 P^k − Y_k(겹치는 조합 수를 뺀다 · 겹칠 상대가 없으면 − 0)", () => {
  it("교육 보기 — (2^2 + 2 × 2 × (2 − 0) + (2^2 − 2)) × … = 224 · 다시 묶은 꼴은 (2^2 + 2 × 2 × 2 + 2^2)", () => {
    const s1 = last(formulaSteps(spec(2, 2), 2));
    expect(formulaText(s1.formula)).toBe("(2^2 + 2 × 2 × (2 − 0) + (2^2 − 2)) × ((4 − 0) × (4 − 0))");
    expect(formulaText(s1.regrouped!)).toBe("(2^2 + 2 × 2 × 2 + 2^2) × ((4 − 0) × (4 − 0))");
    expect(formulaValue(s1.formula)).toBe(224n);
  });
  it("원본 보기 — (3^3 + 3 × 3^2 × (6 − 0) + 3 × 3 × (6^2 − 22) + (6^3 − 204)) × 64 · D_k 는 닫힌 식", () => {
    const s1 = last(formulaSteps(spec(2, 3), 3));
    expect(formulaText(s1.formula)).toBe("(3^3 + 3 × 3^2 × (6 − 0) + 3 × 3 × (6^2 − 22) + (6^3 − 204)) × ((4 − 0) × (4 − 0) × (4 − 0))");
    expect(valueOf(s1.formula.numbers.get("ssr1.Y.2")!.def!, s1.formula.numbers)).toBe(22n);
    expect(formulaValue(s1.formula)).toBe(327n * 64n);
    const d2 = s1.formula.numbers.get("ssr1.D.2")!;
    expect(d2.from).toBe("made");
    expect(valueOf(d2.def!, s1.formula.numbers)).toBe(14n);
  });
  it("다시 묶은 꼴의 값은 받은 식과 같다", () => {
    const steps = formulaSteps(spec(2, 5), 4);
    expect(formulaValue(last(steps).regrouped!)).toBe(formulaValue(steps[steps.length - 2].formula));
  });
  it("식의 값은 셈과 같다 — The child 1 ~ 6 대 · The parent 1 ~ 3 대 · The Belt Line 1 ~ 4", () => {
    for (let M = 1; M <= 6; M++) for (let N = 1; N <= 3; N++) for (let L = 1; L <= (M <= 4 ? 4 : 3); L++) {
      const s1 = last(formulaSteps(spec(N, M), L));
      const w = widen(spec(N, M), L, { ...OFF, contiguous: true, lastChild: true }, 1e7);
      expect(formulaValue(s1.formula), `M ${M} · N ${N} · L ${L}`).toBe(BigInt(w.total));
    }
  });
  it("지나가는 줄 수 k 마다의 항은 늘어놓아 센 수와 같다 — 작은 판", () => {
    for (const [n, L] of [[2, 2], [3, 2], [3, 3], [4, 3], [5, 2], [4, 4]] as const) {
      const s1 = last(formulaSteps(spec(1, n), L));
      const kept = enumerate(n, L);
      const P = Number(num(s1, "ssr1.P"));
      for (let k = 0; k <= L; k++) {
        const Dk = k === 0 ? 1 : k === 1 ? P : Number(num(s1, `ssr1.D.${k}`));
        expect(C(L, k) * n ** (L - k) * Dk, `n ${n} · L ${L} · k ${k}`).toBe(kept[k]);
      }
    }
  });
  it("큰 판도 경우를 늘어놓지 않고 짓는다 — The child 12 대 · The Belt Line 다섯, D_k 가 모두 닫힌 식", () => {
    const on = last(formulaSteps(spec(12, 12), 5));
    for (let k = 2; k <= 5; k++) expect(on.formula.numbers.get(`ssr1.D.${k}`)!.from).toBe("made");
    expect(formulaValue(on.formula)).toBe(537467712n * 144n ** 5n);
  });
  it("이어진 번호가 남기지 않은 행은 받지 않는다 — The Interim Rule 은 늘 켠다", () => {
    const [start] = formulaSteps(spec(2, 3), 2);
    expect(() => lastChildStep(start, visitSequences(3), 3, 2)).toThrow(/받는 꼴이 아니다/);
  });
});

/** 잣대 — 규칙을 식 코드와 따로 판정한다 */
const isContiguous = (seq: number[]) => Math.max(...seq) - Math.min(...seq) + 1 === seq.length;
const keepsLastChild = (lines: number[][]) => {
  const seen = new Set<number>();
  for (const seq of lines) for (const m of seq.slice(0, -1)) { if (seen.has(m)) return false; seen.add(m); }
  return true;
};
const isVisit = (n: number, seq: number[]) => visitSequences(n).some((v) => v.seq.join() === seq.join());

describe("만드는 법(임시용어) — 번호마다 서로 다른 경우를 만들고, 만든 것은 확인하지 않아도 규칙을 지킨다", () => {
  it("작은 판 — 끝마다 번호를 다 만들면 서로 다르고 수가 식의 값과 같다 · The child 2 ~ 4 대 × The Belt Line 1 ~ 3", () => {
    for (let n = 2; n <= 4; n++) for (let L = 1; L <= 3; L++) {
      const steps = formulaSteps(spec(3, n), L);
      steps.forEach((step, si) => {
        const label = `n ${n} · L ${L} · 걸음 ${si}`;
        const cv = valueOf(step.formula.child, step.formula.numbers), pv = valueOf(step.formula.parent, step.formula.numbers);
        if (cv > 20000n) return;
        const keys = new Set<string>();
        for (let i = 0n; i < cv; i++) {
          const lines = step.making.child(i);
          expect(lines.length, label).toBe(L);
          for (const seq of lines) {
            expect(isVisit(n, seq), label).toBe(true);
            if (si >= 1) expect(isContiguous(seq), `${label} · 이어진 번호`).toBe(true);
          }
          if (step.rule === "lastChild") expect(keepsLastChild(lines), `${label} · 작은 몫 1 · ${JSON.stringify(lines)}`).toBe(true);
          keys.add(JSON.stringify(lines));
        }
        expect(BigInt(keys.size), `${label} · 만드는 쪽 서로 다름`).toBe(cv);
        const pk = new Set<string>();
        for (let i = 0n; i < pv; i++) pk.add(JSON.stringify(step.making.parent(i)));
        expect(BigInt(pk.size), `${label} · 쓰는 쪽 서로 다름`).toBe(pv);
      });
    }
  });
  it("항마다 첫 번호는 그 항의 경우다 — 지나가는 줄의 수가 k", () => {
    const s1 = formulaSteps(spec(2, 3), 3).at(-1)!;
    for (const [k, t] of s1.making.childTerms!.entries()) {
      if (t.count === 0n) continue;
      const lines = s1.making.child(t.start);
      expect(lines.filter((seq) => seq.length >= 2).length, `k ${k}`).toBe(k);
    }
  });
  it("큰 판도 만든다 — The child 12 대 · The parent 12 대 · The Belt Line 다섯, 번호 0 · 가운데 · 마지막", () => {
    const s1 = formulaSteps(spec(12, 12), 5).at(-1)!;
    const total = formulaValue(s1.formula);
    for (const i of [0n, total / 2n, total / 3n, total - 1n]) {
      const made = makeCase(s1, i);
      expect(made.length).toBe(5);
      expect(keepsLastChild(made.map((l) => l.child)), `번호 ${i}`).toBe(true);
      for (const l of made) { expect(isContiguous(l.child)).toBe(true); expect(isContiguous(l.parent)).toBe(true); }
    }
  });
});
