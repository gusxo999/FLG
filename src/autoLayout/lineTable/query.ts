/**
 * split belt 후보 목록 · 추가정보표 1 — 품목 하나, 줄 수 하나의 split belt 후보를 다 늘어놓고(split belt 후보 목록), split belt 후보마다
 * 양의 부등식을 셈한다(추가정보표 1 — 읽을 때). 두 표의 꼴과 지금 드는 행이 무엇인가는 [types.ts](./types.ts) 머리.
 *
 * 목록은 레시피 · 머신 · 벨트가 다 정해진 데서 선다(사용자 2026-11-11). 부모는 받는 합을 다 받고 · 자식은 한 대가 낼 수 있는 양까지 ·
 * 줄은 줄 상한까지 · 작은 몫을 주고받는 머신은 그 줄의 하류 끝(C3) — 이것이 split belt 후보의 부등식이고, 요구가 아니라 split belt 후보가
 * 무엇인가다(앞의 셋은 너무 당연해 화면에 따로 적지 않는다 — 사용자 2026-11-11 · C3 은 차례를 칸으로 들며 정의에 들었다 — 2026-11-12).
 * 요구는 이 목록 위에 더한다. 보류한 요구(줄마다 작은 몫 · 머신마다 줄 둘 · 줄 수가 적은 것 · 한 대의 양 ≤ 줄 상한)는
 * 다시 필수인지 따지기로 해 걷었다(사용자 2026-11-10 · 11-11 — 문서에만 남긴다. `tempPlanDocs/줄-표/줄-표.md` §2.3).
 *
 *   FROM    줄 L 개로 나누는 길을 다 늘어놓는다. 이웃한 두 줄이 나뉘는 곳마다 부모 쪽 · 자식 쪽에서 어디인가(머신 사이 · 어느 머신 안)와,
 *           머신 안이면 그 머신을 하류 끝에 둔 줄(위 줄 · 아래 줄 · 둘 다 — [CutSide])의 조합이 줄마다 벨트가 지나는 차례를 정한다.
 *           줄 한 끝에서 위 끝 머신과 아래 끝 머신이 다 하류 끝이어야 하는 조합(옛 *충돌*)은 맞는 차례가 없어 생기지 않는다.
 *           어느 걸친 머신의 작은 몫에도 묶이지 않은 줄 끝은 두 차례(아래로 · 위로)를 따로 split belt 후보로 늘어놓는다(사용자 2026-11-12).
 *           위의 부등식이 그 split belt 후보의 영역이다 — 영역이 빈 조합은 split belt 후보가 아니다([lpMax]).
 *           나뉘는 곳 둘 이상이 한 머신 안에 떨어지면 그 머신은 줄 셋 이상과 주고받아 작은 몫이 정의되지 않는다 — 그 곳들은 `none` 하나로 센다.
 *   split belt 후보 목록의 칸 (가) — 줄 수 · 줄마다 From · To 의 머신 번호를 벨트가 지나는 차례대로. 늘어놓는 데 쓴 나뉘는 곳(`Cut`)은 칸이 아니다 —
 *           양의 부등식이 쓸 때 짓는 정보에서 되읽는다([cutsOf]).
 *   추가정보표 1 의 칸 (나) — Cumulative 칸 · 양 칸 · 묶임([extraInfo1Of]). 읽을 때 셈한다.
 *   셈한 칸  작은 몫([smallsOf] — 두 표를 함께 읽는다) · 걸친 머신 수([straddlesOf] — split belt 후보 목록만) · 흐름([flowOf]) — 읽을 때 셈한다.
 */
import { lpMax } from "./lp";
import type {
  Bound, CandidateAmounts, CandidateList, CandidateRow, Cut, CutSide, EndFlow, ExtraInfo1Row, LineRow, LinkSpec, Range, SmallShare, Tie,
} from "./types";

/** 담는 split belt 후보 수의 한도 — 넘으면 멈추고 `keptTruncated` 로 알린다 */
export const MAX_KEPT_ROWS = 2000;
/** *< 는 여유 ε* 의 문턱 — ε 를 가장 크게 해서 이보다 크면 엄격한 부등식이 풀린다 */
const EPS_STAND = 1e-7;

/**
 * 가장 적은 줄 수 — 받는 합 ÷ 줄 상한을 올림(줄 하나는 줄 상한까지에서 따라 나온다). 이보다 적은 줄 수에는 split belt 후보가 없다.
 * 이 줄 수에 split belt 후보가 있다는 뜻은 아니다 — 작은 몫을 주고받는 머신을 하류 끝에 두는 차례가 없으면 빈다(U11 의 줄 셋). 위 끝은 없다
 */
export function minLineCount(spec: LinkSpec): number {
  const T = spec.parentCount * spec.parentRate;
  return Math.max(1, Math.ceil(T / spec.lineCap - 1e-9));
}

// ── FROM ─────────────────────────────────────────────────────────────────────

interface CutClass { pos: number; side: CutSide; lo: number; hi: number }

const SMALLS = ["up", "down", "both", "none"] as const;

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
 * 줄 한 끝의 차례 — 그 끝의 위 · 아래로 나뉘는 곳(`top` · `bot`)이 끝 머신에게 요구하는 것에서. 걸친 머신이 이 줄을 하류 끝으로 삼아야 하면
 * (`top` 이 down · both — 위 끝 머신, `bot` 이 up · both — 아래 끝 머신) 그 머신이 마지막이 되는 쪽, 상류 끝이어야 하면 반대쪽이다.
 * 맞는 차례가 없으면 null(두 끝 머신이 다 하류 끝이어야 하거나 다 상류 끝이어야 할 때 · 한 대뿐인데 상류 끝이어야 할 때),
 * 요구가 없으면 `free`(두 차례가 다 split belt 후보다).
 */
function endFlowOf(count: number, top: CutSide | undefined, bot: CutSide | undefined): EndFlow | "free" | null {
  const first = top ? top.i : 0, last = bot ? (bot.kind === "boundary" ? bot.i - 1 : bot.i) : count - 1;
  const t = top?.kind === "inside" && top.small !== "none" ? (top.small === "up" ? "upstream" : "downstream") : null;
  const b = bot?.kind === "inside" && bot.small !== "none" ? (bot.small === "down" ? "upstream" : "downstream") : null;
  // 한 대뿐이면 그 머신이 늘 하류 끝이다 — 상류 끝이어야 하는 읽기는 같은 짓는 정보의 `both` 와 겹쳐 세지 않는다
  if (last === first) return t === "upstream" || b === "upstream" ? null : "—";
  const fromTop: EndFlow | null = t === "downstream" ? "위로" : t === "upstream" ? "아래로" : null;
  const fromBot: EndFlow | null = b === "downstream" ? "아래로" : b === "upstream" ? "위로" : null;
  if (fromTop && fromBot && fromTop !== fromBot) return null;
  return fromTop ?? fromBot ?? "free";
}

type Flows = Record<"child" | "parent", (EndFlow | "free")[]>;

function flowsOf(spec: LinkSpec, L: number, cuts: readonly Cut[]): Flows | null {
  const out: Flows = { child: [], parent: [] };
  for (const end of ["child", "parent"] as const) {
    const count = end === "child" ? spec.childCount : spec.parentCount;
    for (let k = 0; k < L; k++) {
      const f = endFlowOf(count, cuts[k - 1]?.[end], cuts[k]?.[end]);
      if (f === null) return null;
      out[end].push(f);
    }
  }
  return out;
}

/**
 * 줄 L 개의 split belt 후보 목록 — 부모는 받는 합을 다 받고 · 자식은 한 대가 낼 수 있는 양까지 · 줄은 줄 상한까지 · 작은 몫의 머신은 하류 끝이
 * 늘 걸려 있다(split belt 후보가 무엇인가). 차례는 나뉘는 곳을 위에서부터(부모 쪽 자리 먼저, 그 안에서 자식 쪽), 같은 나뉘는 곳 안에서는
 * 자유인 끝을 줄 1 의 From 부터 아래로 → 위로 — 이름 *줄 수 L - n* 의 n 이 이 차례다.
 */
export function listCandidates(spec: LinkSpec, L: number, opts: { kept?: number } = {}): CandidateList {
  const maxKept = opts.kept ?? MAX_KEPT_ROWS;
  const T = spec.parentCount * spec.parentRate;
  const s = spec.childCount * spec.childRate - T;
  const cap = spec.lineCap;
  const candidates: CandidateRow[] = [];
  let keptCount = 0, keptTruncated = false;
  /** 나뉘는 곳이 다 정해진 조합 하나 — 자유인 끝마다 두 차례로 펼친다 */
  const take = (cuts: Cut[]) => {
    const flows = flowsOf(spec, L, cuts);
    if (!flows) return;
    const free: { k: number; end: "child" | "parent" }[] = [];
    for (let k = 0; k < L; k++) for (const end of ["child", "parent"] as const) if (flows[end][k] === "free") free.push({ k, end });
    for (let bits = 0; bits < 2 ** free.length; bits++) {
      keptCount++;
      if (keptCount > maxKept) { keptTruncated = true; return; }
      const f = { child: [...flows.child], parent: [...flows.parent] };
      free.forEach((x, j) => { f[x.end][x.k] = (bits >> (free.length - 1 - j)) & 1 ? "위로" : "아래로"; });
      candidates.push({ id: candidates.length, lineCount: L, lines: linesOf(spec, L, cuts, f as Record<"child" | "parent", EndFlow[]>) });
    }
  };
  if (s < -1e-9) {
    // 자식이 모자란다 — 줄 수와 상관없이 split belt 후보가 없다
  } else if (L === 1) {
    if (T <= cap + 1e-9) take([]);
  } else if (L > 1) {
    const PC = parentClasses(spec), QC = childClasses(spec, s);
    const picked: CutClass[][] = [];
    const cutsOf = () => picked.map(([a, b]) => ({ parent: a.side, child: b.side }));
    const { parentCount: N, childCount: M } = spec;
    const rec = () => {
      const k = picked.length, prev = picked[k - 1], pp = picked[k - 2];
      if (k === L - 1) {
        // 마지막 줄 — 위로 나뉘는 곳만 있다
        if (sideEnds(pp?.[0].side, prev[0].side) && sideEnds(pp?.[1].side, prev[1].side)
          && endFlowOf(N, prev[0].side, undefined) !== null && endFlowOf(M, prev[1].side, undefined) !== null) take(cutsOf());
        return;
      }
      for (const P of PC) {
        if (!after(P, prev?.[0])) continue;
        if (!sideFits(pp?.[0].side, prev?.[0].side, P.side)) continue;
        if (P.hi < T - cap * (L - 1 - k) || (prev && P.lo > prev[0].hi + cap) || (!prev && P.lo > cap)) continue;
        // 이 나뉘는 곳 바로 위의 줄 — 부모 쪽의 위 · 아래 나뉘는 곳이 다 정해졌다. 맞는 차례가 있나
        if (endFlowOf(N, prev?.[0].side, P.side) === null) continue;
        for (const Q of QC) {
          if (!after(Q, prev?.[1])) continue;
          if (!sideFits(pp?.[1].side, prev?.[1].side, Q.side)) continue;
          if (Q.hi < P.lo || Q.lo > P.hi) continue;
          if (endFlowOf(M, prev?.[1].side, Q.side) === null) continue;
          picked.push([P, Q]);
          if (stands(spec, L, cutsOf())) rec();
          picked.pop();
          if (keptTruncated) return;
        }
      }
    };
    rec();
  }
  return { spec, lineCount: L, keptCount, keptTruncated, candidates };
}

// ── split belt 후보 목록의 칸 (가) — 줄마다 From · To 의 머신과 차례 ────────────────────────

/** 줄마다 한 끝의 첫 · 끝 머신(0 부터 · 위에서부터) */
function spansOf(count: number, L: number, cuts: readonly Cut[], end: "child" | "parent"): { first: number; last: number }[] {
  return Array.from({ length: L }, (_, k) => {
    const top = cuts[k - 1]?.[end], bot = cuts[k]?.[end];
    return { first: top ? top.i : 0, last: bot ? (bot.kind === "boundary" ? bot.i - 1 : bot.i) : count - 1 };
  });
}

/** 줄마다 From · To 의 머신 번호(1 부터) — 벨트가 지나는 차례대로(위로 흐르면 아래의 머신부터) */
function linesOf(spec: LinkSpec, L: number, cuts: readonly Cut[], flows: Record<"child" | "parent", EndFlow[]>): LineRow[] {
  const spans = { child: spansOf(spec.childCount, L, cuts, "child"), parent: spansOf(spec.parentCount, L, cuts, "parent") };
  const order = (end: "child" | "parent", k: number): number[] => {
    const { first, last } = spans[end][k];
    const out = Array.from({ length: last - first + 1 }, (_, j) => first + j + 1);
    return flows[end][k] === "위로" ? out.reverse() : out;
  };
  return Array.from({ length: L }, (_, k) => ({ line: k + 1, from: order("child", k), to: order("parent", k) }));
}

/**
 * 짓는 정보에서 나뉘는 곳을 되읽는다 — 양의 부등식이 쓰는 꼴(split belt 후보 목록의 칸이 아니다). 늘어놓을 때 쓴 나뉘는 곳과 같다.
 * 이웃한 두 줄의 같은 끝에서 위 줄의 가장 아래 머신과 아래 줄의 가장 위 머신이 같으면 그 머신 안(걸친다), 다르면 머신 사이다.
 * 머신 안이면 그 머신을 하류 끝(차례의 마지막)에 둔 줄로 C3 의 몫을 정한다 — 줄 셋 이상과 주고받으면 `none`.
 */
export function cutsOf(cand: CandidateRow): Cut[] {
  const out: Cut[] = [];
  for (let k = 0; k + 1 < cand.lines.length; k++) {
    const side = (end: "from" | "to"): CutSide => {
      const upper = cand.lines[k][end], lower = cand.lines[k + 1][end];
      const upLast = Math.max(...upper), lowFirst = Math.min(...lower);
      if (upLast < lowFirst) return { kind: "boundary", i: lowFirst - 1 };
      if (linesTouching(cand, end, upLast).length > 2) return { kind: "inside", i: upLast - 1, small: "none" };
      const upperDown = upper[upper.length - 1] === upLast, lowerDown = lower[lower.length - 1] === upLast;
      return { kind: "inside", i: upLast - 1, small: upperDown && lowerDown ? "both" : upperDown ? "up" : "down" };
    };
    out.push({ parent: side("to"), child: side("from") });
  }
  return out;
}

// ── 셈한 칸 ───────────────────────────────────────────────────────────────────

/** 한 끝의 흐름 — 차례에서 셈으로 나온다. 한 대면 —, 위의 머신부터면 아래로 */
export function flowOf(order: readonly number[]): EndFlow {
  return order.length <= 1 ? "—" : order[0] < order[order.length - 1] ? "아래로" : "위로";
}

/** 한 끝의 머신 하나가 주고받는 줄 번호 전부 — 둘이면 걸침, 셋 이상이면 작은 몫이 정의되지 않는다 */
export function linesTouching(cand: CandidateRow, end: "from" | "to", machine: number): number[] {
  return cand.lines.filter((ln) => ln[end].includes(machine)).map((ln) => ln.line);
}

/** 걸친 머신 수 — 두 줄 이상과 주고받는 머신(줄 셋과 주고받아도 한 대), 두 끝 합쳐. From · To 에서 셈으로 나온다 */
export function straddlesOf(cand: CandidateRow): number {
  const straddled = new Set<string>();
  for (const end of ["from", "to"] as const) {
    for (const ln of cand.lines) for (const m of ln[end]) if (linesTouching(cand, end, m).length > 1) straddled.add(`${end}${m}`);
  }
  return straddled.size;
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

/**
 * 나뉘는 곳 `cuts`(위에서부터 · 앞의 몇 개만이어도 된다)의 부등식 — split belt 후보가 무엇인가의 부등식이 다 든다.
 * 걸친 머신의 작은 몫(C3)은 `up` 이면 위 줄의 몫 ≤ 반, `down` 이면 아래 줄의 몫 ≤ 반이다. `both` 는 둘의 합집합이라 조건이 없고 `none` 과 같다
 * — 두 반쪽이 가운데에서 맞닿아 합친 영역이 부등식 하나로 남는다.
 */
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
 * split belt 후보 하나의 줄마다 · 줄의 머신마다 양의 닫힌 범위. 범위의 끝은 엄격한 부등식의 닫힘이다 — 끝을 넣나 빼나는 추가정보표 1([extraInfo1Of]) 이 가린다. 화면(축 · 줄 기록)이 쓴다.
 */
export function amountsOf(spec: LinkSpec, cand: CandidateRow): CandidateAmounts {
  const L = cand.lineCount, cuts = cutsOf(cand);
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

// ── 추가정보표 1 — split belt 후보의 부등식 · 끝없는 할당 표를 칸으로 ───────────────────

/**
 * 추가정보표 1 의 행 — split belt 후보 하나의 부등식: Cumulative 칸(줄 k 까지의 누적 양 · 마지막 줄까지)과 양 칸, 끝을 넣나 빼나까지. 그리고 칸마다의 범위만으로는 모자란 곳:
 * 누적 칸 둘이 함께 움직여 둘의 차(그 사이 줄들의 양)가 줄 상한 · 0 보다 크다 · 머신 칸으로 따로 묶이는 곳(사용자 2026-11-10 초안 3 — *묶임*).
 * 끝은 닫힘에서 재고, 그 끝에 닿을 수 있나는 끝을 조건으로 더해 엄격한 부등식이 여전히 풀리나로 가린다.
 */
export function extraInfo1Of(spec: LinkSpec, cand: CandidateRow): ExtraInfo1Row {
  const L = cand.lineCount, cuts = cutsOf(cand);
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
  return { id: cand.id, cumulative, lines, ties };
}

// ── 셈한 칸 — 작은 몫 ──────────────────────────────────────────────────────────

/**
 * 걸친 머신마다 작은 몫이 어느 줄인가 — 차례(split belt 후보 목록)와 양의 범위(추가정보표 1)를 함께 읽어 셈으로 나온다(두 표의 칸이 아니다 — 사용자 2026-11-12).
 * 두 줄 가운데 한 줄만 그 머신을 하류 끝에 두면(`up` · `down`) 그 줄이다. 두 줄 다 하류 끝에 두면(`both`) 양의 범위 안에서 어느 쪽이
 * 적을 수 있나를 본다 — 위 줄의 몫 − 아래 줄의 몫 ≤ 0 이 되는 할당 표가 있나 · ≥ 0 이 되는 할당 표가 있나(정확히 반이면 두 쪽 다 — U9).
 * 줄 셋 이상과 주고받는 머신(`none`)은 작은 몫이 정의되지 않아 들지 않는다.
 */
export function smallsOf(spec: LinkSpec, cand: CandidateRow): SmallShare[] {
  const L = cand.lineCount, cuts = cutsOf(cand);
  const { parentRate: d, childRate: p } = spec;
  const m = modelOf(spec, L, cuts);
  /** 영역 안에 `terms + c ≤ 0` 인 할당 표가 있나 */
  const can = (terms: readonly Term[], c: number) => {
    const m2 = m.copy();
    m2.le(terms, -c + 1e-9);
    return m2.max([["e", 1]]) > EPS_STAND;
  };
  const out: SmallShare[] = [];
  cuts.forEach((cut, k) => {
    for (const end of ["parent", "child"] as const) {
      const s = cut[end];
      if (s.kind !== "inside" || s.small === "none") continue;
      let onUpper = s.small !== "down", onLower = s.small !== "up";
      if (s.small === "both") {
        // 위 줄의 몫 − 아래 줄의 몫 — 부모 i: (x − i·d) − ((i + 1)·d − x) · 자식 c = i + 1: (x − y(c − 1)) − (y(c) − x), y(c) = c·p − z(c)
        const x: Var = { x: k };
        const diff: Expr = end === "parent"
          ? { terms: [[x, 2]], c: -(2 * s.i + 1) * d }
          : { terms: [[x, 2], [{ z: s.i }, 1], [{ z: s.i + 1 }, 1]], c: -(2 * s.i + 1) * p };
        onUpper = can(diff.terms, diff.c);
        onLower = can(neg(diff.terms), -diff.c);
      }
      out.push({ end, machine: s.i + 1, upper: k + 1, onUpper, onLower });
    }
  });
  return out;
}

export function fmt(v: number): string {
  return String(Math.round(v * 1000) / 1000);
}
