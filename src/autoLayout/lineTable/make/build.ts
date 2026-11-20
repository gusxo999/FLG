/**
 * 조율 — 품목 줄 하나에서 The Split Belt Candidate 하나를 만들고, 지우는 과정을 Result Table 들로 낸다(용어 사전 §4.2).
 *
 * The Belt Line 수마다(`Min Belt Line Count` 부터 처음으로 남는 경우가 있는 수까지) The Rule 을 `Apply Order` 로 켜 가며 센다 —
 *   식으로 셈       Parameter Table 만 읽는 The Rule 은 모두 남기거나 모두 지운다 · Visit Sequence 하나만 읽는 The Rule 은 끝마다 가짓수를 줄여 다시 곱한다
 *   The State 로 셈 The Belt Line 사이를 읽는 The Rule 은 켠 것까지로 The State 를 차려 다시 센다 · The Amount 를 읽는 셋은 그 값을 더해 마지막에 판정한다
 *   하나씩 확인     끝까지 갈 수 있는 The State 만 따라 하나씩 지어, The Small Share Rule 3 까지 해가 있나를 선형 계획법으로 본다
 *                   — 앞 행의 수가 `Full Count Limit` 이하면 다 세고, 아니면 되는 것 하나를 찾을 때(또는 `Build Try Limit` 까지) 멈춘다
 * 고르는 차례는 Visit Sequence 번호가 작은 값부터다(The Goal 이 아직 없다). 고른 하나에만 두 범위 표를 셈한다.
 */
import { minLineCount } from "../query";
import type { CandidateRow } from "../types";
import { rangesOf, sharesHold, type ChosenLine } from "./amount";
import { DEFAULT_COUNT_SETTING, enabledIn, ruleTable } from "./rules";
import { backward, forward, stateCtx, type LineOption, type StateCtx } from "./state";
import type { ChosenRow, CountSettingRow, ItemLinkInput, MakeResult, RemainingCountRow, RemainingStateCountRow, RuleId, RuleRow } from "./types";
import { visitRows, visitSequences } from "./visit";

/** 남는 경우가 없으면 몇 개 더 큰 The Belt Line 수까지 셈해 보나 — 넘으면 멈추고 까닭을 낸다 */
export const EXTRA_BELT_LINES = 2;

const BETWEEN: readonly RuleId[] = ["lastChild", "lastParent", "sameOrder", "adjacent"];
const AMOUNT: readonly RuleId[] = ["parentAll", "childCap", "lineCap"];

/** The Belt Line 수 하나의 셈 */
interface CountAt {
  remaining: RemainingCountRow[];
  states: RemainingStateCountRow[];
  /** The Small Share Rule 3 까지 지킨 것 가운데 처음 것 — 없으면 null */
  one: LineOption[] | null;
}

function countAt(input: ItemLinkInput, rules: readonly RuleRow[], setting: CountSettingRow, L: number, onPass?: (picked: readonly LineOption[]) => void): CountAt {
  const { spec, itemLink } = input;
  const on = (id: RuleId) => enabledIn(rules, id);
  const T = spec.parentCount * spec.parentRate;
  const allC = visitSequences(spec.childCount), allP = visitSequences(spec.parentCount);
  const keep = (s: { contiguous: boolean }) => !on("contiguous") || s.contiguous;
  const CS = allC.filter(keep), PS = allP.filter(keep);
  const remaining: RemainingCountRow[] = [], states: RemainingStateCountRow[] = [];
  const push = (rule: RuleId, confirmedCount: number, stateCount?: number) => {
    remaining.push({ itemLink, beltLineCount: L, rule, confirmedCount });
    if (stateCount !== undefined) states.push({ itemLink, beltLineCount: L, rule, stateCount });
  };
  const done = (from: readonly RuleId[]) => {
    // 앞에서 0 이 되면 뒤의 The Rule 도 0 이다
    for (const id of from) if (on(id)) push(id, 0, rules.find((r) => r.id === id)!.countingMethod === "The State 로 셈" ? 0 : undefined);
    return { remaining, states, one: null };
  };
  const order = rules.filter((r) => r.enabled).sort((a, b) => a.applyOrder - b.applyOrder).map((r) => r.id);
  const after = (id: RuleId) => order.slice(order.indexOf(id) + 1);
  let n = (allC.length * allP.length) ** L;
  // 식으로 셈
  if (L * spec.lineCap < T - 1e-9) n = 0;
  push("linesCap", n);
  if (!n) return done(after("linesCap"));
  if (spec.childCount * spec.childRate < T - 1e-9) n = 0;
  push("childSum", n);
  if (!n) return done(after("childSum"));
  if (on("contiguous")) { n = (CS.length * PS.length) ** L; push("contiguous", n); }
  // The State 로 셈 — The Belt Line 사이
  const sw = { lastChild: false, lastParent: false, sameOrder: false, adjacent: false };
  for (const id of BETWEEN) {
    if (!on(id)) continue;
    sw[id as keyof typeof sw] = true;
    const level = forward(stateCtx(spec, CS, PS, { ...sw, amount: false }), L)[L];
    n = 0; for (const { count } of level.values()) n += count;
    push(id, n, level.size);
    if (!n) return done(after(id));
  }
  // The State 로 셈 — The Amount 를 읽는 셋
  const ctx = stateCtx(spec, CS, PS, { ...sw, amount: true });
  const levels = forward(ctx, L);
  const tally = [0, 0, 0], tallyStates = [0, 0, 0];
  for (const { count, s } of levels[L].values()) {
    const j = ctx.judge(s);
    for (let i = 0; i < j; i++) { tally[i] += count; tallyStates[i] += 1; }
  }
  AMOUNT.forEach((id, i) => push(id, tally[i], tallyStates[i]));
  if (!tally[2]) return done(["shares"]);
  // 하나씩 확인 — The Small Share Rule 3
  const down = backward(ctx, levels);
  const prev = tally[2];
  const full = prev <= setting.fullCountLimit;
  const shares = on("shares");
  let passed = 0, tries = 0, one: LineOption[] | null = null;
  const picked: LineOption[] = [];
  const walk = (k: number, s: Parameters<StateCtx["step"]>[0]): boolean => {
    for (const o of ctx.options) {
      const t = ctx.step(s, o);
      if (!t || !down[k + 1].get(ctx.keyOf(t))) continue;
      picked[k] = o;
      if (k === L - 1) {
        tries++;
        if (!shares || sharesHold(spec, picked.map(lineOf))) { passed++; if (!one) one = [...picked]; onPass?.(picked); }
        if (!full && (one || tries >= setting.buildTryLimit)) return true;
      } else if (walk(k + 1, t)) return true;
    }
    return false;
  };
  walk(0, ctx.root);
  if (shares) push("shares", full ? passed : one ? 1 : 0);
  return { remaining, states, one };
}

const lineOf = (o: LineOption): ChosenLine => ({ child: o.c.seq, parent: o.p.seq });

/**
 * 품목 줄 하나를 셈한다. 고른 것이 없으면 `stopped` 가 까닭을 말한다.
 * `maxBeltLineCount` — 이 수까지만 셈한다(기본 `Min Belt Line Count` + [EXTRA_BELT_LINES]).
 */
export function makeItemLink(
  input: ItemLinkInput,
  rules: readonly RuleRow[] = ruleTable(),
  setting: CountSettingRow = DEFAULT_COUNT_SETTING,
  opts: { maxBeltLineCount?: number } = {},
): MakeResult {
  const { spec } = input;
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
    try { r = countAt(input, rules, setting, L); } catch (e) { return none(`The Belt Line ${L} 개를 셈하지 못했다 — ${(e as Error).message}`); }
    remaining.push(...r.remaining); states.push(...r.states);
    const childShort = r.remaining.find((x) => x.rule === "childSum")?.confirmedCount === 0;
    if (childShort) return none("The child 가 낼 수 있는 The Amount 의 합이 The parent 가 받는 합보다 적다 — The Belt Line 수와 상관없이 남는 경우가 없다");
    if (!r.one) continue;
    const lines = r.one.map(lineOf);
    const ranges = rangesOf(spec, lines);
    if (!ranges) return none("고른 하나의 범위를 셈하지 못했다 — The Small Share Rule 3 을 지키는 차례가 아니다(셈의 결함)");
    const chosen: ChosenRow[] = r.one.flatMap((o, k) => [
      { itemLink: input.itemLink, beltLine: k + 1, module: input.childModule, visitSequence: o.c.no },
      { itemLink: input.itemLink, beltLine: k + 1, module: input.parentModule, visitSequence: o.p.no },
    ]);
    const candidate: CandidateRow = { id: 0, lineCount: L, lines: r.one.map((o, k) => ({ line: k + 1, child: [...o.c.seq], parent: [...o.p.seq] })) };
    return { ...base, remaining, states, chosen, beltLineCount: L, amount: ranges.amount, cumulative: ranges.cumulative, candidate, amounts: ranges.amounts, stopped: null };
  }
  return none(`The Belt Line ${minL} ~ ${maxL} 개에 남는 경우가 없다(또는 \`Build Try Limit\` 까지 지어 보고 못 찾았다) — 더 큰 수는 셈하지 않았다`);
}

/**
 * 시험 · 진단용 — The Belt Line L 개에서 The Small Share Rule 3 까지 지키는 것을 다 짓는다(하나씩 확인). The Small Share Rule 3 앞의 수가 `Full Count Limit` 을 넘으면 던진다.
 * 화면은 쓰지 않는다 — 끝에는 되는 것 하나다.
 */
export function allCandidates(input: ItemLinkInput, L: number, rules: readonly RuleRow[] = ruleTable(), setting: CountSettingRow = DEFAULT_COUNT_SETTING): CandidateRow[] {
  const out: CandidateRow[] = [];
  const r = countAt(input, rules, setting, L, (picked) => out.push({ id: out.length, lineCount: L, lines: picked.map((o, k) => ({ line: k + 1, child: [...o.c.seq], parent: [...o.p.seq] })) }));
  const before = r.remaining.find((x) => x.rule === "lineCap")?.confirmedCount ?? 0;
  if (before > setting.fullCountLimit) throw new Error(`The Small Share Rule 3 앞이 ${before} 개 — Full Count Limit(${setting.fullCountLimit})을 넘어 다 짓지 않는다`);
  return out;
}

/** Result Table : The Remaining Count Table 의 행 사이의 식 — 다 셌나 · 아래 끝 · 위 끝(쿼리 · Field 가 아니다) */
export function remainingRange(rows: readonly RemainingCountRow[], i: number, rules: readonly RuleRow[], setting: CountSettingRow): { full: boolean; lo: number; hi: number } {
  const row = rows[i];
  const method = rules.find((r) => r.id === row.rule)?.countingMethod;
  const prev = i > 0 && rows[i - 1].beltLineCount === row.beltLineCount ? rows[i - 1].confirmedCount : row.confirmedCount;
  const full = method !== "하나씩 확인" || prev <= setting.fullCountLimit;
  return { full, lo: row.confirmedCount, hi: full ? row.confirmedCount : prev };
}
