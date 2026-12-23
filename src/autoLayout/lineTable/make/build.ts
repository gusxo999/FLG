/**
 * 조율 — 품목 줄 하나를 *경우의 수 식 초안 1* 의 다섯 걸음으로 셈한다(2026-12-07 — 계획 tempPlanDocs/경우의-수-식/ · 흐름-판단.md §7).
 *   ① 받은 값         `ItemLinkInput.spec` — 값 표의 행에서 꺼낸 대수 · 한 대의 양 · 줄 상한
 *   ② 줄 수           받은 값만 읽는 두 The Rule — 줄 수 ① 의 경우를 모두 지우고 ② 의 바닥(`Min Belt Line Count`)을 정한다. 자식이 모자라면 모든 줄 수를 지운다
 *   ③ 원점            줄 수마다 아무 The Rule 도 걸지 않은 모든 경우와 만드는 법(처음 식). 어느 줄 수로 ③ · ④ · ⑤ 를 셀지는 화면이 고른다([LinePick])
 *   ④ The Rule 을 차례로  식 정의가 있는 The Rule 마다 지운 경우 · 바뀐 식 · 만드는 법([formula.ts](./formula.ts)). 나머지는 미구현이다
 *   ⑤ 끝              ③-가 · ③-나 와 배열에 넘기는 하나 — 모든 The Rule 의 식이 있어야 서므로 미구현이다. 지금은 식이 있는 The Rule 까지 남은 경우 하나를 만들어 보인다
 * **미구현은 미구현으로 둔다** — 옛 셈(The State)으로 메우지 않는다. 옛 셈은 시험 전용 잣대로 `../ruler/` 에 있다.
 * 경우를 하나씩 만들지 않는다 — 식은 변수와 Option Table 의 행으로 짓는다. 만드는 것은 화면에 보일 몇 개뿐이다(끝의 만든 하나 · 후보 모듈 표의 남은 것 하나와 지운 것 하나 — [endState.ts](./endState.ts)).
 */
import { minLineCount } from "../query";
import { endStateLine } from "./endState";
import { calcTables, FORMULA_RULES, formulaSteps, formulaValue, makeCase, stepData, type FormulaStep } from "./formula";
import { LINE_COUNT_RULES, ruleTable } from "./rules";
import type { EndStateLine, ItemLinkInput, LineCountStep, LinePick, MakeResult, Pending, RuleId } from "./types";

/**
 * 품목 줄 하나를 셈한다. 줄 표가 서지 않으면 `stopped` 가 까닭을 말한다.
 * `pick` 은 화면이 고른 줄 수 — 바닥부터 `top` 까지 식을 짓고 `at` 의 걸음을 보인다. 주지 않으면 둘 다 바닥이다.
 * 2026-12-18 사용자 — 원점의 줄 수 띠는 바닥 하나에서 시작하고 *"'한 줄 추가하기' 버튼을 추가해서 줄수를 늘려주시면됩니다"* ·
 * *"그 줄 5개가 추가됨과 동시에, 선택된 상태입니다. 그러면 이제 모든 이후 단계는 줄수 5개 기준으로 계산되는것입니다"*.
 * 그 전에는 바닥부터 올려 가며 식이 있는 The Rule 까지 남은 경우가 처음 생기는 줄 수에서 멈췄다(초안 1) — 그 찾기는 걷었다.
 */
export function makeItemLink(input: ItemLinkInput, pick?: LinePick): MakeResult {
  const { spec } = input;
  const rules = ruleTable();
  // ④ 에서 걸 The Rule — `Apply Order` 차례로. 식 정의가 있는 것은 그 앞쪽에 이어져 있어야 한다(뒤의 것만 식을 지으면 차례가 어긋난다)
  const inFormula = rules.filter((r) => r.enabled && !LINE_COUNT_RULES.includes(r.id)).map((r) => r.id);
  if (FORMULA_RULES.some((id, i) => inFormula[i] !== id)) throw new Error(`식 정의가 있는 The Rule(${FORMULA_RULES.join(" · ")})이 Apply Order 의 앞쪽에 이어져 있지 않다`);
  const pendingRules: RuleId[] = inFormula.slice(FORMULA_RULES.length);

  // ② 줄 수
  const T = spec.parentCount * spec.parentRate;
  const min = minLineCount(spec);
  const childEnough = spec.childCount * spec.childRate + 1e-9 >= T;
  const lines: LineCountStep = { dropped: Array.from({ length: Math.max(0, min - 1) }, (_, i) => i + 1), min, childEnough, tried: [], at: null };
  if (!childEnough) {
    return {
      input, rules, lines, steps: [], tables: null, pendingRules, made: null, chosen: null, pending: [],
      endState: Array.from({ length: min }, (_, i) => endStateLine(spec, i + 1)),
      stopped: "The child 가 낼 수 있는 The Amount 의 합이 The parent 가 받는 합보다 적다 — The Belt Line 수와 상관없이 모든 경우를 지운다",
    };
  }

  // ③ · ④ — 바닥부터 화면이 늘린 줄 수(`top`)까지 식을 짓고, 고른 줄 수(`at`)의 걸음을 보인다
  // 후보 모듈 표 — Apply Order 1 이 지우는 줄 수는 원점만, 식을 지은 줄 수는 걸음마다
  const top = Math.max(min, pick?.top ?? min), L = Math.min(top, Math.max(min, pick?.at ?? min));
  const endState: EndStateLine[] = Array.from({ length: min - 1 }, (_, i) => endStateLine(spec, i + 1));
  let steps: FormulaStep[] = [];
  for (let k = min; k <= top; k++) {
    const ss = formulaSteps(spec, k);
    endState.push(endStateLine(spec, k, ss));
    lines.tried.push({ L: k, values: ss.map((s) => String(formulaValue(s.formula))) });
    if (k === L) steps = ss;
  }
  lines.at = L;
  const last = steps[steps.length - 1];

  // ⑤ 끝
  const orders = pendingRules.map((id) => rules.find((r) => r.id === id)!.applyOrder).join(" · ");
  const pending: Pending[] = pendingRules.length
    ? [
      { what: "줄 수 ③-가 · ③-나 — 모든 The Rule 을 통과시키는 줄 수와 그 가운데 배열에 넘기는 줄 수", why: `Apply Order ${orders} 의 식 정의가 아직 없다 — 그 The Rule 들이 지우는 경우를 모른다` },
      { what: "The Chosen Split Belt Candidate — 배열에 넘기는 하나", why: "위와 같다. 아래 만든 하나는 식이 있는 The Rule 까지만 지킨다" },
      { what: "두 범위 표(The range of Amount Table · The Cumulative Table)", why: "배열에 넘기는 하나가 있어야 셈한다(선형 계획 make/amount.ts 는 그대로 있다)" },
      { what: "축 · 배열 보기 · 줄 기록", why: "배열에 넘기는 하나와 두 범위 표를 읽는다" },
    ]
    : [{ what: "⑤ 끝 — 모든 The Rule 의 식이 있다", why: "③-가 · ③-나 와 배열에 넘기는 하나를 고르는 걸음이 아직 없다" }];
  return {
    input, rules, lines, steps: steps.map(stepData), tables: calcTables(spec, L, steps), pendingRules,
    made: formulaValue(last.formula) > 0n ? makeCase(last, 0n) : null, endState,
    chosen: null, pending, stopped: null,
  };
}
