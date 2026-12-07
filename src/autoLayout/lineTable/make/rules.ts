/**
 * Parameter Table : The Rule Table — `Apply Order` 차례로(용어 사전 §4.2). 켜고 끄는 단추는 없다(2026-12-07).
 *
 * `Apply Order` 는 `Reads` 의 자리 차례를 따르고(3판 §2.1 의 1.6 — 조건은 읽는 정보가 처음 다 갖춰진 자리에서 지운다), 한 자리 안에서는 The Interim Rule 을 앞에 둔다(2026-12-07 · 흐름-판단.md §3).
 *   늘 켜는 셋은 작은 공간을 만드는 법이라 먼저 걸고, 게임 사실에서 온 The Rule 은 그 공간 위에서만 정의한다 — 뒤의 식이 받는 꼴이 단순해지고, 지운 경우마다 까닭이 하나로 떨어진다.
 *   옛 차례(한 자리 안에서 뒤에 · 2026-11-18)는 까닭이 기록에 없었고, 추정한 역할(늘 켜는 The Rule 이 지운 수가 임시 규칙의 켜고 끔에 흔들리지 않는다)은 늘 켜면서 대상이 없어졌다.
 * **The Interim Rule 셋은 늘 켠다**(2026-12-07 — 방향 결정 평가를 초안 1 에 반영). 세 성질은 끄고 켜는 규칙이 아니라 작은 공간을 만드는 법이라,
 *   스위치로 두면 끈 꼴이 공간의 기본 뜻이 된다. 이름(The Interim Rule)은 그대로 둔다 — 낱말은 모든 계획이 끝난 뒤 정한다.
 * **The Small Share Rule 3 은 꺼 둔다**(2026-11-27) — 켜나는 이 The Rule 의 까닭으로 따로 판단한다(열린 물음 · 2026-12-03 사용자가 옛 *인서터 운반량을
 *   다루기 시작할 때* 는 지금 상황에 맞지 않는다고 했다). 꺼 둔 동안은 걸지 않는다.
 * 받은 값만 읽는 둘은 줄 수에서, 나머지는 줄 수마다의 식 안에서 일한다(흐름-판단.md §7) — 식 정의가 있는 것은 [FORMULA_RULES](./formula.ts).
 */
import type { RuleId, RuleRow } from "./types";

const ROWS: readonly Omit<RuleRow, "enabled" | "applyOrder">[] = [
  { id: "linesCap", rule: "The Belt Line 수 × The Belt Line Cap 이 The parent 가 받는 The Amount 의 합 이상이다", reads: "Parameter Table 만", interim: false },
  { id: "childSum", rule: "The child 가 낼 수 있는 The Amount 의 합이 The parent 가 받는 The Amount 의 합 이상이다", reads: "Parameter Table 만", interim: false },
  { id: "contiguous", rule: "이어진 번호 — 한 Visit Sequence 가 들르는 머신은 번호가 이어진다", reads: "Visit Sequence 하나", interim: true },
  { id: "sameOrder", rule: "두 끝에서 같은 차례 — The Belt Line k 는 두 끝에서 다 위에서 k 째다", reads: "The Belt Line 사이", interim: true },
  { id: "adjacent", rule: "한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다", reads: "The Belt Line 사이", interim: true },
  { id: "lastChild", rule: "The Small Share Rule 1: The child 하나가 The Belt Line 여럿에 실으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The child 를 마지막으로 들른다", reads: "The Belt Line 사이", interim: false },
  { id: "lastParent", rule: "The Small Share Rule 2: The parent 하나가 The Belt Line 여럿에서 집으면, 그 The Belt Line 들 가운데 많아야 하나를 빼고는 모두 그 The parent 를 마지막으로 들른다", reads: "The Belt Line 사이", interim: false },
  { id: "parentAll", rule: "The parent 는 모두 다 받는다", reads: "The Amount", interim: false },
  { id: "childCap", rule: "The child 한 대는 낼 수 있는 The Amount 까지", reads: "The Amount", interim: false },
  { id: "lineCap", rule: "The Belt Line 하나는 The Belt Line Cap 까지", reads: "The Amount", interim: false },
  { id: "shares", rule: "The Small Share Rule 3: 머신 하나와 주고받는 The Belt Line 가운데 그 머신을 마지막으로 들르지 않는 것이 하나 있으면, 그 머신이 그 The Belt Line 과 주고받는 The Amount 는 다른 The Belt Line 하나하나와 주고받는 The Amount 보다 작지 않다", reads: "The Amount", interim: false },
];

/** 꺼 둔 The Rule — 켜나는 열린 물음이다 */
const OFF: readonly RuleId[] = ["shares"];

/** 받은 값만 읽어 줄 수에서 판정하는 The Rule — ② 줄 수 */
export const LINE_COUNT_RULES: readonly RuleId[] = ["linesCap", "childSum"];

/** Parameter Table : The Rule Table — `Apply Order` 차례로 */
export function ruleTable(): RuleRow[] {
  return ROWS.map((r, i) => ({ ...r, enabled: !OFF.includes(r.id), applyOrder: i + 1 }));
}
