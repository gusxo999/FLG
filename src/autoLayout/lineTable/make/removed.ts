/**
 * 규칙이 지운 수 — The Rule 을 `Apply Order` 로 하나씩 더할 때 지워진 경우를 Unit 마다 나누고(Result Table : The Removed Count Table),
 * The Rule 마다 혼자 켜면 지우는 수와 함께 지운 수를 낸다(Result Table : The Overlap Table). 낱말은 임시다(2026-11-30).
 * 정의는 docs/auto-layout/lineTable/The-Extracting.md §1.1 · 용어 사전 §3 *The Transition Table* · §4.2.
 *
 * 짝 넓히기 — 셈 A 의 값으로 Unit 을 보며 A 와 B 의 The State 를 짝으로 든다(짝 The State · 임시).
 *   A 를 지키는 값이 B 를 처음 어기면, 그 짝에 든 수 × A 의 뒤 The State 에서 뒤에서부터 센 수가 그 Unit 에서 지워진 수다.
 *   한 경우는 처음 어긴 Unit 에서만 세므로 겹치지 않는다 — 한 The Rule 의 Unit 마다의 합은 앞 행 − 이 행이다(아니면 던진다).
 *   켜도 The State 가 그대로인 The Rule 은 짝의 두 열쇠가 늘 같아, *새 셈의 앞에서부터 센 수 × 옛 셈의 뒤에서부터 센 수* 와 같다.
 * 함께 지운 수 = (앞 The Rule 들 · 그 The Rule 혼자를 둘 다 지키는 수) − 이 행. 짝을 넓히지 않아도 되는 둘은 식으로 낸다 —
 *   혼자 켜면 하나도 안 지우면 앞 행 − 이 행 전부 · 둘 중 하나가 The Amount 를 읽지 않으면 0(판정이 경우 하나의 Unit 값만 읽어 다른 The Rule 과 상관없다).
 * `makeItemLink` 에 넣지 않는다 — The Amount 를 읽는 The Rule 을 혼자 켠 셈은 영역이 넓어 느린 판이 있다(6 × 6 에서 276 초 · 차례 셈은 0.15 초).
 *   그 셈이 한도에 걸리면 그 The Rule 의 The Overlap Table 행을 빼고 까닭을 낸다.
 */
import { downCounts, machineCtx, widen, type MachineRules, type MState, type TimeLimit, type Unit } from "./machine";
import { DEFAULT_COUNT_SETTING, ruleTable } from "./rules";
import type { CountSettingRow, ItemLinkInput, OverlapRow, RemovedCountRow, RemovedResult, RuleId, RuleRow } from "./types";
import { visitSequences } from "./visit";

const OFF: MachineRules = { contiguous: false, lastChild: false, lastParent: false, sameOrder: false, adjacent: false, parentAll: false, childCap: false, lineCap: false, shares: false };

export const unitName = (u: Unit) => `${u.end === "c" ? "The child" : "The parent"} ${u.m}`;

/** 짝 넓히기의 결과 — Unit 마다 지운 수(`downA` 를 받았을 때만) · A 와 B 를 둘 다 끝까지 지키는 수 · 짝 The State 가 가장 많은 Unit 의 수 */
export interface PairWidened { units: Unit[]; removed: number[]; both: number; peak: number }

/**
 * 짝 넓히기 — A 의 값으로 본다(A 가 더 좁은 쪽이어야 한다: B 는 A 의 값을 다 볼 수 있다). `downA` 는 A 의 뒤에서부터 센 수.
 * `stateLimit` · `time` 은 `widen` 과 같다 — 넘으면 던진다.
 */
export function pairWiden(spec: ItemLinkInput["spec"], L: number, A: MachineRules, B: MachineRules, stateLimit: number, time?: TimeLimit, downA?: readonly Map<string, number>[]): PairWidened {
  const ca = machineCtx(spec, L, A), cb = machineCtx(spec, L, B);
  let level = new Map<string, { n: number; a: MState; b: MState }>([[`${ca.keyOf(ca.root)}#${cb.keyOf(cb.root)}`, { n: 1, a: ca.root, b: cb.root }]]);
  const removed: number[] = [];
  let peak = 0;
  for (let t = 0; t < ca.units.length; t++) {
    const next = new Map<string, { n: number; a: MState; b: MState }>();
    let r = 0;
    for (const { n, a, b } of level.values()) {
      if (time && performance.now() >= time.until)
        throw new Error(`짝 넓히기 ${t + 1} 째 Unit(${unitName(ca.units[t])})에서 시간 한도 ${time.limitMs / 1000} 초를 넘어 멈췄다`);
      for (const codes of ca.valuesAt(a, t)) {
        const ta = ca.view(a, t, codes);
        if (!ta) continue;
        const tb = cb.view(b, t, codes);
        if (!tb) { if (downA) r += n * (downA[t + 1].get(ca.keyOf(ta)) ?? 0); continue; }
        const key = `${ca.keyOf(ta)}#${cb.keyOf(tb)}`;
        const ex = next.get(key);
        if (ex) ex.n += n; else next.set(key, { n, a: ta, b: tb });
      }
    }
    if (next.size > stateLimit) throw new Error(`짝 넓히기 ${t + 1} 째 Unit(${unitName(ca.units[t])})을 본 뒤 짝 The State 가 ${next.size.toLocaleString("en-US")} 가지 — State Count Limit(${stateLimit.toLocaleString("en-US")})을 넘어 멈췄다`);
    removed.push(r);
    if (t < ca.units.length - 1) peak = Math.max(peak, next.size);
    level = next;
  }
  let both = 0;
  for (const { n } of level.values()) both += n;
  return { units: ca.units, removed, both, peak };
}

/**
 * 품목 줄 하나 · The Belt Line 수 L 에서 규칙이 지운 수. `makeItemLink` 가 고른 The Belt Line 수로 부른다.
 * 식으로 셈인 The Rule 은 The Transition Table 밖이라 The Removed Count Table 에 행이 없다 — The Overlap Table 에만 식으로 낸 행이 있다(함께 지운 수 0).
 */
export function removedOf(
  input: ItemLinkInput, L: number,
  rules: readonly RuleRow[] = ruleTable(), setting: CountSettingRow = DEFAULT_COUNT_SETTING, time?: TimeLimit,
): RemovedResult {
  const { spec, itemLink } = input;
  const limit = setting.stateCountLimit;
  const removed: RemovedCountRow[] = [], overlap: OverlapRow[] = [], skipped: string[] = [];
  const T = spec.parentCount * spec.parentRate;
  const allC = visitSequences(spec.childCount), allP = visitSequences(spec.parentCount);
  const all = (allC.length * allP.length) ** L;
  const amountRule = new Set(rules.filter((r) => r.reads === "The Amount").map((r) => r.id));
  const order = rules.filter((r) => r.enabled).sort((a, b) => a.applyOrder - b.applyOrder);
  const row = (rule: RuleId, aloneRemovedCount: number, jointRemovedCount: number) => overlap.push({ itemLink, beltLineCount: L, rule, aloneRemovedCount, jointRemovedCount });

  // 식으로 셈 — 받은 값만 읽는 둘은 모두 남기거나 모두 지우고, *이어진 번호* 는 끝마다 가짓수를 줄여 곱한다
  const sw: MachineRules = { ...OFF };
  const aloneByFormula: Partial<Record<RuleId, number>> = {
    linesCap: L * spec.lineCap < T - 1e-9 ? all : 0,
    childSum: spec.childCount * spec.childRate < T - 1e-9 ? all : 0,
    contiguous: all - (allC.filter((s) => s.contiguous).length * allP.filter((s) => s.contiguous).length) ** L,
  };
  let anyAmount = false;
  for (const r of order) {
    if (r.countingMethod === "식으로 셈") {
      row(r.id, aloneByFormula[r.id] ?? 0, 0);
      if (r.id === "contiguous") sw.contiguous = true;
      if ((r.id === "linesCap" || r.id === "childSum") && aloneByFormula[r.id]) return { removed, overlap, stopped: `${r.rule} 을 어겨 남는 경우가 없다` };
      continue;
    }
    // The State 로 셈 — 앞 The Rule 들(A) 과 하나 더 켠 것(B) 의 짝
    const A: MachineRules = { ...sw };
    sw[r.id as keyof MachineRules] = true;
    const B: MachineRules = { ...sw };
    let before: number, after: number;
    try {
      const wa = widen(spec, L, A, limit, time);
      const pw = pairWiden(spec, L, A, B, limit, time, downCounts(wa));
      before = wa.total; after = pw.both;
      const sum = pw.removed.reduce((x, y) => x + y, 0);
      if (sum !== before - after) throw new Error(`${r.rule}: Unit 마다 지운 수의 합 ${sum} 이 앞 행 − 이 행 ${before - after} 과 다르다`);
      pw.units.forEach((u, t) => removed.push({ itemLink, beltLineCount: L, rule: r.id, unit: unitName(u), removedCount: pw.removed[t] }));
    } catch (e) {
      return { removed, overlap, stopped: `${r.rule} 의 Unit 마다 지운 수를 셈하지 못했다 — ${(e as Error).message}` };
    }
    // 혼자 켜면 지우는 수 · 함께 지운 수
    try {
      const alone: MachineRules = { ...OFF, [r.id]: true };
      const aloneTotal = widen(spec, L, alone, limit, time).total;
      let joint: number;
      if (aloneTotal === all) joint = before - after;
      else if (!(anyAmount && amountRule.has(r.id))) joint = 0;
      else joint = pairWiden(spec, L, A, alone, limit, time).both - after;
      row(r.id, all - aloneTotal, joint);
    } catch (e) {
      skipped.push(`${r.rule} — ${(e as Error).message}`);
    }
    if (amountRule.has(r.id)) anyAmount = true;
    if (!after) break; // 남는 경우가 없으면 뒤 The Rule 은 지울 것이 없다
  }
  return { removed, overlap, stopped: skipped.length ? `혼자 켠 셈을 하지 못해 The Overlap Table 에 행이 없는 The Rule — ${skipped.join(" · ")}` : null };
}
