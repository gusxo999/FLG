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
 * 지금 있는 정의는 The Interim Rule *이어진 번호* 와 The Small Share Rule 1 이다(2026-11-30 사용자 — 규칙을 하나씩). 다른 The Rule 은 미구현이다([FORMULA_RULES]).
 * **The Interim Rule 은 늘 켠다**(2026-12-07 — 방향 결정 평가를 초안 1 에 반영). 세 성질은 끄고 켜는 규칙이 아니라 작은 공간을 만드는 법이라,
 * 스위치로 두면 끈 꼴이 공간의 기본 뜻이 된다. 그래서 끈 꼴(The Small Share Rule 1 이 엇갈리는 지나가는 머신을 받는 꼴)은 정의하지 않는다.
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

/** 경우의 수 식 — 두 끝의 인수의 곱(양 규칙이 두 끝을 묶기 전까지의 뼈대) */
export interface CaseFormula {
  /** 만드는 쪽(The child) 인수 */
  child: Expr;
  /** 쓰는 쪽(The parent) 인수 */
  parent: Expr;
  numbers: ReadonlyMap<string, FormulaNumber>;
}

/** 정의 하나가 식을 바꾼 한 걸음 — 처음 식이면 `rule` 이 null */
export interface FormulaStep {
  rule: RuleId | null;
  /** 읽는 것 — `Reads` 보다 자세히 */
  reads: string;
  /** 닿는 자리 */
  place: string;
  /** 바꾸는 꼴 — 기호 없이 말로 */
  form: string;
  /** 지운 경우 — 규칙이 읽는 값이 어떤 경우를 지웠나와 그런 경우 하나(없으면 null — 지운 것이 없다). 처음 식은 null */
  removed: { text: string; example: string | null } | null;
  /** 받은 식을 이 정의가 읽는 묶음으로 다시 쓴 꼴 — 값은 받은 식과 같다. 묶음을 바꾸지 않는 정의는 null */
  regrouped: CaseFormula | null;
  formula: CaseFormula;
  /** 만드는 법(임시용어) — 이 식이 세는 경우를 번호마다 하나씩 만든다 */
  making: Making;
  /** 설명 문장 — 왜 그렇게 바꾸나 */
  text: string;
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
  /** 고르는 차례마다 무엇을 고르나와 고를 거리(실제 값) — 앞 걸음의 것과 나란히 놓으면 이 규칙이 무엇을 바꿨나가 보인다 */
  choices: Choice[];
  child: (i: bigint) => number[][];
  parent: (i: bigint) => number[][];
  /** 만드는 쪽 인수가 항의 합이면 항마다 첫 번호와 수 — 항마다 하나씩 만들어 보일 때. 아니면 null */
  childTerms: { label: string; start: bigint; count: bigint }[] | null;
}

/** 만드는 법의 한 번 고르기 — 무엇을 고르나와 고를 거리 */
export interface Choice {
  what: string;
  options: string[];
}

const seqText = (seq: number[]) => `[${seq.join(", ")}]`;

/** 경우 하나를 만든다 — 번호 i 를 만드는 쪽 번호(몫)와 쓰는 쪽 번호(나머지)로 나눠 두 끝의 만드는 법에 준다 */
export function makeCase(step: FormulaStep, i: bigint): MadeLine[] {
  const pv = valueOf(step.formula.parent, step.formula.numbers);
  const c = step.making.child(i / pv), p = step.making.parent(i % pv);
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

/** 0 ~ L − 1 에서 k 개를 고르는 길 가운데 번호 i 째(작은 것부터 사전 차례) */
function combinationAt(L: number, k: number, i: bigint): number[] {
  const out: number[] = [];
  let x = i, from = 0;
  for (let r = k; r > 0; r--) {
    for (let a = from; a < L; a++) {
      const c = binomValue(BigInt(L - a - 1), BigInt(r - 1));
      if (x < c) { out.push(a); from = a + 1; break; }
      x -= c;
    }
  }
  return out;
}

const num = (id: string): Expr => ({ kind: "num", id });
const minus = (first: Expr, ...rest: Expr[]): Expr => (rest.length ? { kind: "add", first, rest: rest.map((e) => ({ sign: -1 as const, e })) } : first);
const plus = (first: Expr, ...rest: Expr[]): Expr => (rest.length ? { kind: "add", first, rest: rest.map((e) => ({ sign: 1 as const, e })) } : first);
const mul = (...factors: Expr[]): Expr => (factors.length === 1 ? factors[0] : { kind: "mul", factors });
const pow = (base: Expr, exp: Expr): Expr => ({ kind: "pow", base, exp });
const binom = (top: Expr, bottom: Expr): Expr => ({ kind: "binom", top, bottom });
const fact = (of: Expr): Expr => ({ kind: "fact", of });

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

export const formulaValue = (f: CaseFormula) => valueOf(f.child, f.numbers) * valueOf(f.parent, f.numbers);
export const formulaText = (f: CaseFormula) => `(${exprText(f.child, f.numbers)}) × (${exprText(f.parent, f.numbers)})`;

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
  const factors = L > 1 && e.kind === "mul" ? e.factors : [e];
  const s = factors[0], key = JSON.stringify(s);
  if (factors.length !== L || !factors.every((x) => JSON.stringify(x) === key))
    throw new Error(`${who} 의 정의가 받는 꼴이 아니다 — 인수가 The Belt Line 마다 같은 인수의 곱이어야 한다`);
  return s;
}

/**
 * 처음 식 — 아무 The Rule 도 켜지 않았다.
 * 경우 하나는 끝마다 · The Belt Line 마다 Visit Sequence 하나를 고른 것이라(용어 사전 §3 *경우*) 끝마다 The Belt Line 수만큼 인수 s 를 곱한다.
 */
export function startStep(spec: LinkSpec, L: number): FormulaStep {
  const { book, put } = ledger();
  const k1 = put({ id: "k.1", name: "1", sym: "1", value: 1n, from: "constant", how: "규칙 속 상수", def: null });
  const k2 = put({ id: "k.2", name: "2", sym: "2", value: 2n, from: "constant", how: "규칙 속 상수 — 차례가 둘(번호가 커지는 쪽 · 작아지는 쪽)", def: null });
  put({ id: "L", name: "The Belt Line 수", sym: "L", value: BigInt(L), from: "value", how: "셈하는 The Belt Line 수 — `Min Belt Line Count` 부터 하나씩 올려 센다", def: null });
  const end = (key: "c" | "p", n: number, who: string): Expr => {
    const nId = put({ id: `n.${key}`, name: `${who} 대수`, sym: `n_${key}`, value: BigInt(n), from: "value", how: `값 표의 ${who} 모듈 대수`, def: null });
    const s = put({
      id: `s.${key}`, name: `${who} 쪽 Visit Sequence 의 가짓수`, sym: `s_${key}`, value: BigInt(visitSequences(n).length), from: "made",
      how: `${who} 쪽 Option Table : The Visit Sequence Table 의 Visit Sequence 수 — 들르는 머신을 하나 이상 고르는 길(2^n − 1)마다 하나, 둘 이상 들르면 차례가 둘이라 하나 더`,
      def: plus(nId, mul(k2, minus(pow(k2, nId), k1, nId))),
    });
    return mul(...Array.from({ length: L }, () => s));
  };
  const child = end("c", spec.childCount, "The child"), parent = end("p", spec.parentCount, "The parent");
  const f: CaseFormula = { child, parent, numbers: book };
  const sc = book.get("s.c")!.value, sp = book.get("s.p")!.value;
  const Vc = visitSequences(spec.childCount), Vp = visitSequences(spec.parentCount);
  return {
    rule: null, reads: "—", place: "—", form: "—", removed: null, regrouped: null, formula: f,
    making: {
      text: `The Belt Line 1 부터 차례로, 끝마다 Visit Sequence 하나를 고른다(The child 쪽 ${fmt(sc)} 가지 · The parent 쪽 ${fmt(sp)} 가지). 아무 규칙도 없어 무엇을 골라도 된다.`,
      choices: [
        { what: "줄마다 The child 쪽 Visit Sequence", options: Vc.map((v) => seqText(v.seq)) },
        { what: "줄마다 The parent 쪽 Visit Sequence", options: Vp.map((v) => seqText(v.seq)) },
      ],
      child: (i) => pickEach(Vc, L, i), parent: (i) => pickEach(Vp, L, i), childTerms: null,
    },
    text: `경우 하나는 끝마다 · The Belt Line 마다 Visit Sequence 하나를 고른 것이다. The child ${spec.childCount} 대의 끝은 ${fmt(sc)} 가지, ` +
      `The parent ${spec.parentCount} 대의 끝은 ${fmt(sp)} 가지이고, The Belt Line ${L} 개가 저마다 고르므로 끝마다 ${L} 번 곱한다.`,
  };
}

/**
 * The Interim Rule *이어진 번호* 의 식 정의 — *한 Visit Sequence 가 들르는 머신은 번호가 이어진다*.
 * Visit Sequence 하나만 읽어 Option Table 의 행을 지운다. 끝마다 줄 하나의 인수 s 에서 *번호를 건너뛰는 Visit Sequence 의 수* x 를 뺀다 — s → (s − x).
 * 새 수로 바꿔 쓰지 않고 뺄셈으로 남긴다 — 지운 것이 0 이어도 규칙이 식의 어느 자리를 어떻게 바꿨는지 보이게(사용자 2026-12-01 *"-0 을 하는한 있더라도 식이 변했다는것을 보여주여야합니다"*).
 * x = 2 × (2^n − 1 − n − C(n, 2)) — 들르는 머신을 둘 이상 고르는 길 가운데 구간이 아닌 것(구간은 양 끝 둘을 고르는 C(n, 2) 개)마다 차례가 둘. 남는 수 s − x 는 n + 2 × C(n, 2) = n² 와 같다.
 */
export function contiguousStep(prev: FormulaStep, spec: LinkSpec, L: number): FormulaStep {
  const f = prev.formula;
  const { book, put } = ledger(f.numbers);
  const k1 = num("k.1"), k2 = num("k.2");
  const kept = { c: 0n, p: 0n }, all = { c: 0n, p: 0n };
  const end = (key: "c" | "p", side: Expr, n: number, who: string): Expr => {
    const sExpr = sameFactor(side, L, `이어진 번호(${who} 쪽)`);
    const nX = num(`n.${key}`);
    const V = visitSequences(n);
    all[key] = BigInt(V.length);
    kept[key] = BigInt(V.filter((v) => v.contiguous).length);
    const x = put({
      id: `ct.x.${key}`, name: `${who} 쪽 번호를 건너뛰는 Visit Sequence 수`, sym: `x_${key}`, value: all[key] - kept[key], from: "made",
      how: `${who} 쪽 Visit Sequence 가운데 들르는 머신의 번호를 건너뛰는 것 — 이어진 번호가 지운다. 들르는 머신을 둘 이상 고르는 길(2^n − 1 − n) 가운데 구간이 아닌 것마다(구간은 양 끝 둘을 고르는 C(n, 2) 개) 차례가 둘`,
      def: mul(k2, minus(pow(k2, nX), k1, nX, binom(nX, k2))),
    });
    const factor = minus(sExpr, x);
    return mul(...Array.from({ length: L }, () => factor));
  };
  const child = end("c", f.child, spec.childCount, "The child"), parent = end("p", f.parent, spec.parentCount, "The parent");
  const formula: CaseFormula = { child, parent, numbers: book };
  const tc = kept.c, tp = kept.p;
  const skipEnd = spec.childCount >= 3 ? "The child" : spec.parentCount >= 3 ? "The parent" : null;
  const Vc = visitSequences(spec.childCount).filter((v) => v.contiguous), Vp = visitSequences(spec.parentCount).filter((v) => v.contiguous);
  return {
    rule: "contiguous",
    reads: "줄 하나가 한 끝에서 고른 Visit Sequence — 들르는 머신의 번호가 이어지나",
    place: "두 끝의 인수(줄 하나의 인수)",
    form: "줄 하나가 고를 수 있는 가짓수에서 번호를 건너뛰는 Visit Sequence 의 수를 뺀다",
    removed: {
      text: "어느 줄이든, 어느 끝에서든 들르는 머신의 번호를 건너뛰는 Visit Sequence 를 고른 경우",
      example: skipEnd
        ? `줄 1 의 ${skipEnd} 쪽이 [1, 3] — 머신 1 에서 머신 3 으로 가며 머신 2 를 건너뛴다(다른 줄 · 다른 끝은 무엇이든)`
        : null,
    },
    regrouped: null,
    formula,
    making: {
      text: `The Belt Line 1 부터 차례로, 끝마다 들르는 머신이 구간인 Visit Sequence 하나를 고른다(The child 쪽 ${fmt(tc)} 가지 · The parent 쪽 ${fmt(tp)} 가지). ` +
        `고를 거리에 구간만 있으니, 만든 경우는 확인하지 않아도 이어진 번호를 지킨다.`,
      choices: [
        { what: "줄마다 The child 쪽 Visit Sequence", options: Vc.map((v) => seqText(v.seq)) },
        { what: "줄마다 The parent 쪽 Visit Sequence", options: Vp.map((v) => seqText(v.seq)) },
      ],
      child: (i) => pickEach(Vc, L, i), parent: (i) => pickEach(Vp, L, i), childTerms: null,
    },
    text: `Visit Sequence 하나만 읽고, 들르는 머신 번호를 건너뛰는 것을 지운다. 그래서 끝마다 줄 하나의 가짓수에서 건너뛰는 것의 수를 뺀다. ` +
      ([["The child", spec.childCount, all.c, tc], ["The parent", spec.parentCount, all.p, tp]] as const).map(([who, n, a, t]) =>
        `${who} ${n} 대에서는 ${fmt(a)} 가지 가운데 건너뛰는 것 ${fmt(a - t)} 가지를 빼 ${fmt(t)} 가지다` + (a === t ? "(머신이 둘 이하라 건너뛸 번호가 없어 0 을 뺀다)" : "")).join(". ") +
      `. 줄마다 따로 판정하므로 줄마다 같은 뺄셈이 들어간 곱이다.`,
  };
}

/** Visit Sequence 가 지나가는 머신 — 들르되 마지막으로 들르지 않는 머신. 비트 m − 1 이 머신 m */
export const passingMask = (v: VisitSequence) => v.mask & ~(1 << (v.last - 1));

/**
 * 지나가는 줄이 앞 줄들과 겹치지 않게 Visit Sequence 를 고르는 수 — 줄의 차례를 가린다.
 * `free[j][U]` = 이미 지나간 머신 모음이 U 일 때, U 와도 서로도 겹치지 않게 지나가는 줄 j 개를 더 고르는 수. `free[k][0]` 이 D_k 다.
 * 받은 행 `V` 가운데 지나가는 것(들르는 머신이 둘 이상)만 쓰고, 지나가는 머신 모음이 같은 Visit Sequence 는 묶어 센다 — 경우를 하나씩 만들지 않는다(3판 §2.1 의 1.5 — 상태 위의 셈).
 * 닫힌 식의 값을 대조하는 데 쓰고, 만드는 법이 ④ 에서 고를 거리를 셀 때 쓴다.
 */
function freeCounts(V: readonly VisitSequence[], n: number, L: number) {
  const full = (1 << n) - 1;
  const groups = new Map<number, VisitSequence[]>(), maskOrder: number[] = [];
  for (const v of V) {
    if (v.seq.length < 2) continue;
    const m = passingMask(v);
    if (!groups.has(m)) { groups.set(m, []); maskOrder.push(m); }
    groups.get(m)!.push(v);
  }
  const cnt = new Array<bigint>(full + 1).fill(0n);
  for (const [m, g] of groups) cnt[m] = BigInt(g.length);
  const free: bigint[][] = [new Array<bigint>(full + 1).fill(1n)];
  for (let j = 1; j <= L; j++) {
    const back = free[j - 1], cur = new Array<bigint>(full + 1).fill(0n);
    for (let U = 0; U <= full; U++) {
      const open = full & ~U;
      let s = 0n;
      for (let p = open; p > 0; p = (p - 1) & open) if (cnt[p] !== 0n) s += cnt[p] * back[U | p];
      cur[U] = s;
    }
    free.push(cur);
  }
  /** 지나가는 줄 k 개의 Visit Sequence 를 번호 i 로 만든다 — 줄 차례로, 앞 줄들이 지나간 머신과 겹치지 않는 것 가운데 Option Table 차례로 */
  const pick = (k: number, i: bigint): number[][] => {
    const out: number[][] = [];
    let U = 0, x = i;
    for (let j = k; j >= 1; j--) {
      let found = false;
      for (const m of maskOrder) {
        if (m & U) continue;
        const rest = free[j - 1][U | m], block = cnt[m] * rest;
        if (block === 0n) continue;
        if (x < block) { out.push(groups.get(m)![Number(x / rest)].seq); x %= rest; U |= m; found = true; break; }
        x -= block;
      }
      if (!found) throw new Error("만드는 법 — 번호가 수를 넘는다(정의의 결함)");
    }
    return out;
  };
  return { D: free.map((row) => row[0]), pick };
}

/**
 * The Small Share Rule 1 의 식 정의 — *The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다*.
 *
 * 읽는 것 — 줄마다 *지나가는 머신*(마지막이 아니게 들르는 머신). 지킨다 = 서로 다른 줄의 지나가는 머신이 겹치지 않는다.
 * 받는 꼴 — 만드는 쪽 인수가 The Belt Line 마다 같은 인수 s 의 곱. `V` 는 그 s 가지 Visit Sequence(Option Table 의 행)다.
 * 묶음 — s 를 머신 하나만 들르는 s_1 가지(지나가는 머신이 없어 누구와도 부딪치지 않는다)와 지나가는 P 가지로 갈라, s^L = (s_1 + P)^L 을 지나가는 줄 수 k 로 펼친다:
 *   Σ_k C(L, k) × s_1^(L − k) × P^k.
 * 바꾸는 꼴 — k ≥ 2 인 항의 P^k 만 D_k(지나가는 줄 k 개의 지나가는 머신이 서로 겹치지 않는 수)로 바꾼다. k = 0 · 1 은 겹칠 상대가 없다.
 * D_k — 이어진 번호가 남긴 행을 받으므로 지나가는 머신이 구간이라 엇갈리지 않아 닫힌 식이 있다:
 *   D_k = k! × (2^k × T_k − 2^(k−1) × A_k − 2^(k−1) × A_k + 2^(k−2) × B_k), T_k = C(n + k, 2k) · A_k = C(n + k − 1, 2k − 1) · B_k = C(n + k − 2, 2k − 2).
 *   다른 꼴(번호를 건너뛰는 행이 남은 꼴)은 받지 않는다 — The Interim Rule 을 늘 켜기 때문이다(2026-12-07 · 그 꼴의 D_k 는 닫힌 식을 찾지 못한 채 걷었다).
 * 만드는 법(임시용어) — ① 지나가는 줄의 수 k(항 하나) ② 지나가는 줄이 어느 줄인가 ③ 나머지 줄의 머신 하나만 들르는 Visit Sequence ④ 지나가는 줄을 차례로, 앞 줄들과 겹치지 않는 것.
 *   ④ 가 겹침을 막으니 만든 경우는 확인하지 않아도 규칙을 지킨다. 쓰는 쪽은 받은 만드는 법 그대로.
 * 쓰는 쪽 인수는 읽지 않아 그대로다.
 */
export function lastChildStep(prev: FormulaStep, V: readonly VisitSequence[], n: number, L: number): FormulaStep {
  const f = prev.formula;
  const sExpr = sameFactor(f.child, L, "The Small Share Rule 1");
  const { book, put } = ledger(f.numbers);
  const s = valueOf(sExpr, book);
  if (s !== BigInt(V.length)) throw new Error(`받은 인수 ${s} 가 Visit Sequence 수 ${V.length} 와 다르다`);
  const Lx = num("L"), k1 = num("k.1"), k2 = num("k.2"), nX = num("n.c");
  if (V.length !== n * n || !V.every((v) => v.contiguous))
    throw new Error("The Small Share Rule 1 의 정의가 받는 꼴이 아니다 — 이어진 번호가 남긴 행이어야 한다(The Interim Rule 은 늘 켠다)");

  const singles = V.filter((v) => v.seq.length === 1).length;
  if (singles !== n) throw new Error(`머신 하나만 들르는 Visit Sequence 가 ${singles} — 머신마다 하나라 ${n} 이어야 한다`);
  const s1 = put({
    id: "ssr1.s1", name: "머신 하나만 들르는 Visit Sequence 수", sym: "s_1", value: BigInt(singles), from: "option",
    how: "Option Table 에서 머신 하나만 들르는 Visit Sequence — 머신마다 하나라 대수와 같다. 지나가는 머신이 없어 누구와도 부딪치지 않는다",
    def: nX,
  });
  const P = put({
    id: "ssr1.P", name: "지나가는 Visit Sequence 수", sym: "P", value: s - BigInt(singles), from: "option",
    how: "Option Table 에서 머신을 둘 이상 들르는 Visit Sequence — 마지막 머신이 아닌 머신을 지나간다. 받은 가짓수에서 머신 하나만 들르는 것을 뺐다",
    def: minus(sExpr, s1),
  });
  const { D, pick } = freeCounts(V, n, L);
  if (D[1] !== s - BigInt(singles)) throw new Error("지나가는 줄 하나의 수가 P 와 다르다(정의의 결함)");

  /** 항 하나 — C(L, k) × s_1^(L − k) × X. 1 인 인수는 쓰지 않는다 */
  const kNum: Expr[] = [], restNum: Expr[] = [], cNum: Expr[] = [];
  for (let k = 0; k <= L; k++) {
    kNum.push(put({ id: `ssr1.k.${k}`, name: `지나가는 줄 수 ${k}`, sym: "k", value: BigInt(k), from: "index", how: `지나가는 줄이 ${k} 개인 항`, def: null }));
    restNum.push(put({
      id: `ssr1.r.${k}`, name: `머신 하나만 들르는 줄 수 ${L - k}`, sym: "L−k", value: BigInt(L - k), from: "made",
      how: `지나가는 줄 ${k} 개를 뺀 나머지 줄 — 저마다 머신 하나만 들른다`, def: minus(Lx, kNum[k]),
    }));
    cNum.push(put({
      id: `ssr1.C.${k}`, name: `지나가는 줄 ${k} 개를 고르는 수`, sym: `C_${k}`, value: binomValue(BigInt(L), BigInt(k)), from: "made",
      how: `The Belt Line ${L} 개 가운데 지나가는 줄 ${k} 개를 고른다`, def: binom(Lx, kNum[k]),
    }));
  }
  const term = (k: number, X: Expr | null): Expr => {
    const fs: Expr[] = [];
    if (k > 0 && k < L) fs.push(cNum[k]);
    if (L - k > 0) fs.push(L - k === 1 ? s1 : pow(s1, restNum[k]));
    if (X) fs.push(X);
    return fs.length ? mul(...fs) : k1;
  };
  const sum = (terms: Expr[]): Expr => plus(terms[0], ...terms.slice(1));

  const Dx: (Expr | null)[] = [null, P];
  for (let k = 2; k <= L; k++) {
    const kX = kNum[k];
    const T = put({
      id: `ssr1.T.${k}`, name: `T${k} — 구간 ${k} 개를 겹치지 않게 놓는 수`, sym: `T_${k}`, value: binomValue(BigInt(n + k), BigInt(2 * k)), from: "made",
      how: `지나가는 머신은 구간이다. 머신 ${n} 대에 구간 ${k} 개를 겹치지 않게 놓는 수는 구간의 양 끝 ${2 * k} 개를 고르는 수다 — 이웃한 구간이 붙어도 되게 자리를 ${k} 개 늘려 C(n + k, 2k)`,
      def: binom(plus(nX, kX), mul(k2, kX)),
    });
    const A = put({
      id: `ssr1.A.${k}`, name: `A${k} — 그 가운데 맨 왼쪽 구간이 머신 1 에 닿는 수`, sym: `A_${k}`, value: binomValue(BigInt(n + k - 1), BigInt(2 * k - 1)), from: "made",
      how: `구간 ${k} 개를 놓되 맨 왼쪽 구간이 머신 1 에서 시작한다 — 왼쪽 끝 하나가 정해져 C(n + k − 1, 2k − 1). 맨 오른쪽 구간이 머신 ${n} 에 닿는 수도 거울이라 같다`,
      def: binom(minus(plus(nX, kX), k1), minus(mul(k2, kX), k1)),
    });
    const B = put({
      id: `ssr1.B.${k}`, name: `B${k} — 양 끝에 다 닿는 수`, sym: `B_${k}`, value: binomValue(BigInt(n + k - 2), BigInt(2 * k - 2)), from: "made",
      how: `맨 왼쪽 구간이 머신 1 에, 맨 오른쪽 구간이 머신 ${n} 에 닿는다 — 양 끝이 정해져 C(n + k − 2, 2k − 2)`,
      def: binom(minus(plus(nX, kX), k2), minus(mul(k2, kX), k2)),
    });
    const half = pow(k2, minus(kX, k1));
    Dx.push(put({
      id: `ssr1.D.${k}`, name: `D${k} — 지나가는 줄 ${k} 개가 겹치지 않는 수`, sym: `D_${k}`, value: D[k], from: "made",
      how: `구간마다 마지막 머신을 왼쪽 바깥(작아지는 차례) 또는 오른쪽 바깥(커지는 차례)에서 골라 2 가지라 2^k × T. 머신 1 에 닿는 구간은 왼쪽이 없고 머신 ${n} 에 닿는 구간은 오른쪽이 없어 1 가지라, ` +
        `그런 배치 A 개씩은 2^(k−1) 만큼 덜 고르고, 양 끝에 다 닿는 B 개는 두 번 뺐으니 2^(k−2) 을 되돌린다. 줄 ${k} 개가 구간 ${k} 개를 나눠 갖는 차례가 k! 가지`,
      def: mul(fact(kX), { kind: "add", first: mul(pow(k2, kX), T), rest: [{ sign: -1, e: mul(half, A) }, { sign: -1, e: mul(half, A) }, { sign: 1, e: mul(pow(k2, minus(kX, k2)), B) }] }),
    }));
  }

  // 바뀐 꼴 — 지나가는 줄이 있는 항마다 받은 수에서 겹치는 조합 수 Y_k 를 뺀다. 새 수(D_k)로 바꿔 쓰지 않고 뺄셈으로 남긴다 —
  // 겹칠 상대가 없는 항(지나가는 줄 하나)도 − 0 이 남아 규칙이 식의 어느 자리를 바꿨는지 보인다(사용자 2026-12-01 *"-0 을 하는한 있더라도 식이 변했다는것을 보여주여야합니다"*).
  const Pk = (k: number): Expr => (k === 1 ? P : pow(P, kNum[k]));
  const Yx: (Expr | null)[] = [null];
  for (let k = 1; k <= L; k++) {
    const pk = (s - BigInt(singles)) ** BigInt(k);
    Yx.push(put({
      id: `ssr1.Y.${k}`, name: `Y${k} — 지나가는 줄 ${k} 개의 지나가는 머신이 겹치는 조합 수`, sym: `Y_${k}`, value: pk - D[k], from: "made",
      how: k === 1
        ? "지나가는 줄이 하나뿐이면 겹칠 상대가 없다 — 0"
        : `지나가는 줄 ${k} 개가 저마다 지나가는 Visit Sequence 를 고르는 수(P^${k}) 가운데, 어느 둘이라도 지나가는 머신이 겹치는 것 — 겹치지 않는 수 D${k} 를 뺐다`,
      def: k === 1 ? null : minus(pow(P, kNum[k]), Dx[k]!),
    }));
  }
  const regroupedChild = sum(Array.from({ length: L + 1 }, (_, k) => term(k, k === 0 ? null : Pk(k))));
  const child = sum(Array.from({ length: L + 1 }, (_, k) => term(k, k === 0 ? null : minus(Pk(k), Yx[k]!))));
  if (valueOf(regroupedChild, book) !== valueOf(f.child, book)) throw new Error("다시 묶은 식의 값이 받은 식과 다르다(정의의 결함)");
  const formula: CaseFormula = { child, parent: f.parent, numbers: book };
  const removed = Array.from({ length: L + 1 }, (_, k) => k < 2 ? 0n : binomValue(BigInt(L), BigInt(k)) * BigInt(singles) ** BigInt(L - k) * ((s - BigInt(singles)) ** BigInt(k) - D[k]));
  const parts = removed.map((r, k) => (k >= 2 ? `줄 ${k} 개가 지나가는 무리에서 ${fmt(r)}` : "")).filter(Boolean);
  const passing = V.find((v) => v.seq.length >= 2);
  const passed = passing ? passing.seq.slice(0, -1) : [];

  // 만드는 법 — 항(지나가는 줄 k 개)을 고르고, 항 안의 번호를 [어느 줄이 지나가나] · [나머지 줄의 머신 하나] · [지나가는 줄의 Visit Sequence] 로 나눠 읽는다
  const singlesV = V.filter((v) => v.seq.length === 1);
  const termCount = Array.from({ length: L + 1 }, (_, k) => binomValue(BigInt(L), BigInt(k)) * BigInt(singles) ** BigInt(L - k) * D[k]);
  const childMake = (i: bigint): number[][] => {
    let x = i, k = 0;
    for (; k <= L; k++) { if (x < termCount[k]) break; x -= termCount[k]; }
    if (k > L) throw new Error("만드는 법 — 번호가 수를 넘는다");
    const sPow = BigInt(singles) ** BigInt(L - k);
    const dIdx = x % D[k]; x /= D[k];
    const sIdx = x % sPow, cIdx = x / sPow;
    const passLines = new Set(combinationAt(L, k, cIdx)), ones = pickEach(singlesV, L - k, sIdx), passes = pick(k, dIdx);
    let a = 0, b = 0;
    return Array.from({ length: L }, (_, line) => (passLines.has(line) ? passes[a++] : ones[b++]));
  };
  let start = 0n;
  const childTerms = termCount.map((count, k) => {
    const t = { label: k === 0 ? "모든 줄이 머신 하나만 들른다" : k === 1 ? "한 줄만 지나간다" : `줄 ${k} 개가 지나간다`, start, count };
    start += count;
    return t;
  });
  return {
    rule: "lastChild",
    reads: "줄마다 지나가는 머신(들르되 마지막으로 들르지 않는 머신) — 서로 다른 줄의 지나가는 머신이 겹치나",
    place: "만드는 쪽 인수",
    form: "줄 조합을 지나가는 줄의 수로 나누고, 지나가는 줄이 있는 무리마다 지나가는 머신이 겹치는 조합 수를 뺀다(겹칠 상대가 없으면 0 을 뺀다)",
    removed: {
      text: "어느 The child 를 지나가는 줄이 둘 이상인 경우 — 곧 지나가는 줄이 둘 이상이고, 그 줄들의 지나가는 머신이 겹친다",
      example: L >= 2 && passing
        ? `줄 1 과 줄 2 의 The child 쪽이 둘 다 [${passing.seq.join(", ")}] — 둘 다 머신 ${passed.join(" · ")} 을 지나간다(다른 줄과 The parent 쪽은 무엇이든)`
        : null,
    },
    regrouped: { child: regroupedChild, parent: f.parent, numbers: book },
    formula,
    making: {
      text: `만드는 쪽은 네 번 골라 만든다. ① 지나가는 줄의 수 — 식의 항 가운데 하나(수가 0 인 항은 고르지 않는다). ② The Belt Line ${L} 개 가운데 지나가는 줄이 어느 것인가. ` +
        `③ 나머지 줄은 저마다 머신 하나만 들르는 Visit Sequence(${fmt(BigInt(singles))} 가지). ④ 지나가는 줄을 번호 차례로, 앞 줄들이 지나간 머신과 겹치지 않는 지나가는 Visit Sequence. ` +
        `④ 가 겹침을 막으니, 만든 경우는 확인하지 않아도 이 규칙을 지킨다. ④ 에서 고를 수 있는 수는 앞 줄들이 지나간 머신 모음마다 센다. 쓰는 쪽은 받은 대로 고른다.`,
      choices: [
        { what: "① 지나가는 줄의 수", options: termCount.flatMap((c, k) => (c > 0n ? [`${k} 개`] : [])) },
        {
          what: "② 지나가는 줄이 어느 것인가",
          options: termCount.flatMap((c, k) => (k >= 1 && c > 0n
            ? Array.from({ length: Number(binomValue(BigInt(L), BigInt(k))) }, (_, j) => `줄 ${combinationAt(L, k, BigInt(j)).map((a) => a + 1).join(" · ")}`)
            : [])),
        },
        { what: "③ 나머지 줄마다 — 머신 하나만 들르는 Visit Sequence", options: singlesV.map((v) => seqText(v.seq)) },
        { what: "④ 지나가는 줄마다 — 앞 줄이 지나간 머신과 겹치지 않는 Visit Sequence", options: V.filter((v) => v.seq.length >= 2).map((v) => seqText(v.seq)) },
        prev.making.choices[prev.making.choices.length - 1],
      ],
      child: childMake, parent: prev.making.parent, childTerms,
    },
    text:
      `이 규칙이 읽는 것은 줄마다 지나가는 머신, 곧 들르되 마지막으로 들르지 않는 머신이다. 지킨다는 것은 서로 다른 줄의 지나가는 머신이 겹치지 않는다는 뜻이다. ` +
      `줄 하나가 고를 수 있는 ${fmt(s)} 가지 가운데 머신 하나만 들르는 ${fmt(BigInt(singles))} 가지는 지나가는 머신이 없어 누구와도 부딪치지 않고, 나머지 ${fmt(s - BigInt(singles))} 가지가 머신을 지나간다. ` +
      `그래서 줄 조합을 지나가는 줄이 몇 개인가로 나눈다. 같은 값을 그렇게 다시 쓴 것이 '지나가는 줄 수로 묶으면'의 식이다. ` +
      `지나가는 줄이 있는 무리마다 받은 수에서 지나가는 머신이 겹치는 조합 수를 뺀다. 지나가는 줄이 하나인 무리는 겹칠 상대가 없어 0 을 빼고, 둘 이상인 무리에서 겹치는 것이 지워진다` +
      (parts.length ? ` — ${parts.join(" · ")} 개. ` : ". ") +
      (L < 2 ? "The Belt Line 이 하나라 지울 무리가 없다. "
        : "앞의 이어진 번호가 Visit Sequence 를 구간으로 남겨 지나가는 머신도 구간이고, 구간끼리는 엇갈리지 않아 겹치지 않는 수를 구간 놓기로 센다. ") +
      `쓰는 쪽(The parent)은 읽지 않아 그대로 곱한다.`,
  };
}

/**
 * 식 정의가 있는 The Rule — `Apply Order` 차례로. 받은 값만 읽는 둘(`linesCap` · `childSum`)은 식 안이 아니라 줄 수에서 판정한다(흐름-판단.md §7 · [build.ts](./build.ts)).
 * 여기 없는 The Rule 은 미구현이다 — 화면 · 결과가 그렇다고 말하고, 옛 셈으로 메우지 않는다.
 */
export const FORMULA_RULES: readonly RuleId[] = ["contiguous", "lastChild"];

/**
 * 품목 줄 하나 · The Belt Line 수 L 의 식 — 처음 식과, 식 정의가 있는 The Rule 마다 한 걸음(`Apply Order` 대로).
 * 지금은 이어진 번호와 The Small Share Rule 1 만 있다 — 뒤의 The Rule 은 아직 걸지 않은 식이다.
 */
export function formulaSteps(spec: LinkSpec, L: number): FormulaStep[] {
  const start = startStep(spec, L);
  const ct = contiguousStep(start, spec, L);
  const V = visitSequences(spec.childCount).filter((v) => v.contiguous);
  return [start, ct, lastChildStep(ct, V, spec.childCount, L)];
}

/** 식의 한 걸음을 데이터로 — 만드는 법의 함수를 뺀다(worker 가 화면으로 보낼 수 있게). 만든 경우는 함수를 쓰는 쪽([makeCase])이 먼저 만든다 */
export type FormulaStepData = Omit<FormulaStep, "making"> & { making: Omit<Making, "child" | "parent"> };
export function stepData(s: FormulaStep): FormulaStepData {
  const { child: _c, parent: _p, ...making } = s.making;
  return { ...s, making };
}
