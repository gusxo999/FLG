/**
 * The Split Belt Candidate 만들기 — 품목 줄 하나의 The Table 들의 행과 결과(용어 사전 §4.2).
 *
 * **2026-12-07 부터 앱은 *경우의 수 식 초안 1* 의 다섯 걸음을 그대로 따른다**(계획 tempPlanDocs/경우의-수-식/ · 흐름-판단.md §7):
 *   ① 받은 값 → ② 줄 수(받은 값만 읽는 두 The Rule) → ③ 원점(처음 식) → ④ The Rule 을 `Apply Order` 대로 → ⑤ 끝
 * 식 정의가 아직 없는 The Rule 과 그것에 기대는 끝의 값은 미구현이다 — [Pending] 이 무엇이 왜 없는지 말한다. 옛 셈으로 메우지 않는다.
 * 옛 셈(The State 로 세는 보는 Unit 넓히기)은 앱에서 뺐다 — 식을 대조하는 시험 전용 잣대로 `../ruler/` 에 있다.
 *
 *   Parameter Table : The Rule Table          [RuleRow]          — 어느 The Rule 을 몇째로 거나
 *   Option Table    : The Visit Sequence Table [VisitSequenceRow] — 모듈 하나에서 될 수 있는 Visit Sequence 하나가 들르는 머신 하나
 *   Result Table    : The Chosen Split Belt Candidate Table [ChosenRow] — 배열에 넘기는 하나(미구현 — [ChosenOne])
 *   Result Table    : The range of Amount Table · The Cumulative Table — 행 타입은 `../types` 의 `AmountRangeRow` · `CumulativeRow`
 * Field 이름은 영어다(2026-11-20) — 코드의 field 는 그 이름을 camelCase 로 쓴다.
 */
import type { AmountRangeRow, CandidateAmounts, CandidateRow, CumulativeRow, LinkSpec } from "../types";
import type { CalcTables, FormulaStepData, MadeLine } from "./formula";

/** The Rule 의 코드 이름 — 화면 · 문서의 이름은 [RuleRow.rule] 의 문장이다 */
export type RuleId =
  | "linesCap" | "childSum" | "contiguous"
  | "noOverlap" | "noCross" | "lineNumber" | "lastChild" | "lastParent"
  | "parentAll" | "childCap" | "lineCap" | "shares";

/** 판정하려고 읽는 값이 처음 다 갖춰지는 자리 */
export type Reads = "Parameter Table 만" | "Visit Sequence 하나" | "The Belt Line 사이" | "The Amount";

/** Parameter Table : The Rule Table 의 행 하나 */
export interface RuleRow {
  id: RuleId;
  /** `Rule` — The Rule 의 이름(내용을 풀어 쓴 문장) */
  rule: string;
  reads: Reads;
  interim: boolean;
  /** 거나 — The Small Share Rule 3 만 꺼 둔다(켜나는 열린 물음 · [ruleTable](./rules.ts)) */
  enabled: boolean;
  applyOrder: number;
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

/** Result Table : The Chosen Split Belt Candidate Table 의 행 하나 — 고른 The Belt Line 하나의 한 끝 */
export interface ChosenRow {
  itemLink: string;
  beltLine: number;
  /** 그 품목 줄의 자식 모듈이면 child 끝, 부모 모듈이면 parent 끝 */
  module: string;
  visitSequence: number;
}

/** 품목 줄 하나 — Item Link View 의 행에서 셈이 읽는 것(① 받은 값은 `spec`) */
export interface ItemLinkInput {
  /** `Item Link` — 자식 모듈로 가린다 */
  itemLink: string;
  childModule: string;
  parentModule: string;
  spec: LinkSpec;
}

/** 미구현 — 무엇이 아직 없나와 왜(무엇을 기다리나). 화면이 그대로 보인다 */
export interface Pending {
  what: string;
  why: string;
}

/** ② 줄 수 — 받은 값만 읽는 두 The Rule 이 줄 수의 축에서 일한다(흐름-판단.md §4 · §7). 줄 수의 번호 ① · ② 는 그 문서의 넷 정의다 */
export interface LineCountStep {
  /** 줄 수 ① — The Belt Line 수 × The Belt Line Cap 이 The parent 가 받는 합에 못 미쳐 모든 경우를 지우는 줄 수 */
  dropped: number[];
  /** 줄 수 ② 의 바닥 — `Min Belt Line Count` */
  min: number;
  /** The child 가 낼 수 있는 합이 The parent 가 받는 합 이상인가 — 아니면 모든 줄 수의 경우를 지운다 */
  childEnough: boolean;
  /** 바닥부터 화면이 늘린 줄 수(`LinePick.top`)까지 식을 지은 줄 수와, 걸음(③ 원점 · ④ 식이 있는 The Rule)마다 남은 경우의 수(10 진 글 — bigint) */
  tried: { L: number; values: string[] }[];
  /** ③ · ④ · ⑤ 를 세는 줄 수 — 화면이 고른 것(`LinePick.at` · 처음엔 바닥). 자식이 모자라면 null */
  at: number | null;
}

/** 화면이 고른 줄 수(2026-12-18 사용자 — 원점의 띠에서 한 줄씩 늘리고, 늘린 줄 수가 골라진다) — `top` 은 바닥부터 식을 지을 가장 큰 줄 수, `at` 은 뒤 걸음을 셀 줄 수 */
export interface LinePick { at: number; top: number }

/** 배열에 넘기는 하나와 그 두 범위 표 — ⑤ 의 The Chosen Split Belt Candidate. 모든 The Rule 의 식이 있어야 서므로 지금은 만들지 않는다 */
export interface ChosenOne {
  beltLineCount: number;
  chosen: ChosenRow[];
  amount: AmountRangeRow[];
  cumulative: CumulativeRow[];
  /** 옛 꼴(The Belt Line 마다 머신 번호의 목록) — The Arrangement 가 받는다 */
  candidate: CandidateRow;
  /** 닫힌 범위 — 화면(축 · 줄 기록)이 쓴다 */
  amounts: CandidateAmounts;
}

/** 후보 모듈 표가 가리키는 자리 — 줄(0 부터) · 끝 */
export interface EndCell { line: number; end: "c" | "p" }
/** 경우 하나와, 한 The Rule 이 읽어 어긴 자리 · 그 경우의 번호(앞 걸음의 경우를 식이 세는 차례로 늘어놓은 차례 — 10 진 글) */
export interface EndExample { made: MadeLine[]; cells: EndCell[]; at: string }
/** 끝 상태의 걸음 하나(원점 · 식이 있는 The Rule) — make/endState.ts */
export interface EndStateStep {
  /** null 이면 원점 */
  rule: RuleId | null;
  /** 이 걸음까지 건 뒤 남은 경우의 수(10 진 글 — bigint) — 식의 값 */
  count: string;
  /** 남은 경우를 식이 세는 차례로 늘어놓은 첫째. 남은 것이 없으면 null */
  kept: MadeLine[] | null;
  /** 같은 차례의 한가운데(count ÷ 2 번째). 첫째는 모든 줄이 머신 1 만 들러 줄마다 다른 모습이 보이지 않는다. 남은 것이 없으면 null */
  mid: MadeLine[] | null;
  /** 이 걸음이 지운 것(Filtered Out) 하나 — 앞 걸음의 경우를 차례로 보아 처음 어긴 것, 한도를 넘으면 고르게 띄엄띄엄 보아 처음 어긴 것. 지운 것이 없거나 못 찾으면 null */
  out: EndExample | null;
  /** 지운 것을 찾으며 앞 걸음의 경우를 몇 개 만들어 봤나 — 지운 것이 없으면 0 */
  searched: number;
}
/** 줄 수 하나의 끝 상태 값 */
export interface EndStateLine {
  L: number;
  /** Apply Order 1 이 이 줄 수의 경우를 남기나(줄 수 × Cap ≥ The parent 가 받는 합) */
  linesCap: boolean;
  /** 원점과 식이 있는 The Rule 마다(Apply Order 차례). Apply Order 1 이 지우는 줄 수는 원점만 */
  steps: EndStateStep[];
}

/** 품목 줄 하나를 다섯 걸음으로 셈한 것 */
export interface MakeResult {
  input: ItemLinkInput;
  rules: RuleRow[];
  /** ② */
  lines: LineCountStep;
  /** ③ 원점과 ④ 식 정의가 있는 The Rule 마다 한 걸음 — `lines.at` 의 줄 수에서. 자식이 모자라면 빈 목록 */
  steps: FormulaStepData[];
  /** 계산 표 — `lines.at` 의 줄 수에서 `steps` 와 같은 걸음(가독성보다 계산 · formula.ts 의 [CalcTables]). 자식이 모자라면 null */
  tables: CalcTables | null;
  /** ④ 걸지만 식 정의가 아직 없는 The Rule — `Apply Order` 차례로 */
  pendingRules: RuleId[];
  /** 후보 모듈 표 — 줄 수 1 부터 `LinePick.top`(자식이 모자라면 `lines.min`)까지 */
  endState: EndStateLine[];
  /** ⑤ 식이 있는 The Rule 까지 남은 경우 가운데 번호 0 을 만든 것 — 뒤의 The Rule 은 아직 걸지 않았다. 남은 경우가 없거나 자식이 모자라면 null */
  made: MadeLine[] | null;
  /** ⑤ 배열에 넘기는 하나 — 미구현이라 지금은 늘 null([pending] 이 까닭을 말한다) */
  chosen: ChosenOne | null;
  /** ⑤ 미구현인 것 — 무엇이 · 왜 */
  pending: Pending[];
  /** 줄 표가 서지 않을 때 — 왜인가. 서면 null */
  stopped: string | null;
}
