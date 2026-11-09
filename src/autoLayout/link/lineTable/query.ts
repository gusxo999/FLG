/**
 * 줄 표의 셈 — 품목 하나, 줄 수 하나에서 **늘어놓기(FROM) → 칸 셈(SELECT) → 빼기(WHERE)**. 거는 절은 부르는 쪽이 고른다([ClauseId]) —
 * 날 표에서 값이 정해지는 차례로 하나씩 거는 일은 [lineTableSteps](./steps.ts) 가 한다.
 *
 *   FROM    줄 L 개로 끊는 길을 다 늘어놓는다. 이웃한 두 줄이 나뉘는 곳마다 부모 쪽 · 자식 쪽에서 어디인가(머신 사이 · 어느 머신 안의
 *           어느 쪽 작은 몫)의 조합 하나가 split belt 후보 하나다. 양만 읽는 절(부모는 다 받는다 · 자식 한 대는 낼 수 있는 양까지 ·
 *           줄 하나는 줄 상한까지)은 그 후보의 부등식 영역을 좁힌다 — 영역이 빈 조합은 후보가 아니다([lpMax]).
 *           부모는 다 받는다(C1) · 자식 한 대는 p 까지(U10)가 머신 칸을 정하므로, 줄 둘부터는 이 둘이 늘 걸려 있어야 한다.
 *   SELECT  줄마다 두 끝의 머신(벨트가 지나는 차례) · 머신마다 주고받는 줄 · 작은 몫 · 흐름(C3) · 줄마다 작은 몫의 수.
 *   WHERE   줄마다 맡는 머신을 읽는 절 — 줄마다 작은 몫 하나(C4) · 머신마다 줄 둘(R18).
 *           빠진 후보도 버리지 않고 까닭과 함께 남긴다 — 왜 없는지를 화면이 말하게.
 *
 * 셈은 `tempPlanDocs/split-belt-…-정리/끊는-길.cjs` 의 *정한 규칙의 셈*(U9 · U10)을 옮겼다. 다른 점은 하나 —
 * 그 스크립트는 C4 · R18 을 늘어놓으며 쳐냈고, 여기서는 빠진 후보를 까닭과 함께 남긴다(같은 답인지는 시험이 견준다).
 * 정확히 반으로 걸친 머신은 두 읽기가 따로 후보가 된다(U9).
 */
import { lpMax } from "./lp";
import type {
  CandidateAmounts, CandidateRow, ClauseId, Cut, CutSide, EndFlow, LineRow, LineTableResult,
  LinkSpec, MachineCell, Range, Removal,
} from "./types";

/** 담는 행 수의 한도 — 넘으면 멈추고 `…Truncated` 로 알린다 */
export const MAX_KEPT_ROWS = 2000;
export const MAX_NEAR_MISS_ROWS = 500;
/** *< 는 여유 ε* 의 문턱 — ε 를 가장 크게 해서 이보다 크면 엄격한 부등식이 풀린다 */
const EPS_STAND = 1e-7;

/** 절 전부 — 값이 정해지는 차례로(머신을 고르면 정해지는 것 → 벨트를 고르면 정해지는 것) */
export const ALL_CLAUSES: readonly ClauseId[] = ["C1", "U10", "C4", "R18", "C2"];

/** 줄 수의 범위 — 가장 적은 것부터, 위 끝은 2 × min(N, M)(R18 에서 따라 나온다 · 정의 3판 U12) */
export function lineCountBounds(spec: LinkSpec): { min: number; max: number } {
  const T = spec.parentCount * spec.parentRate;
  const min = Math.max(1, Math.ceil(T / spec.lineCap - 1e-9));
  return { min, max: Math.max(min, lineCountUpper(spec.parentCount, spec.childCount)) };
}

/** 줄 수의 위 끝 — 머신마다 줄은 둘까지(R18)라 작은 쪽 대수의 두 배보다 많은 줄은 없다. 벨트를 안 골랐어도 정해진다(값 표가 읽는다) */
export function lineCountUpper(parentCount: number, childCount: number): number {
  return 2 * Math.min(parentCount, childCount);
}

// ── FROM ─────────────────────────────────────────────────────────────────────

interface CutClass { pos: number; side: CutSide; lo: number; hi: number }

function parentClasses(spec: LinkSpec): CutClass[] {
  const { parentCount: N, parentRate: d } = spec;
  const out: CutClass[] = [];
  for (let i = 0; i < N; i++) {
    if (i > 0) out.push({ pos: 2 * i, side: { kind: "boundary", i }, lo: i * d, hi: i * d });
    for (const small of ["up", "down"] as const) out.push({ pos: 2 * i + 1, side: { kind: "inside", i, small }, lo: i * d, hi: (i + 1) * d });
  }
  return out;
}

function childClasses(spec: LinkSpec, s: number): CutClass[] {
  const { childCount: M, childRate: p } = spec;
  const out: CutClass[] = [];
  for (let c = 1; c <= M; c++) {
    for (const small of ["up", "down"] as const) out.push({ pos: 2 * c - 1, side: { kind: "inside", i: c - 1, small }, lo: (c - 1) * p - s, hi: c * p });
    if (c < M) out.push({ pos: 2 * c, side: { kind: "boundary", i: c }, lo: c * p - s, hi: c * p });
  }
  return out;
}

/** 차례 — 나뉘는 곳은 위에서부터 놓인다(줄 k 까지의 품목 누적 양이 k 와 함께 커진다). 같은 머신 안에 두 번 떨어지는 것은 늘어놓는다(R18 은 WHERE 가 뺀다) */
const after = (a: CutClass, prev: CutClass | undefined) =>
  !prev || a.pos > prev.pos || (a.pos === prev.pos && a.side.kind === "inside");

/** 줄 하나(위 나뉘는 곳 `top` · 아래 `bot`)가 받는 작은 몫의 수 — 두 끝 합쳐(C4 가 읽는 값) */
function smallsOn(top: Cut | undefined, bot: Cut | undefined): number {
  // 끝마다 — 위 끝 머신의 작은 몫이 아래 줄(이 줄)인가 · 아래 끝 머신의 작은 몫이 위 줄(이 줄)인가.
  // 한 머신이 위아래 나뉘는 곳에 다 걸쳤으면(R18) 그 머신은 하나로 센다 — [selectColumns] 의 작은 몫 목록과 같게.
  const end = (t: CutSide | undefined, b: CutSide | undefined) => {
    const a = t?.kind === "inside" && t.small === "down", c = b?.kind === "inside" && b.small === "up";
    return a && c && t!.i === b!.i ? 1 : (a ? 1 : 0) + (c ? 1 : 0);
  };
  return end(top?.parent, bot?.parent) + end(top?.child, bot?.child);
}

/** 이웃한 두 나뉘는 곳이 한 머신 안에 떨어진 끝의 수(R18 이 읽는 값) */
function threeLineMachines(a: Cut, b: Cut): number {
  const same = (x: CutSide, y: CutSide) => (x.kind === "inside" && y.kind === "inside" && x.i === y.i ? 1 : 0);
  return same(a.parent, b.parent) + same(a.child, b.child);
}

/**
 * 줄 L 개의 split belt 후보를 늘어놓고, 칸을 셈하고, 빼는 절을 건다. `clauses` 를 안 주면 절 전부다.
 *
 * 빼는 절(C4 · R18)은 나뉘는 곳을 위에서부터 놓아 가며 판정할 수 있다 — 줄 하나가 다 놓이면 그 줄의 C4 가,
 * 이웃한 두 나뉘는 곳이 놓이면 R18 이 정해지고, 뒤에 무엇을 놓아도 바뀌지 않는다. 그래서 늘어놓는 도중에 센다:
 * 걸린 수가 0 이면 남는 후보, 1 이면 *까닭이 하나뿐인 빠진 후보*, 2 가 되면 더 늘어놓지 않는다.
 */
export function queryLineTable(
  spec: LinkSpec, L: number,
  opts: { kept?: number; nearMiss?: number; clauses?: readonly ClauseId[] } = {},
): LineTableResult {
  const maxKept = opts.kept ?? MAX_KEPT_ROWS, maxNear = opts.nearMiss ?? MAX_NEAR_MISS_ROWS;
  const clauses = [...(opts.clauses ?? ALL_CLAUSES)];
  const on = (c: ClauseId) => clauses.includes(c);
  const T = spec.parentCount * spec.parentRate;
  const s = spec.childCount * spec.childRate - T;
  const cap = spec.lineCap;
  const found: Cut[][] = [];
  let keptCount = 0, nearMissCount = 0, keptTruncated = false, nearMissTruncated = false;
  const take = (cuts: Cut[], violations: number) => {
    if (violations === 0) { keptCount++; if (keptCount > maxKept) keptTruncated = true; else found.push(cuts); }
    else { nearMissCount++; if (nearMissCount > maxNear) nearMissTruncated = true; else found.push(cuts); }
  };
  if (L === 1) {
    // 줄 하나 — 나뉘는 곳이 없다. 양은 부모가 다 받으면 합 T, 아니면 0 보다 크기만 하다
    const short = on("C1") && on("U10") && s < -1e-9;
    const over = on("C1") && on("C2") && T > cap + 1e-9;
    if (!short && !over) take([], 0);
  } else if (L > 1) {
    // 줄 둘부터는 줄이 나뉘는 곳이 머신 칸의 어디인가로 후보를 가른다 — 그 칸을 C1 · U10 이 정한다
    if (!on("C1") || !on("U10")) throw new Error("줄 둘부터는 *부모는 다 받는다* · *자식 한 대는 낼 수 있는 양까지* 가 걸려 있어야 한다 — 머신 칸을 이 둘이 정한다");
    const capOn = on("C2"), c4On = on("C4"), r18On = on("R18");
    const PC = parentClasses(spec), QC = childClasses(spec, s);
    const picked: CutClass[][] = [];
    const cutsOf = () => picked.map(([a, b]) => ({ parent: a.side, child: b.side }));
    // `r18` 은 머신마다 줄 둘에 걸린 수 · `c4` 는 줄마다 작은 몫 하나에 걸린 줄 수
    const rec = (r18: number, c4: number) => {
      const k = picked.length, prev = picked[k - 1];
      const budget = nearMissTruncated ? 0 : 1;
      if (k === L - 1) {
        const cuts = cutsOf();
        const last = c4On && smallsOn(cuts[k - 1], undefined) > 1 ? 1 : 0; // 마지막 줄
        if (r18 + c4 + last <= budget) take(cuts, r18 + c4 + last);
        return;
      }
      for (const P of PC) {
        if (!after(P, prev?.[0])) continue;
        if (capOn && (P.hi < T - cap * (L - 1 - k) || (prev && P.lo > prev[0].hi + cap) || (!prev && P.lo > cap))) continue;
        for (const Q of QC) {
          if (!after(Q, prev?.[1])) continue;
          if (Q.hi < P.lo || Q.lo > P.hi) continue;
          picked.push([P, Q]);
          const cuts = cutsOf();
          const here = cuts[k], above = cuts[k - 1];
          const r = r18 + (r18On && above ? threeLineMachines(above, here) : 0);
          const c = c4 + (c4On && smallsOn(above, here) > 1 ? 1 : 0);
          if (r + c <= budget && stands(spec, L, cuts, capOn)) rec(r, c);
          picked.pop();
          if (keptTruncated && nearMissTruncated) return;
        }
      }
    };
    rec(0, 0);
  }

  const candidates: CandidateRow[] = [], lines: LineRow[] = [];
  found.forEach((cuts, id) => {
    const view = selectColumns(spec, L, cuts);
    candidates.push({ id, lineCount: L, cuts, straddles: view.straddles, removed: where(cuts, view, clauses) });
    for (const ln of view.lines) lines.push({ candidate: id, ...ln });
  });
  return { spec, lineCount: L, keptCount, nearMissCount, keptTruncated, nearMissTruncated, clauses, candidates, lines };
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
  const straddles = cuts.reduce((t, c) => t + (c.parent.kind === "inside" ? 1 : 0) + (c.child.kind === "inside" ? 1 : 0), 0);
  return { lines, straddles };
}

// ── WHERE ────────────────────────────────────────────────────────────────────

const who = (end: "child" | "parent", machine: number) => `${end === "child" ? "자식" : "부모"} ${machine}`;

/** 빠진 까닭은 화면에 그대로 나간다 — 정의 문서의 번호(C4 · R18) 없이 무엇이 어디서 걸렸나를 문장으로 쓴다 */
function where(cuts: Cut[], view: { lines: LineView[] }, clauses: readonly ClauseId[]): Removal[] {
  const out: Removal[] = [];
  if (clauses.includes("R18")) {
    for (let k = 1; k < cuts.length; k++) {
      for (const end of ["parent", "child"] as const) {
        const a = cuts[k - 1][end], b = cuts[k][end];
        if (a.kind === "inside" && b.kind === "inside" && a.i === b.i) {
          out.push({ rule: "R18", text: `주고받는 줄이 셋인 머신이 있다: ${who(end, a.i + 1)}(줄 ${k} · ${k + 1} · ${k + 2}) — 머신마다 줄은 둘까지` });
        }
      }
    }
  }
  if (clauses.includes("C4")) {
    for (const ln of view.lines) {
      if (ln.smalls.length > 1) {
        out.push({
          rule: "C4", line: ln.line,
          text: `줄 ${ln.line} 의 작은 몫이 ${ln.smalls.length} 개다(${ln.smalls.map((x) => who(x.end, x.machine)).join(" · ")}) — 줄마다 작은 몫은 자식 쪽과 부모 쪽을 합쳐 하나까지`,
        });
      }
    }
  }
  return out;
}

// ── 부등식 — 줄 k 까지의 품목 누적 양 x 와 자식 경계의 덜 낸 몫 z 에 대해 ────────
//
// 자식 c 대까지 낸 양 y(c) = c·p − z(c), 0 = z(0) ≤ z(1) ≤ … ≤ z(M) = s(남는 몫). 자식마다 많아야 p · 합이 맞는다 — U10 의 전부다.
// 변수 — x(줄 1 ~ L−1 까지의 품목 누적 양 — 나뉘는 곳마다 하나) · z(1 ~ M−1) · ε. *<* 는 ε 를 두어 ε 를 가장 크게 하고, ε > 0 이면 엄격한 부등식이 풀린다.

type Var = { x: number } | { z: number } | "e";
type Term = readonly [Var, number];

class Model {
  readonly A: number[][] = [];
  readonly b: number[] = [];
  readonly n: number;
  private readonly K: number;
  private readonly M: number;
  private readonly s: number;
  constructor(K: number, M: number, s: number) {
    this.K = K; this.M = M; this.s = s;
    this.n = K + Math.max(0, M - 1) + 1;
  }
  /** 변수의 열 번호 — z(0) · z(M) 은 수(열 없음): `null` 과 그 값 */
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
    this.le(terms.map(([v, a]) => [v, -a] as const), -rhs);
  }
  /** 식(변수 항 + 수)의 가장 큰 값 — 풀 수 없으면 −∞ */
  max(terms: readonly Term[], constant = 0): number {
    const { row, constant: c0 } = this.vector(terms);
    return lpMax(this.A, this.b, row) + c0 + constant;
  }
}

/** 나뉘는 곳 `cuts`(위에서부터 · 앞의 몇 개만이어도 된다)의 부등식. `capOn` — 줄 하나는 줄 상한까지(C2)를 넣나 */
function modelOf(spec: LinkSpec, L: number, cuts: readonly Cut[], capOn: boolean): Model {
  const { parentRate: d, childCount: M, childRate: p, lineCap: cap } = spec;
  const T = spec.parentCount * d, s = M * p - T, K = cuts.length;
  const m = new Model(K, M, s);
  const x = (k: number): Var => ({ x: k }), z = (c: number): Var => ({ z: c });
  for (let k = 0; k < K; k++) {
    const { parent: P, child: Q } = cuts[k];
    if (k === 0) { m.le([[x(0), -1], ["e", 1]], 0); if (capOn) m.le([[x(0), 1]], cap); }
    else { if (capOn) m.le([[x(k), 1], [x(k - 1), -1]], cap); m.le([[x(k - 1), 1], [x(k), -1], ["e", 1]], 0); }
    const lo = P.i * d, mid = lo + d / 2, hi = lo + d;
    if (P.kind === "boundary") m.eq([[x(k), 1]], lo);
    else if (P.small === "up") { m.le([[x(k), -1], ["e", 1]], -lo); m.le([[x(k), 1]], mid); }
    else { m.le([[x(k), -1]], -mid); m.le([[x(k), 1], ["e", 1]], hi); }
    if (Q.kind === "boundary") m.eq([[x(k), 1], [z(Q.i), 1]], Q.i * p);
    else {
      const c = Q.i + 1;
      m.le([[x(k), -1], [z(c - 1), -1], ["e", 1]], -(c - 1) * p);
      m.le([[x(k), 1], [z(c), 1], ["e", 1]], c * p);
      if (Q.small === "up") m.le([[x(k), 2], [z(c - 1), 1], [z(c), 1]], (2 * c - 1) * p);
      else m.le([[x(k), -2], [z(c - 1), -1], [z(c), -1]], -(2 * c - 1) * p);
    }
  }
  if (K > 0) {
    m.le([[x(K - 1), 1], ["e", 1]], T);
    if (capOn) m.le([[x(K - 1), -1]], cap * (L - K) - T);
  }
  for (let c = 2; c <= M - 1; c++) m.le([[z(c - 1), 1], [z(c), -1]], 0);
  if (M > 1) m.le([[z(M - 1), 1]], s);
  m.le([["e", 1]], 1);
  return m;
}

function stands(spec: LinkSpec, L: number, cuts: readonly Cut[], capOn: boolean): boolean {
  return modelOf(spec, L, cuts, capOn).max([["e", 1]]) > EPS_STAND;
}

// ── 양의 범위 — 행을 펼칠 때만 잰다 ─────────────────────────────────────────────

const round = (v: number) => Math.round(v * 1e6) / 1e6;

/**
 * split belt 후보 하나의 줄마다 · 줄의 머신마다 양의 범위 — 건 절(`clauses`)까지의 부등식에서.
 * 범위의 끝은 엄격한 부등식의 닫힘이다 — 정확히 반인 자리는 두 읽기가 다 그 끝을 갖는다.
 * 부모는 다 받는다(C1) · 자식 한 대는 낼 수 있는 양까지(U10)가 걸려 있어야 잰다 — 아니면 양은 *0 보다 크다* 뿐이라 부르는 쪽이 적는다.
 */
export function amountsOf(spec: LinkSpec, L: number, cuts: readonly Cut[], clauses: readonly ClauseId[] = ALL_CLAUSES): CandidateAmounts {
  const { parentRate: d, childRate: p } = spec;
  const T = spec.parentCount * d, K = cuts.length;
  const m = modelOf(spec, L, cuts, clauses.includes("C2"));
  const range = (terms: Term[], constant: number): Range => {
    const hi = m.max(terms, constant);
    const lo = -m.max(terms.map(([v, a]) => [v, -a] as const), -constant);
    return [round(lo), round(hi)];
  };
  // 줄 k + 1 까지의 품목 누적 양(나뉘는 곳 k 의 값) — k = −1 은 0, k = K 는 합
  const cutAt = (k: number): { terms: Term[]; c: number } =>
    k < 0 ? { terms: [], c: 0 } : k >= K ? { terms: [], c: T } : { terms: [[{ x: k }, 1]], c: 0 };
  const diff = (hi: { terms: Term[]; c: number }, lo: { terms: Term[]; c: number }) =>
    range([...hi.terms, ...lo.terms.map(([v, a]) => [v, -a] as const)], hi.c - lo.c);

  const lines: Range[] = [];
  const cumulative: Range[] = [];
  const machines = new Map<string, Range>();
  for (let k = 0; k < K; k++) cumulative.push(diff(cutAt(k), cutAt(-1)));
  for (let k = 0; k < L; k++) {
    lines.push(diff(cutAt(k), cutAt(k - 1)));
    const top = cuts[k - 1], bot = cuts[k];
    for (const end of ["parent", "child"] as const) {
      const count = end === "parent" ? spec.parentCount : spec.childCount;
      const t = top?.[end], b = bot?.[end];
      const first = t ? t.i : 0, last = b ? (b.kind === "boundary" ? b.i - 1 : b.i) : count - 1;
      for (let j = first; j <= last; j++) {
        // 머신 j 의 구간 — 부모 [j·d, (j+1)·d] · 자식 [y(j), y(j+1)], y(c) = c·p − z(c)
        const edge = (c: number) => end === "parent"
          ? { terms: [] as Term[], c: c * d }
          : { terms: [[{ z: c }, -1]] as Term[], c: c * p };
        const lo = t?.kind === "inside" && t.i === j ? cutAt(k - 1) : edge(j);
        const hi = b?.kind === "inside" && b.i === j ? cutAt(k) : edge(j + 1);
        machines.set(`${k + 1}:${end}:${j + 1}`, diff(hi, lo));
      }
    }
  }
  return { lines, cumulative, machines };
}

/** 줄 L 개에 남는 split belt 후보가 있나 — 하나를 찾으면 멈춘다 */
export function standsAt(spec: LinkSpec, L: number, clauses: readonly ClauseId[] = ALL_CLAUSES): boolean {
  return queryLineTable(spec, L, { kept: 1, nearMiss: 0, clauses }).keptCount > 0;
}

/** 줄 수를 가장 적은 것부터 올려 남는 후보가 있는 첫 줄 수 — 위 끝까지 없으면 null(O1) */
export function firstStandingLineCount(spec: LinkSpec): number | null {
  const { min, max } = lineCountBounds(spec);
  for (let L = min; L <= max; L++) if (standsAt(spec, L)) return L;
  return null;
}

export function fmt(v: number): string {
  return String(Math.round(v * 1000) / 1000);
}
