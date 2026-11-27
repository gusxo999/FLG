/**
 * 받은 값 — Parameter Table : The Rule Table 과 Parameter Table : The Count Setting Table 의 기본 행.
 *
 * `Apply Order` 는 `Reads` 의 자리 차례를 따르고, 한 자리 안에서는 The Interim Rule 을 뒤에 둔다(2026-11-18).
 * `Counting Method` — 2026-11-27 부터 Parameter Table 만 · Visit Sequence 하나를 읽는 The Rule 이 식으로 셈, 나머지가 The State 로 셈이다.
 *   The Small Share Rule 3 도 머신을 Unit 으로 보면 그 머신을 볼 때 판정한다(옛 셈은 하나씩 확인 — 2026-11-20 · The-State.md 3판).
 * **The Interim Rule 이 아닌 The Rule 은 늘 켠다**(게임 사실 · 앱의 목적이라 끌 까닭이 없다) — 하나만 빼고: **The Small Share Rule 3 은 꺼 둔다**(2026-11-27).
 *   다시 켜는 때는 인서터 운반량을 받아 다루기 시작할 때다 — 지금은 인서터를 늘 100/s 로 본다. 셈(machine.ts)과 시험은 남아 켜면 그대로 센다.
 *   `Enabled` 를 바꿀 수 있는 것은 The Interim Rule 셋과 The Small Share Rule 3 이다.
 * 한도는 AI 가 정한 수다(2026-11-27 — 옛 한도 둘 `Full Count Limit` · `Build Try Limit` 은 하나씩 확인과 함께 걷었다).
 */
import type { CountSettingRow, RuleId, RuleRow } from "./types";

const ROWS: readonly Omit<RuleRow, "enabled" | "applyOrder">[] = [
  { id: "linesCap", rule: "The Belt Line 수 × The Belt Line Cap 이 The parent 가 받는 The Amount 의 합 이상이다", reads: "Parameter Table 만", interim: false, countingMethod: "식으로 셈" },
  { id: "childSum", rule: "The child 가 낼 수 있는 The Amount 의 합이 The parent 가 받는 The Amount 의 합 이상이다", reads: "Parameter Table 만", interim: false, countingMethod: "식으로 셈" },
  { id: "contiguous", rule: "이어진 번호 — 한 Visit Sequence 가 들르는 머신은 번호가 이어진다", reads: "Visit Sequence 하나", interim: true, countingMethod: "식으로 셈" },
  { id: "lastChild", rule: "The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다", reads: "The Belt Line 사이", interim: false, countingMethod: "The State 로 셈" },
  { id: "lastParent", rule: "The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다", reads: "The Belt Line 사이", interim: false, countingMethod: "The State 로 셈" },
  { id: "sameOrder", rule: "두 끝에서 같은 차례 — The Belt Line k 는 두 끝에서 다 위에서 k 째다", reads: "The Belt Line 사이", interim: true, countingMethod: "The State 로 셈" },
  { id: "adjacent", rule: "한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다", reads: "The Belt Line 사이", interim: true, countingMethod: "The State 로 셈" },
  { id: "parentAll", rule: "The parent 는 모두 다 받는다", reads: "The Amount", interim: false, countingMethod: "The State 로 셈" },
  { id: "childCap", rule: "The child 한 대는 낼 수 있는 The Amount 까지", reads: "The Amount", interim: false, countingMethod: "The State 로 셈" },
  { id: "lineCap", rule: "The Belt Line 하나는 The Belt Line Cap 까지", reads: "The Amount", interim: false, countingMethod: "The State 로 셈" },
  { id: "shares", rule: "The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다", reads: "The Amount", interim: false, countingMethod: "The State 로 셈" },
];

/** 켜고 끌 수 있는 The Rule — The Interim Rule 셋 · The Small Share Rule 3 */
type Switchable = "contiguous" | "sameOrder" | "adjacent" | "shares";
/** 켜고 끄기 — 빠진 것은 기본(The Interim Rule 은 켬 · The Small Share Rule 3 은 끔) */
export type RuleSwitches = Partial<Record<Switchable, boolean>>;
const DEFAULT_ON: Record<Switchable, boolean> = { contiguous: true, sameOrder: true, adjacent: true, shares: false };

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
 * (9 행 *The child 한 대는 낼 수 있는 The Amount 까지* — The-State.md §5.3)로 한도의 6 할이다. 멈추는 것은 메모리가 모자라기 훨씬 앞이다(The State 하나는 부등식 수십 개).
 */
export const DEFAULT_COUNT_SETTING: CountSettingRow = { stateCountLimit: 50000 };

/** 켰나 — 표에 없으면 켠 것으로 */
export const enabledIn = (rules: readonly RuleRow[], id: RuleId) => rules.find((r) => r.id === id)?.enabled ?? true;
