/**
 * **시험 전용 잣대(2026-12-07)** — 앱은 이 셈을 부르지 않는다(경우의 수 식 초안 1 의 뼈대 `../make/build.ts` 로 바꿨다). 식의 값을 대조하는 시험과 배열 시험만 부른다 — [types.ts](./types.ts) 머리말.
 *
 * 받은 값 — Parameter Table : The Rule Table 과 Parameter Table : The Count Setting Table 의 기본 행.
 *
 * `Apply Order` 는 앱의 차례와 같다 — `Reads` 의 자리 차례를 따르고, 한 자리 안에서는 The Interim Rule 을 앞에 둔다(2026-12-07 · 까닭은 ../make/rules.ts 머리말 · 옛 차례는 뒤에 · 2026-11-18).
 *   다만 앱이 뜻마다 셋으로 나눈 *한 끝에서 겹치지 않는다* · *두 끝 사이에서 교차하지 않는다* · *번호만 다른 것은 하나로*(2026-12-10)는 그 자리에 옛 한 줄
 *   *두 끝에서 같은 차례* 로 묶는다([RuleId](./types.ts)) — 그래서 그 뒤 The Rule 의 번호가 앱보다 둘 작다.
 * `Counting Method` — 2026-11-27 부터 Parameter Table 만 · Visit Sequence 하나를 읽는 The Rule 이 식으로 셈, 나머지가 The State 로 셈이다.
 *   The Small Share Rule 3 도 머신을 Unit 으로 보면 그 머신을 볼 때 판정한다(옛 셈은 하나씩 확인 — 2026-11-20 · The-State.md 3판).
 * **The Interim Rule 이 아닌 The Rule 은 늘 켠다**(게임 사실 · 앱의 목적이라 끌 까닭이 없다) — 하나만 빼고: **The Small Share Rule 3 은 꺼 둔다**(2026-11-27).
 *   켜나는 이 The Rule 의 까닭으로 따로 판단한다. 2026-11-27 에는 *인서터 운반량을 받아 다루기 시작할 때* 켠다고 적었으나, 2026-12-03 사용자가
 *   지금 상황에 맞지 않는다고 했다 — 같은 날 운반량이 값 표에 들어왔지만(작은 몫 규칙 1 의 어긋남 때문) 그것만으로 켜지 않는다.
 *   셈(machine.ts)과 시험은 남아 켜면 그대로 센다.
 *   `Enabled` 를 바꿀 수 있는 것은 The Interim Rule 둘과 The Small Share Rule 3 이다.
 * 한도는 AI 가 정한 수다(2026-11-27 — 옛 한도 둘 `Full Count Limit` · `Build Try Limit` 은 하나씩 확인과 함께 걷었다).
 */
import { ruleTable as appRuleTable } from "../make/rules";
import type { CountingMethod, CountSettingRow, RuleId, RuleRow } from "./types";

/** 잣대가 어떻게 세나 — 받은 값 · Visit Sequence 하나만 읽으면 식으로, 나머지는 The State 로 */
const METHOD: Record<RuleId, CountingMethod> = {
  linesCap: "식으로 셈", childSum: "식으로 셈", contiguous: "식으로 셈",
  lastChild: "The State 로 셈", lastParent: "The State 로 셈", sameOrder: "The State 로 셈",
  parentAll: "The State 로 셈", childCap: "The State 로 셈", lineCap: "The State 로 셈", shares: "The State 로 셈",
};
/** 앱의 세 줄(겹치지 않는다 · 교차하지 않는다 · 번호만 다른 것은 하나로)을 묶은 옛 한 줄 — 문장은 2026-12-09 까지의 앱의 문장 그대로 */
const SAME_ORDER: Omit<RuleRow, "enabled" | "applyOrder"> = {
  id: "sameOrder", rule: "두 끝에서 같은 차례 — The Belt Line k 는 두 끝에서 다 위에서 k 째다", reads: "The Belt Line 사이", interim: true, countingMethod: METHOD.sameOrder,
};
/** 행의 문장 · 자리 · 차례는 앱의 The Rule Table(../make/rules.ts)과 같다(뜻마다 나눈 세 줄만 한 줄로) — 잣대는 켜고 끌 수 있고 어떻게 세나를 더한다 */
const ROWS: readonly Omit<RuleRow, "enabled" | "applyOrder">[] = appRuleTable().flatMap(({ enabled: _e, applyOrder: _a, ...r }) =>
  r.id === "noCross" || r.id === "lineNumber" ? [] : r.id === "noOverlap" ? [SAME_ORDER] : [{ ...r, id: r.id, countingMethod: METHOD[r.id] }]);

/** 켜고 끌 수 있는 The Rule — The Interim Rule 둘 · The Small Share Rule 3 */
type Switchable = "contiguous" | "sameOrder" | "shares";
/** 켜고 끄기 — 빠진 것은 기본(The Interim Rule 은 켬 · The Small Share Rule 3 은 끔) */
export type RuleSwitches = Partial<Record<Switchable, boolean>>;
const DEFAULT_ON: Record<Switchable, boolean> = { contiguous: true, sameOrder: true, shares: false };

/** Parameter Table : The Rule Table — `Apply Order` 차례로 */
export function ruleTable(sw: RuleSwitches = {}): RuleRow[] {
  return ROWS.map((r, i) => ({
    ...r,
    enabled: r.id in DEFAULT_ON ? sw[r.id as Switchable] ?? DEFAULT_ON[r.id as Switchable] : true,
    applyOrder: i + 1,
  }));
}

/**
 * `State Count Limit` 50,000 — Unit 하나를 본 뒤 The State 가 이보다 많으면 멈추고 까닭을 낸다 *(AI 가 정함 · 2026-11-27)*. 정할 때 잰 판에서 가장 많은 것은
 * The Interim Rule 을 끈 4 × 9 / 4 × 9 · The Belt Line 셋의 2,932 가지였다. 같은 날 뒤에 잰 앱의 기본 12 × 6 / 12 × 6(The Belt Line 다섯)은 30,495 가지
 * (8 행 *The child 한 대는 낼 수 있는 The Amount 까지* — The-State.md §5.3)로 한도의 6 할이다. 멈추는 것은 메모리가 모자라기 훨씬 앞이다(The State 하나는 부등식 수십 개).
 */
export const DEFAULT_COUNT_SETTING: CountSettingRow = { stateCountLimit: 50000 };

/** 켰나 — 표에 없으면 켠 것으로 */
export const enabledIn = (rules: readonly RuleRow[], id: RuleId) => rules.find((r) => r.id === id)?.enabled ?? true;
