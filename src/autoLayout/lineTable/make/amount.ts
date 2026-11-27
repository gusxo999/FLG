/**
 * The Amount 의 1 차식 부등식 — 고른 하나의 두 범위 표와 시험의 잣대에 쓴다(용어 사전 §2 · `docs/auto-layout/lineTable/선형-계획.md`).
 *
 * 모르는 수는 The Belt Line 마다, 그 The Belt Line 이 들르는 머신마다 그 머신이 그 The Belt Line 과 주고받는 The Amount 하나다.
 *   The Belt Line 은 실은 만큼 내준다(게임 사실)          — The Belt Line 마다 The child 들의 합 = The parent 들의 합
 *   The parent 는 모두 다 받는다                        — The parent 마다 합 = 한 대가 받는 양
 *   The child 한 대는 낼 수 있는 The Amount 까지          — The child 마다 합 ≤ 한 대가 내는 양
 *   The Belt Line 하나는 The Belt Line Cap 까지           — The Belt Line 마다 합 ≤ The Belt Line Cap
 *   들르는 머신은 0 보다 많이 주고받는다(들르다의 정의)   — 모르는 수마다 ≥ ε(열린 셈) · ≥ 0(닫힌 셈 — 끝을 잰다)
 *   The Small Share Rule 3                           — 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것 u 가 있으면,
 *                                                        u 와 주고받는 The Amount ≥ 다른 The Belt Line 하나하나와 주고받는 The Amount
 * 해(모르는 수 전부에 값을 정한 한 벌로 식을 모두 참으로 만드는 것)가 있나 · The Belt Line 의 The Amount 가 가장 작고 큰 값은 무엇인가를 선형 계획법으로 셈한다.
 * The Small Share Rule 3 의 가정 — 그 머신이 The Belt Line 하나에 인서터를 하나만 둔다(정의 3판 R9).
 */
import { lpMax } from "../lp";
import type { AmountRangeRow, Bound, CandidateAmounts, CumulativeRow, LinkSpec, Range } from "../types";

/** 고른 The Belt Line 하나 — 두 끝의 들르는 머신(벨트가 들르는 차례대로) */
export interface ChosenLine { child: readonly number[]; parent: readonly number[] }

type Row = [pairs: [number, number][], rhs: number];

interface System {
  rows: Row[];
  nv: number;
  /** The Belt Line 마다 The parent 쪽 모르는 수(그 합이 The Belt Line 의 The Amount) */
  lineVars: number[][];
  /** `${line}:${end}:${machine}` → 모르는 수 */
  vars: Map<string, number>;
}

/** 해 하나가 지켜야 하는 식 — `shares` 면 The Small Share Rule 3 까지. The Small Share Rule 3 을 지킬 수 없는 차례(마지막으로 들르지 않는 The Belt Line 이 둘)면 null */
function systemOf(spec: LinkSpec, lines: readonly ChosenLine[], shares: boolean, eps: number): System | null {
  const { parentCount: N, childCount: M, parentRate: d, childRate: p, lineCap: cap } = spec;
  const vars = new Map<string, number>();
  const lineVars: number[][] = [];
  let nv = 0;
  lines.forEach((l, k) => {
    for (const i of l.child) vars.set(`${k + 1}:child:${i}`, nv++);
    lineVars.push(l.parent.map((j) => { vars.set(`${k + 1}:parent:${j}`, nv); return nv++; }));
  });
  const v = (k: number, end: "child" | "parent", m: number) => vars.get(`${k + 1}:${end}:${m}`)!;
  const rows: Row[] = [];
  const eq = (pairs: [number, number][], rhs: number) => { rows.push([pairs, rhs]); rows.push([pairs.map(([j, x]) => [j, -x]), -rhs]); };
  if (eps > 0) for (let j = 0; j < nv; j++) rows.push([[[j, -1]], -eps]);
  lines.forEach((l, k) => eq([...l.child.map((i): [number, number] => [v(k, "child", i), 1]), ...l.parent.map((j): [number, number] => [v(k, "parent", j), -1])], 0));
  const touch = (end: "child" | "parent", m: number) => lines.map((l, k) => (l[end].includes(m) ? k : -1)).filter((k) => k >= 0);
  for (let j = 1; j <= N; j++) eq(touch("parent", j).map((k): [number, number] => [v(k, "parent", j), 1]), d);
  for (let i = 1; i <= M; i++) { const ks = touch("child", i); if (ks.length) rows.push([ks.map((k): [number, number] => [v(k, "child", i), 1]), p]); }
  for (const vs of lineVars) rows.push([vs.map((j): [number, number] => [j, 1]), cap]);
  if (shares) for (const end of ["child", "parent"] as const) {
    const n = end === "child" ? M : N;
    for (let m = 1; m <= n; m++) {
      const ks = touch(end, m);
      if (ks.length < 2) continue;
      const ends = ks.filter((k) => lines[k][end][lines[k][end].length - 1] === m);
      if (ends.length < ks.length - 1) return null;
      if (ends.length === ks.length - 1) {
        const u = ks.find((k) => !ends.includes(k))!;
        for (const w of ends) rows.push([[[v(w, end, m), 1], [v(u, end, m), -1]], 0]);
      }
    }
  }
  return { rows, nv, lineVars, vars };
}

/** 식 `c · x` 의 가장 큰 값 — 해가 없으면 −∞ */
function maxOf(S: System, c: readonly [number, number][]): number {
  const A = S.rows.map(([pairs]) => { const r = new Array<number>(S.nv).fill(0); for (const [j, x] of pairs) r[j] += x; return r; });
  const b = S.rows.map(([, rhs]) => rhs);
  const obj = new Array<number>(S.nv).fill(0); for (const [j, x] of c) obj[j] += x;
  return lpMax(A, b, obj);
}

const EPS = 1e-6;
const round = (x: number) => { const r = Math.round(x * 1e6) / 1e6; return Object.is(r, -0) ? 0 : r; };

/** 경우 하나가 The Small Share Rule 3 까지 지키나 — 시험의 잣대(경우 하나에 선형 계획법). 줄 표의 셈은 부르지 않는다(2026-11-27 — 머신을 Unit 으로 보는 셈이 The State 로 센다) */
export function sharesHold(spec: LinkSpec, lines: readonly ChosenLine[]): boolean {
  const S = systemOf(spec, lines, true, EPS);
  return S !== null && maxOf(S, []) > -Infinity;
}

/**
 * 고른 하나의 범위 — The range of Amount Table · The Cumulative Table 의 행과 닫힌 범위(화면의 축 · 줄 기록).
 * `shares` — The Small Share Rule 3 을 식에 넣나. 셈에서 켠 것과 같아야 한다(2026-11-27 — 끈 The Rule 을 넣으면 그것을 어기는 답의 범위가 비었다).
 * 해가 없으면 null — 셈이 남긴 답이면 늘 있다(없으면 셈의 결함).
 */
export function rangesOf(spec: LinkSpec, lines: readonly ChosenLine[], shares: boolean): { amount: AmountRangeRow[]; cumulative: CumulativeRow[]; amounts: CandidateAmounts } | null {
  const open = systemOf(spec, lines, shares, EPS), closed = systemOf(spec, lines, shares, 0);
  if (!open || !closed || maxOf(open, []) === -Infinity) return null;
  const L = lines.length;
  /** 모르는 수들의 합의 범위 — 끝은 닫힌 셈에서 재고, 끝에 닿는 해가 있나는 열린 셈(모든 수가 0 보다 크다)의 끝과 같은가로 가린다 */
  const boundOf = (ids: readonly number[]): Bound => {
    const up = ids.map((j): [number, number] => [j, 1]), down = ids.map((j): [number, number] => [j, -1]);
    const hiC = maxOf(closed, up), loC = -maxOf(closed, down), hiO = maxOf(open, up), loO = -maxOf(open, down);
    return { lo: round(loC), loIn: loO - loC < 1e-7, hi: round(hiC), hiIn: hiC - hiO < 1e-7 };
  };
  const span = (first: number, last: number) => open.lineVars.slice(first - 1, last).flat();
  const amount: AmountRangeRow[] = [], cumulative: CumulativeRow[] = [];
  for (let k = 1; k <= L; k++) amount.push({ line: k, ...boundOf(span(k, k)) });
  for (let first = 1; first < L; first++) for (let last = first + 1; last <= L; last++) cumulative.push({ first, last, ...boundOf(span(first, last)) });
  const closedRange = (ids: readonly number[]): Range => [round(-maxOf(closed, ids.map((j) => [j, -1]))), round(maxOf(closed, ids.map((j) => [j, 1])))];
  const machines = new Map<string, Range>();
  for (const [key, j] of closed.vars) machines.set(key, closedRange([j]));
  return {
    amount, cumulative,
    amounts: {
      lines: amount.map((r) => [r.lo, r.hi] as const),
      cumulative: Array.from({ length: L }, (_, k) => closedRange(span(1, k + 1))),
      machines,
    },
  };
}
