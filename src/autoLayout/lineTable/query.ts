/**
 * 줄 표의 작은 셈 — 가장 적은 줄 수 · 머신 하나가 주고받는 The Belt Line · 두 범위 표에서 이어진 The Belt Line 들의 합 읽기 · 묶임.
 *
 * 품목 줄 하나의 셈은 [make/](./make/build.ts) 다(2026-12-07 — 경우의 수 식 초안 1 의 뼈대 · 옛 The State 셈은 시험 전용 잣대 [ruler/](./ruler/build.ts)).
 * 옛 `listCandidates`(줄 수 하나의 split belt 후보를 나뉘는 곳으로 하나씩 늘어놓던 옛 방식)와 그 부등식(나뉘는 곳의 누적 양 x · 덜 낸 몫 z)은 걷었다.
 */
import type { AmountRangeRow, Bound, CandidateRow, CumulativeRow, LinkSpec, Tie } from "./types";

/**
 * 가장 적은 줄 수 — 받는 합 ÷ 줄 상한을 올림(줄 하나는 줄 상한까지에서 따라 나온다). 이보다 적은 줄 수에는 split belt 후보가 없다.
 * 이 줄 수에 남는 경우가 있다는 뜻은 아니다 — U11 의 The Belt Line 셋은 The Small Share Rule 3 이 다 지운다. 위 끝은 없다
 */
export function minLineCount(spec: LinkSpec): number {
  const T = spec.parentCount * spec.parentRate;
  return Math.max(1, Math.ceil(T / spec.lineCap - 1e-9));
}

/** 한 끝의 머신 하나가 주고받는 The Belt Line 번호 전부 — 둘 이상이면 그 머신이 The Belt Line 여럿과 주고받는다 */
export function linesTouching(cand: CandidateRow, end: "child" | "parent", machine: number): number[] {
  return cand.lines.filter((ln) => ln[end].includes(machine)).map((ln) => ln.line);
}

const round = (v: number) => Math.round(v * 1e6) / 1e6;

/** 두 표에서 이어진 줄 `first` ~ `last` 의 양을 더한 값의 범위를 읽는다 — 줄 하나면 The range of Amount Table, 둘 이상이면 The Cumulative Table 의 행 */
export function sumRangeOf(amount: readonly AmountRangeRow[], cumulative: readonly CumulativeRow[], first: number, last: number): Bound {
  const row = first === last ? amount.find((r) => r.line === first) : cumulative.find((r) => r.first === first && r.last === last);
  if (!row) throw new Error(`줄 ${first} ~ ${last} 의 행이 없다`);
  return row;
}

/**
 * 묶임 — 두 표의 행에서 셈으로 나온다(표의 attribute 가 아니다 · 화면이 쓴다). 줄 1 부터 더한 값 둘(줄 from 까지 · 줄 to 까지)이 다 움직이는데,
 * 둘의 차(줄 from + 1 ~ to 의 양의 합 — 표의 행)가 두 값의 범위만으로 셈한 것보다 좁은 곳. 값마다 따로 고르면 어길 수 있어 보기를 함께 낸다.
 * 마지막 줄까지 더한 값은 받는 합 하나라 움직이지 않는다 — 그 차는 묶임이 아니다.
 */
export function tiesOf(amount: readonly AmountRangeRow[], cumulative: readonly CumulativeRow[]): Tie[] {
  const L = amount.length;
  const moves = (b: Bound) => b.hi - b.lo > 1e-6;
  const ties: Tie[] = [];
  for (let from = 1; from < L; from++) {
    for (let to = from + 1; to < L; to++) {
      const a = sumRangeOf(amount, cumulative, 1, from), b = sumRangeOf(amount, cumulative, 1, to);
      if (!moves(a) || !moves(b)) continue;
      const d = sumRangeOf(amount, cumulative, from + 1, to);
      const max = d.hi < b.hi - a.lo - 1e-6 ? { v: d.hi, in: d.hiIn } : null;
      const min = d.lo > b.lo - a.hi + 1e-6 ? { v: d.lo, in: d.loIn } : null;
      if (!max && !min) continue;
      // 값마다는 맞지만 묶인 조건을 어기는 보기 — 범위 안쪽으로 조금 들인 모서리
      const inset = (x: Bound, toHi: boolean, f: number) => (toHi ? x.hi - (x.hi - x.lo) * f : x.lo + (x.hi - x.lo) * f);
      let ex = { a: 0, b: 0 };
      for (const f of [0.1, 0.01, 0.001]) {
        ex = max ? { a: inset(a, false, f), b: inset(b, true, f) } : { a: inset(a, true, f), b: inset(b, false, f) };
        if (max ? ex.b - ex.a > max.v + 1e-9 : ex.b - ex.a < min!.v - 1e-9) break;
      }
      ties.push({ from, to, max, min, example: { a: round(ex.a), b: round(ex.b) } });
    }
  }
  return ties;
}

export function fmt(v: number): string {
  return String(Math.round(v * 1000) / 1000);
}
