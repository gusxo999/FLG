/**
 * **시험 전용 잣대(2026-12-07)** — 앱은 이 셈을 부르지 않는다(경우의 수 식 초안 1 의 뼈대 `../make/build.ts` 로 바꿨다). 식의 값을 대조하는 시험과 배열 시험만 부른다 — [types.ts](./types.ts) 머리말.
 *
 * 조율 — 품목 줄 하나에서 The Split Belt Candidate 하나를 만들고, 지우는 과정을 Result Table 들로 낸다(용어 사전 §4.2).
 *
 * The Belt Line 수마다(`Min Belt Line Count` 부터 처음으로 남는 경우가 있는 수까지) The Rule 을 `Apply Order` 로 켜 가며 센다 —
 *   식으로 셈       Parameter Table 만 읽는 The Rule 은 모두 남기거나 모두 지운다 · Visit Sequence 하나만 읽는 The Rule 은 끝마다 가짓수를 줄여 다시 곱한다
 *   The State 로 셈 나머지 The Rule 은 켠 것까지로 보는 Unit 넓히기를 다시 돌린다 — 머신 하나가 Unit 이다([machine.ts](./machine.ts)).
 *                   The Small Share Rule 3 도 그 머신을 볼 때 판정한다(2026-11-27 — 옛 셈은 하나씩 확인했다 · docs/auto-layout/lineTable/The-State.md 3판)
 * 답 하나는 The Rule 을 다 켠 셈에서 뒤에서부터 센 수로 끝까지 가는 Unit 값만 따라 꺼낸다 — Unit 차례로, Unit 마다 The Belt Line 1 부터
 * *들른다 · 머신이 적은 쪽 · 커지는 쪽* 을 먼저 본다(The Goal 이 아직 없다). 고른 하나에만 두 범위 표를 셈한다.
 * 옛 셈(The Belt Line 하나가 Unit · 옛 `state.ts`)은 2026-11-27 에 걷었다 — The-State 3판 · 커밋 a520962 까지.
 */
import { minLineCount } from "../query";
import type { CandidateRow } from "../types";
import { rangesOf, type ChosenLine } from "../make/amount";
import { downCounts, extractAll, extractOne, linesOf, widen, type MachineRules, type TimeLimit, type Widened } from "./machine";
import { DEFAULT_COUNT_SETTING, enabledIn, ruleTable } from "./rules";
import type { ChosenRow, CountSettingRow, ItemLinkInput, MakeResult, RemainingCountRow, RemainingStateCountRow, RuleId, RuleRow } from "./types";
import { visitRows, visitSequences, type VisitSequence } from "../make/visit";

/** 남는 경우가 없으면 몇 개 더 큰 The Belt Line 수까지 셈해 보나 — 넘으면 멈추고 까닭을 낸다 */
export const EXTRA_BELT_LINES = 2;

/**
 * 개발용 시간 한도 300 초 — 품목 줄 하나의 셈이 이보다 오래 걸리면 멈추고 까닭을 낸다. 셈이 화면을 붙잡고 멈춰 버리지 않게 둔다.
 * Field 가 아니다(The Count Setting Table 에 두지 않는다) — 목표는 오래 걸려도 답을 내는 것이고, 셈을 빠르게 해 가며 이 한도는 걷는다(2026-11-27 사용자).
 * 수는 AI 가 정했다 — 끝까지 센 판 가운데 가장 오래 걸린 것(The Interim Rule 을 끈 The parent 2 × 12/s · The child 3 × 9/s · The Belt Line Cap 7.5/s ·
 * The Belt Line 넷)이 95 초였고 그 세 배쯤이다. 헛일을 덜어 낸 뒤(같은 날) 그 판은 4 초, 가장 오래 걸리는 앱의 기본 12 × 6 / 12 × 6 은 138 초다(The-State.md §5.3).
 */
export const DEV_TIME_LIMIT_MS = 300_000;

/** The State 로 세는 The Rule — `Apply Order` 차례로 켜 간다 */
const BY_STATE: readonly RuleId[] = ["lastChild", "lastParent", "sameOrder", "adjacent", "parentAll", "childCap", "lineCap", "shares"];

/** The Belt Line 수 하나의 셈 */
interface CountAt {
  remaining: RemainingCountRow[];
  states: RemainingStateCountRow[];
  /** The Rule 을 다 켠 셈 — 남는 경우가 없거나 셈하지 않았으면 null */
  last: Widened | null;
}

function countAt(input: ItemLinkInput, rules: readonly RuleRow[], setting: CountSettingRow, L: number, time?: TimeLimit): CountAt {
  const { spec, itemLink } = input;
  const on = (id: RuleId) => enabledIn(rules, id);
  const T = spec.parentCount * spec.parentRate;
  const allC = visitSequences(spec.childCount), allP = visitSequences(spec.parentCount);
  const keep = (s: { contiguous: boolean }) => !on("contiguous") || s.contiguous;
  const remaining: RemainingCountRow[] = [], states: RemainingStateCountRow[] = [];
  const push = (rule: RuleId, confirmedCount: number, stateCount?: number) => {
    remaining.push({ itemLink, beltLineCount: L, rule, confirmedCount });
    if (stateCount !== undefined) states.push({ itemLink, beltLineCount: L, rule, stateCount });
  };
  const order = rules.filter((r) => r.enabled).sort((a, b) => a.applyOrder - b.applyOrder).map((r) => r.id);
  const done = (from: readonly RuleId[]): CountAt => {
    // 앞에서 0 이 되면 뒤의 The Rule 도 0 이다
    for (const id of from) push(id, 0, rules.find((r) => r.id === id)!.countingMethod === "The State 로 셈" ? 0 : undefined);
    return { remaining, states, last: null };
  };
  const after = (id: RuleId) => order.slice(order.indexOf(id) + 1);
  let n = (allC.length * allP.length) ** L;
  // 식으로 셈
  if (L * spec.lineCap < T - 1e-9) n = 0;
  push("linesCap", n);
  if (!n) return done(after("linesCap"));
  if (spec.childCount * spec.childRate < T - 1e-9) n = 0;
  push("childSum", n);
  if (!n) return done(after("childSum"));
  if (on("contiguous")) n = (allC.filter(keep).length * allP.filter(keep).length) ** L, push("contiguous", n);
  // The State 로 셈 — 켠 The Rule 을 차례로 더해 가며 보는 Unit 넓히기를 다시 돌린다
  const sw: MachineRules = { contiguous: on("contiguous"), lastChild: false, lastParent: false, sameOrder: false, adjacent: false, parentAll: false, childCap: false, lineCap: false, shares: false };
  let last: Widened | null = null;
  for (const id of BY_STATE) {
    if (!on(id)) continue;
    sw[id as keyof MachineRules] = true;
    last = widen(spec, L, sw, setting.stateCountLimit, time);
    push(id, last.total, last.peak);
    if (!last.total) return done(after(id));
  }
  return { remaining, states, last };
}

const seqNo = (all: readonly VisitSequence[], seq: readonly number[]) => all.find((v) => v.seq.join() === seq.join())!.no;

/** Unit 값 한 줄들 → CandidateRow 들 */
function rowsOf(w: Widened, paths: readonly number[][][], L: number): CandidateRow[] {
  return paths.map((path, id) => ({ id, lineCount: L, lines: linesOf(w, path, L).map((l, k) => ({ line: k + 1, child: l.child, parent: l.parent })) }));
}

/**
 * 품목 줄 하나를 셈한다. 고른 것이 없으면 `stopped` 가 까닭을 말한다.
 * `maxBeltLineCount` — 이 수까지만 셈한다(기본 `Min Belt Line Count` + [EXTRA_BELT_LINES]).
 * `timeLimitMs` — 개발용 시간 한도(기본 [DEV_TIME_LIMIT_MS]). 셈한 The Belt Line 수 모두를 합친 시간이다.
 */
export function countItemLink(
  input: ItemLinkInput,
  rules: readonly RuleRow[] = ruleTable(),
  setting: CountSettingRow = DEFAULT_COUNT_SETTING,
  opts: { maxBeltLineCount?: number; timeLimitMs?: number } = {},
): MakeResult {
  const { spec } = input;
  const limitMs = opts.timeLimitMs ?? DEV_TIME_LIMIT_MS;
  const time: TimeLimit = { until: performance.now() + limitMs, limitMs };
  const keepOf = (n: number) => visitSequences(n).filter((s) => !enabledIn(rules, "contiguous") || s.contiguous);
  const base = {
    input, rules: [...rules], setting,
    visit: [...visitRows(input.childModule, keepOf(spec.childCount)), ...visitRows(input.parentModule, keepOf(spec.parentCount))],
  };
  const minL = minLineCount(spec), maxL = opts.maxBeltLineCount ?? minL + EXTRA_BELT_LINES;
  const remaining: RemainingCountRow[] = [], states: RemainingStateCountRow[] = [];
  const none = (stopped: string): MakeResult => ({
    ...base, remaining, states, chosen: [], beltLineCount: null, amount: [], cumulative: [], candidate: null, amounts: null, stopped,
  });
  for (let L = minL; L <= maxL; L++) {
    let r: CountAt;
    try { r = countAt(input, rules, setting, L, time); } catch (e) { return none(`The Belt Line ${L} 개를 셈하지 못했다 — ${(e as Error).message}`); }
    remaining.push(...r.remaining); states.push(...r.states);
    const childShort = r.remaining.find((x) => x.rule === "childSum")?.confirmedCount === 0;
    if (childShort) return none("The child 가 낼 수 있는 The Amount 의 합이 The parent 가 받는 합보다 적다 — The Belt Line 수와 상관없이 남는 경우가 없다");
    if (!r.last) continue;
    const path = extractOne(r.last, downCounts(r.last));
    if (!path) continue;
    const one = rowsOf(r.last, [path], L)[0];
    const lines: ChosenLine[] = one.lines.map((l) => ({ child: l.child, parent: l.parent }));
    const ranges = rangesOf(spec, lines, enabledIn(rules, "shares"));
    if (!ranges) return none("고른 하나의 범위를 셈하지 못했다 — 켠 The Rule 을 다 지키는 양이 없다(셈의 결함 — 셈이 남긴 답이면 늘 있다)");
    const allC = visitSequences(spec.childCount), allP = visitSequences(spec.parentCount);
    const chosen: ChosenRow[] = one.lines.flatMap((l) => [
      { itemLink: input.itemLink, beltLine: l.line, module: input.childModule, visitSequence: seqNo(allC, l.child) },
      { itemLink: input.itemLink, beltLine: l.line, module: input.parentModule, visitSequence: seqNo(allP, l.parent) },
    ]);
    return { ...base, remaining, states, chosen, beltLineCount: L, amount: ranges.amount, cumulative: ranges.cumulative, candidate: one, amounts: ranges.amounts, stopped: null };
  }
  return none(`The Belt Line ${minL} ~ ${maxL} 개에 남는 경우가 없다 — 더 큰 수는 셈하지 않았다`);
}

/**
 * 시험 · 진단용 — The Belt Line L 개에서 켠 The Rule 을 다 지키는 것을 모두 늘어놓는다(경우를 늘어놓으니 화면은 쓰지 않는다 — 끝에는 되는 것 하나다).
 * 차례는 옛 셈과 같다 — The Belt Line 1 부터 The child 쪽 · The parent 쪽 Visit Sequence 번호가 작은 것부터.
 */
export function allCandidates(input: ItemLinkInput, L: number, rules: readonly RuleRow[] = ruleTable(), setting: CountSettingRow = DEFAULT_COUNT_SETTING): CandidateRow[] {
  const { spec } = input;
  const r = countAt(input, rules, setting, L);
  if (!r.last) return [];
  const allC = visitSequences(spec.childCount), allP = visitSequences(spec.parentCount);
  const rows = rowsOf(r.last, extractAll(r.last, downCounts(r.last)), L);
  const sortKey = (c: CandidateRow) => c.lines.flatMap((l) => [seqNo(allC, l.child), seqNo(allP, l.parent)]);
  const cmp = (a: number[], b: number[]) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  return rows.map((c) => ({ c, k: sortKey(c) })).sort((x, y) => cmp(x.k, y.k)).map(({ c }, id) => ({ ...c, id }));
}
