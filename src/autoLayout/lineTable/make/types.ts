/**
 * The Split Belt Candidate 만들기 — 품목 줄 하나의 The Table 들의 행(용어 사전 §4.2 · 2026-11-20 확정한 꼴).
 *
 *   Parameter Table : The Rule Table          [RuleRow]          — 어느 The Rule 을 켰고 몇째로 거나 · 어떻게 세나
 *   Parameter Table : The Count Setting Table  [CountSettingRow]  — 셈의 한도(The State 의 가짓수)
 *   Option Table    : The Visit Sequence Table [VisitSequenceRow] — 모듈 하나에서 될 수 있는 Visit Sequence 하나가 들르는 머신 하나
 *   Result Table    : The Remaining Count Table       [RemainingCountRow]
 *   Result Table    : The Remaining State Count Table [RemainingStateCountRow]
 *   Result Table    : The Chosen Split Belt Candidate Table [ChosenRow]
 *   Result Table    : The Removed Count Table [RemovedCountRow] · The Overlap Table(임시) [OverlapRow] — `removedOf`(removed.ts)가 따로 낸다
 *   Result Table    : The range of Amount Table · The Cumulative Table — 행 타입은 `../types` 의 `AmountRangeRow` · `CumulativeRow`
 *                     (`Item Link` 는 아직 없다 — 품목 줄 하나를 셈한 결과 [MakeResult] 가 든다)
 *
 * 경우를 하나씩 만들지 않는다 — 머신 Unit 을 하나씩 보며 어긴 것을 지우고, The State 마다 든 경우의 수만 든다(보는 Unit 넓히기 — [machine.ts](./machine.ts)).
 * The Small Share Rule 3 도 그 머신을 볼 때 판정한다(2026-11-27 — 옛 셈은 고를 때 하나씩 확인했다).
 * Field 이름은 영어다(2026-11-20) — 코드의 field 는 그 이름을 camelCase 로 쓴다(`Confirmed Count` → `confirmedCount`).
 */
import type { AmountRangeRow, CandidateAmounts, CandidateRow, CumulativeRow, LinkSpec } from "../types";

/** The Rule 의 코드 이름 — 화면 · 문서의 이름은 [RuleRow.rule] 의 문장이다 */
export type RuleId =
  | "linesCap" | "childSum" | "contiguous"
  | "lastChild" | "lastParent" | "sameOrder" | "adjacent"
  | "parentAll" | "childCap" | "lineCap" | "shares";

/** 판정하려고 읽는 값이 처음 다 갖춰지는 자리 */
export type Reads = "Parameter Table 만" | "Visit Sequence 하나" | "The Belt Line 사이" | "The Amount";

/** 이 The Rule 까지 남은 경우를 어떻게 세나 — 받은 값 · Visit Sequence 하나만 읽으면 식으로, 나머지는 The State 로(2026-11-27 — 옛 값 *하나씩 확인* 은 걷었다) */
export type CountingMethod = "식으로 셈" | "The State 로 셈";

/** Parameter Table : The Rule Table 의 행 하나 */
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

/** Option Table : The Visit Sequence Table 의 행 하나 */
export interface VisitSequenceRow {
  module: string;
  /** 그 모듈의 몇째 Visit Sequence 인가(1 부터 — Visit Sequence 하나만 읽는 The Rule 이 지운 번호는 비어 있다) */
  visitSequence: number;
  /** 벨트가 그 Visit Sequence 에서 몇째로 들르나(1 부터) */
  visitOrder: number;
  /** 들르는 머신이 The Machine Column 의 위에서 몇째인가(1 부터) */
  machineNumber: number;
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

/**
 * Result Table : The Removed Count Table 의 행 하나 — The Rule 하나를 더했을 때 Unit 하나에서 지워진 경우의 수(2026-11-30 · Field 이름은 임시).
 * `Counting Method` 가 The State 로 셈인 켠 The Rule 만. 한 The Rule 의 행을 Unit 마다 더하면 The Remaining Count Table 의 앞 행 − 이 행이다.
 */
export interface RemovedCountRow {
  itemLink: string;
  beltLineCount: number;
  rule: RuleId;
  /** `Unit`(임시) — 어느 머신 Unit 인가(`The child 1` 꼴) */
  unit: string;
  /** `Removed Count`(임시) — 앞 The Rule 들은 지키고 이 Unit 에서 처음 이 The Rule 을 어겨 지워진 경우의 수 */
  removedCount: number;
}

/** Result Table : The Overlap Table(임시)의 행 하나 — 켠 The Rule 하나(2026-11-30 · Field 이름은 임시). 겹친 수는 쿼리로 나와 Field 가 아니다 */
export interface OverlapRow {
  itemLink: string;
  beltLineCount: number;
  rule: RuleId;
  /** `Alone Removed Count`(임시) — 그 The Rule 하나만 켠 셈에서 지워지는 경우의 수 */
  aloneRemovedCount: number;
  /** `Joint Removed Count`(임시) — 앞 행 − 이 행 가운데 그 The Rule 혼자로는 안 지워지는 경우의 수 */
  jointRemovedCount: number;
}

/** 규칙이 지운 수를 셈한 것(`removedOf`) — 멈췄으면 까닭. The Overlap Table 은 셈하지 못한 The Rule 의 행이 없다 */
export interface RemovedResult {
  removed: RemovedCountRow[];
  overlap: OverlapRow[];
  /** 셈하지 못한 것이 있으면 왜인가(사람이 읽는 글). 다 셈했으면 null */
  stopped: string | null;
}

/** Result Table : The Chosen Split Belt Candidate Table 의 행 하나 — 고른 The Belt Line 하나의 한 끝 */
export interface ChosenRow {
  itemLink: string;
  beltLine: number;
  /** 그 품목 줄의 자식 모듈이면 child 끝, 부모 모듈이면 parent 끝 */
  module: string;
  visitSequence: number;
}

/** 품목 줄 하나 — Item Link View 의 행에서 셈이 읽는 것 */
export interface ItemLinkInput {
  /** `Item Link` — 자식 모듈로 가린다 */
  itemLink: string;
  childModule: string;
  parentModule: string;
  spec: LinkSpec;
}

/** 품목 줄 하나를 셈한 것 — Result Table 들의 행과, 멈췄으면 까닭 */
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
  /** 고른 하나를 옛 꼴(The Belt Line 마다 머신 번호의 목록)로 — The Arrangement 가 받는다. 없으면 null */
  candidate: CandidateRow | null;
  /** 고른 하나의 닫힌 범위 — 화면(축 · 줄 기록)이 쓴다. 없으면 null */
  amounts: CandidateAmounts | null;
  /** 고른 것이 없을 때 — 왜인가(사람이 읽는 글). 고른 것이 있으면 null */
  stopped: string | null;
}
