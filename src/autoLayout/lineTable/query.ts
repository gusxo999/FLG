/**
 * 줄 표의 셈 — 품목 하나, 줄 수 하나의 **줄 표 기본값**: split belt 후보를 늘어놓고 칸을 셈한다.
 *
 * 기본값은 레시피 · 머신 · 벨트가 다 정해진 데서 선다(사용자 2026-11-11). 부모는 받는 합을 다 받고 · 자식은 한 대가 낼 수 있는 양까지 ·
 * 줄은 줄 상한까지 — 이것이 후보의 부등식이고, 요구가 아니라 표가 무엇인가다(너무 당연해 화면에 따로 적지 않는다 — 사용자 2026-11-11).
 * 요구는 이 표 위에 더한다. 보류한 요구(줄마다 작은 몫 · 머신마다 줄 둘 · 줄 수가 적은 것 · 한 대의 양 ≤ 줄 상한)는
 * 다시 필수인지 따지기로 해 걷었다(사용자 2026-11-10 · 11-11 — 문서에만 남긴다. `tempPlanDocs/줄-표/줄-표.md` §2.3).
 *
 *   FROM    줄 L 개로 끊는 길을 다 늘어놓는다. 이웃한 두 줄이 나뉘는 곳마다 부모 쪽 · 자식 쪽에서 어디인가(머신 사이 · 어느 머신 안의
 *           어느 쪽 작은 몫)의 조합 하나가 split belt 후보 하나다. 위의 부등식이 그 후보의 영역이다 — 영역이 빈 조합은 후보가 아니다([lpMax]).
 *           나뉘는 곳 둘 이상이 한 머신 안에 떨어지면 그 머신은 줄 셋 이상과 주고받아 작은 몫이 정의되지 않는다 — 그 곳들은 `none` 하나로 센다.
 *   SELECT  줄마다 두 끝의 머신(벨트가 지나는 차례) · 머신마다 주고받는 줄 · 작은 몫 · 흐름(C3) · 걸친 머신 수.
 *   부등식  split belt 후보 하나의 Cumulative 칸 · 양 칸 — 끝을 넣나 빼나까지, 칸마다의 범위로 모자란 묶인 조건까지([boundsOf]).
 *
 * 정확히 반으로 걸친 머신은 두 읽기가 따로 후보가 된다(U9).
 */
import { lpMax } from "./lp";
import type {
  Bound, CandidateAmounts, CandidateBounds, CandidateRow, Cut, CutSide, EndFlow, LineRow, LineTableResult, LinkSpec, MachineCell, Range, Tie,
} from "./types";

/** 담는 split belt 후보 수의 한도 — 넘으면 멈추고 `keptTruncated` 로 알린다 */
export const MAX_KEPT_ROWS = 2000;
/** *< 는 여유 ε* 의 문턱 — ε 를 가장 크게 해서 이보다 크면 엄격한 부등식이 풀린다 */
const EPS_STAND = 1e-7;

/** 가장 적은 줄 수 — 받는 합 ÷ 줄 상한을 올림(줄 하나는 줄 상한까지에서 따라 나온다). 위 끝은 없다 */
export function minLineCount(spec: LinkSpec): number {
  const T = spec.parentCount * spec.parentRate;
  return Math.max(1, Math.ceil(T / spec.lineCap - 1e-9));
}

// ── FROM ─────────────────────────────────────────────────────────────────────

interface CutClass { pos: number; side: CutSide; lo: number; hi: number }

const SMALLS = ["up", "down", "none"] as const;

function parentClasses(spec: LinkSpec): CutClass[] {
  const { parentCount: N, parentRate: d } = spec;
  const out: CutClass[] = [];
  for (let i = 0; i < N; i++) {
    if (i > 0) out.push({ pos: 2 * i, side: { kind: "boundary", i }, lo: i * d, hi: i * d });
    for (const small of SMALLS) out.push({ pos: 2 * i + 1, side: { kind: "inside", i, small }, lo: i * d, hi: (i + 1) * d });
  }
  return out;
}

function childClasses(spec: LinkSpec, s: number): CutClass[] {
  const { childCount: M, childRate: p } = spec;
  const out: CutClass[] = [];
  for (let c = 1; c <= M; c++) {
    for (const small of SMALLS) out.push({ pos: 2 * c - 1, side: { kind: "inside", i: c - 1, small }, lo: (c - 1) * p - s, hi: c * p });
    if (c < M) out.push({ pos: 2 * c, side: { kind: "boundary", i: c }, lo: c * p - s, hi: c * p });
  }
  return out;
}

/** 차례 — 나뉘는 곳은 위에서부터 놓인다(줄 k 까지의 품목 누적 양이 k 와 함께 커진다). 같은 머신 안에 두 번 떨어지는 것도 늘어놓는다 */
const after = (a: CutClass, prev: CutClass | undefined) =>
  !prev || a.pos > prev.pos || (a.pos === prev.pos && a.side.kind === "inside");

const sameMachine = (a: CutSide | undefined, b: CutSide | undefined) =>
  !!a && !!b && a.kind === "inside" && b.kind === "inside" && a.i === b.i;

/**
 * 한쪽 기둥에 새로 놓는 곳 `cur` 가 앞의 곳들과 맞나. 한 머신 안에 나뉘는 곳이 둘 이상이면 그 머신은 줄 셋 이상과 주고받아 작은 몫이
 * 정의되지 않는다 — 그 곳들은 모두 `none` 이어야 하고, `none` 은 같은 머신 안의 이웃이 있을 때만 쓴다.
 */
function sideFits(pp: CutSide | undefined, prev: CutSide | undefined, cur: CutSide): boolean {
  if (sameMachine(prev, cur)) return prev!.kind === "inside" && prev!.small === "none" && cur.kind === "inside" && cur.small === "none";
  if (prev?.kind === "inside" && prev.small === "none" && !sameMachine(pp, prev)) return false;
  return true;
}
/** 마지막 곳의 `none` 도 같은 머신 안의 이웃이 있어야 한다 */
const sideEnds = (prev: CutSide | undefined, last: CutSide) =>
  !(last.kind === "inside" && last.small === "none" && !sameMachine(prev, last));

/**
 * 줄 L 개의 split belt 후보를 늘어놓고 칸을 셈한다 — 부모는 받는 합을 다 받고 · 자식은 한 대가 낼 수 있는 양까지 · 줄은 줄 상한까지가
 * 늘 걸려 있다(기본값이 무엇인가). 차례는 나뉘는 곳을 위에서부터(부모 쪽 자리 먼저, 그 안에서 자식 쪽) — 이름 *줄 수 L - n* 의 n 이 이 차례다.
 */
export function queryLineTable(spec: LinkSpec, L: number, opts: { kept?: number } = {}): LineTableResult {
  const maxKept = opts.kept ?? MAX_KEPT_ROWS;
  const T = spec.parentCount * spec.parentRate;
  const s = spec.childCount * spec.childRate - T;
  const cap = spec.lineCap;
  const found: Cut[][] = [];
  let keptCount = 0, keptTruncated = false;
  const take = (cuts: Cut[]) => { keptCount++; if (keptCount > maxKept) keptTruncated = true; else found.push(cuts); };
  if (s < -1e-9) {
    // 자식이 모자란다 — 줄 수와 상관없이 후보가 없다
  } else if (L === 1) {
    if (T <= cap + 1e-9) take([]);
  } else if (L > 1) {
    const PC = parentClasses(spec), QC = childClasses(spec, s);
    const picked: CutClass[][] = [];
    const cutsOf = () => picked.map(([a, b]) => ({ parent: a.side, child: b.side }));
    const rec = () => {
      const k = picked.length, prev = picked[k - 1], pp = picked[k - 2];
      if (k === L - 1) {
        if (sideEnds(pp?.[0].side, prev[0].side) && sideEnds(pp?.[1].side, prev[1].side)) take(cutsOf());
        return;
      }
      for (const P of PC) {
        if (!after(P, prev?.[0])) continue;
        if (!sideFits(pp?.[0].side, prev?.[0].side, P.side)) continue;
        if (P.hi < T - cap * (L - 1 - k) || (prev && P.lo > prev[0].hi + cap) || (!prev && P.lo > cap)) continue;
        for (const Q of QC) {
          if (!after(Q, prev?.[1])) continue;
          if (!sideFits(pp?.[1].side, prev?.[1].side, Q.side)) continue;
          if (Q.hi < P.lo || Q.lo > P.hi) continue;
          picked.push([P, Q]);
          if (stands(spec, L, cutsOf())) rec();
          picked.pop();
          if (keptTruncated) return;
        }
      }
    };
    rec();
  }

  const candidates: CandidateRow[] = [], lines: LineRow[] = [];
  found.forEach((cuts, id) => {
    const view = selectColumns(spec, L, cuts);
    candidates.push({ id, lineCount: L, cuts, straddles: view.straddles });
    for (const ln of view.lines) lines.push({ candidate: id, ...ln });
  });
  return { spec, lineCount: L, keptCount, keptTruncated, candidates, lines };
}

// ── SELECT ───────────────────────────────────────────────────────────────────

type LineView = Omit<LineRow, "candidate">;

/** 줄마다 한 끝의 첫 · 끝 머신(0 부터) */
function spansOf(count: number, L: number, cuts: readonly Cut[], end: "child" | "parent"): { first: number; last: number }[] {
  return Array.from({ length: L }, (_, k) => {
    const top = cuts[k - 1]?.[end], bot = cuts[k]?.[end];
    return { first: top ? top.i : 0, last: bot ? (bot.kind === "boundary" ? bot.i - 1 : bot.i) : count - 1 };
  });
}

/** 줄 k(0 부터)의 한 끝 — 머신 칸 · 흐름 · 작은 몫 */
function endOf(
  spans: readonly { first: number; last: number }[], k: number, top: CutSide | undefined, bot: CutSide | undefined,
): { flow: EndFlow; cells: MachineCell[]; smalls: number[] } {
  const { first, last } = spans[k];
  // 위 끝 머신의 작은 몫이 이 줄 → 하류 끝이 위 · 아래 끝 머신의 작은 몫이 이 줄 → 하류 끝이 아래
  const upward = top?.kind === "inside" && top.small === "down";
  const downward = bot?.kind === "inside" && bot.small === "up";
  const n = last - first + 1;
  const flow: EndFlow = n <= 1 ? "—" : upward && downward ? "충돌" : upward ? "위로" : downward ? "아래로" : "자유";
  const cells: MachineCell[] = [];
  const smalls: number[] = [];
  for (let j = first; j <= last; j++) {
    const spansTop = top?.kind === "inside" && top.i === j, spansBot = bot?.kind === "inside" && bot.i === j;
    const small = (spansTop && top.kind === "inside" && top.small === "down") || (spansBot && bot.kind === "inside" && bot.small === "up");
    const lines = spans.flatMap((sp, i) => (sp.first <= j && j <= sp.last ? [i + 1] : []));
    cells.push({ machine: j + 1, lines, small });
    if (small) smalls.push(j + 1);
  }
  if (flow === "위로") cells.reverse();
  return { flow, cells, smalls };
}

function selectColumns(spec: LinkSpec, L: number, cuts: Cut[]): { lines: LineView[]; straddles: number } {
  const childSpans = spansOf(spec.childCount, L, cuts, "child"), parentSpans = spansOf(spec.parentCount, L, cuts, "parent");
  const lines: LineView[] = [];
  for (let k = 0; k < L; k++) {
    const top = cuts[k - 1], bot = cuts[k];
    const c = endOf(childSpans, k, top?.child, bot?.child);
    const p = endOf(parentSpans, k, top?.parent, bot?.parent);
    lines.push({
      line: k + 1, child: c.cells, parent: p.cells, childFlow: c.flow, parentFlow: p.flow,
      smalls: [...p.smalls.map((m) => ({ end: "parent" as const, machine: m })), ...c.smalls.map((m) => ({ end: "child" as const, machine: m }))],
    });
  }
  // 걸친 머신 — 두 줄 이상과 주고받는 머신(줄 셋과 주고받아도 한 대)
  const straddled = new Set<string>();
  for (const ln of lines) {
    for (const c of ln.parent) if (c.lines.length > 1) straddled.add(`p${c.machine}`);
    for (const c of ln.child) if (c.lines.length > 1) straddled.add(`c${c.machine}`);
  }
  return { lines, straddles: straddled.size };
}

// ── 부등식 — 줄 k 까지의 품목 누적 양 x 와 자식 경계의 덜 낸 몫 z 에 대해 ────────
//
// 자식 c 대까지 낸 양 y(c) = c·p − z(c), 0 = z(0) ≤ z(1) ≤ … ≤ z(M) = s(남는 몫). 자식마다 많아야 p · 합이 맞는다.
// 변수 — x(줄 1 ~ L−1 까지의 품목 누적 양 — 나뉘는 곳마다 하나) · z(1 ~ M−1) · ε. *<* 는 ε 를 두어 ε 를 가장 크게 하고, ε > 0 이면 엄격한 부등식이 풀린다.

type Var = { x: number } | { z: number } | "e";
type Term = readonly [Var, number];
const neg = (terms: readonly Term[]): Term[] => terms.map(([v, a]) => [v, -a] as const);

class Model {
  A: number[][] = [];
  b: number[] = [];
  readonly n: number;
  private readonly K: number;
  private readonly M: number;
  private readonly s: number;
  constructor(K: number, M: number, s: number) {
    this.K = K; this.M = M; this.s = s;
    this.n = K + Math.max(0, M - 1) + 1;
  }
  /** 같은 부등식의 사본 — 조건 하나를 더해 보고 버린다 */
  copy(): Model {
    const m = new Model(this.K, this.M, this.s);
    m.A = this.A.map((r) => [...r]); m.b = [...this.b];
    return m;
  }
  /** 변수의 열 번호 — z(0) · z(M) 은 수(열 없음) */
  private col(v: Var): number | { value: number } {
    if (v === "e") return this.n - 1;
    if ("x" in v) return v.x;
    if (v.z <= 0) return { value: 0 };
    if (v.z >= this.M) return { value: this.s };
    return this.K + v.z - 1;
  }
  private vector(terms: readonly Term[]): { row: number[]; constant: number } {
    const row = new Array(this.n).fill(0);
    let constant = 0;
    for (const [v, a] of terms) {
      const c = this.col(v);
      if (typeof c === "number") row[c] += a; else constant += a * c.value;
    }
    return { row, constant };
  }
  le(terms: readonly Term[], rhs: number): void {
    const { row, constant } = this.vector(terms);
    this.A.push(row); this.b.push(rhs - constant);
  }
  eq(terms: readonly Term[], rhs: number): void {
    this.le(terms, rhs);
    this.le(neg(terms), -rhs);
  }
  /** 식(변수 항 + 수)의 가장 큰 값 — 풀 수 없으면 −∞ */
  max(terms: readonly Term[], constant = 0): number {
    const { row, constant: c0 } = this.vector(terms);
    return lpMax(this.A, this.b, row) + c0 + constant;
  }
}

/** 나뉘는 곳 `cuts`(위에서부터 · 앞의 몇 개만이어도 된다)의 부등식 — 기본값의 부등식이 다 든다 */
function modelOf(spec: LinkSpec, L: number, cuts: readonly Cut[]): Model {
  const { parentRate: d, childCount: M, childRate: p, lineCap: cap } = spec;
  const T = spec.parentCount * d, s = M * p - T, K = cuts.length;
  const m = new Model(K, M, s);
  const x = (k: number): Var => ({ x: k }), z = (c: number): Var => ({ z: c });
  for (let k = 0; k < K; k++) {
    const { parent: P, child: Q } = cuts[k];
    if (k === 0) { m.le([[x(0), -1], ["e", 1]], 0); m.le([[x(0), 1]], cap); }
    else { m.le([[x(k), 1], [x(k - 1), -1]], cap); m.le([[x(k - 1), 1], [x(k), -1], ["e", 1]], 0); }
    const lo = P.i * d, mid = lo + d / 2, hi = lo + d;
    if (P.kind === "boundary") m.eq([[x(k), 1]], lo);
    else if (P.small === "up") { m.le([[x(k), -1], ["e", 1]], -lo); m.le([[x(k), 1]], mid); }
    else if (P.small === "down") { m.le([[x(k), -1]], -mid); m.le([[x(k), 1], ["e", 1]], hi); }
    else { m.le([[x(k), -1], ["e", 1]], -lo); m.le([[x(k), 1], ["e", 1]], hi); }
    if (Q.kind === "boundary") m.eq([[x(k), 1], [z(Q.i), 1]], Q.i * p);
    else {
      const c = Q.i + 1;
      m.le([[x(k), -1], [z(c - 1), -1], ["e", 1]], -(c - 1) * p);
      m.le([[x(k), 1], [z(c), 1], ["e", 1]], c * p);
      if (Q.small === "up") m.le([[x(k), 2], [z(c - 1), 1], [z(c), 1]], (2 * c - 1) * p);
      else if (Q.small === "down") m.le([[x(k), -2], [z(c - 1), -1], [z(c), -1]], -(2 * c - 1) * p);
    }
  }
  if (K > 0) {
    m.le([[x(K - 1), 1], ["e", 1]], T);
    m.le([[x(K - 1), -1]], cap * (L - K) - T);
  }
  for (let c = 2; c <= M - 1; c++) m.le([[z(c - 1), 1], [z(c), -1]], 0);
  if (M > 1) m.le([[z(M - 1), 1]], s);
  m.le([["e", 1]], 1);
  return m;
}

function stands(spec: LinkSpec, L: number, cuts: readonly Cut[]): boolean {
  return modelOf(spec, L, cuts).max([["e", 1]]) > EPS_STAND;
}

const round = (v: number) => Math.round(v * 1e6) / 1e6;

/** 줄 k + 1 까지의 품목 누적 양(나뉘는 곳 k 의 값) — k = −1 은 0, k = K 는 합 */
type Expr = { terms: Term[]; c: number };
const cutExpr = (K: number, T: number) => (k: number): Expr =>
  k < 0 ? { terms: [], c: 0 } : k >= K ? { terms: [], c: T } : { terms: [[{ x: k }, 1]], c: 0 };
const minus = (a: Expr, b: Expr): Expr => ({ terms: [...a.terms, ...neg(b.terms)], c: a.c - b.c });

// ── 양의 범위 — 닫힌 범위(축 · 할당 표) ────────────────────────────────────────

/**
 * split belt 후보 하나의 줄마다 · 줄의 머신마다 양의 닫힌 범위. 범위의 끝은 엄격한 부등식의 닫힘이다 — 끝을 넣나 빼나는 [boundsOf] 가 가린다.
 */
export function amountsOf(spec: LinkSpec, L: number, cuts: readonly Cut[]): CandidateAmounts {
  const { parentRate: d, childRate: p } = spec;
  const T = spec.parentCount * d, K = cuts.length;
  const m = modelOf(spec, L, cuts);
  const range = (e: Expr): Range => {
    const hi = m.max(e.terms, e.c);
    const lo = -m.max(neg(e.terms), -e.c);
    return [round(lo), round(hi)];
  };
  const cutAt = cutExpr(K, T);
  const lines: Range[] = [];
  const cumulative: Range[] = [];
  const machines = new Map<string, Range>();
  // 마지막 줄까지 — 마지막은 받는 합 하나로 정해진다(값은 품목마다 다르다 — 사용자 2026-11-11 *Cumulative 가 늘 20 인 것이 아니다*)
  for (let k = 0; k < L; k++) cumulative.push(range(minus(cutAt(k), cutAt(-1))));
  for (let k = 0; k < L; k++) {
    lines.push(range(minus(cutAt(k), cutAt(k - 1))));
    const top = cuts[k - 1], bot = cuts[k];
    for (const end of ["parent", "child"] as const) {
      const count = end === "parent" ? spec.parentCount : spec.childCount;
      const t = top?.[end], b = bot?.[end];
      const first = t ? t.i : 0, last = b ? (b.kind === "boundary" ? b.i - 1 : b.i) : count - 1;
      for (let j = first; j <= last; j++) {
        // 머신 j 의 구간 — 부모 [j·d, (j+1)·d] · 자식 [y(j), y(j+1)], y(c) = c·p − z(c)
        const edge = (c: number): Expr => end === "parent" ? { terms: [], c: c * d } : { terms: [[{ z: c }, -1]], c: c * p };
        const lo = t?.kind === "inside" && t.i === j ? cutAt(k - 1) : edge(j);
        const hi = b?.kind === "inside" && b.i === j ? cutAt(k) : edge(j + 1);
        machines.set(`${k + 1}:${end}:${j + 1}`, range(minus(hi, lo)));
      }
    }
  }
  return { lines, cumulative, machines };
}

// ── split belt 후보의 부등식 — 끝없는 할당 표를 칸으로 ─────────────────────────────

/**
 * split belt 후보 하나의 부등식 — Cumulative 칸(줄 k 까지의 누적 양 · 마지막 줄까지)과 양 칸, 끝을 넣나 빼나까지. 그리고 칸마다의 범위만으로는 모자란 곳:
 * 누적 칸 둘이 함께 움직여 둘의 차(그 사이 줄들의 양)가 줄 상한 · 0 보다 크다 · 머신 칸으로 따로 묶이는 곳(사용자 2026-11-10 초안 3 — *묶임*).
 * 끝은 닫힘에서 재고, 그 끝에 닿을 수 있나는 끝을 조건으로 더해 엄격한 부등식이 여전히 풀리나로 가린다.
 */
export function boundsOf(spec: LinkSpec, L: number, cuts: readonly Cut[]): CandidateBounds {
  const T = spec.parentCount * spec.parentRate, K = cuts.length;
  const m = modelOf(spec, L, cuts);
  const reaches = (e: Expr, v: number, side: "lo" | "hi") => {
    const m2 = m.copy();
    if (side === "hi") m2.le(neg(e.terms), -(v - e.c) + 1e-9);
    else m2.le(e.terms, v - e.c + 1e-9);
    return m2.max([["e", 1]]) > EPS_STAND;
  };
  const bound = (e: Expr): Bound => {
    if (e.terms.length === 0) return { lo: e.c, hi: e.c, loIn: true, hiIn: true };
    const hi = round(m.max(e.terms, e.c)), lo = round(-m.max(neg(e.terms), -e.c));
    return { lo, hi, loIn: reaches(e, lo, "lo"), hiIn: reaches(e, hi, "hi") };
  };
  const cutAt = cutExpr(K, T);
  // 마지막 줄의 Cumulative 는 받는 합 하나(bound 가 상수로 낸다)
  const cumulative = Array.from({ length: L }, (_, k) => bound(cutAt(k)));
  const lines = Array.from({ length: L }, (_, k) => bound(minus(cutAt(k), cutAt(k - 1))));
  const ties: Tie[] = [];
  const moves = (b: Bound) => b.hi - b.lo > 1e-6;
  for (let i = 0; i < K; i++) {
    for (let j = i + 1; j < K; j++) {
      if (!moves(cumulative[i]) || !moves(cumulative[j])) continue;
      const e = minus(cutAt(j), cutAt(i));
      const hi = round(m.max(e.terms, e.c)), lo = round(-m.max(neg(e.terms), -e.c));
      const a = cumulative[i], b = cumulative[j];
      const max = hi < b.hi - a.lo - 1e-6 ? { v: hi, in: reaches(e, hi, "hi") } : null;
      const min = lo > b.lo - a.hi + 1e-6 ? { v: lo, in: reaches(e, lo, "lo") } : null;
      if (!max && !min) continue;
      // 칸마다는 맞지만 묶인 조건을 어기는 보기 — 칸 안쪽으로 조금 들인 모서리
      const inset = (x: Bound, toHi: boolean, f: number) => (toHi ? x.hi - (x.hi - x.lo) * f : x.lo + (x.hi - x.lo) * f);
      let ex = { a: 0, b: 0 };
      for (const f of [0.1, 0.01, 0.001]) {
        ex = max ? { a: inset(a, false, f), b: inset(b, true, f) } : { a: inset(a, true, f), b: inset(b, false, f) };
        if (max ? ex.b - ex.a > max.v + 1e-9 : ex.b - ex.a < min!.v - 1e-9) break;
      }
      ties.push({ from: i + 1, to: j + 1, max, min, example: { a: round(ex.a), b: round(ex.b) } });
    }
  }
  return { cumulative, lines, ties };
}

export function fmt(v: number): string {
  return String(Math.round(v * 1000) / 1000);
}
