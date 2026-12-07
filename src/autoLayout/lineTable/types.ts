/**
 * 줄 표의 타입 — 품목 하나를 자식 모듈 한 무리에서 부모 모듈 한 무리로 나르는 The Belt Line 들. 말은 `docs/auto-layout/lineTable/lineTable-용어사전.md`.
 *
 * The Table 들의 정의는 용어 사전 §4.2(2026-11-20 확정). The Split Belt Candidate 만들기의 행 타입은 [make/types.ts](./make/types.ts) 이고,
 * 여기는 그 밖의 것이다 — 입력([LinkSpec]) · 고른 하나를 The Arrangement 가 받는 옛 꼴([CandidateRow] · [LineRow]) · 두 범위 표의 행([AmountRangeRow] · [CumulativeRow]) ·
 * 화면이 쓰는 닫힌 범위([CandidateAmounts]) · 묶임([Tie]) · Parameter Table : The Value Table 의 지금 꼴([ValueRow] — 정규화 전).
 *
 * **고른 하나는 *계획한 양으로는* 받는 머신을 다 돌릴 수 있는 짓는 법이다**(사용자 2026-11-13) — 게임에서 다 돈다는 뜻이 아니다.
 * 게임에서 양을 나누는 것은 인서터라, 계획한 범위 안에 나눈다는 보장이 없다. 받는 머신을 다 돌리는 것만 담는 것은 마지막 단계의 목표다 — `tempPlanDocs/줄-표/줄-표.md` §1.3.
 * 지금 돌아가는 배치 코드(`module/arith/cut.ts` 등)와는 따로다 — 그 코드를 읽지도 부르지도 않는다.
 */

/** 품목 하나의 줄을 셈하는 데 드는 입력. 양은 모두 /s. */
export interface LinkSpec {
  /** 부모(받는) 머신 대수 N */
  parentCount: number;
  /** 부모 한 대가 쓰는 양 d — 부모는 모두 100% 돈다(앱의 목적) */
  parentRate: number;
  /** 자식(싣는) 머신 대수 M */
  childCount: number;
  /** 자식 한 대가 낼 수 있는 양 p — 그보다 많이 못 만든다(게임 사실) · 남는 만큼은 어느 자식이든 쉬어도 된다 */
  childRate: number;
  /** 줄 하나가 나를 수 있는 양 — 고른 벨트 가운데 가장 빠른 것의 레인 하나(게임 사실) */
  lineCap: number;
}

/**
 * 고른 하나를 The Arrangement 가 받는 옛 꼴 — The Belt Line 마다 두 끝의 머신 번호를 벨트가 들르는 차례대로. Result Table : The Chosen Split Belt Candidate Table 을
 * Option Table : The Visit Sequence Table 과 이은 것이다(시험 전용 잣대 [countItemLink](./ruler/build.ts) 가 함께 낸다 — 앱의 뼈대는 아직 고르지 않는다).
 */
export interface CandidateRow {
  /** 번호(0 부터) — 표의 Field 가 아니다. 고른 하나는 0 */
  id: number;
  /** 줄 수 */
  lineCount: number;
  /** 줄마다 child · parent — 줄 1 부터(위에서부터) */
  lines: LineRow[];
}

/** 줄 하나의 짓는 정보 — 줄 기록 `{ child, parent }` */
export interface LineRow {
  /** 1 부터 — 위에서부터 */
  line: number;
  /** child(싣는 쪽 · 자식)의 머신 번호(1 부터 · 기둥의 위에서부터) — 벨트가 지나는 차례대로. 마지막이 그쪽의 하류 끝이다 */
  child: number[];
  /** parent(받는 쪽 · 부모)의 머신 번호 — 벨트가 지나는 차례대로 */
  parent: number[];
}

/** 양의 범위 — 닫힌 범위 [lo, hi] */
export type Range = readonly [number, number];

/** 고른 하나의 닫힌 범위 — The Belt Line 마다 · 머신마다. 화면(축 · 줄 기록)이 쓰는 것이라 표의 Field 가 아니다 — 끝을 넣나 빼나는 두 범위 표가 말한다([rangesOf](./make/amount.ts)) */
export interface CandidateAmounts {
  /** 줄 번호(1 부터) → 줄의 양 */
  lines: Range[];
  /** 줄 k 까지의 품목 누적 양(k = 1 ~ 줄 수 — `cumulative[k − 1]`). 마지막 줄은 늘 그 품목의 받는 합이다(값은 판마다 다르다) */
  cumulative: Range[];
  /** `${line}:${end}:${machine}` → 그 머신이 그 줄과 주고받는 양 */
  machines: Map<string, Range>;
}

/** 범위 하나 — `lo (≤|<) 값 (≤|<) hi`. 끝을 넣나(`loIn` · `hiIn`) 빼나까지 바르다. 표의 행에서는 Field 넷이다(`Lower Bound` · `Upper Bound` · `Lower Included` · `Upper Included`) */
export interface Bound { lo: number; hi: number; loIn: boolean; hiIn: boolean }

/**
 * The range of Amount Table 의 행 — 고른 The Split Belt Candidate 하나의 The Belt Line 하나. 그 The Belt Line 의 The Amount 가 될 수 있는 범위(배치 전 셈).
 * 행을 가르는 것은 `line` — `id` 는 두지 않는다(2026-11-17 · 고른 하나에만 셈한다). 범위가 있어도 게임이 그 안에 나눈다는 보장은 없다(위 머리).
 */
export interface AmountRangeRow extends Bound {
  /** The Belt Line 번호(1 부터) */
  line: number;
}

/**
 * The Cumulative Table 의 행 — The Split Belt Candidate 하나에서 이어진 The Belt Line 둘 이상(`first` 부터 `last` 까지 · first < last).
 * 그 The Belt Line 들의 The Amount 를 더한 값이 될 수 있는 범위. 행을 가르는 것은 `first` · `last`.
 * **행들 사이에 늘 성립하는 식** — 첫 The Belt Line 부터 마지막까지 더한 값은 늘 받는 합이고, 앞쪽(1 ~ k)과 뒤쪽(k + 1 ~ 마지막)을 더하면 늘 받는 합이다.
 * 그래서 한쪽에서 다른 쪽이 나오지만 행은 다 둔다(2026-11-17 — 쿼리로 나오는 Field 만 두지 않고, 행 사이의 식은 정의에 적는다).
 * `first` 가 1 인 행이 옛 Cumulative attribute(The Belt Line 1 부터 차례로 더한 The Amount)다 — The Belt Line 1 하나만이면 The range of Amount Table 의 행이
 * 그것이라 여기 두지 않는다. 마지막 The Belt Line 까지 더한 것은 늘 받는 합 하나다.
 * `first` 가 1 이 아닌 행은 옛 묶임이 담던 것이다 — 1 부터 더한 두 값의 범위만으로 셈한 차보다 좁을 수 있다([tiesOf](./query.ts)).
 * The Belt Line 을 둘 이상 고르는 길마다 행이 하나씩 있다(The Belt Line 이 L 개면 L × (L − 1) ÷ 2).
 */
export interface CumulativeRow extends Bound {
  /** 더하는 첫 The Belt Line(1 부터) */
  first: number;
  /** 더하는 마지막 The Belt Line(first < last) */
  last: number;
}

/**
 * 묶임 — 표의 attribute 가 아니라 두 표에서 셈으로 나와 화면이 쓴다([tiesOf](./query.ts)). The Belt Line 1 부터 더한 값 둘(줄 `from` 까지 · 줄 `to` 까지)이
 * 함께 움직여, 둘의 차(줄 from + 1 ~ to 의 양의 합)가 두 값의 범위만으로 셈한 것보다 좁다. 차의 범위 자체는 표의 행이다 — 줄 하나면
 * The range of Amount Table, 둘 이상이면 The Cumulative Table.
 */
export interface Tie {
  /** 줄 `from` 까지 · 줄 `to` 까지(1 부터 · from < to) — 차는 줄 from + 1 ~ to 의 양의 합 */
  from: number;
  to: number;
  /** 차의 위 끝이 두 값의 범위가 허락하는 것보다 좁다 */
  max: { v: number; in: boolean } | null;
  /** 차의 아래 끝이 두 값의 범위가 허락하는 것보다 좁다 */
  min: { v: number; in: boolean } | null;
  /** 값마다는 맞지만 묶인 조건을 어기는 보기 — 줄 from 까지 a · 줄 to 까지 b */
  example: { a: number; b: number };
}

// ── 값 표 ────────────────────────────────────────────────────────────────────
// 줄 표가 읽는 값(대수 · 한 대의 양 · 줄 상한)과 그 값을 만드는 값 · 줄 표가 그 값으로 셈한 값을 행 하나에 하나씩(사용자 2026-11-07 ·
// 2026-11-08). 행은 `gamedata/valueTable.ts` 가 위저드 입력에서 내고, 줄 표가 셈한 행과 *줄 표에서* 는 [lineTableRows](./values.ts) 가 더한다.

/** 값이 정해지는 위저드 단계 — 1 레시피 · 2 조립기계 · 3 투입기(2026-12-03 — 작은 몫 규칙 1 의 어긋남이 읽을 운반량) · 4 벨트(줄 표가 읽는 값을 정하는 단계만) */
export type ValueStage = 1 | 2 | 3 | 4;

/** 값이 어디서 왔나 */
export type ValueSource =
  /** 위저드에서 정했다 — 사람이 골랐거나, 후보가 하나라 정해졌다(`auto`) */
  | { kind: "wizard"; stage: ValueStage; auto: boolean }
  /** 게임 데이터(레시피) */
  | { kind: "data"; what: string }
  /** 다른 행을 읽어 식으로 셈했다 */
  | { kind: "calc" };

/**
 * 글의 조각 — 값 표 · 줄 표의 수 · 식 · 쓰는 곳을 이것으로 적는다(사용자 2026-11-08 — 수마다 제 색 · 마우스를 올리면 설명).
 * 수는 어느 값의 수인가(`ref`)를 든다 — 화면은 그 값의 색으로 칠하고 그 값의 설명([NumberInfo])을 띄운다. 같은 15 라도 부모 한 대가 받는 양 ·
 * 줄 상한 · 줄 1 까지의 누적 양은 ref 가 달라 색이 다르다. `key` 는 그 수가 정해지는 자리(굵게) · `strong` 은 굵은 글.
 */
export type Piece = string | { ref: string; text: string; key?: true } | { strong: string };

/** 수 하나의 설명 — 이름 · 어떻게 나왔나 · 어디에 쓰이나. `constant` 는 규칙 속 상수(레인 둘 · 반 · 머신마다 줄 둘 · 0) */
export interface NumberInfo { id: string; name: string; how: string; use: string; constant?: true }

/** 값 표의 행 하나 */
export interface ValueRow {
  id: string;
  /** 어느 모듈의 값인가 — 레시피 트리 안의 자리(`LineModule.key`). 모듈 밖의 값(머신 수 정하는 법 · 목표 처리량 · 벨트 · 줄 상한 · 줄 표가 셈한 것)이면 null */
  moduleKey: string | null;
  /** 사람이 읽는 이름 — 모듈 안의 값이면 모듈을 빼고(`대수` · `한 대가 받는 양 — 철판`) */
  name: string;
  /** 수로 쓰는 값 — 줄 표가 읽는 수가 이것이다. 수가 아닌 값(머신 수 정하는 법 · 레시피 · 머신 칸)이면 null */
  num: number | null;
  /** 화면의 값(수 attribute) — 아직이면 null. 이 행의 수는 `{ ref: id, key }`, 레시피처럼 수가 여럿이면 저마다의 ref(설명은 `parts`) */
  text: Piece[] | null;
  /** 식 — 읽는 값의 수를 넣어. 위저드 · 게임 데이터에서 바로 온 값이면 null */
  formula: Piece[] | null;
  /** 셈 안의 규칙 — 사람의 말로 */
  rule: string | null;
  source: ValueSource;
  /** 이 값을 셈하려고 읽는 행 */
  reads: string[];
  /**
   * 아직일 때 — 무엇을 정하면 정해지나. 정해졌으면 null — *정해졌나* 를 따로 두지 않는다(같은 사실이다 · 2026-11-17).
   * 정해지는 위저드 단계도 두지 않는다 — 출처와 읽는 행에서 셈으로 나온다([stagesOf](./values.ts))
   */
  waiting: string | null;
  /** 게임 데이터에 수량이 없어 셈할 수 없다 — 줄 표는 이 줄을 셈하지 않는다 */
  unknown: boolean;
  /** 줄 표에서 — 줄 표가 이 값을 어디에 쓰나. null 이면 줄 표가 바로 쓰지 않는다(화면이 이 값을 읽는 행을 적는다) */
  use: Piece[] | null;
  /** 수 attribute 의 수 가운데 이 행 자신이 아닌 것의 설명 — 레시피의 제작 시간 · 재료 수량 · 산출 */
  parts: NumberInfo[];
  /** 줄 표가 값 표의 수로 셈한 행이다([lineTableRows](./values.ts)) — 판정 안에서 쓰는 그 식이다 */
  derived: boolean;
}
