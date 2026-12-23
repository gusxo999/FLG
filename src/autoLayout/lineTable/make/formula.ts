/**
 * 경우의 수 식 — The Rule 마다 *경우의 수를 만드는 식* 을 짓는다(계획 tempPlanDocs/경우의-수-식/ · 정의는 그 폴더 정의.md).
 *
 * 식은 수 · 연산의 나무([Expr])이고, 식 속 수마다 출처([FormulaNumber] — 이름 · 어디서 온 수인가 · 어떻게 나왔나 · 식으로 나왔으면 그 식)를 든다.
 * 처음 식은 끝마다 · The Belt Line 마다 Visit Sequence 하나를 고른 곱이다 — (s_c × … × s_c) × (s_p × … × s_p), The Belt Line 수만큼씩.
 * The Rule 의 정의는 앞 식을 받아 새 식을 낸다. 셈(시험 전용 잣대 `../ruler/machine.ts` 의 `widen`)을 보지 않고 규칙의 뜻만 읽는다 — 셈과 같은 수에 닿는지는 시험이 대조한다.
 * 셈의 차례(머신 Unit 을 하나씩 본다)를 식에 들이지 않는다 — 식은 그 The Rule 이 읽는 것으로 경우를 묶는다(2026-11-30 — 머신마다 나눈 첫 정의를 걷은 까닭은 정의.md §3.4).
 * 경우(The Belt Line 마다 Visit Sequence 를 고른 짝)를 하나씩 만들지 않는다 — 읽는 것은 변수와 Option Table 의 행(Visit Sequence)이다.
 * 수는 bigint 다 — 처음 식이 2^53 을 쉽게 넘는다(머신 12 대 · The Belt Line 다섯이면 만드는 쪽만 8,178^5).
 *
 * 지금 있는 정의는 The Interim Rule *이어진 번호* · *한 끝에서 겹치지 않는다* · *두 끝 사이에서 교차하지 않는다* · *번호만 다른 것은 하나로*(2026-12-09 · 뜻마다 나눈 것은 2026-12-10)다(2026-11-30 사용자 — 규칙을 하나씩).
 * 다른 The Rule 은 미구현이다([FORMULA_RULES]).
 * **The Interim Rule 은 늘 켠다**(2026-12-07 — 방향 결정 평가를 초안 1 에 반영). 세 성질은 끄고 켜는 규칙이 아니라 작은 공간을 만드는 법이라,
 * 스위치로 두면 끈 꼴이 공간의 기본 뜻이 된다. 그래서 끈 꼴은 정의하지 않는다.
 * **같은 날 The Interim Rule 셋을 `Apply Order` 앞으로 옮겼다**(rules.ts 머리말) — The Small Share Rule 1 의 정의(이어진 번호 바로 뒤의 꼴을 받아
 * 지나가는 줄 수로 펼치고 D_k 를 닫힌 식으로 세던 것)는 받는 꼴이 바뀌어 걷었다. 번호만 다른 것은 하나로 뒤의 작은 공간 위에서 다시 짓는다.
 * 옛 정의는 커밋 58a3993 의 이 파일 `lastChildStep` 에 있다.
 */
import type { LinkSpec } from "../types";
import type { RuleId } from "./types";
import { visitSequences, type VisitSequence } from "./visit";

/** 식 — 수 하나 · 더하고 빼기(첫 항 ± 뒤 항) · 곱 · 거듭제곱 · 이항계수 C(top, bottom) · 계승 */
export type Expr =
  | { kind: "num"; id: string }
  | { kind: "add"; first: Expr; rest: { sign: 1 | -1; e: Expr }[] }
  | { kind: "mul"; factors: Expr[] }
  | { kind: "pow"; base: Expr; exp: Expr }
  | { kind: "binom"; top: Expr; bottom: Expr }
  | { kind: "fact"; of: Expr };

/**
 * 식 속 수가 어디서 왔나 — `value` 값 표의 받은 값(대수 · The Belt Line 수) · `option` Option Table 의 행을 셌다 ·
 * `made` 식이 새로 만든 수 · `counted` 식이 없어 셌다(변수까지 내려가는 식이 여기서 끊긴다) ·
 * `index` 식이 가리키는 차례(지나가는 줄 수 k 따위) · `constant` 규칙 속 상수
 */
export type NumberFrom = "value" | "option" | "made" | "counted" | "index" | "constant";

/** 식 속 수 하나의 출처 */
export interface FormulaNumber {
  /** 식 안에서 이 수를 가리키는 이름 — 같은 수는 같은 id 다(같은 4 라도 The child 쪽 · The parent 쪽은 다르다) */
  id: string;
  name: string;
  /** 식을 기호로 쓸 때의 짧은 이름 — 아래첨자는 `_` 뒤(`D_2` · `s_c`). 상수는 그 값이다 */
  sym: string;
  value: bigint;
  from: NumberFrom;
  /** 어떻게 나왔나 — 사람이 읽는 글 */
  how: string;
  /** 식으로 나왔으면 그 식 — 받은 값 · 상수 · 센 수는 null */
  def: Expr | null;
}

/**
 * 경우의 수 식 — 두 끝의 인수의 곱(`ends`), 또는 두 끝을 함께 센 식 하나(`joint`).
 * 두 끝을 함께 세는 것은 *두 끝 사이에서 교차하지 않는다*(2026-12-10)가 처음이다 — 두 끝의 차례를 함께 보므로 끝마다의 곱이 서지 않는다.
 * 다음 걸음(*번호만 다른 것은 하나로*)이 번호를 차례대로 매기면 두 끝이 다시 나뉘어 곱이 된다.
 */
export type CaseFormula =
  | {
    kind: "ends";
    /** 만드는 쪽(The child) 인수 */
    child: Expr;
    /** 쓰는 쪽(The parent) 인수 */
    parent: Expr;
    numbers: ReadonlyMap<string, FormulaNumber>;
  }
  | { kind: "joint"; joint: Expr; numbers: ReadonlyMap<string, FormulaNumber> };
/** 두 끝의 인수의 곱인 식 */
export type EndsFormula = Extract<CaseFormula, { kind: "ends" }>;

/** 정의 하나가 식을 바꾼 한 걸음 — 처음 식이면 `rule` 이 null */
export interface FormulaStep {
  rule: RuleId | null;
  /** 닿는 자리 */
  place: string;
  /** 바꾸는 꼴 — 기호 없이 말로 */
  form: string;
  /** 이 The Rule 이 읽는 값과 지운 값([RuleValues] — 2026-12-08). 아직 짓지 않은 정의 · 처음 식은 null */
  values: RuleValues | null;
  /** 받은 식을 이 정의가 읽는 묶음으로 다시 쓴 꼴 — 값은 받은 식과 같다. 묶음을 바꾸지 않는 정의는 null */
  regrouped: CaseFormula | null;
  /**
   * 두 끝을 함께 쓴 바뀐 꼴 — 받은 식(두 끝을 함께 센 식)과 같은 묶음이라 바뀐 자리를 견줄 수 있다. 값은 `formula` 와 같고, `formula` 는 이것을
   * 다음 걸음이 받는 꼴(두 끝의 인수의 곱)로 다시 쓴 것이다. 받은 식이 두 끝을 함께 센 식일 때만 둔다(번호만 다른 것은 하나로 · 2026-12-10)
   */
  jointForm: Expr | null;
  formula: CaseFormula;
  /** 만드는 법(임시용어) — 이 식이 세는 경우를 번호마다 하나씩 만든다 */
  making: Making;
}

/**
 * The Rule 이 읽는 값과 지운 값(2026-12-08). 식이 생긴 목적은 *규칙이 경우가 아니라 경우가 가진 값을 지운다* 를 보이는 것이다
 * (사용자 2026-11-29 · 12-01 도착점 · 12-07 — 계획 tempPlanDocs/경우의-수-식/CLAUDE.md 2026-12-08). 식은 지운 값의 *수* 를 받은 값에서 셈하고,
 * 이것은 그 수가 세는 값을 보인다.
 * **값을 늘어놓지 않고 조건제시법으로 예상한다**(2026-12-09 사용자 — *"처음부터 {N} 의 값을 전부 나열하지말고 예상만 하자 … 우리의 계산 방식도 이렇게 예상만 해야합니다"*).
 * 머신 k 대를 들르고 번호가 이어지는 모음은 `{t, t+1, …, t+k−1}` 하나의 조건제시법이고(t 는 가장 위 머신의 번호 — 2026-12-16 까지 N), t 가 1 부터 n − k + 1 까지라 수가 n − k + 1 이다 — 수는 그 t 의 범위에서 나온다.
 * 화면은 이 k 행을 보이지 않는다(2026-12-17 — 걸음 3 화면은 양 끝 번호 top · bottom 하나로 펼친다 · docs/auto-layout/lineTable/The-Rule-Book/contiguous.html §3). 행은 걸음 4 가 읽고, [runSets] 는 시험이 대조할 때 부른다. 지우는 모음은 *전부 − 남김* — 머신 k 대를 들르는 모음 전부 C(n, k) 에서 남기는 모음의 수를 뺀다.
 * 식의 g 도 빼기다(모음 전부 − 머신 하나 − 구간, k 를 가르지 않고 한 번에). 행을 다 더하면 g 와 같다.
 * 같은 날 묶는 법의 후보 넷(전부 − 남김 · 폭 · 처음 빈 곳 · 덩이 수)을 화면에 두었다가, 셈이 빼기라 *전부 − 남김* 만 남겼다(사용자 2026-12-09).
 * 옛 꼴(2026-12-08)은 모음을 모두 늘어놓아(2^n − 1 개) 묶음마다 여섯 개까지 적었다.
 */
export type RuleValues =
  /** 이어진 번호 — 끝마다 들르는 머신 수 k 로 묶은 모음. 옛 글 세 칸(읽는 값 · 읽지 않는 것 · 지우는 값)은 2026-12-09 사용자가 걷었다 — 표가 같은 것을 보인다 */
  | { kind: "sets"; ends: RuleValuesEnd[] }
  /** 한 끝에서 겹치지 않는다 — 끝마다 (머신 둘 이상을 들르는 줄 수 j, 자유 머신 수 f) 로 묶은 줄 조합([OverlapRow]) */
  | { kind: "overlap"; L: number; ends: OverlapEnd[] }
  /** 두 끝 사이에서 교차하지 않는다 — 두 끝을 함께, (줄 종류 · 칸 · 끼우는 자리 · 같은 쌍) 으로 묶은 경우([CrossRow]) */
  | { kind: "cross"; L: number; nc: number; np: number; rows: CrossRow[] }
  /** 번호만 다른 것은 하나로 — 같은 행의 번호를 뗀 수와, 번호를 뗀 뒤 끝마다 머신 둘 이상을 들르는 줄 수 j 로 묶은 사슬([ChainRow]) */
  | { kind: "number"; L: number; nc: number; np: number; rows: CrossRow[]; ends: ChainValuesEnd[] };
/** 번호만 다른 것은 하나로 — 번호를 뗀 뒤 한 끝의 사슬 표 */
export interface ChainValuesEnd {
  key: "c" | "p";
  who: string;
  n: number;
  rows: ChainRow[];
}
/**
 * 번호만 다른 것은 하나로 뒤 한 끝의 사슬 · 머신 둘 이상을 들르는 줄 수 j 의 행(2026-12-09 옛 두 끝에서 같은 차례 · 2026-12-10 세 걸음의 끝). 줄 k 가 두 끝에서 다 위에서 k 째면
 * 끝마다 줄 1 부터 차례로 늘어서 두 끝이 따로 선다. 이어진 번호 뒤 줄 하나는 구간 [가장 위, 가장 아래] 하나와
 * (머신 둘 이상이면) 들르는 쪽 둘 가운데 하나를 고른다. 그래서 한 끝의 줄 조합은 *어느 줄이 머신 둘 이상을 들르나 × 들르는 쪽 × 구간의 자리* 다.
 * 받은 꼴은 자리를 줄마다 따로 놓고(C(n, 2)^j × n^(L − j) — 더하면 (n²)^L), 이 규칙은 자리를 사슬로 묶는다
 * (가장 위₁ ≤ 가장 아래₁ ≤ 가장 위₂ ≤ … ≤ 가장 아래_L — 번호 L + j 개를 작아지지 않게, 그 가운데 j 곳은 커지게 → C(n + L − 1, L + j)).
 * 화면의 값 표와 계산 표 다가 이 행을 함께 쓴다 — 값 하나는 한 곳에서 셈한다.
 */
export interface ChainRow {
  j: number;
  /** 어느 줄이 그 j 개인가 — C(L, j) */
  lines: bigint;
  /** 들르는 쪽 — 2^j */
  orders: bigint;
  /** 받은 꼴의 자리 — 줄마다 따로 놓는다: C(n, 2)^j × n^(L − j) */
  freePlaces: bigint;
  /** 사슬의 자리 — C(n + L − 1, L + j) */
  places: bigint;
  /** 남는 줄 조합 수 — lines × orders × places */
  count: bigint;
}

/** 번호를 뗀 뒤 한 끝의 사슬의 행(번호만 다른 것은 하나로 — 옛 끝의 차례) — j = 0 … L(사슬에 자리가 없는 j 는 0 으로 남긴다 — 받은 꼴의 항과 하나씩 맞추려고) */
export function chainRows(n: number, L: number): ChainRow[] {
  const N = BigInt(n), LL = BigInt(L), runs = binomValue(N, 2n);
  return Array.from({ length: L + 1 }, (_, j) => {
    const J = BigInt(j), lines = binomValue(LL, J), orders = 2n ** J, places = binomValue(N + LL - 1n, LL + J);
    return { j, lines, orders, freePlaces: runs ** J * N ** (LL - J), places, count: lines * orders * places };
  });
}

/**
 * 값 표의 j 행을 펼친 항목 하나 — 한 끝의 줄 조합(틀 *사슬의 자리* 가 나타내는 값 · 화면이 펼칠 때만 만든다 — 셈은 쓰지 않는다).
 * 들르는 쪽은 번호가 커지는 쪽만 적는다(× 2^j 는 펼치지 않는다 — 규칙이 읽지 않는다).
 * `lines` 는 머신 둘 이상을 들르는 줄(1 부터), `cells` 는 펴진 칸(1 … n + L − 1), `seqs` 는 칸을 접어 되돌린 줄마다의 Visit Sequence.
 */
export interface ChainItem {
  lines: number[];
  cells: number[];
  seqs: number[][];
}

/** 0 … N − 1 에서 K 개를 고르는 조합 — 사전순으로 앞에서 limit 개까지 */
function combosUpTo(N: number, K: number, limit: number): number[][] {
  const out: number[][] = [], cur: number[] = [];
  const go = (from: number) => {
    if (out.length >= limit) return;
    if (cur.length === K) { out.push([...cur]); return; }
    for (let x = from; x <= N - (K - cur.length) && out.length < limit; x++) { cur.push(x); go(x + 1); cur.pop(); }
  };
  go(0);
  return out;
}
const run = (a: number, z: number) => Array.from({ length: z - a + 1 }, (_, k) => a + k);

/** 펴진 칸(1 … n + L − 1 에서 L + j 개)을 줄 조합으로 접는다: 줄 b(0 부터)의 번호에서 b 를 뺀다. `strict` 는 머신 둘 이상을 들르는 줄 */
function foldStretch(L: number, strict: ReadonlySet<number>, q: readonly number[]): number[][] {
  const out: number[][] = [];
  let t = 0;
  for (let b = 0; b < L; b++) {
    const top = q[t++] - b;
    out.push(strict.has(b) ? run(top, q[t++] - b) : [top]);
  }
  return out;
}

/** 값 표의 j 행을 펼친 항목 — 한 끝 · j. 어느 줄 × 펴진 칸, 앞에서 limit 개까지 */
export function stretchItems(n: number, L: number, j: number, limit: number): ChainItem[] {
  const out: ChainItem[] = [];
  for (const ls of combosUpTo(L, j, limit)) {
    const strict = new Set(ls);
    for (const c of combosUpTo(n + L - 1, L + j, limit - out.length)) {
      const q = c.map((v) => v + 1);
      out.push({ lines: ls.map((b) => b + 1), cells: q, seqs: foldStretch(L, strict, q) });
    }
    if (out.length >= limit) break;
  }
  return out;
}

/** 한 끝의 읽는 값 — 묶음(이어진 번호는 들르는 머신 수)마다 한 행 */
export interface RuleValuesEnd {
  key: "c" | "p";
  who: string;
  /** 그 끝의 머신 대수 */
  n: number;
  rows: RuleValuesRow[];
  /** 식 속 수 — 지운 값의 수 · 값 하나에 붙는 Visit Sequence 수 */
  goneId: string;
  ordersId: string;
}
export interface RuleValuesRow {
  /** 들르는 머신 수 k */
  size: number;
  /** 값(모음) 하나에 붙는 Visit Sequence 수 — 들르는 차례의 가짓수 */
  orders: number;
  /** 머신 k 대를 들르는 모음 전부 — C(n, k) */
  allCount: number;
  /** 남기는 모음 — 조건제시법 `{t, …, t+k−1}` 의 t = 1 … n − k + 1 */
  keptCount: number;
  /** 지우는 모음 — 전부 − 남김, C(n, k) − (n − k + 1) */
  goneCount: number;
}

/** 조건제시법 `{t, …, t+k−1}` 을 원소나열법으로 펼친다 — 머신 n 대에서 k 대를 들르고 번호가 이어지는 모음 전부(n − k + 1 개) */
export function runSets(n: number, k: number): number[][] {
  return Array.from({ length: Math.max(0, n - k + 1) }, (_, i) => Array.from({ length: k }, (_, j) => i + 1 + j));
}

/** 경우 하나의 줄 하나 — 두 끝의 Visit Sequence(들르는 머신 번호, 들르는 차례대로) */
export interface MadeLine {
  child: number[];
  parent: number[];
}

/**
 * 만드는 법(임시용어) — 번호(0 부터 그 끝의 인수 − 1 까지)마다, 그 끝의 인수가 세는 줄 조합 하나를 만든다. 서로 다른 번호는 서로 다른 조합이다.
 * 만든 뒤에 규칙을 확인하지 않는다 — 고르는 차례가 규칙을 지키게 짓는다(3판 §2.1 의 1.10 · 1.3).
 * 줄 조합은 The Belt Line 1 부터 차례로 Visit Sequence(들르는 머신 번호)를 적은 목록이다.
 */
export interface Making {
  /** 고르는 차례 — 사람이 읽는 글 */
  text: string;
  /** 끝마다 따로 만든다 — 식이 두 끝의 인수의 곱일 때 */
  child?: (i: bigint) => number[][];
  parent?: (i: bigint) => number[][];
  /** 두 끝을 함께 만든다 — 식이 두 끝을 함께 센 식일 때(교차하지 않는다 · 2026-12-10) */
  both?: (i: bigint) => MadeLine[];
}

/**
 * 경우 하나를 만든다 — 두 끝을 함께 센 식이면 번호를 그대로 두 끝의 만드는 법에 주고,
 * 두 끝의 인수의 곱이면 번호 i 를 만드는 쪽 번호(몫)와 쓰는 쪽 번호(나머지)로 나눠 끝마다의 만드는 법에 준다
 */
export function makeCase(step: FormulaStep, i: bigint): MadeLine[] {
  const m = step.making, f = step.formula;
  if (m.both) return m.both(i);
  if (f.kind !== "ends" || !m.child || !m.parent) throw new Error("만드는 법 — 끝마다 만드는 법이 없다");
  const pv = valueOf(f.parent, f.numbers);
  const c = m.child(i / pv), p = m.parent(i % pv);
  return c.map((child, j) => ({ child, parent: p[j] }));
}

/** 줄마다 따로 고르는 만드는 법 — 번호를 줄마다 한 자리씩(줄 1 이 가장 큰 자리) `V` 의 차례로 읽는다 */
function pickEach(V: readonly VisitSequence[], L: number, i: bigint): number[][] {
  const b = BigInt(V.length), out: number[][] = new Array(L);
  let x = i;
  for (let j = L - 1; j >= 0; j--) { out[j] = V[Number(x % b)].seq; x /= b; }
  if (x !== 0n) throw new Error("만드는 법 — 번호가 수를 넘는다");
  return out;
}

const num = (id: string): Expr => ({ kind: "num", id });
const minus = (first: Expr, ...rest: Expr[]): Expr => (rest.length ? { kind: "add", first, rest: rest.map((e) => ({ sign: -1 as const, e })) } : first);
const plus = (first: Expr, ...rest: Expr[]): Expr => (rest.length ? { kind: "add", first, rest: rest.map((e) => ({ sign: 1 as const, e })) } : first);
/** 항이 여럿인 더하기 — 항 목록으로 */
const sum = (xs: Expr[]): Expr => plus(xs[0], ...xs.slice(1));
const mul = (...factors: Expr[]): Expr => (factors.length === 1 ? factors[0] : { kind: "mul", factors });
const pow = (base: Expr, exp: Expr): Expr => ({ kind: "pow", base, exp });
const binom = (top: Expr, bottom: Expr): Expr => ({ kind: "binom", top, bottom });
const fact = (of: Expr): Expr => ({ kind: "fact", of });
/** 첫 항에 부호 있는 항을 잇는다 — n − f + j − 1 따위 */
const lin = (first: Expr, ...rest: [1 | -1, Expr][]): Expr => (rest.length ? { kind: "add", first, rest: rest.map(([sign, e]) => ({ sign, e })) } : first);

function binomValue(n: bigint, k: bigint): bigint {
  if (k < 0n || k > n) return 0n;
  let r = 1n;
  for (let i = 0n; i < k; i++) r = (r * (n - i)) / (i + 1n);
  return r;
}
function factValue(n: bigint): bigint {
  let r = 1n;
  for (let i = 2n; i <= n; i++) r *= i;
  return r;
}

/** 식의 값 */
export function valueOf(e: Expr, nums: ReadonlyMap<string, FormulaNumber>): bigint {
  switch (e.kind) {
    case "num": {
      const n = nums.get(e.id);
      if (!n) throw new Error(`식 속 수 ${e.id} 의 출처가 없다`);
      return n.value;
    }
    case "add": return e.rest.reduce((a, t) => a + BigInt(t.sign) * valueOf(t.e, nums), valueOf(e.first, nums));
    case "mul": return e.factors.reduce((a, f) => a * valueOf(f, nums), 1n);
    case "pow": return valueOf(e.base, nums) ** valueOf(e.exp, nums);
    case "binom": return binomValue(valueOf(e.top, nums), valueOf(e.bottom, nums));
    case "fact": return factValue(valueOf(e.of, nums));
  }
}

const fmt = (v: bigint) => v.toLocaleString("en-US");

/** 식을 수로 쓴 글 — 더하기가 곱 · 거듭제곱 · 빼는 항 안에 들면 괄호를 친다 */
export function exprText(e: Expr, nums: ReadonlyMap<string, FormulaNumber>): string {
  const wrap = (x: Expr, when: Expr["kind"][]) => (when.includes(x.kind) ? `(${exprText(x, nums)})` : exprText(x, nums));
  switch (e.kind) {
    case "num": return fmt(valueOf(e, nums));
    case "add": return [exprText(e.first, nums), ...e.rest.map((t) => `${t.sign < 0 ? "−" : "+"} ${wrap(t.e, ["add"])}`)].join(" ");
    case "mul": return e.factors.map((f) => wrap(f, ["add"])).join(" × ");
    case "pow": return `${wrap(e.base, ["add", "mul", "pow"])}^${wrap(e.exp, ["add", "mul", "pow"])}`;
    case "binom": return `C(${exprText(e.top, nums)}, ${exprText(e.bottom, nums)})`;
    case "fact": return `${wrap(e.of, ["add", "mul", "pow"])}!`;
  }
}

export const formulaValue = (f: CaseFormula) => (f.kind === "joint" ? valueOf(f.joint, f.numbers) : valueOf(f.child, f.numbers) * valueOf(f.parent, f.numbers));
export const formulaText = (f: CaseFormula) => (f.kind === "joint" ? exprText(f.joint, f.numbers) : `(${exprText(f.child, f.numbers)}) × (${exprText(f.parent, f.numbers)})`);

/** 두 끝의 인수의 곱인 식인가 — 그 식을 낸다. 두 끝을 함께 센 식을 받으면 정의의 결함이라 던진다 */
function endsOf(f: CaseFormula, who: string): EndsFormula {
  if (f.kind !== "ends") throw new Error(`${who} 의 정의가 받는 꼴이 아니다 — 두 끝의 인수의 곱이어야 한다`);
  return f;
}

/** 수의 장부 — 식으로 나온 수는 넣을 때 그 식의 값과 같은지 본다(정의의 결함이면 던진다) */
function ledger(from: ReadonlyMap<string, FormulaNumber> = new Map()) {
  const book = new Map(from);
  const put = (n: FormulaNumber): Expr => {
    if (n.def) {
      const v = valueOf(n.def, book);
      if (v !== n.value) throw new Error(`${n.name} — 값 ${n.value} 이 식의 값 ${v} 과 다르다(정의의 결함)`);
    }
    book.set(n.id, n);
    return num(n.id);
  };
  return { book, put };
}

/** 만드는 쪽 인수가 The Belt Line 마다 같은 인수의 곱인가 — 그 인수를 낸다 */
function sameFactor(e: Expr, L: number, who: string): Expr {
  // 줄 수만큼 거듭제곱한 꼴(2026-12-17) — 지수가 The Belt Line 수 L 이면 밑이 줄 하나의 인수다
  if (L > 1 && e.kind === "pow" && e.exp.kind === "num" && e.exp.id === "L") return e.base;
  const factors = L > 1 && e.kind === "mul" ? e.factors : [e];
  const s = factors[0], key = JSON.stringify(s);
  if (factors.length !== L || !factors.every((x) => JSON.stringify(x) === key))
    throw new Error(`${who} 의 정의가 받는 꼴이 아니다 — 인수가 The Belt Line 마다 같은 인수의 곱이어야 한다`);
  return s;
}

/** 줄 하나의 인수를 The Belt Line 수만큼 — L 이 1 이면 인수 그대로 */
const perLines = (factor: Expr, L: number): Expr => (L > 1 ? pow(factor, num("L")) : factor);

/**
 * 처음 식 — 아무 The Rule 도 켜지 않았다.
 * 경우 하나는 끝마다 · The Belt Line 마다 Visit Sequence 하나를 고른 것이라(용어 사전 §3 *경우*) 끝마다 The Belt Line 수만큼 인수 s 를 곱한다.
 * 곱은 지수가 The Belt Line 수 L 인 거듭제곱 s^L 로 적는다 — 지수도 장부의 수라 화면에서 줄 수에서 왔다는 것이 보인다(2026-12-17 사용자 *"거듭제곱 4 가 줄 수에서 나왔다는 걸 알 수 있게"*).
 */
export function startStep(spec: LinkSpec, L: number): FormulaStep {
  const { book, put } = ledger();
  const k1 = put({ id: "k.1", name: "1", sym: "1", value: 1n, from: "constant", how: "규칙 속 상수", def: null });
  const k2 = put({ id: "k.2", name: "2", sym: "2", value: 2n, from: "constant", how: "규칙 속 상수 — 차례가 둘(번호가 커지는 쪽 · 작아지는 쪽)", def: null });
  put({ id: "L", name: "The Belt Line 수", sym: "L", value: BigInt(L), from: "value", how: "셈하는 The Belt Line 수 — `Min Belt Line Count` 부터 하나씩 올려 센다. 줄마다 고르므로 줄 하나의 인수에 이 수만큼 거듭제곱한다", def: null });
  const end = (key: "c" | "p", n: number, who: string): Expr => {
    const nId = put({ id: `n.${key}`, name: `${who} 대수`, sym: `n_${key}`, value: BigInt(n), from: "value", how: `값 표의 ${who} 모듈 대수`, def: null });
    const s = put({
      id: `s.${key}`, name: `${who} 쪽 Visit Sequence 의 가짓수`, sym: `s_${key}`, value: BigInt(visitSequences(n).length), from: "made",
      how: `${who} 쪽 Option Table : The Visit Sequence Table 의 Visit Sequence 수 — 들르는 머신을 하나 이상 고르는 길(2^n − 1)마다 하나, 둘 이상 들르면 차례가 둘이라 하나 더`,
      def: plus(nId, mul(k2, minus(pow(k2, nId), k1, nId))),
    });
    return perLines(s, L);
  };
  const child = end("c", spec.childCount, "The child"), parent = end("p", spec.parentCount, "The parent");
  const f: CaseFormula = { kind: "ends", child, parent, numbers: book };
  const sc = book.get("s.c")!.value, sp = book.get("s.p")!.value;
  const Vc = visitSequences(spec.childCount), Vp = visitSequences(spec.parentCount);
  return {
    rule: null, place: "—", form: "—", values: null, regrouped: null, jointForm: null, formula: f,
    making: {
      text: `The Belt Line 1 부터 차례로, 끝마다 Visit Sequence 하나를 고른다(The child 쪽 ${fmt(sc)} 가지 · The parent 쪽 ${fmt(sp)} 가지). 아무 규칙도 없어 무엇을 골라도 된다.`,
      child: (i) => pickEach(Vc, L, i), parent: (i) => pickEach(Vp, L, i),
    },
  };
}

/**
 * 이어진 번호가 읽는 값의 표 — 한 끝에서 들르는 머신 수 k 마다 남기는 모음 · 지우는 모음의 수(2026-12-09 — 모음을 늘어놓지 않는다).
 * 남기는 모음은 조건제시법 `{t, …, t+k−1}` 하나라 t 의 범위에서 n − k + 1. 지우는 모음은 전부 − 남김, C(n, k) − (n − k + 1).
 */
function valuesEnd(key: "c" | "p", n: number, who: string): RuleValuesEnd {
  const C = (a: number, b: number) => Number(binomValue(BigInt(a), BigInt(b)));
  const rows: RuleValuesRow[] = Array.from({ length: n }, (_, i) => {
    const k = i + 1, keptCount = n - k + 1, allCount = C(n, k);
    return { size: k, orders: k === 1 ? 1 : 2, allCount, keptCount, goneCount: allCount - keptCount };
  });
  return { key, who, n, rows, goneId: `ct.g.${key}`, ordersId: "k.2" };
}

/**
 * The Interim Rule *이어진 번호* 의 식 정의 — *한 Visit Sequence 가 들르는 머신은 번호가 이어진다*.
 * **읽는 값은 줄 하나가 한 끝에서 들르는 머신의 모음**이다 — 들르는 차례는 읽지 않는다(모음 하나에 Visit Sequence 가 머신 하나면 하나, 둘 이상이면 둘 붙어 따라온다).
 * 지우는 값은 번호 사이가 비는 모음이다(가장 큰 번호 − 가장 작은 번호 + 1 > 들르는 머신 수). 끝마다 줄 하나의 인수 s 에서 *지운 모음 수 g × 차례 수 2* 를 뺀다 — s → (s − g × 2).
 * 식이 지운 *값* 을 보이게 g 와 차례 수를 따로 둔다(2026-12-08 — 옛 꼴은 둘을 곱한 수 x 하나라, 무엇을 지웠나가 출처 문장에만 있었다). 값의 표는 [RuleValues].
 * 새 수로 바꿔 쓰지 않고 뺄셈으로 남긴다 — 지운 것이 0 이어도 규칙이 식의 어느 자리를 어떻게 바꿨는지 보이게(사용자 2026-12-01 *"-0 을 하는한 있더라도 식이 변했다는것을 보여주여야합니다"*).
 * g = 2^n − 1 − n − C(n, 2) — 모음 전부에서 머신 하나인 것과 구간인 것(양 끝 둘을 고르는 C(n, 2) 개)을 뺀다. 남는 수 s − g × 2 는 n + 2 × C(n, 2) = n² 와 같다.
 * 주장(무엇을 잃지 않나) · 유도 · 반례 · 그림은 docs/auto-layout/lineTable/The-Rule-Book/contiguous.html §3(2026-12-11 · 절 번호 = Apply Order).
 */
export function contiguousStep(prev: FormulaStep, spec: LinkSpec, L: number): FormulaStep {
  const f = endsOf(prev.formula, "이어진 번호");
  const { book, put } = ledger(f.numbers);
  const k1 = num("k.1"), k2 = num("k.2");
  const kept = { c: 0n, p: 0n }, all = { c: 0n, p: 0n };
  const end = (key: "c" | "p", side: Expr, n: number, who: string): Expr => {
    const sExpr = sameFactor(side, L, `이어진 번호(${who} 쪽)`);
    const nX = num(`n.${key}`);
    const V = visitSequences(n);
    all[key] = BigInt(V.length);
    kept[key] = BigInt(V.filter((v) => v.contiguous).length);
    // 지운 모음 하나마다 Visit Sequence 가 둘(차례 둘) 빠진다 — 지우는 모음은 모두 머신 둘 이상이다
    const g = put({
      id: `ct.g.${key}`, name: `${who} 쪽 빈 번호가 있는 모음 수`, sym: `g_${key}`, value: (all[key] - kept[key]) / 2n, from: "made",
      how: `${who} 쪽에서 줄 하나가 들르는 머신의 모음 가운데 번호 사이가 비는 것 — 이어진 번호가 지우는 값이다. 모음 전부(2^n − 1)에서 머신 하나인 것(n)과 구간인 것(양 끝 둘을 고르는 C(n, 2))을 뺀다`,
      def: minus(pow(k2, nX), k1, nX, binom(nX, k2)),
    });
    const factor = minus(sExpr, mul(g, k2));
    return perLines(factor, L);
  };
  const child = end("c", f.child, spec.childCount, "The child"), parent = end("p", f.parent, spec.parentCount, "The parent");
  const formula: CaseFormula = { kind: "ends", child, parent, numbers: book };
  const tc = kept.c, tp = kept.p;
  const Vc = visitSequences(spec.childCount).filter((v) => v.contiguous), Vp = visitSequences(spec.parentCount).filter((v) => v.contiguous);
  return {
    rule: "contiguous",
    place: "두 끝의 인수(줄 하나의 인수)",
    form: "줄 하나가 고를 수 있는 가짓수에서 지운 값(빈 번호가 있는 모음)의 수 × 차례 수를 뺀다",
    values: {
      kind: "sets",
      ends: [valuesEnd("c", spec.childCount, "The child"), valuesEnd("p", spec.parentCount, "The parent")],
    },
    regrouped: null,
    jointForm: null,
    formula,
    making: {
      text: `The Belt Line 1 부터 차례로, 끝마다 들르는 머신이 구간인 Visit Sequence 하나를 고른다(The child 쪽 ${fmt(tc)} 가지 · The parent 쪽 ${fmt(tp)} 가지). ` +
        `고를 거리에 구간만 있으니, 만든 경우는 확인하지 않아도 이어진 번호를 지킨다.`,
      child: (i) => pickEach(Vc, L, i), parent: (i) => pickEach(Vp, L, i),
    },
  };
}

/** 사전순 r 번째 조합 — 0 … N − 1 에서 K 개(커지는 차례) */
function unrankComb(N: number, K: number, r: bigint): number[] {
  const out: number[] = [];
  let x = 0;
  for (let k = K; k > 0; k--) {
    for (;; x++) {
      const c = binomValue(BigInt(N - x - 1), BigInt(k - 1));
      if (r < c) { out.push(x); x++; break; }
      r -= c;
    }
  }
  if (r !== 0n) throw new Error("만드는 법 — 조합 번호가 수를 넘는다");
  return out;
}

/**
 * 한 끝의 사슬의 만드는 법(번호만 다른 것은 하나로 — 옛 끝의 차례) — 한 끝의 번호 i 를 j 의 항(j 가 작은 것부터)에서 찾고, 항 안에서 *어느 줄 · 들르는 쪽 · 사슬의 자리* 로 나눈다.
 * 사슬의 자리는 1 … n + L − 1 에서 L + j 개를 고른 조합이다 — 커지는 사슬 q 를 작아지지 않는 사슬 p 로 접는다(p_t = q_t − 그 앞의 줄 사이 걸음 수).
 * 줄 사이의 걸음(앞 줄의 가장 아래 → 뒤 줄의 가장 위)은 같아도 되고, 한 줄 안의 걸음(가장 위 → 가장 아래)은 커져야 한다. 그래서 만든 것은 확인하지 않아도 규칙을 지킨다.
 */
function chainPick(n: number, L: number, rows: readonly ChainRow[], i: bigint): number[][] {
  let x = i;
  for (const r of rows) {
    if (x >= r.count) { x -= r.count; continue; }
    const j = r.j, per = r.orders * r.places;
    const strict = new Set(unrankComb(L, j, x / per));
    const rem = x % per, dir = rem / r.places;
    const q = unrankComb(n + L - 1, L + j, rem % r.places).map((v) => v + 1);
    // 앞 줄의 가장 아래 → 이 줄의 가장 위는 같아도 된다 — 줄 b 의 번호에서 b 를 빼 접는다. 들르는 쪽은 머신 둘 이상인 줄마다 한 자리씩
    let s = 0;
    return foldStretch(L, strict, q).map((seq) => (seq.length > 1 && (dir >> BigInt(s++)) & 1n ? [...seq].reverse() : seq));
  }
  throw new Error("만드는 법 — 번호가 수를 넘는다");
}

/**
 * 옛 *두 끝에서 같은 차례*(2026-12-09 — *The Belt Line k 는 두 끝에서 다 위에서 k 째다*)는 뜻마다 세 걸음으로 나눴다(2026-12-10 · 이름은 임시 ·
 * 계획 tempPlanDocs/경우의-수-식/CLAUDE.md 2026-12-10). 옛 한 문장에 셋이 접혀 있었다:
 *   한 끝에서 겹치지 않는다        [noOverlapStep]  — 같은 끝에서 두 줄이 함께 들르는 머신은 많아야 하나이고, 그 머신은 두 줄의 가장 위나 가장 아래다. 끝마다 따로 본다
 *   두 끝 사이에서 교차하지 않는다 [noCrossStep]    — 두 줄의 위아래가 두 끝에서 서로 뒤집히지 않는다. 두 끝을 함께 본다
 *   번호만 다른 것은 하나로        [lineNumberStep] — 번호만 바꾸면 같아지는 경우 가운데 하나(위에서부터 번호를 매긴 것)만 남긴다
 * 셋을 다 걸면 줄 k 가 두 끝에서 다 위에서 k 째다 — 옛 한 문장은 셋의 결과다(둘째 · 셋째의 문장은 2026-12-20 에 바꿨다 — 까닭은 ./rules.ts 머리말).
 * 같은 날 먼저 끝마다 두 걸음(The child 끝의 차례 · The parent 끝의 차례)으로 나눴으나, The parent 끝의 걸음은 The parent 끝만 읽어 *교차* 를 보이지 못했다
 * (그 걸음이 지운 것 가운데 교차와 번호만 다른 것의 갈림을 The child 끝이 정한다 — 원본 보기에서 The child 사슬마다 22/0 · 17/5 · 0/22). 그래서 뜻마다 나눴다.
 * 세 걸음을 다 건 수는 옛 한 걸음과 같다(잣대 ../ruler/machine.ts 의 `sameOrder` 를 켠 수 — 시험이 대조한다).
 * 식은 셋 다 뺄셈 없이 남는 것을 바로 센다 — 지운 수는 받은 수 − 남는 수로만 나온다. 값 표의 행을 펼치면 남는 값이 나오고, 수가 그 행에서 나온다(2026-12-10 판정 기준).
 * 교차하지 않는다의 식은 뺄셈 섞인 짧은 꼴도 있었다(합성 b 위의 부호 합) — 펼쳐도 남는 값이 나오지 않아 버렸다(사용자 2026-12-10 *뺄셈 없는 꼴*).
 */

const C_ = (n: number, k: number) => binomValue(BigInt(n), BigInt(k));
const F_ = (n: number) => factValue(BigInt(n));

/** 0 … m − 1 의 r 번째 순열(사전순) */
function unrankPerm(m: number, r: bigint): number[] {
  const left = Array.from({ length: m }, (_, i) => i), out: number[] = [];
  for (let k = m; k > 0; k--) {
    const f = F_(k - 1);
    out.push(left.splice(Number(r / f), 1)[0]);
    r %= f;
  }
  if (r !== 0n) throw new Error("만드는 법 — 순열 번호가 수를 넘는다");
  return out;
}
/** 글자 g 를 counts[g] 개씩 늘어놓은 낱말의 r 번째(사전순) */
function unrankWord(counts: readonly number[], r: bigint): number[] {
  const c = [...counts], out: number[] = [];
  const words = () => c.reduce((a, x) => a / F_(x), F_(c.reduce((a, x) => a + x, 0)));
  const len = c.reduce((a, x) => a + x, 0);
  for (let p = 0; p < len; p++) {
    for (let g = 0; ; g++) {
      if (g >= c.length) throw new Error("만드는 법 — 낱말 번호가 수를 넘는다");
      if (!c[g]) continue;
      c[g]--;
      const w = words();
      if (r < w) { out.push(g); break; }
      r -= w;
      c[g]++;
    }
  }
  return out;
}
/** total 을 parts 개의 1 이상인 수로 나누는 r 번째 — 1 … total − 1 사이에서 자르는 곳 parts − 1 개를 고른다 */
function composition(total: number, parts: number, r: bigint): number[] {
  const out: number[] = [];
  let prev = 0;
  for (const c of unrankComb(total - 1, parts - 1, r)) { out.push(c + 1 - prev); prev = c + 1; }
  out.push(total - prev);
  return out;
}

// ─── 한 끝에서 겹치지 않는다 ───

/**
 * *한 끝에서 겹치지 않는다* 의 한 끝 · (j, f) 행(2026-12-10). j 는 머신 둘 이상을 들르는 줄 수, f 는 **자유 머신** 수 — 머신 둘 이상을 들르는 줄의
 * 안쪽(가장 위와 가장 아래 사이)에 들지 않는 머신이다. 머신 1 과 n 은 늘 자유다.
 * 겹치지 않으면 머신 둘 이상을 들르는 줄은 이웃한 두 자유 머신을 가장 위 · 가장 아래로 삼고(둘 사이의 머신은 모두 그 줄의 안쪽이다), 머신 하나만 들르는 줄은
 * 자유 머신 어디에나 선다(같은 머신에 여럿이 서도 된다 — 경계 머신 하나를 나눠 가진다). 그래서 남는 줄 조합은
 *   어느 줄이 그 j 개인가 C(L, j) × 들르는 쪽 2^j × 그 j 줄을 놓는 차례 j! × 줄을 놓을 이웃 자유 머신 쌍 C(f − 1, j) × 그 줄들의 폭 C(n − f + j − 1, j − 1)
 *   × 머신 하나만 들르는 줄의 자리 f^(L − j)
 * 폭: 이웃한 자유 머신 쌍 f − 1 개의 번호 차이를 다 더하면 n − 1 이다. 줄을 놓지 않은 쌍은 차이가 1(사이에 머신이 없다)이라, 줄을 놓은 j 쌍의 차이(1 이상)의 합이
 * n − f + j 이고, 그 합을 j 쌍에 나누는 수가 C(n − f + j − 1, j − 1) 이다. j = 0 이면 안쪽이 없어 f = n 하나뿐이고 자리는 n^L 이다(받은 꼴의 항과 같다).
 */
export interface OverlapRow {
  j: number;
  f: number;
  /** 어느 줄이 그 j 개인가 — C(L, j) */
  lines: bigint;
  /** 들르는 쪽 — 2^j */
  orders: bigint;
  /** 그 j 줄을 놓는 차례 — j! */
  arrange: bigint;
  /** 줄을 놓을 이웃 자유 머신 쌍 — C(f − 1, j) */
  pairs: bigint;
  /** 그 줄들의 폭 — C(n − f + j − 1, j − 1) (j = 0 이면 1) */
  widths: bigint;
  /** 머신 하나만 들르는 줄의 자리 — f^(L − j) */
  singles: bigint;
  /** 남는 줄 조합 수 — 여섯을 곱한다 */
  count: bigint;
}
/** 한 끝의 j 하나 — 받은 꼴의 자리(줄마다 따로)와 이 규칙의 자리(f 로 나눈 행의 합) */
export interface OverlapJ {
  j: number;
  lines: bigint;
  orders: bigint;
  /** 받은 꼴의 자리 — C(n, 2)^j × n^(L − j) */
  freePlaces: bigint;
  /** 이 규칙의 자리 — Σ_f j! × C(f − 1, j) × C(n − f + j − 1, j − 1) × f^(L − j) */
  places: bigint;
  /** 남는 줄 조합 수 — lines × orders × places */
  count: bigint;
}
/** 한 끝에서 겹치지 않는다가 읽는 값의 표 — 한 끝 */
export interface OverlapEnd {
  key: "c" | "p";
  who: string;
  n: number;
  /** 두 줄 사이의 관계 — 꼴마다 짝의 수(이 규칙이 읽는 값 · [PairShape]) */
  pairs: PairRow[];
  rows: OverlapRow[];
  js: OverlapJ[];
}

/**
 * *한 끝에서 겹치지 않는다* 가 읽는 값 — 한 끝에서 두 줄이 들르는 머신의 관계(2026-12-10 · 조건제시법).
 * 이 규칙은 줄을 둘씩 판정한다: 줄 L 개의 조합은 모든 짝(C(L, 2) 개)이 남기는 관계일 때만 남는다.
 * 이어진 번호 뒤 줄 하나는 [가장 위, 가장 아래] 로 이어진 머신을 들르므로, 두 줄의 관계는 두 줄의 가장 위 · 가장 아래 번호 넷의 꼴로 정해진다.
 * 그 넷 가운데 서로 다른 번호가 k 개(1 ~ 4)이고, 꼴은 그 k 개에 x < y < z < w 를 붙여 적는다 — 꼴 하나가 이 끝의 머신 n 대에서 번호 k 개를 고르는
 * C(n, k) 가지를 나타낸다(조건제시법 — 수는 고르는 수에서 나온다). 줄 a · 줄 b 는 번호가 달라 차례가 있다 — 두 줄을 바꾼 꼴이 다르면 × 2.
 * 들르는 쪽(커지는 쪽 · 작아지는 쪽)은 관계를 바꾸지 않아 세지 않는다. 꼴 열넷을 다 더하면 n + 7·C(n, 2) + 12·C(n, 3) + 6·C(n, 4) = C(n + 1, 2)² 이다.
 */
export type PairRelation = "apart" | "touch" | "share" | "inside";
/** 관계마다 규칙의 판정 — 함께 들르는 머신이 없거나 경계 머신 하나만 나누면 남긴다 */
export const PAIR_KEPT: Readonly<Record<PairRelation, boolean>> = { apart: true, touch: true, share: false, inside: false };
export interface PairShape {
  rel: PairRelation;
  /** 쓰는 머신 수 — 두 줄의 가장 위 · 가장 아래 가운데 서로 다른 번호의 수 */
  k: number;
  /** 줄 a · 줄 b 의 [가장 위, 가장 아래] — 고른 번호 k 개 가운데 몇째(0 부터) */
  a: readonly [number, number];
  b: readonly [number, number];
  /** 두 줄을 바꾼 꼴도 센다 — 바꾼 꼴이 다르면 2 */
  swaps: 1n | 2n;
}
const shape = (rel: PairRelation, k: number, a0: number, a1: number, b0: number, b1: number): PairShape =>
  ({ rel, k, a: [a0, a1], b: [b0, b1], swaps: a0 === b0 && a1 === b1 ? 1n : 2n });
/** 두 줄의 꼴 전부 — 관계마다 쓰는 머신 수 차례 */
export const PAIR_SHAPES: readonly PairShape[] = [
  shape("apart", 2, 0, 0, 1, 1), shape("apart", 3, 0, 0, 1, 2), shape("apart", 3, 0, 1, 2, 2), shape("apart", 4, 0, 1, 2, 3),
  shape("touch", 1, 0, 0, 0, 0), shape("touch", 2, 0, 0, 0, 1), shape("touch", 2, 1, 1, 0, 1), shape("touch", 3, 0, 1, 1, 2),
  shape("share", 2, 0, 1, 0, 1), shape("share", 3, 0, 2, 0, 1), shape("share", 3, 0, 2, 1, 2), shape("share", 4, 0, 2, 1, 3), shape("share", 4, 0, 3, 1, 2),
  shape("inside", 3, 0, 2, 1, 1),
];
/** 한 끝의 꼴 하나 — 짝의 수와 들르는 쪽의 가짓수 */
export interface PairRow {
  shape: PairShape;
  /** 짝의 수 — 두 줄을 바꾼 꼴 × C(n, k) */
  count: bigint;
  /** 머신 둘 이상을 들르는 줄 수(0 ~ 2) — 들르는 쪽 2^이것. 줄이 둘이면(L = 2) 짝 하나에 줄 조합이 이만큼 붙는다 */
  multi: number;
}
export function pairRows(n: number): PairRow[] {
  return PAIR_SHAPES.map((s) => ({ shape: s, count: s.swaps * C_(n, s.k), multi: (s.a[0] !== s.a[1] ? 1 : 0) + (s.b[0] !== s.b[1] ? 1 : 0) }));
}
/** 꼴 하나를 펼친 짝 — 고른 번호마다 [줄 a, 줄 b] 의 Visit Sequence(커지는 쪽만). 앞에서 limit 개까지(화면이 펼칠 때만 만든다 — 셈은 쓰지 않는다) */
export function pairItems(n: number, s: PairShape, limit: number): number[][][] {
  const out: number[][][] = [];
  for (const c of combosUpTo(n, s.k, limit)) {
    const m = c.map((v) => v + 1), qa = run(m[s.a[0]], m[s.a[1]]), qb = run(m[s.b[0]], m[s.b[1]]);
    out.push([qa, qb]);
    if (s.swaps === 2n && out.length < limit) out.push([qb, qa]);
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * *한 끝에서 겹치지 않는다* 가 읽는 값을 조건제시법으로 보인다(2026-12-16 사용자 — 접힌 꼴은 조건제시법 하나, 펼치면 글자에 값을 넣은 행, 다시 펼치면 원소나열법으로 실제 값).
 * 두 줄이 맡는 구간 둘의 놓임을 관계마다 조건제시법 하나로 적는다(둘 이상만 엇갈림 · 품음 둘). 줄 번호는 보지 않는다 — 규칙이 두 줄을 똑같이 다루므로,
 * 두 구간은 자리로 가른다(위 줄 · 아래 줄, 한 줄이 다른 줄 안에 들면 바깥 줄 · 안쪽 줄). 그래서 같은 구간 둘(예: [5] · [5])도 놓임 하나다.
 * 펼치는 글자는 두 줄이 같이 맡는 기계에서 고른다 — 경계 하나 · 안쪽은 그 기계 M, 둘 이상은 같이 맡기 시작하는 기계 S,
 * 함께 없음은 같이 맡는 기계가 없어 위 줄이 끝나는 기계 B. 수는 그 조건제시법의 남은 글자를 고르는 가짓수다.
 * 이 수는 식이 쓰지 않는다 — 줄 L 개의 남는 수는 (j, f) 표가 센다. 놓임을 줄 a · 줄 b 로 나누면 [PAIR_SHAPES] 의 짝이 된다(시험이 잰다).
 */
export type PairFormId = "apart" | "touch" | "inside" | "cross" | "nest";
export interface PairForm {
  id: PairFormId;
  rel: PairRelation;
  /** 펼치는 글자 */
  letter: "B" | "M" | "S";
  /** 글자의 범위 — 머신 n 대에서 */
  lo: number;
  hi: (n: number) => number;
}
export const PAIR_FORMS: readonly PairForm[] = [
  { id: "apart", rel: "apart", letter: "B", lo: 1, hi: (n) => n - 1 },
  { id: "touch", rel: "touch", letter: "M", lo: 1, hi: (n) => n },
  { id: "inside", rel: "inside", letter: "M", lo: 2, hi: (n) => n - 1 },
  { id: "cross", rel: "share", letter: "S", lo: 2, hi: (n) => n - 2 },
  { id: "nest", rel: "share", letter: "S", lo: 1, hi: (n) => n - 1 },
];
/** 관계 하나의 조건제시법에 글자 값 v 를 넣었을 때 놓임의 수 — 남은 글자를 고르는 가짓수 */
export function pairFormCount(id: PairFormId, n: number, v: number): bigint {
  switch (id) {
    case "apart": return BigInt(v) * C_(n - v + 1, 2); // N 은 1 … B · (P, Q) 는 B 아래에서 P ≤ Q
    case "touch": return BigInt(v * (n - v + 1)); // N 은 1 … M · P 는 M … n
    case "inside": return BigInt((v - 1) * (n - v)); // N 은 M 위 · P 는 M 아래
    case "cross": return BigInt(v - 1) * C_(n - v, 2); // N 은 S 위 · (T, Q) 는 S 아래에서 T < Q
    case "nest": return BigInt(v) * C_(n - v + 1, 2); // N 은 1 … S · (T, Q) 는 S 아래에서 T ≤ Q
  }
}
/** 관계 하나의 조건제시법에 v 를 넣은 실제 놓임 — [위 줄(바깥 줄), 아래 줄(안쪽 줄)] 의 [가장 위, 가장 아래]. 앞에서 limit 개까지(화면이 펼칠 때만 만든다 — 셈은 쓰지 않는다) */
export function pairFormItems(id: PairFormId, n: number, v: number, limit: number): [number, number][][] {
  const out: [number, number][][] = [];
  const push = (a: [number, number], b: [number, number]) => { out.push([a, b]); return out.length >= limit; };
  if (id === "apart") { for (let N = 1; N <= v; N++) for (let P = v + 1; P <= n; P++) for (let Q = P; Q <= n; Q++) if (push([N, v], [P, Q])) return out; }
  if (id === "touch") { for (let N = 1; N <= v; N++) for (let P = v; P <= n; P++) if (push([N, v], [v, P])) return out; }
  if (id === "inside") { for (let N = 1; N < v; N++) for (let P = v + 1; P <= n; P++) if (push([N, P], [v, v])) return out; }
  if (id === "cross") { for (let N = 1; N < v; N++) for (let T = v + 1; T <= n; T++) for (let Q = T + 1; Q <= n; Q++) if (push([N, T], [v, Q])) return out; }
  if (id === "nest") { for (let N = 1; N <= v; N++) for (let T = v + 1; T <= n; T++) for (let Q = T; Q <= n; Q++) if (push([N, Q], [v, T])) return out; }
  return out;
}

/** 한 끝의 (j, f) 행 — j = 0 … L, f 는 자리가 있는 것만(j = 0 이면 n, j ≥ 1 이면 j + 1 … n) */
export function overlapRows(n: number, L: number): OverlapRow[] {
  const out: OverlapRow[] = [];
  for (let j = 0; j <= L; j++) {
    const lines = C_(L, j), orders = 2n ** BigInt(j), arrange = F_(j);
    const fs = j === 0 ? [n] : Array.from({ length: Math.max(0, n - j) }, (_, i) => j + 1 + i);
    for (const f of fs) {
      const pairs = C_(f - 1, j), widths = j === 0 ? 1n : C_(n - f + j - 1, j - 1), singles = BigInt(f) ** BigInt(L - j);
      out.push({ j, f, lines, orders, arrange, pairs, widths, singles, count: lines * orders * arrange * pairs * widths * singles });
    }
  }
  return out;
}
function overlapEnd(key: "c" | "p", who: string, n: number, L: number): OverlapEnd {
  const rows = overlapRows(n, L);
  const js = Array.from({ length: L + 1 }, (_, j): OverlapJ => {
    const lines = C_(L, j), orders = 2n ** BigInt(j);
    const places = rows.filter((r) => r.j === j).reduce((a, r) => a + r.arrange * r.pairs * r.widths * r.singles, 0n);
    return { j, lines, orders, freePlaces: C_(n, 2) ** BigInt(j) * BigInt(n) ** BigInt(L - j), places, count: lines * orders * places };
  });
  return { key, who, n, pairs: pairRows(n), rows, js };
}

/** (j, f) 행 안의 r 번째 줄 조합 — 들르는 쪽이 가장 안쪽 자리라, 들르는 쪽 2^j 의 배수 번호는 번호가 커지는 쪽만 고른 것이다 */
function overlapBuild(n: number, L: number, r: OverlapRow, i: bigint): { multi: number[]; free: number[]; seqs: number[][] } {
  let x = i;
  const take = (m: bigint) => { const v = x % m; x /= m; return v; };
  const dir = take(r.orders), single = take(r.singles), width = take(r.widths), pair = take(r.pairs), arr = take(r.arrange);
  const multi = unrankComb(L, r.j, x);
  const on = unrankComb(r.f - 1, r.j, pair), d = r.j === 0 ? [] : composition(n - r.f + r.j, r.j, width);
  const free = [1];
  for (let g = 0, w = 0; g < r.f - 1; g++) free.push(free[g] + (on.includes(g) ? d[w++] : 1));
  const perm = unrankPerm(r.j, arr), seqs: number[][] = new Array(L);
  multi.forEach((b, q) => {
    const g = on[perm[q]], seq = run(free[g], free[g + 1]);
    seqs[b] = (dir >> BigInt(q)) & 1n ? seq.reverse() : seq;
  });
  // 머신 하나만 들르는 줄 — 줄 번호가 큰 것부터 f 진법의 자리
  let s = single;
  for (let b = L - 1; b >= 0; b--) if (!multi.includes(b)) { seqs[b] = [free[Number(s % BigInt(r.f))]]; s /= BigInt(r.f); }
  return { multi, free, seqs };
}
/** 한 끝에서 겹치지 않는다의 만드는 법 — 한 끝의 번호 i 를 (j, f) 행에서 찾고 행 안에서 나눈다 */
function overlapPick(n: number, L: number, rows: readonly OverlapRow[], i: bigint): number[][] {
  let x = i;
  for (const r of rows) {
    if (x >= r.count) { x -= r.count; continue; }
    return overlapBuild(n, L, r, x).seqs;
  }
  throw new Error("만드는 법 — 번호가 수를 넘는다");
}

/** 값 표의 (j, f) 행을 펼친 항목 하나 — 머신 둘 이상을 들르는 줄(1 부터) · 자유 머신 · 줄마다 Visit Sequence. 들르는 쪽은 번호가 커지는 쪽만 */
export interface OverlapItem {
  lines: number[];
  free: number[];
  seqs: number[][];
}
/** (j, f) 행을 펼친 항목 — 앞에서 limit 개까지(화면이 펼칠 때만 만든다 — 셈은 쓰지 않는다) */
export function overlapItems(n: number, L: number, r: OverlapRow, limit: number): OverlapItem[] {
  const out: OverlapItem[] = [], total = r.count / r.orders;
  for (let k = 0n; k < total && out.length < limit; k++) {
    const b = overlapBuild(n, L, r, k * r.orders);
    out.push({ lines: b.multi.map((x) => x + 1), free: b.free, seqs: b.seqs });
  }
  return out;
}

/**
 * The Interim Rule *한 끝에서 겹치지 않는다* 의 식 정의(2026-12-10 — 머리말의 세 걸음 가운데 첫째). 끝마다 따로 본다 — 두 끝의 인수의 곱이 그대로 선다.
 * **읽는 값은 한 끝에서 두 줄이 들르는 머신**이다 — 함께 들르는 머신이 하나보다 많거나, 한 줄의 안쪽 머신을 다른 줄이 들르면 지운다.
 * 이어진 번호 뒤 줄 하나는 구간 하나라, 받은 식을 머신 둘 이상을 들르는 줄 수 j 로 다시 쓰면(값은 같다 — 이항 정리) Σ C(L, j) × 2^j × C(n, 2)^j × n^(L − j) 이고,
 * 규칙은 항마다 *자리* 만 줄마다 따로(C(n, 2)^j × n^(L − j))에서 자유 머신 수 f 로 나눈 자리의 합으로 바꾼다([OverlapRow]). 남는 것을 바로 센다.
 * **줄들이 묶이므로 줄마다의 곱이 서지 않는다** — 닿는 자리가 그 끝의 줄 하나의 인수에서 그 끝의 인수로 바뀐다(계획서 §3 뼈대).
 * 주장(무엇을 잃지 않나) · 유도 · 반례 · 그림은 docs/auto-layout/lineTable/The-Rule-Book/noOverlap.html §4(2026-12-11 · 절 번호 = Apply Order).
 */
export function noOverlapStep(prev: FormulaStep, spec: LinkSpec, L: number): FormulaStep {
  const f = endsOf(prev.formula, "한 끝에서 겹치지 않는다");
  const { book, put } = ledger(f.numbers);
  const k1 = num("k.1"), k2 = num("k.2"), LX = num("L");
  const k0 = put({ id: "k.0", name: "0", sym: "0", value: 0n, from: "constant", how: "규칙 속 상수 — 놓을 자리가 없다", def: null });
  const J = Array.from({ length: L + 1 }, (_, j) => put({
    id: `j.${j}`, name: `머신 둘 이상을 들르는 줄 수 ${j}`, sym: "j", value: BigInt(j), from: "index",
    how: "식 속 차례 — 한 끝에서 머신 둘 이상을 들르는 줄의 수. 0 부터 L 까지 항 하나씩", def: null,
  }));
  const Lmj = J.map((jx, j) => put({
    id: `lmj.${j}`, name: `머신 하나만 들르는 줄 수(j = ${j})`, sym: "L−j", value: BigInt(L - j), from: "made",
    how: "The Belt Line 수에서 머신 둘 이상을 들르는 줄 수를 뺀다", def: minus(LX, jx),
  }));
  const fNum = (v: number) => put({
    id: `f.${v}`, name: `자유 머신 수 ${v}`, sym: "f", value: BigInt(v), from: "index",
    how: "식 속 차례 — 머신 둘 이상을 들르는 줄의 안쪽에 들지 않는 머신의 수. 머신 1 과 n 은 늘 자유다", def: null,
  });
  const gaps = (v: number) => put({
    id: `f1.${v}`, name: `이웃한 자유 머신 쌍 수(f = ${v})`, sym: "f−1", value: BigInt(v - 1), from: "made",
    how: "자유 머신 f 대를 번호 차례로 늘어놓으면 이웃한 쌍이 f − 1 개다 — 머신 둘 이상을 들르는 줄은 이 쌍 가운데 하나에 선다", def: minus(fNum(v), k1),
  });
  const jm1 = (j: number) => put({
    id: `jm1.${j}`, name: `폭을 나누는 자르는 곳 수(j = ${j})`, sym: "j−1", value: BigInt(j - 1), from: "made",
    how: "번호 차이의 합을 j 쌍에 나누려면 j − 1 곳에서 자른다", def: minus(J[j], k1),
  });
  const end = (key: "c" | "p", side: Expr, n: number, who: string) => {
    sameFactor(side, L, `한 끝에서 겹치지 않는다(${who} 쪽)`);
    const nX = num(`n.${key}`);
    const runs = put({
      id: `no.r.${key}`, name: `${who} 쪽 구간 수`, sym: `r_${key}`, value: C_(n, 2), from: "made",
      how: `${who} 쪽에서 머신 둘 이상을 들르는 줄 하나가 놓일 자리 — 가장 위 · 가장 아래 두 머신을 고른다`, def: binom(nX, k2),
    });
    const term = (j: number, place: Expr) => mul(binom(LX, J[j]), pow(k2, J[j]), place);
    const freePlace = (j: number) => mul(pow(runs, J[j]), pow(nX, Lmj[j]));
    const reg = sum(J.map((_, j) => term(j, freePlace(j))));
    const after = sum(J.map((jx, j) => {
      if (j === 0) return term(0, freePlace(0));
      const fs = Array.from({ length: Math.max(0, n - j) }, (_, i) => j + 1 + i);
      if (!fs.length) return term(j, k0);
      return term(j, sum(fs.map((v) => {
        const fX = fNum(v);
        const w = put({
          id: `no.w.${key}.${v}.${j}`, name: `${who} 쪽 폭을 나누는 곳 수(f = ${v} · j = ${j})`, sym: `w_${key}`, value: BigInt(n - v + j - 1), from: "made",
          how: "줄을 놓은 j 쌍의 번호 차이(1 이상)를 더하면 n − f + j 다 — 그 합을 j 쌍에 나누려면 n − f + j − 1 곳 가운데 j − 1 곳에서 자른다",
          def: lin(nX, [-1, fX], [1, jx], [-1, k1]),
        });
        return mul(fact(jx), binom(gaps(v), jx), binom(w, jm1(j)), pow(fX, Lmj[j]));
      })));
    }));
    if (valueOf(reg, book) !== valueOf(side, book)) throw new Error(`한 끝에서 겹치지 않는다(${who}) — 다시 쓴 꼴의 값이 받은 식과 다르다(정의의 결함)`);
    const values = overlapEnd(key, who, n, L);
    if (valueOf(after, book) !== values.rows.reduce((a, r) => a + r.count, 0n)) throw new Error(`한 끝에서 겹치지 않는다(${who}) — 식과 행의 합이 다르다(정의의 결함)`);
    return { reg, after, values };
  };
  const c = end("c", f.child, spec.childCount, "The child"), p = end("p", f.parent, spec.parentCount, "The parent");
  const tc = c.values.rows.reduce((a, r) => a + r.count, 0n), tp = p.values.rows.reduce((a, r) => a + r.count, 0n);
  return {
    rule: "noOverlap",
    place: "두 끝의 인수(그 끝의 인수 — 줄 사이를 읽는다)",
    form: "끝마다, 머신 둘 이상을 들르는 줄 수 j 의 항에서 줄마다 따로 놓던 구간의 자리 C(n, 2)^j × n^(L − j) 를 자유 머신 수 f 로 나눈 자리의 합 Σ j! × C(f − 1, j) × C(n − f + j − 1, j − 1) × f^(L − j) 로 바꾼다",
    values: { kind: "overlap", L, ends: [c.values, p.values] },
    regrouped: { kind: "ends", child: c.reg, parent: p.reg, numbers: book },
    jointForm: null,
    formula: { kind: "ends", child: c.after, parent: p.after, numbers: book },
    making: {
      text: `끝마다 따로, 머신 둘 이상을 들르는 줄 수 j 와 자유 머신 수 f 를 고르고, 그 j 개가 어느 줄인지 · 이웃 자유 머신 쌍 가운데 어느 j 쌍에 놓나 · 놓는 차례 · 쌍마다의 폭 · ` +
        `머신 하나만 들르는 줄마다 어느 자유 머신인지 · 들르는 쪽을 고른다(The child 쪽 ${fmt(tc)} 가지 · The parent 쪽 ${fmt(tp)} 가지). ` +
        `머신 둘 이상을 들르는 줄은 이웃한 자유 머신 사이에만, 머신 하나만 들르는 줄은 자유 머신에만 서므로, 만든 경우는 확인하지 않아도 그 끝에서 겹치지 않는다.`,
      child: (i) => overlapPick(spec.childCount, L, c.values.rows, i),
      parent: (i) => overlapPick(spec.parentCount, L, p.values.rows, i),
    },
  };
}

// ─── 두 끝 사이에서 교차하지 않는다 · 번호만 다른 것은 하나로 ───

/**
 * *두 끝 사이에서 교차하지 않는다* 의 행 하나(2026-12-10) — 두 끝을 함께 센다. 줄을 넷으로 가른다:
 *   x 두 끝 다 머신 둘 이상 · y The child 쪽만 둘 이상 · z The parent 쪽만 둘 이상 · s 두 끝 다 머신 하나(**점 줄**)
 * 점이 아닌 줄(t = x + y + z 개)은 적어도 한 끝에서 머신 둘 이상이라, 그 끝에서 다른 줄과 같은 자리에 설 수 없다 — 두 끝에서 함께 늘어놓은 차례가 하나로 정해진다.
 * 점 줄은 두 끝에서 다 같은 머신이면 같은 자리에 서도 된다 — 그런 점 줄 묶음을 **칸** 이라 부른다(u 개). 칸 둘은 두 끝에서 다 같을 수 없다(같으면 한 칸이다).
 * 그래서 경우 하나는 *차례대로 늘어선 점이 아닌 줄 t 개와 칸 u 개(k = t + u 개)* 이고, 끝마다 그 차례대로 사슬(가장 위 ≤ 가장 아래 ≤ 다음 줄의 가장 위 …)을 이룬다:
 *   어느 줄이 어느 종류인가 L! / (x! y! z! s!) × 점이 아닌 줄의 차례 t! × 점 줄을 칸 u 개에 차례대로 나누기 T(s, u)
 *   × 칸을 점이 아닌 줄 사이에 끼우기 C(t + 1, u − a) × C(u − 1, a)  (칸 덩이 u − a 개를 t + 1 곳에, 덩이마다 칸 수 — 이웃한 칸 쌍이 a 개)
 *   × 들르는 쪽 2^(2x + y + z)
 *   × 이웃한 칸 쌍마다 *The child 머신이 커진다* 또는 *The child 머신은 같고 The parent 머신이 커진다* — 뒤의 것을 고른 쌍 e 개: C(a, e)
 *   × The child 사슬 C(n_c + k − 1 − a, k + x + y − e) × The parent 사슬 C(n_p + k − 1 − e, k + x + z)
 * 사슬: 끝마다 번호(줄마다 가장 위, 머신 둘 이상이면 가장 아래 하나 더)를 작아지지 않게 늘어놓되, 한 줄 안과 *커진다* 를 고른 칸 쌍에서는 커지게,
 * The child 쪽에서 *같다* 를 고른 칸 쌍은 한 번호로 묶는다. 작아지지 않는 사슬을 커지는 사슬로 펴면 칸이 *같아도 되는 곳* 수만큼 늘어 이항계수 하나로 센다.
 * T(s, u) — 칸마다 하나 이상, 칸에 차례가 있다 — 는 뺄셈 없이 T(s, u) = u × (T(s − 1, u) + T(s − 1, u − 1)) 로 센다(마지막 점 줄이 남과 함께인 칸에 들거나 혼자 칸을 이룬다).
 * *번호만 다른 것은 하나로* 는 같은 행에서 번호를 붙이는 인수 둘만 바꾼다 — 종류 × 차례 → 종류의 차례 t! / (x! y! z!) · T(s, u) → 칸마다 점 줄 수 C(s − 1, u − 1).
 */
export interface CrossRow {
  x: number;
  y: number;
  z: number;
  s: number;
  t: number;
  u: number;
  a: number;
  e: number;
  /** 어느 줄이 어느 종류인가 — L! / (x! y! z! s!) = C(L, x) × C(L − x, y) × C(L − x − y, z) */
  kinds: bigint;
  /** 점이 아닌 줄의 차례 — t! */
  order: bigint;
  /** 점 줄을 칸 u 개에 차례대로 나누기 — T(s, u) */
  cells: bigint;
  /** 번호를 뗀 꼴 — 점이 아닌 줄의 종류를 늘어놓는 차례 t! / (x! y! z!) = C(t, x) × C(t − x, y) */
  words: bigint;
  /** 번호를 뗀 꼴 — 칸마다 점 줄 수 C(s − 1, u − 1) (u = 0 이면 1) */
  sizes: bigint;
  /** 칸을 끼우는 자리 — C(t + 1, u − a) × C(u − 1, a) (u = 0 이면 1) */
  slots: bigint;
  /** 들르는 쪽 — 2^(2x + y + z) */
  dirs: bigint;
  /** 같은 쌍 — C(a, e) */
  ties: bigint;
  /** The child 사슬 — C(n_c + k − 1 − a, k + x + y − e) */
  childPlaces: bigint;
  /** The parent 사슬 — C(n_p + k − 1 − e, k + x + z) */
  parentPlaces: bigint;
  /** 번호 붙인 경우의 수 — kinds × order × cells × slots × dirs × ties × childPlaces × parentPlaces */
  count: bigint;
  /** 번호를 뗀 배치의 수 — words × sizes × slots × dirs × ties × childPlaces × parentPlaces */
  layouts: bigint;
}

/** 점 줄 s 개를 칸 u 개(차례 있음)에 칸마다 하나 이상 나누는 수 — T(s, u) = u × (T(s − 1, u) + T(s − 1, u − 1)) */
function surjections(s: number, u: number): bigint {
  const t: bigint[][] = Array.from({ length: s + 1 }, () => new Array<bigint>(u + 1).fill(0n));
  t[0][0] = 1n;
  for (let i = 1; i <= s; i++) for (let j = 1; j <= u; j++) t[i][j] = BigInt(j) * (t[i - 1][j] + t[i - 1][j - 1]);
  return t[s][u];
}

/** 교차하지 않는 경우의 행 — 경우가 있는 행만(x · y · z · u · a · e 의 차례로) */
export function crossRows(nc: number, np: number, L: number): CrossRow[] {
  const out: CrossRow[] = [];
  for (let x = 0; x <= L; x++) for (let y = 0; x + y <= L; y++) for (let z = 0; x + y + z <= L; z++) {
    const t = x + y + z, s = L - t;
    const kinds = C_(L, x) * C_(L - x, y) * C_(L - x - y, z), order = F_(t), words = C_(t, x) * C_(t - x, y), dirs = 2n ** BigInt(2 * x + y + z);
    for (let u = s === 0 ? 0 : 1; u <= s; u++) {
      const cells = surjections(s, u), sizes = u === 0 ? 1n : C_(s - 1, u - 1), k = t + u;
      for (let a = 0; a <= Math.max(0, u - 1); a++) {
        const slots = u === 0 ? 1n : C_(t + 1, u - a) * C_(u - 1, a);
        for (let e = 0; e <= a; e++) {
          const ties = C_(a, e), childPlaces = C_(nc + k - 1 - a, k + x + y - e), parentPlaces = C_(np + k - 1 - e, k + x + z);
          const rest = slots * dirs * ties * childPlaces * parentPlaces;
          if (!rest) continue;
          out.push({ x, y, z, s, t, u, a, e, kinds, order, cells, words, sizes, slots, dirs, ties, childPlaces, parentPlaces, count: kinds * order * cells * rest, layouts: words * sizes * rest });
        }
      }
    }
  }
  return out;
}

/** 줄 종류 — 0 두 끝 다 둘 이상 · 1 The child 쪽만 · 2 The parent 쪽만 · 3 점(칸) */
type CrossKind = 0 | 1 | 2 | 3;

/** 점 줄 s 개를 칸 u 개에 칸마다 하나 이상 나누는 r 번째 — 점 줄마다 칸 번호(0 부터) */
function unrankCells(s: number, u: number, r: bigint): number[] {
  const memo = new Map<string, bigint>();
  const ways = (rest: number, used: number): bigint => {
    if (rest === 0) return used === u ? 1n : 0n;
    const key = `${rest}.${used}`;
    let v = memo.get(key);
    if (v === undefined) { v = BigInt(used) * ways(rest - 1, used) + BigInt(u - used) * ways(rest - 1, used + 1); memo.set(key, v); }
    return v;
  };
  const seen = new Set<number>(), out: number[] = [];
  for (let q = 0; q < s; q++) {
    for (let b = 0; ; b++) {
      if (b >= u) throw new Error("만드는 법 — 칸 번호가 수를 넘는다");
      const w = ways(s - q - 1, seen.size + (seen.has(b) ? 0 : 1));
      if (r < w) { out.push(b); seen.add(b); break; }
      r -= w;
    }
  }
  return out;
}

/**
 * 한 끝의 사슬 — 차례대로 늘어선 항목(점이 아닌 줄 · 칸)의 번호. 번호 칸마다 앞 칸과의 사이가 *같아도 된다(weak)* · *커져야 한다(strict)* 이고,
 * 이웃한 칸 쌍은 `atPair` 가 정한다(*merge* 는 앞 칸과 한 번호). 커지는 사슬 q(1 … top 에서 고른 조합)를 같아도 되는 사이 수만큼 접는다.
 */
function chainPositions(items: readonly CrossKind[], multi: (k: CrossKind) => boolean, atPair: (equal: boolean) => "strict" | "weak" | "merge",
  equal: ReadonlySet<number>, top: number, idx: bigint): number[][] {
  const gaps: ("strict" | "weak")[] = [], slots: number[][] = [];
  let slot = -1, pair = 0;
  items.forEach((k, p) => {
    const g = p > 0 && k === 3 && items[p - 1] === 3 ? atPair(equal.has(pair++)) : "weak";
    let first: number;
    if (p > 0 && g === "merge") first = slot;
    else { if (p > 0) gaps.push(g === "strict" ? "strict" : "weak"); first = ++slot; }
    if (multi(k)) { gaps.push("strict"); slots.push([first, ++slot]); } else slots.push([first]);
  });
  let weak = 0;
  const pos = unrankComb(top, slot + 1, idx).map((v, i) => { if (i > 0 && gaps[i - 1] === "weak") weak++; return v + 1 - weak; });
  return slots.map((sl) => sl.map((i) => pos[i]));
}

/**
 * 행 안의 r 번째 경우 — `labels` 가 *count* 면 번호 붙인 경우(교차하지 않는다), *layouts* 면 번호를 뗀 배치(번호를 차례대로 매긴다 — 번호만 다른 것은 하나로).
 * 들르는 쪽이 가장 안쪽 자리라, 들르는 쪽 수의 배수 번호는 번호가 커지는 쪽만 고른 것이다.
 */
function crossBuild(nc: number, np: number, L: number, r: CrossRow, i: bigint, labels: "count" | "layouts"): MadeLine[] {
  let x = i;
  const take = (m: bigint) => { const v = x % m; x /= m; return v; };
  const dir = take(r.dirs), pIdx = take(r.parentPlaces), cIdx = take(r.childPlaces), tIdx = take(r.ties), sIdx = take(r.slots);
  // 칸을 끼우는 자리 — 칸 덩이 u − a 개를 점이 아닌 줄 사이 t + 1 곳에, 덩이마다 칸 수
  const isCell: boolean[] = [];
  if (r.u === 0) for (let p = 0; p < r.t; p++) isCell.push(false);
  else {
    const per = C_(r.u - 1, r.a), groups = r.u - r.a;
    const where = unrankComb(r.t + 1, groups, sIdx / per), lens = composition(r.u, groups, sIdx % per);
    for (let g = 0, gi = 0; g <= r.t; g++) {
      if (where[gi] === g) { for (let c = 0; c < lens[gi]; c++) isCell.push(true); gi++; }
      if (g < r.t) isCell.push(false);
    }
  }
  // 점이 아닌 줄의 종류와 줄 번호 · 칸마다 점 줄 번호
  let nonPoint: { kind: CrossKind; label: number }[];
  let cellLabels: number[][];
  if (labels === "count") {
    const cellIdx = take(r.cells), orderIdx = take(r.order);
    const kindOf = unrankWord([r.x, r.y, r.z, r.s], x) as CrossKind[];
    const np0 = kindOf.flatMap((k, b) => (k < 3 ? [b] : [])), pts = kindOf.flatMap((k, b) => (k === 3 ? [b] : []));
    nonPoint = unrankPerm(r.t, orderIdx).map((q) => ({ kind: kindOf[np0[q]], label: np0[q] }));
    cellLabels = Array.from({ length: r.u }, () => []);
    unrankCells(r.s, r.u, cellIdx).forEach((c, q) => cellLabels[c].push(pts[q]));
  } else {
    const sizeIdx = take(r.sizes);
    const word = unrankWord([r.x, r.y, r.z], x) as CrossKind[], sizes = r.u === 0 ? [] : composition(r.s, r.u, sizeIdx);
    // 번호는 차례대로 — 늘어선 차례로 0 부터
    let next = 0, wi = 0, ci = 0;
    nonPoint = [];
    cellLabels = [];
    for (const cell of isCell) {
      if (cell) cellLabels.push(Array.from({ length: sizes[ci++] }, () => next++));
      else nonPoint.push({ kind: word[wi++], label: next++ });
    }
  }
  const items: CrossKind[] = [], itemLabels: number[][] = [];
  for (let p = 0, wi = 0, ci = 0; p < isCell.length; p++) {
    if (isCell[p]) { items.push(3); itemLabels.push(cellLabels[ci++]); } else { const it = nonPoint[wi++]; items.push(it.kind); itemLabels.push([it.label]); }
  }
  const equal = new Set(unrankComb(r.a, r.e, tIdx)), k = r.t + r.u;
  const cpos = chainPositions(items, (q) => q === 0 || q === 1, (eq) => (eq ? "merge" : "strict"), equal, nc + k - 1 - r.a, cIdx);
  const ppos = chainPositions(items, (q) => q === 0 || q === 2, (eq) => (eq ? "strict" : "weak"), equal, np + k - 1 - r.e, pIdx);
  const out: MadeLine[] = new Array(L);
  let bit = 0;
  const side = (pos: number[]) => {
    if (pos.length === 1) return [pos[0]];
    const seq = run(pos[0], pos[1]);
    return (dir >> BigInt(bit++)) & 1n ? seq.reverse() : seq;
  };
  items.forEach((_, p) => {
    const child = side(cpos[p]), parent = side(ppos[p]);
    for (const b of itemLabels[p]) out[b] = { child, parent };
  });
  return out;
}
/** 두 끝을 함께 만드는 법 — 번호 i 를 행에서 찾고 행 안에서 나눈다 */
function crossPick(nc: number, np: number, L: number, rows: readonly CrossRow[], i: bigint, labels: "count" | "layouts"): MadeLine[] {
  let x = i;
  for (const r of rows) {
    if (x >= r[labels]) { x -= r[labels]; continue; }
    return crossBuild(nc, np, L, r, x, labels);
  }
  throw new Error("만드는 법 — 번호가 수를 넘는다");
}
/** 행을 펼친 경우 — 앞에서 limit 개까지, 들르는 쪽은 번호가 커지는 쪽만(화면이 펼칠 때만 만든다 — 셈은 쓰지 않는다) */
export function crossItems(nc: number, np: number, L: number, r: CrossRow, labels: "count" | "layouts", limit: number): MadeLine[][] {
  const out: MadeLine[][] = [], total = r[labels] / r.dirs;
  for (let k = 0n; k < total && out.length < limit; k++) out.push(crossBuild(nc, np, L, r, k * r.dirs, labels));
  return out;
}
/** 두 끝을 함께 센 경우를 모두 만든다(시험 전용 — 행을 차례로 다 만든다) */
export function crossAll(nc: number, np: number, L: number, labels: "count" | "layouts"): MadeLine[][] {
  const rows = crossRows(nc, np, L), total = rows.reduce((a, r) => a + r[labels], 0n), out: MadeLine[][] = [];
  for (let i = 0n; i < total; i++) out.push(crossPick(nc, np, L, rows, i, labels));
  return out;
}

/**
 * 교차하지 않는다 · 번호만 다른 것은 하나로의 식 — 행([CrossRow])을 겹으로 묶은 꼴(줄 종류 → 칸 → 끼우는 자리 → 같은 쌍):
 *   Σ_(x, y, z) [ 번호 × 들르는 쪽 × Σ_u [ 칸 × Σ_a [ 끼우는 자리 × Σ_e [ 같은 쌍 × The child 사슬 × The parent 사슬 ] ] ] ]
 * `labels` 가 *count* 면 번호 = 종류 × 차례, 칸 = T(s, u). *layouts* 면 번호 = 종류의 차례, 칸 = 칸마다 점 줄 수. 두 꼴은 이 두 자리만 다르다 —
 * 화면이 같은 묶음으로 견주어 바뀐 자리를 칠한다. 경우가 없는 행은 식에 넣지 않는다.
 */
function crossExpr(put: (n: FormulaNumber) => Expr, rows: readonly CrossRow[], labels: "count" | "layouts"): Expr {
  const k0 = num("k.0"), k1 = num("k.1"), k2 = num("k.2"), LX = num("L"), ncX = num("n.c"), npX = num("n.p");
  const idx = (letter: string, v: number, how: string) => put({ id: `nx.${letter}.${v}`, name: `${how} ${v}`, sym: letter, value: BigInt(v), from: "index", how: `식 속 차례 — ${how}`, def: null });
  const X = (v: number) => idx("x", v, "두 끝 다 머신 둘 이상을 들르는 줄 수");
  const Y = (v: number) => idx("y", v, "The child 쪽만 머신 둘 이상을 들르는 줄 수");
  const Z = (v: number) => idx("z", v, "The parent 쪽만 머신 둘 이상을 들르는 줄 수");
  const U = (v: number) => idx("u", v, "칸 수 — 두 끝에서 다 같은 머신 하나를 들르는 점 줄 묶음");
  const A = (v: number) => idx("a", v, "이웃한 칸 쌍의 수");
  const E = (v: number) => idx("e", v, "이웃한 칸 쌍 가운데 The child 머신이 같은 쌍의 수");
  /** T(s, u) — 뺄셈 없는 되풀이 */
  const cellsNum = (s: number, u: number): Expr => {
    const id = `nx.T.${s}.${u}`;
    if (s === 0 && u === 0) return put({ id, name: "T(0, 0)", sym: "T", value: 1n, from: "made", how: "점 줄이 없고 칸도 없다 — 하나", def: k1 });
    if (u === 0 || u > s) return put({ id, name: `T(${s}, ${u})`, sym: "T", value: 0n, from: "made", how: "칸이 모자라거나 남는다 — 없다", def: k0 });
    return put({
      id, name: `T(${s}, ${u})`, sym: "T", value: surjections(s, u), from: "made",
      how: `점 줄 ${s} 개를 칸 ${u} 개에 차례대로, 칸마다 하나 이상 나누는 수 — T(s, u) = u × (T(s − 1, u) + T(s − 1, u − 1)). 마지막 점 줄이 남과 함께인 칸 u 개 가운데 하나에 들거나, 혼자 칸을 이루어 u 자리 가운데 하나에 선다`,
      def: mul(U(u), plus(cellsNum(s - 1, u), cellsNum(s - 1, u - 1))),
    });
  };
  const groupBy = (xs: readonly CrossRow[], f: (r: CrossRow) => string | number) => {
    const m = new Map<string | number, CrossRow[]>();
    for (const r of xs) m.set(f(r), [...(m.get(f(r)) ?? []), r]);
    return [...m.values()];
  };
  return sum(groupBy(rows, (r) => `${r.x}.${r.y}.${r.z}`).map((rs) => {
    const { x, y, z, t, s } = rs[0], xX = X(x), yX = Y(y), zX = Z(z), key = `${x}.${y}.${z}`;
    const tX = put({ id: `nx.t.${key}`, name: `점이 아닌 줄 수(x ${x} · y ${y} · z ${z})`, sym: "t", value: BigInt(t), from: "made", how: "적어도 한 끝에서 머신 둘 이상을 들르는 줄 — 세 종류를 더한다", def: plus(xX, yX, zX) });
    const sX = put({ id: `nx.s.${key}`, name: `점 줄 수(x ${x} · y ${y} · z ${z})`, sym: "s", value: BigInt(s), from: "made", how: "두 끝 다 머신 하나만 들르는 줄 — The Belt Line 수에서 세 종류를 뺀다", def: minus(LX, xX, yX, zX) });
    const mc = put({ id: `nx.mc.${x}.${y}`, name: `The child 쪽 머신 둘 이상을 들르는 줄 수(x ${x} · y ${y})`, sym: "m_c", value: BigInt(x + y), from: "made", how: "두 끝 다 둘 이상인 줄과 The child 쪽만 둘 이상인 줄", def: plus(xX, yX) });
    const mp = put({ id: `nx.mp.${x}.${z}`, name: `The parent 쪽 머신 둘 이상을 들르는 줄 수(x ${x} · z ${z})`, sym: "m_p", value: BigInt(x + z), from: "made", how: "두 끝 다 둘 이상인 줄과 The parent 쪽만 둘 이상인 줄", def: plus(xX, zX) });
    const label = labels === "count"
      ? mul(
        put({
          id: `nx.kind.${key}`, name: `어느 줄이 어느 종류인가(x ${x} · y ${y} · z ${z})`, sym: "K", value: rs[0].kinds, from: "made",
          how: "줄 L 개 가운데 두 끝 다 둘 이상인 줄 x 개, 남은 것 가운데 The child 쪽만 y 개, 또 남은 것 가운데 The parent 쪽만 z 개를 고른다(나머지는 점 줄)",
          def: mul(binom(LX, xX), binom(minus(LX, xX), yX), binom(minus(LX, xX, yX), zX)),
        }),
        put({ id: `nx.ord.${t}`, name: `점이 아닌 줄의 차례(t = ${t})`, sym: "O", value: rs[0].order, from: "made", how: "점이 아닌 줄 t 개를 두 끝에서 함께 위에서부터 늘어놓는 차례 — 번호 붙인 줄이라 어느 줄이 몇째인가를 고른다", def: fact(tX) }))
      : put({
        id: `nx.word.${key}`, name: `종류의 차례(x ${x} · y ${y} · z ${z})`, sym: "W", value: rs[0].words, from: "made",
        how: "번호를 떼면 점이 아닌 줄은 종류만 남는다 — 차례대로 늘어선 t 자리 가운데 두 끝 다 둘 이상인 x 자리, 남은 것 가운데 The child 쪽만 y 자리를 고른다",
        def: mul(binom(tX, xX), binom(minus(tX, xX), yX)),
      });
    const dirs = put({ id: `nx.dir.${key}`, name: `들르는 쪽(x ${x} · y ${y} · z ${z})`, sym: "D", value: rs[0].dirs, from: "made", how: "끝마다 머신 둘 이상을 들르는 줄은 번호가 커지는 쪽 · 작아지는 쪽 둘", def: pow(k2, plus(mc, mp)) });
    return mul(label, dirs, sum(groupBy(rs, (r) => r.u).map((rsu) => {
      const u = rsu[0].u, uX = U(u), k = t + u;
      const kX = put({ id: `nx.k.${key}.${u}`, name: `늘어선 항목 수(x ${x} · y ${y} · z ${z} · u ${u})`, sym: "k", value: BigInt(k), from: "made", how: "점이 아닌 줄과 칸을 더한다", def: plus(tX, uX) });
      const cell = labels === "count"
        ? cellsNum(s, u)
        : put({
          id: `nx.size.${s}.${u}`, name: `칸마다 점 줄 수(s ${s} · u ${u})`, sym: "S", value: rsu[0].sizes, from: "made",
          how: "번호를 떼면 칸에는 점 줄의 수만 남는다 — 점 줄 s 개를 칸 u 개에 하나 이상씩 차례대로 나눈다(자르는 곳 u − 1 개를 s − 1 곳 가운데 고른다)",
          def: u === 0 ? k1 : binom(minus(sX, k1), minus(uX, k1)),
        });
      return mul(cell, sum(groupBy(rsu, (r) => r.a).map((rsa) => {
        const a = rsa[0].a, aX = A(a);
        const slot = put({
          id: `nx.slot.${t}.${u}.${a}`, name: `칸을 끼우는 자리(t ${t} · u ${u} · a ${a})`, sym: "P", value: rsa[0].slots, from: "made",
          how: "이웃한 칸이 a 쌍이면 칸 덩이가 u − a 개다 — 덩이를 점이 아닌 줄 사이 t + 1 곳 가운데에 놓고, 칸 u 개를 덩이마다 하나 이상 나눈다",
          def: u === 0 ? k1 : mul(binom(plus(tX, k1), minus(uX, aX)), binom(minus(uX, k1), aX)),
        });
        return mul(slot, sum(rsa.map((r) => {
          const eX = E(r.e), at = `${key}.${u}.${a}.${r.e}`;
          const tie = put({ id: `nx.tie.${a}.${r.e}`, name: `같은 쌍(a ${a} · e ${r.e})`, sym: "Q", value: r.ties, from: "made", how: "이웃한 칸 쌍 a 개 가운데 *The child 머신은 같고 The parent 머신이 커지는* 쌍 e 개를 고른다(나머지는 The child 머신이 커진다)", def: binom(aX, eX) });
          const cp = put({
            id: `nx.cp.${at}`, name: `The child 사슬(x ${x} · y ${y} · z ${z} · u ${u} · a ${a} · e ${r.e})`, sym: "c", value: r.childPlaces, from: "made",
            how: "The child 쪽 번호 k + m_c − e 개를 작아지지 않게 늘어놓는다 — 한 줄 안과 *커진다* 칸 쌍은 커지게, *같다* 칸 쌍은 한 번호로. 같아도 되는 사이(k − 1 − a 곳)만큼 칸을 펴 이항계수 하나로 센다",
            def: binom(minus(plus(ncX, kX), k1, aX), minus(plus(kX, mc), eX)),
          });
          const pp = put({
            id: `nx.pp.${at}`, name: `The parent 사슬(x ${x} · y ${y} · z ${z} · u ${u} · a ${a} · e ${r.e})`, sym: "p", value: r.parentPlaces, from: "made",
            how: "The parent 쪽 번호 k + m_p 개를 작아지지 않게 늘어놓는다 — 한 줄 안과 *같다* 칸 쌍(The child 가 같으니 The parent 가 커진다)은 커지게. 같아도 되는 사이(k − 1 − e 곳)만큼 칸을 편다",
            def: binom(minus(plus(npX, kX), k1, eX), plus(kX, mp)),
          });
          return mul(tie, cp, pp);
        })));
      })));
    })));
  }));
}

/**
 * *두 끝 사이에서 교차하지 않는다* 가 읽는 값 — 두 줄 사이의 관계(2026-12-11 사용자 *"화면까지 맞추기"* — 갈래를 물음 나무로 · The Rule Book §5.3).
 * 한 끝에서 두 줄을 늘어놓는 차례는 0 가지(겹친다 — 한 끝에서 겹치지 않는다가 지운다) · 1 가지 · 2 가지(같은 머신 하나에 둘 다 설 때만)다.
 * 끝마다 짝을 그 가짓수로 가르고([PAIR_SHAPES] 의 꼴에서), 두 끝의 짝은 그 곱으로 가른다 — 두 끝이 다 1 가지면 두 끝의 차례가 같은가로 한 번 더 가른다.
 * 짝은 줄 a · 줄 b 의 차례가 있는 짝이고(한 끝에서 겹치지 않는다의 짝과 같다), 들르는 쪽은 세지 않는다. 다섯 잎을 더하면 받은 짝 C(n_c + 1, 2)² × C(n_p + 1, 2)² 이다.
 */
export interface CrossPairEnd {
  /** 차례가 0 가지인 짝 — 꼴 *안쪽* · *둘 이상* */
  none: bigint;
  /** 차례가 1 가지이고 줄 a 가 앞인 짝(줄 b 가 앞인 짝도 같은 수) — 남기는 꼴 가운데 같은 머신 하나에 둘 다 서는 꼴을 뺀 것의 한 방향 */
  ahead: bigint;
  /** 차례가 2 가지인 짝 — 같은 머신 하나에 둘 다 선다 */
  free: bigint;
}
/** 두 줄이 같은 머신 하나에 둘 다 서는 꼴([x] · [x]) */
export const isFreeShape = (s: PairShape) => s.k === 1;
export function crossPairEnd(n: number): CrossPairEnd {
  let none = 0n, ahead = 0n, free = 0n;
  for (const s of PAIR_SHAPES) {
    const c = C_(n, s.k);
    if (!PAIR_KEPT[s.rel]) none += s.swaps * c;
    else if (isFreeShape(s)) free += c;
    else ahead += c; // 남기는 꼴은 바꾼 꼴이 다르다(swaps 2) — 한 꼴이 한 방향
  }
  return { none, ahead, free };
}
/** 두 끝의 짝 — 물음 나무의 잎마다 */
export interface CrossPairs {
  c: CrossPairEnd;
  p: CrossPairEnd;
  /** 두 끝 다 1 가지 · 같은 차례 — 2 c₁ p₁ */
  same: bigint;
  /** 두 끝 다 1 가지 · 반대 차례(교차) — 2 c₁ p₁ */
  cross: bigint;
  /** 한 끝만 1 가지 — 2 c₁ p₂ + 2 c₂ p₁ */
  oneEnd: bigint;
  /** 두 끝 다 2 가지(같은 칸) — c₂ p₂ */
  cell: bigint;
  /** 한 끝이라도 0 가지(한 끝에서 겹치지 않는다가 지웠다) — c₀ (p₀ + 2 p₁ + p₂) + (2 c₁ + c₂) p₀ */
  gone: bigint;
}
export function crossPairs(nc: number, np: number): CrossPairs {
  const c = crossPairEnd(nc), p = crossPairEnd(np);
  return {
    c, p,
    same: 2n * c.ahead * p.ahead,
    cross: 2n * c.ahead * p.ahead,
    oneEnd: 2n * c.ahead * p.free + 2n * c.free * p.ahead,
    cell: c.free * p.free,
    gone: c.none * (p.none + 2n * p.ahead + p.free) + (2n * c.ahead + c.free) * p.none,
  };
}

/**
 * The Interim Rule *두 끝 사이에서 교차하지 않는다* 의 식 정의(2026-12-10 — 머리말의 세 걸음 가운데 둘째).
 * **읽는 값은 두 끝에서 줄마다의 가장 위 · 가장 아래 머신**이다 — 두 줄의 위아래가 두 끝에서 서로 뒤집히면 지운다. 겹치지 않는 경우에서는 뒤집힌 두 줄이 없는 것과
 * 두 끝에서 함께 위에서부터 늘어놓을 줄 차례(두 끝 다 사슬)가 있는 것이 같고, 식은 그 차례로 센다.
 * 한 끝만 보아서는 알 수 없다(어느 차례로 늘어놓나를 다른 끝이 정한다) — 그래서 **두 끝의 인수의 곱이 서지 않고 식이 두 끝을 함께 센 식 하나가 된다**.
 * 남는 경우를 행([CrossRow])으로 바로 센다 — 받은 식과 같은 묶음으로 다시 쓰지 않는다(받은 꼴은 끝마다 따로 묶여 있어, 같은 행으로 쓰면 행이 두 끝의 곱이 아니다).
 * 주장(무엇을 잃지 않나) · 유도(짝 판정 ⟺ 줄 L 개 판정 · 행마다 차례가 하나뿐인 까닭) · 반례 · 그림은 docs/auto-layout/lineTable/The-Rule-Book/noCross.html §5(2026-12-11 · 절 번호 = Apply Order).
 */
export function noCrossStep(prev: FormulaStep, spec: LinkSpec, L: number): FormulaStep {
  const f = endsOf(prev.formula, "두 끝 사이에서 교차하지 않는다");
  const { book, put } = ledger(f.numbers);
  const nc = spec.childCount, np = spec.parentCount, rows = crossRows(nc, np, L);
  const joint = crossExpr(put, rows, "count");
  const total = rows.reduce((a, r) => a + r.count, 0n);
  if (valueOf(joint, book) !== total) throw new Error("두 끝 사이에서 교차하지 않는다 — 식과 행의 합이 다르다(정의의 결함)");
  return {
    rule: "noCross",
    place: "식 전체(두 끝을 함께 — 두 끝의 인수의 곱이 서지 않는다)",
    form: "두 끝의 인수의 곱을, 줄 종류 · 칸 · 칸을 끼우는 자리 · 같은 쌍으로 묶은 두 끝을 함께 센 합 하나로 바꾼다",
    values: { kind: "cross", L, nc, np, rows },
    regrouped: null,
    jointForm: null,
    formula: { kind: "joint", joint, numbers: book },
    making: {
      text: `두 끝을 함께, 줄마다 종류(두 끝 다 둘 이상 · The child 쪽만 · The parent 쪽만 · 점)와 점이 아닌 줄의 차례, 점 줄을 칸에 나누기, 칸을 끼우는 자리, ` +
        `이웃 칸 쌍마다 어느 끝이 커지나, 끝마다 사슬의 번호, 들르는 쪽을 고른다(${fmt(total)} 가지). ` +
        `두 끝의 번호를 같은 차례로 늘어놓아 사슬을 지으므로, 만든 경우는 확인하지 않아도 두 줄의 위아래가 두 끝에서 뒤집히지 않는다 — 교차하지 않는다.`,
      both: (i) => crossPick(nc, np, L, rows, i, "count"),
    },
  };
}

/**
 * The Interim Rule *번호만 다른 것은 하나로* 의 식 정의(2026-12-10 — 머리말의 세 걸음 가운데 셋째).
 * **읽는 값은 줄 번호와 두 끝의 차례**다 — 번호만 바꾸면 같아지는 경우 가운데 위에서부터 번호를 매긴 하나만 남긴다. 겹침과 교차를 앞 두 걸음이 지웠으니, 남는 경우에서는 줄 k 가 두 끝에서 다 위에서 k 째다.
 * 받은 식과 같은 묶음([CrossRow])에서 번호를 붙이는 인수 둘만 바꾼다(`jointForm` — 종류 × 차례 → 종류의 차례 · T(s, u) → 칸마다 점 줄 수).
 * 번호가 두 끝의 차례대로면 끝마다 줄 1 부터 늘어서 **두 끝이 다시 나뉜다** — 그래서 `formula` 는 끝마다 사슬의 곱이다:
 * 끝마다 Σ C(L, j) × 2^j × C(n + L − 1, L + j)(머신 둘 이상을 들르는 줄 수 j · 사슬의 자리 — [ChainRow]). 두 꼴의 값이 같은지 본다.
 * 주장(무엇을 잃지 않나 — 번호만 다른 묶음마다 꼭 하나가 남아 배치를 지우지 않는다) · 유도 · 그림은 docs/auto-layout/lineTable/The-Rule-Book/lineNumber.html §6(2026-12-11 · 절 번호 = Apply Order).
 */
export function lineNumberStep(prev: FormulaStep, spec: LinkSpec, L: number): FormulaStep {
  if (prev.formula.kind !== "joint") throw new Error("번호만 다른 것은 하나로의 정의가 받는 꼴이 아니다 — 두 끝을 함께 센 식이어야 한다");
  const { book, put } = ledger(prev.formula.numbers);
  const k1 = num("k.1"), k2 = num("k.2"), LX = num("L");
  const nc = spec.childCount, np = spec.parentCount, rows = crossRows(nc, np, L);
  const jointForm = crossExpr(put, rows, "layouts");
  const J = Array.from({ length: L + 1 }, (_, j) => put({
    id: `j.${j}`, name: `머신 둘 이상을 들르는 줄 수 ${j}`, sym: "j", value: BigInt(j), from: "index",
    how: "식 속 차례 — 한 끝에서 머신 둘 이상을 들르는 줄의 수. 0 부터 L 까지 항 하나씩", def: null,
  }));
  const Lj = J.map((jx, j) => put({
    id: `ln.lj.${j}`, name: `사슬에 놓는 번호 수(j = ${j})`, sym: "L+j", value: BigInt(L + j), from: "made",
    how: "줄마다 가장 위 머신 번호 하나, 머신 둘 이상을 들르는 줄은 가장 아래 번호 하나 더", def: plus(LX, jx),
  }));
  const end = (key: "c" | "p", n: number, who: string) => {
    const nX = num(`n.${key}`);
    const top = put({
      id: `ln.t.${key}`, name: `${who} 쪽 사슬의 번호 칸`, sym: `t_${key}`, value: BigInt(n + L - 1), from: "made",
      how: "번호 1 … n 에 줄 사이 L − 1 곳을 더한다 — 줄 사이에서는 번호가 같아도 되므로, 작아지지 않는 사슬을 커지는 사슬로 펴면 칸이 L − 1 늘어난다",
      def: minus(plus(nX, LX), k1),
    });
    const chain = chainRows(n, L);
    const e = sum(J.map((jx, j) => mul(binom(LX, jx), pow(k2, jx), binom(top, Lj[j]))));
    const total = chain.reduce((a, r) => a + r.count, 0n);
    if (valueOf(e, book) !== total) throw new Error(`번호만 다른 것은 하나로(${who}) — 사슬의 식과 행의 합이 다르다(정의의 결함)`);
    const values: ChainValuesEnd = { key, who, n, rows: chain };
    return { e, chain, total, values };
  };
  const c = end("c", nc, "The child"), p = end("p", np, "The parent");
  const formula: CaseFormula = { kind: "ends", child: c.e, parent: p.e, numbers: book };
  const total = rows.reduce((a, r) => a + r.layouts, 0n);
  if (valueOf(jointForm, book) !== total || c.total * p.total !== total) throw new Error("번호만 다른 것은 하나로 — 번호를 뗀 수 · 사슬의 곱 · 행의 합이 다르다(정의의 결함)");
  return {
    rule: "lineNumber",
    place: "식 전체 — 번호를 붙이는 인수 둘(종류 × 차례 · 칸 나누기)을 바꾸고, 두 끝의 인수의 곱으로 다시 나뉜다",
    form: "같은 묶음에서 번호를 붙이는 인수 둘을 번호를 뗀 수로 바꾼다 — 종류 × 차례 → 종류의 차례, T(s, u) → 칸마다 점 줄 수. 그러면 끝마다 사슬의 곱 Σ C(L, j) × 2^j × C(n + L − 1, L + j) 와 같다",
    values: { kind: "number", L, nc, np, rows, ends: [c.values, p.values] },
    regrouped: null,
    jointForm,
    formula,
    making: {
      text: `번호를 두 끝의 차례대로 매기면 끝마다 따로 고를 수 있다. 끝마다 머신 둘 이상을 들르는 줄 수 j 를 고르고, 그 j 개가 어느 줄인지 · 줄마다 들르는 쪽 · ` +
        `사슬의 번호(줄 1 부터 차례로 줄마다 가장 위 · 가장 아래 머신)를 고른다(The child 쪽 ${fmt(c.total)} 가지 · The parent 쪽 ${fmt(p.total)} 가지). ` +
        `사슬을 줄 1 부터 차례로 놓으므로, 만든 경우는 확인하지 않아도 줄 k 가 두 끝에서 다 위에서 k 째다.`,
      child: (i) => chainPick(nc, L, c.chain, i),
      parent: (i) => chainPick(np, L, p.chain, i),
    },
  };
}

/**
 * 식 정의가 있는 The Rule — `Apply Order` 차례로. 받은 값만 읽는 둘(`linesCap` · `childSum`)은 식 안이 아니라 줄 수에서 판정한다(흐름-판단.md §7 · [build.ts](./build.ts)).
 * 여기 없는 The Rule 은 미구현이다 — 화면 · 결과가 그렇다고 말하고, 옛 셈으로 메우지 않는다.
 */
export const FORMULA_RULES: readonly RuleId[] = ["contiguous", "noOverlap", "noCross", "lineNumber"];

/**
 * 품목 줄 하나 · The Belt Line 수 L 의 식 — 처음 식과, 식 정의가 있는 The Rule 마다 한 걸음(`Apply Order` 대로).
 * 지금은 이어진 번호 · 한 끝에서 겹치지 않는다 · 두 끝 사이에서 교차하지 않는다 · 번호만 다른 것은 하나로가 있다 — 뒤의 The Rule 은 아직 걸지 않은 식이다.
 */
export function formulaSteps(spec: LinkSpec, L: number): FormulaStep[] {
  const start = startStep(spec, L);
  const ct = contiguousStep(start, spec, L);
  const no = noOverlapStep(ct, spec, L);
  const nx = noCrossStep(no, spec, L);
  return [start, ct, no, nx, lineNumberStep(nx, spec, L)];
}

/**
 * 계산 표(2026-12-09 — 계획 tempPlanDocs/경우의-수-식/CLAUDE.md 2026-12-09). **가독성보다 계산** — 사람을 이해시키는 표는 이 표들에서 끌어온다.
 * 값 하나는 한 곳에만 둔다: 끝의 머신 수는 끝마다 한 번([CalcEnd]), The Belt Line 수 L 은 한 번. 줄마다 같은 값을 되풀이하지 않는다 —
 * 줄 1 · 2 · 3 은 같은 The Visit Sequence Table 에서 고르므로 줄 하나가 고를 수는 사실 하나다(L 번 곱할 뿐).
 * 표 가([SetClassRow]) — 끝마다 줄 하나가 들를 수 있는 머신의 모음을 갈래로 나눈 행. 갈래는 식이 세는 묶음 그대로다:
 *   g = 2^n − 1 − n − C(n, 2) 의 *머신 하나(n)* · *둘 이상이고 번호가 이어짐(양 끝 둘을 고르는 C(n, 2))* · *나머지(번호 사이가 빔)*.
 *   낱낱의 모음(`{1, 3}` 따위)은 행으로 두지 않는다 — 계산은 갈래마다 닫힌 식으로 세고 낱낱의 모음을 쓰지 않는다(머신 12 대면 끝 하나에 4,095 개).
 * 표 나([StepCalcRow]) — 걸음마다 끝마다 줄 하나가 고를 수. 원점(아무 The Rule 도 걸지 않은 걸음)은 표 가의 모든 행의 *모음 수 × 모음 하나의 Visit Sequence 수* 의 합,
 *   The Rule 은 앞 걸음의 수에서 그 The Rule 이 지운 행의 몫을 뺀다(지운 행의 모음 수가 0 이어도 뺄셈으로 남긴다). 경우의 수는 끝마다 (고를 수)^L 의 곱이다.
 * 표 나의 수는 표 가에서 셈한다 — 식(걸음의 [CaseFormula])에서 옮겨 적지 않는다. 둘이 다르면 정의의 결함이라 던진다(출처 장부 `ledger` 와 같은 확인).
 */
export interface CalcTables {
  /** The Belt Line 수 — 한 번만 */
  L: number;
  ends: CalcEnd[];
  /** 표 가 — 모음의 갈래 */
  classes: SetClassRow[];
  /** 표 나 — 걸음 */
  steps: StepCalcRow[];
  /** 표 다 — 한 끝에서 겹치지 않는 줄 조합의 갈래((j, f) 행 · 끝마다). 그 걸음이 없으면 빈 목록 */
  overlap: (OverlapRow & { end: "c" | "p" })[];
  /** 표 라 — 교차하지 않는 경우의 갈래(두 끝을 함께). 번호 붙인 수와 번호를 뗀 수를 함께 든다. 그 걸음이 없으면 빈 목록 */
  cross: CrossRow[];
  /** 표 마 — 번호를 뗀 뒤 한 끝의 사슬의 갈래(j 행 · 끝마다). 그 걸음이 없으면 빈 목록 */
  chains: (ChainRow & { end: "c" | "p" })[];
}
/** 끝 하나 — 머신 수는 여기에만 */
export interface CalcEnd {
  key: "c" | "p";
  who: string;
  n: number;
}
/** 표 가의 행 — 한 끝의 모음 갈래 하나 */
export interface SetClassRow {
  end: "c" | "p";
  kind: "one" | "run" | "gap";
  /** 갈래 — 사람이 읽는 이름 */
  label: string;
  /** 모음 수의 식 — 그 끝의 머신 수 n 으로 */
  countForm: string;
  count: bigint;
  /** 모음 하나에 붙는 Visit Sequence 수 — 들르는 차례의 가짓수(머신 하나면 1, 둘 이상이면 번호가 커지는 쪽 · 작아지는 쪽 2) */
  orders: bigint;
  /** 이 갈래를 지운 The Rule — 남았으면 null */
  removedBy: RuleId | null;
}
/** 표 나의 행 — 걸음 하나 */
export interface StepCalcRow {
  /** 원점이면 null */
  rule: RuleId | null;
  /** 끝마다의 수 — 두 끝을 함께 세는 걸음(교차하지 않는다)이면 null */
  ends: StepCalcEnd[] | null;
  /** 두 끝을 함께 센 수 — 표 라의 번호 붙인 수의 합. 끝마다 세는 걸음이면 null */
  joint: bigint | null;
}
/**
 * 한 끝의 수 — `perLine` 이면 줄 하나가 고를 수다: `base` 가 null 이면 `terms` 를 더하고(원점), 아니면 `base` 에서 `terms` 를 뺀다(The Rule).
 * `terms` 는 표 가의 행(그 끝 · 그 걸음에 더하거나 뺀 갈래)을 가리킨다. 경우의 수에서 이 끝의 몫은 value^L 이다.
 * 줄 사이를 읽는 걸음에서는 `perLine` 이 거짓이고 value 는 한 끝의 줄 조합 수다 — `rows` 가 더한 표(다 또는 마)의 행의 수다. 경우의 수에서 이 끝의 몫은 value 그대로다.
 */
export interface StepCalcEnd {
  key: "c" | "p";
  base: bigint | null;
  terms: { kind: SetClassRow["kind"]; count: bigint; orders: bigint }[];
  rows: { table: "다" | "마"; counts: bigint[] } | null;
  perLine: boolean;
  value: bigint;
}

/** 표 가의 행 — 한 끝의 갈래 셋. 이어진 번호가 걸려 있으면 *번호 사이가 빔* 을 그 The Rule 이 지웠다 */
function setClasses(key: "c" | "p", n: number, rules: readonly RuleId[]): SetClassRow[] {
  const N = BigInt(n), runs = binomValue(N, 2n);
  return [
    { end: key, kind: "one", label: "머신 하나", countForm: "n", count: N, orders: 1n, removedBy: null },
    { end: key, kind: "run", label: "둘 이상, 번호가 이어짐", countForm: "C(n, 2)", count: runs, orders: 2n, removedBy: null },
    { end: key, kind: "gap", label: "둘 이상, 번호 사이가 빔", countForm: "2ⁿ − 1 − n − C(n, 2)", count: 2n ** N - 1n - N - runs, orders: 2n, removedBy: rules.includes("contiguous") ? "contiguous" : null },
  ];
}

/** 품목 줄 하나 · The Belt Line 수 L 의 계산 표 — `steps` 는 같은 L 의 [formulaSteps] */
export function calcTables(spec: LinkSpec, L: number, steps: readonly FormulaStep[]): CalcTables {
  const ends: CalcEnd[] = [{ key: "c", who: "The child", n: spec.childCount }, { key: "p", who: "The parent", n: spec.parentCount }];
  const rules = steps.flatMap((s) => (s.rule ? [s.rule] : []));
  const classes = ends.flatMap((e) => setClasses(e.key, e.n, rules));
  const term = (r: SetClassRow) => ({ kind: r.kind, count: r.count, orders: r.orders });
  const share = (t: { count: bigint; orders: bigint }[]) => t.reduce((a, x) => a + x.count * x.orders, 0n);
  const overlap = rules.includes("noOverlap") ? ends.flatMap((e) => overlapRows(e.n, L).map((r) => ({ ...r, end: e.key }))) : [];
  const cross = rules.includes("noCross") ? crossRows(spec.childCount, spec.parentCount, L) : [];
  const chains = rules.includes("lineNumber") ? ends.flatMap((e) => chainRows(e.n, L).map((r) => ({ ...r, end: e.key }))) : [];
  const combos = (key: "c" | "p", table: "다" | "마"): StepCalcEnd => {
    const counts = (table === "다" ? overlap : chains).filter((r) => r.end === key).map((r) => r.count);
    return { key, base: null, terms: [], rows: { table, counts }, perLine: false, value: counts.reduce((a, x) => a + x, 0n) };
  };
  const rows: StepCalcRow[] = [];
  for (const s of steps) {
    const prev = rows[rows.length - 1];
    let row: StepCalcRow;
    if (s.rule === "noCross") row = { rule: s.rule, ends: null, joint: cross.reduce((a, r) => a + r.count, 0n) };
    else if (s.rule === "noOverlap") row = { rule: s.rule, ends: ends.map((e) => combos(e.key, "다")), joint: null };
    else if (s.rule === "lineNumber") row = { rule: s.rule, ends: ends.map((e) => combos(e.key, "마")), joint: null };
    else {
      row = {
        rule: s.rule, joint: null,
        ends: ends.map((e): StepCalcEnd => {
          const mine = classes.filter((r) => r.end === e.key);
          if (!s.rule) {
            const terms = mine.map(term);
            return { key: e.key, base: null, terms, rows: null, perLine: true, value: share(terms) };
          }
          const before = prev.ends?.find((x) => x.key === e.key);
          if (!before?.perLine) throw new Error(`계산 표(${s.rule}) — 줄 하나가 고를 수를 받지 못했다`);
          const terms = mine.filter((r) => r.removedBy === s.rule).map(term);
          return { key: e.key, base: before.value, terms, rows: null, perLine: true, value: before.value - share(terms) };
        }),
      };
    }
    // 표에서 셈한 수와 식의 값이 같아야 한다 — 끝마다 (줄 하나가 고를 수)^L 또는 줄 조합 수, 두 끝을 함께 센 걸음은 그 수
    const f = s.formula;
    if (row.joint !== null) {
      if (f.kind !== "joint" || valueOf(f.joint, f.numbers) !== row.joint) throw new Error(`계산 표(${s.rule}) — ${row.joint} 이 식의 값과 다르다(정의의 결함)`);
    } else {
      if (f.kind !== "ends") throw new Error(`계산 표(${s.rule ?? "원점"}) — 식이 두 끝의 인수의 곱이 아니다`);
      for (const x of row.ends!) {
        const v = valueOf(x.key === "c" ? f.child : f.parent, f.numbers);
        const mineV = x.perLine ? x.value ** BigInt(L) : x.value;
        if (mineV !== v) throw new Error(`계산 표(${s.rule ?? "원점"} · ${x.key}) — ${mineV} 이 식의 값 ${v} 과 다르다(정의의 결함)`);
      }
    }
    rows.push(row);
  }
  return { L, ends, classes, steps: rows, overlap, cross, chains };
}

/**
 * 식의 한 걸음을 데이터로 — 만드는 법의 함수를 뺀다(worker 가 화면으로 보낼 수 있게).
 * 옛 꼴은 만드는 법의 보기(항마다 첫 번호로 만든 경우)를 여기서 만들어 실었다 — 걸음 5 의 만든 하나와 겹쳐 2026-12-09 사용자가 걷었다.
 */
export type FormulaStepData = Omit<FormulaStep, "making"> & { making: Omit<Making, "child" | "parent" | "both"> };
export function stepData(s: FormulaStep): FormulaStepData {
  const { child: _c, parent: _p, both: _b, ...making } = s.making;
  return { ...s, making };
}
