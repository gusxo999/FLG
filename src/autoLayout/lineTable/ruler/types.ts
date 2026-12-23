/**
 * 잣대 — 옛 셈(The State 로 세는 보는 Unit 넓히기)의 The Table 들의 행. **시험 전용이다**(2026-12-07 — 앱은 경우의 수 식 초안 1 의 뼈대로 바꿨다 · `../make/`).
 * 화면과 worker 는 이 폴더를 부르지 않는다. 식(`../make/formula.ts`)의 값을 대조하는 시험과, 배열 시험이 넣을 후보를 짓는 데만 쓴다.
 * 식이 앱의 셈을 대체하므로(2026-12-01) 대체가 끝나면 이 폴더는 지운다.
 *
 *   Parameter Table : The Rule Table          [RuleRow]          — 어느 The Rule 을 켰고 몇째로 거나 · 어떻게 세나
 *   Parameter Table : The Count Setting Table  [CountSettingRow]  — 셈의 한도(The State 의 가짓수)
 *   Result Table    : The Remaining Count Table       [RemainingCountRow]
 *   Result Table    : The Remaining State Count Table [RemainingStateCountRow]
 *
 * 경우를 하나씩 만들지 않는다 — 머신 Unit 을 하나씩 보며 어긴 것을 지우고, The State 마다 든 경우의 수만 든다(보는 Unit 넓히기 — [machine.ts](./machine.ts)).
 * Field 이름은 영어다(2026-11-20) — 코드의 field 는 그 이름을 camelCase 로 쓴다(`Confirmed Count` → `confirmedCount`).
 */
import type { AmountRangeRow, CandidateAmounts, CandidateRow, CumulativeRow } from "../types";
import type { ChosenRow, ItemLinkInput, Reads, RuleId as AppRuleId, VisitSequenceRow } from "../make/types";

export type { ChosenRow, ItemLinkInput, Reads, VisitSequenceRow };

/**
 * 잣대의 The Rule — 앱의 The Rule 과 같되, 앱이 뜻마다 셋으로 나눈 *한 끝에서 겹치지 않는다* · *두 끝 사이에서 교차하지 않는다* · *번호만 다른 것은 하나로*(2026-12-10)를
 * 옛 한 줄 `sameOrder`(*두 끝에서 같은 차례*)로 센다. 잣대의 셈과 `Confirmed Count` 는 바꾸지 않는다 — 앱의 세 걸음을 다 건 수가 이 한 줄의 수다.
 */
export type RuleId = Exclude<AppRuleId, "noOverlap" | "noCross" | "lineNumber"> | "sameOrder";

/** 이 The Rule 까지 남은 경우를 어떻게 세나 — 받은 값 · Visit Sequence 하나만 읽으면 식으로, 나머지는 The State 로(2026-11-27 — 옛 값 *하나씩 확인* 은 걷었다) */
export type CountingMethod = "식으로 셈" | "The State 로 셈";

/** Parameter Table : The Rule Table 의 행 하나(잣대의 꼴 — 켜고 끌 수 있다) */
export interface RuleRow {
  id: RuleId;
  /** `Rule` — The Rule 의 이름(내용을 풀어 쓴 문장) */
  rule: string;
  reads: Reads;
  interim: boolean;
  enabled: boolean;
  applyOrder: number;
  countingMethod: CountingMethod;
}

/** Parameter Table : The Count Setting Table 의 행(늘 하나) */
export interface CountSettingRow {
  /** `State Count Limit` — Unit 하나를 본 뒤 The State 가 이보다 많으면 멈추고 까닭을 낸다(이름은 임시 — 용어 선정 대기) */
  stateCountLimit: number;
}

/** Result Table : The Remaining Count Table 의 행 하나 — 늘 다 센 수다 */
export interface RemainingCountRow {
  itemLink: string;
  beltLineCount: number;
  rule: RuleId;
  /** `Apply Order` 로 그 The Rule 까지 다 지킨다고 확인한 경우의 수 */
  confirmedCount: number;
}

/** Result Table : The Remaining State Count Table 의 행 하나 — `Counting Method` 가 The State 로 셈인 켠 The Rule 만 */
export interface RemainingStateCountRow {
  itemLink: string;
  beltLineCount: number;
  rule: RuleId;
  /** 그 The Rule 까지 켜고 머신 Unit 을 볼 때 The State 가 가장 많은 Unit 의 가짓수(2026-11-27 — 옛 셈은 마지막 자리의 가짓수) */
  stateCount: number;
}

/** 품목 줄 하나를 잣대로 셈한 것 — Result Table 들의 행과, 멈췄으면 까닭 */
export interface MakeResult {
  input: ItemLinkInput;
  rules: RuleRow[];
  setting: CountSettingRow;
  /** 그 품목 줄의 두 모듈 행 */
  visit: VisitSequenceRow[];
  remaining: RemainingCountRow[];
  states: RemainingStateCountRow[];
  /** 고른 하나 — 없으면 빈 목록 */
  chosen: ChosenRow[];
  /** 고른 하나의 The Belt Line 수 — 고른 것이 없으면 null */
  beltLineCount: number | null;
  amount: AmountRangeRow[];
  cumulative: CumulativeRow[];
  /** 고른 하나를 옛 꼴(The Belt Line 마다 머신 번호의 목록)로 — 배열 시험이 받는다. 없으면 null */
  candidate: CandidateRow | null;
  /** 고른 하나의 닫힌 범위. 없으면 null */
  amounts: CandidateAmounts | null;
  /** 고른 것이 없을 때 — 왜인가(사람이 읽는 글). 고른 것이 있으면 null */
  stopped: string | null;
}
