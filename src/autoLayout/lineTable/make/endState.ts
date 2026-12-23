/**
 * 끝 상태 — 적용한 The Rule 들을 건 뒤 남은 The Split Belt Candidate 들. 적용한 The Rule 이 하나도 없으면 원점과 같다(표는 하나이고 The Rule 은 그 입력이다).
 * 화면의 후보 모듈 표(줄 수 띠 · 틀 · 조건 목록)가 읽는 값을 줄 수마다 걸음(원점 · 식이 있는 The Rule)마다 낸다:
 *   남은 수 — 식의 값(formula.ts). 수는 늘 식이 낸다.
 *   남은 것 하나 — 남은 경우를 식이 세는 차례로 늘어놓은 첫째(`makeCase(걸음, 0)` — 걸음 5 의 *만든 하나* 와 같은 차례).
 *   지운 것 하나 — 바로 앞 걸음의 경우를 같은 차례로 만들어 가며 이 The Rule 을 어기는 첫째. 어기는가는 The Rule 의 문장을 경우 하나에 대 본다([breaks]).
 *     차례로 [OUT_SEARCH_LIMIT] 개를 보아도 없으면 번호를 고르게 띄엄띄엄 [OUT_SEARCH_LIMIT] 개 본다 — 앞쪽 번호는 마지막 줄만 바뀌어, 줄 둘 이상이 엇갈려야 어기는 The Rule 은
 *     앞쪽에 어긴 것이 없을 수 있다(앱의 기본 크기 판의 교차). 그래서 지운 것에는 번호를 함께 둔다 — 첫째라고 말하지 않는다.
 * [breaks] 는 세지 않고 경우 하나를 판정만 한다. 판정이 식과 같은 것을 지우나는 시험(endState.test.ts)이 작은 판을 다 늘어놓아 본다.
 *   The Rule 하나의 판정은 그 문장만 본다 — 앞의 The Rule 이 지우는 것을 함께 지우지 않는다(규칙을 만드는 기준 — The Rule Book index.html). 이것도 같은 시험이 본다.
 * The Rule 의 문장 · 읽는 것은 rules.ts 의 The Rule Table, Filtered Out 은 docs/auto-layout/lineTable/lineTable-용어사전.md §3.
 */
import type { LinkSpec } from "../types";
import { formulaValue, makeCase, startStep, type FormulaStep, type MadeLine } from "./formula";
import type { EndCell, EndStateLine, EndStateStep, RuleId } from "./types";

/** 지운 것 하나를 찾을 때 차례로 · 띄엄띄엄 각각 앞 걸음의 경우를 몇 개까지 만들어 보나 — 둘 다 넘으면 못 찾았다고 남긴다(수는 식이 따로 낸다) */
export const OUT_SEARCH_LIMIT = 5000;

const lo = (q: readonly number[]) => Math.min(...q);
const hi = (q: readonly number[]) => Math.max(...q);
/** 한 끝에서 a 가 b 보다 위인가 — 가장 위 머신도 가장 아래 머신도 더 아래에 있지 않고, 하나는 더 위에 있다. 겹치는 두 줄에도 뜻이 선다(The Rule Book 5.1) */
const above = (a: readonly number[], b: readonly number[]) => lo(a) <= lo(b) && hi(a) <= hi(b) && (lo(a) < lo(b) || hi(a) < hi(b));
/**
 * 번호를 위에서부터 매기는 차례 — 줄 a 가 줄 b 보다 앞 번호면 음수, 두 끝에서 같은 줄이면 0. The child 끝의 위아래, 그것이 같으면 The parent 끝의 위아래를 본다.
 * 교차하지 않는 경우에는 두 끝의 위아래가 다 이 차례다. 위아래가 다 같은데 들르는 차례만 다른 두 줄(겹침)은 들르는 차례로 가른다 — 앞의 The Rule 없이도 번호만 다른 묶음마다 하나를 남긴다.
 */
function numbering(a: MadeLine, b: MadeLine): number {
  const key = (l: MadeLine) => [lo(l.child), hi(l.child), lo(l.parent), hi(l.parent), l.child.length, ...l.child, ...l.parent];
  const x = key(a), y = key(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}
/** 이어진 번호 — 들르는 머신의 번호가 빈 데 없이 이어진다 */
const runs = (q: readonly number[]) => hi(q) - lo(q) + 1 === q.length;
/** 한 끝에서 겹치지 않는다(두 줄) — 함께 들르는 머신은 많아야 하나이고, 그 머신은 두 줄 모두의 가장 위나 가장 아래 머신이다 */
function touchOnly(a: readonly number[], b: readonly number[]): boolean {
  const both = a.filter((m) => b.includes(m));
  if (both.length === 0) return true;
  if (both.length > 1) return false;
  const edge = (q: readonly number[]) => both[0] === lo(q) || both[0] === hi(q);
  return edge(a) && edge(b);
}

const ENDS = ["c", "p"] as const;
const seqs = (made: readonly MadeLine[], end: "c" | "p") => made.map((l) => (end === "c" ? l.child : l.parent));

/**
 * 경우 하나가 The Rule 하나를 어기나 — 어기면 그 The Rule 이 읽어 어긴 자리(줄 · 끝), 지키면 null.
 * 식이 있는 The Rule 만 판정한다(받은 값만 읽는 둘은 줄 수에서, 나머지는 식 정의가 아직 없다).
 */
export function breaks(rule: RuleId, made: readonly MadeLine[]): EndCell[] | null {
  const L = made.length;
  if (rule === "contiguous") {
    const bad = made.flatMap((l, line) => ENDS.filter((end) => !runs(seqs([l], end)[0])).map((end) => ({ line, end })));
    return bad.length ? bad : null;
  }
  if (rule === "noOverlap") {
    for (const end of ENDS) {
      const s = seqs(made, end);
      for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++) if (!touchOnly(s[a], s[b])) return [{ line: a, end }, { line: b, end }];
    }
    return null;
  }
  if (rule === "noCross") {
    const [c, p] = ENDS.map((end) => seqs(made, end));
    for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++)
      if ((above(c[a], c[b]) && above(p[b], p[a])) || (above(c[b], c[a]) && above(p[a], p[b]))) return [a, b].flatMap((line) => ENDS.map((end) => ({ line, end })));
    return null;
  }
  if (rule === "lineNumber") {
    for (let k = 0; k + 1 < L; k++) {
      if (numbering(made[k], made[k + 1]) <= 0) continue;
      const bad = ENDS.filter((end) => above(seqs(made, end)[k + 1], seqs(made, end)[k]));
      return [k, k + 1].flatMap((line) => (bad.length ? bad : ENDS).map((end) => ({ line, end })));
    }
    return null;
  }
  throw new Error(`끝 상태 — ${rule} 는 판정이 없다(식 정의가 있는 The Rule 만)`);
}

/** 걸음 하나 — 남은 수 · 남은 것 하나, 앞 걸음이 있으면 지운 것 하나 */
function endStep(s: FormulaStep, prev: FormulaStep | null): EndStateStep {
  const count = formulaValue(s.formula);
  const step: EndStateStep = { rule: s.rule, count: String(count), kept: count > 0n ? makeCase(s, 0n) : null, mid: count > 0n ? makeCase(s, count / 2n) : null, out: null, searched: 0 };
  if (!prev || !s.rule) return step;
  const before = formulaValue(prev.formula);
  if (before === count) return step;
  const lim = BigInt(OUT_SEARCH_LIMIT);
  const look = (i: bigint) => {
    const made = makeCase(prev, i), cells = breaks(s.rule!, made);
    step.searched++;
    if (cells) step.out = { made, cells, at: String(i) };
    return !!cells;
  };
  for (let i = 0n; i < before && i < lim; i++) if (look(i)) return step;
  if (before > lim) for (let j = 1n; j <= lim; j++) if (look((before * j - 1n) / lim)) return step;
  return step;
}

/**
 * 줄 수 하나의 끝 상태 값. `steps` 는 그 줄 수의 formulaSteps(원점 · 식이 있는 The Rule) — 주지 않으면 원점만 낸다
 * (Apply Order 1 이 그 줄 수를 통째로 지워 뒤 걸음이 받을 경우가 없을 때).
 */
export function endStateLine(spec: LinkSpec, L: number, steps?: readonly FormulaStep[]): EndStateLine {
  const linesCap = L * spec.lineCap + 1e-9 >= spec.parentCount * spec.parentRate;
  const ss = steps ?? [startStep(spec, L)];
  return { L, linesCap, steps: ss.map((s, i) => endStep(s, i ? ss[i - 1] : null)) };
}
