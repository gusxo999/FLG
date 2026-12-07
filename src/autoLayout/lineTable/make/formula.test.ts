/**
 * 경우의 수 식(formula.ts) — 지금은 이어진 번호만 있다고 놓는다(2026-12-07 — The Interim Rule 셋을 `Apply Order` 앞으로 옮겨 The Small Share Rule 1 의 정의를 걷었다).
 * The Interim Rule 은 늘 켠다(2026-12-07). 대조: 식의 값은 셈(시험 전용 잣대 ../ruler/machine.ts 의 `widen` 에서 그 The Rule 들만 켠 수)과 같아야 한다.
 * 보기는 계획서의 둘 — 교육 보기(The child 2 · The parent 2 · The Belt Line 둘)와 원본 보기(The child 3 · The parent 2 · The Belt Line 셋).
 */
import { describe, expect, it } from "vitest";
import type { LinkSpec } from "../types";
import { formulaSteps, formulaText, formulaValue, makeCase, valueOf } from "./formula";
import { widen, type MachineRules } from "../ruler/machine";
import { visitSequences } from "./visit";

const spec = (N: number, M: number): LinkSpec => ({ parentCount: N, parentRate: 10, childCount: M, childRate: 12, lineCap: 15 });
const OFF: MachineRules = { contiguous: false, lastChild: false, lastParent: false, sameOrder: false, adjacent: false, parentAll: false, childCap: false, lineCap: false, shares: false };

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

/** 잣대 — 규칙을 식 코드와 따로 판정한다 */
const isContiguous = (seq: number[]) => Math.max(...seq) - Math.min(...seq) + 1 === seq.length;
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
          keys.add(JSON.stringify(lines));
        }
        expect(BigInt(keys.size), `${label} · 만드는 쪽 서로 다름`).toBe(cv);
        const pk = new Set<string>();
        for (let i = 0n; i < pv; i++) pk.add(JSON.stringify(step.making.parent(i)));
        expect(BigInt(pk.size), `${label} · 쓰는 쪽 서로 다름`).toBe(pv);
      });
    }
  });
  it("큰 판도 만든다 — The child 12 대 · The parent 12 대 · The Belt Line 다섯, 번호 0 · 가운데 · 마지막", () => {
    const ct = formulaSteps(spec(12, 12), 5).at(-1)!;
    const total = formulaValue(ct.formula);
    expect(total).toBe(144n ** 10n);
    for (const i of [0n, total / 2n, total / 3n, total - 1n]) {
      const made = makeCase(ct, i);
      expect(made.length).toBe(5);
      for (const l of made) { expect(isContiguous(l.child), `번호 ${i}`).toBe(true); expect(isContiguous(l.parent), `번호 ${i}`).toBe(true); }
    }
  });
});
