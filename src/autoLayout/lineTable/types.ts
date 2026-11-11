/**
 * 줄 표의 타입 — 흐름 2(정의 3판의 *SQL 쿼리처럼*)의 첫 조각.
 *
 * 품목 하나를 자식 모듈 한 무리에서 부모 모듈 한 무리로 나르는 줄들을 다룬다.
 *
 *   후보 하나(할당 표)        — 머신마다 줄마다 주고받는 양이 다 정해진 것. 양이 이어진 값이라 끝없이 많다
 *   split belt 후보 [CandidateRow] — 줄 수 · 줄마다 맡는 머신(From · To) · 작은 몫이 같은 후보들. 그 안에서는 양만 움직여 부등식으로 담는다([leafOf](./query.ts))
 *   행 [LineRow]              — split belt 후보 하나의 줄 하나. 줄 기록(줄 · From · To · 작은 몫 · 양)의 칸
 *
 * **날 표** 는 레시피 · 머신 · 벨트가 다 정해진 데서 선다(사용자 2026-11-11) — 그 셋이 줄 표에 뜻하는 것(품목마다 따로 · 머신 칸 · 줄 상한)과
 * 앱의 목적(부모는 다 돈다)이 후보가 무엇인가를 정한다. 그 밖의 요구(줄마다 작은 몫 · 머신마다 줄 둘 · 줄 수가 적은 것 · 한 대의 양 ≤ 줄 상한 …)는
 * 다시 필수인지 따지기로 해 코드에 없다 — 문서에만 남는다(`tempPlanDocs/줄-표/줄-표.md` §2.3 · 사용자 2026-11-10 · 11-11).
 *
 * 화면은 split belt 후보를 보는 사람이 고른 겹(줄 수 · From-To · 걸친 머신 수)으로 묶은 나무로 보인다([buildTree](./tree.ts)).
 * 지금 돌아가는 배치 코드(`module/arith/cut.ts` 등)와는 따로다 — 그 코드를 읽지도 부르지도 않는다.
 */

/**
 * 날 표를 정하는 것 — 요구가 아니다(사용자 2026-11-11). 고를 때 걸리는 게임 사실 둘과 앱의 목적 하나:
 *   `C1` 부모는 모두 다 받는다 — 앱의 목적(부모를 100% 돌린다 · 늘 켜져 있다). 받는 합 = 대수 × 한 대가 받는 양(레시피와 머신이 함께 정한다)
 *   `U10` 자식 한 대는 낼 수 있는 양까지 — 게임 사실(머신은 제 속도보다 많이 못 만든다 · 남는 만큼은 쉬어도 된다). 머신을 고르면
 *   `C2` 줄 하나는 줄 상한까지 — 게임 사실(레인 하나는 그보다 못 나른다). 벨트를 고르면
 * 셋 다 머신 칸 · 받는 합 · 줄 상한으로 날 표의 부등식이 된다. 번호는 정의 3판의 것 — 화면에는 문장으로 나간다.
 */
export type FactId = "C1" | "U10" | "C2";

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
 * 줄 k 와 k + 1 이 한쪽 기둥에서 어디서 나뉘나 — 행의 머신 칸(줄마다 맡는 머신 · 작은 몫)에서도 읽히는 것을, 늘어놓기가 위에서부터 놓는
 * 열쇠로 미리 든다. 정의에는 따로 이름이 없다 — 줄 기록에서 읽는다(정의 3판 §0.2).
 * `boundary` — 머신 `i − 1` 과 `i` 사이(0 부터 센다). `inside` — 머신 `i` 안 · 작은 몫이 위 줄(`up`)인가 아래 줄(`down`)인가.
 * 정확히 반이면 두 읽기가 다 따로 후보가 된다(U9). 그 머신이 줄 셋 이상과 주고받으면(나뉘는 곳 둘 이상이 한 머신 안) 작은 몫이
 * 정의되지 않아 `none` 이다 — 작은 몫은 *두 줄과 주고받는 양 가운데 적은 쪽* 이다(3판 §0.2).
 */
export type CutSide =
  | { kind: "boundary"; i: number }
  | { kind: "inside"; i: number; small: "up" | "down" | "none" };

/** 줄 k 와 k + 1 이 나뉘는 곳 하나 — 부모 쪽과 자식 쪽에서 어디인가 */
export interface Cut {
  parent: CutSide;
  child: CutSide;
}

/** 줄 한 끝의 흐름 — 작은 몫을 가진 머신이 하류 끝이 되는 쪽(C3). 한 대뿐이면 흐름이 뜻이 없다 */
export type EndFlow = "아래로" | "위로" | "자유" | "—" | "충돌";

/** split belt 후보 하나 */
export interface CandidateRow {
  /** 줄 수 안에서 늘어놓은 차례(0 부터) — 이름 *줄 수 L - n* 의 n − 1. 날 표에서 한 번 매기고 묶음이 바꾸지 않는다 */
  id: number;
  lineCount: number;
  /** 줄이 나뉘는 곳마다(위에서부터) 부모 쪽 · 자식 쪽에서 어디인가 — 줄 k 와 k + 1 사이가 `cuts[k − 1]` */
  cuts: Cut[];
  /** 걸친 머신 수 — 두 줄 이상과 주고받는 머신, 두 끝 합쳐 */
  straddles: number;
}

/** 행의 머신 칸 하나 — 머신 하나가 이 줄과 주고받는 것 */
export interface MachineCell {
  /** 1 부터 — 기둥의 위에서부터 */
  machine: number;
  /** 이 머신이 주고받는 줄 번호 전부 — 둘이면 걸침, 셋 이상이면 작은 몫이 정의되지 않는다 */
  lines: number[];
  /** 이 줄이 이 머신의 작은 몫인가 */
  small: boolean;
}

/** 행 — split belt 후보 하나의 줄 하나. 사용자의 줄 기록과 같은 칸이다 */
export interface LineRow {
  candidate: number;
  /** 1 부터 — 위에서부터 */
  line: number;
  /** From(싣는 쪽) · To(받는 쪽)의 머신 — 벨트가 지나는 차례대로(마지막이 그쪽 끝). 흐름이 자유면 위에서부터 */
  child: MachineCell[];
  parent: MachineCell[];
  childFlow: EndFlow;
  parentFlow: EndFlow;
  /** 이 줄이 받는 작은 몫 — 두 끝 합쳐, 부모 쪽 먼저 */
  smalls: { end: "child" | "parent"; machine: number }[];
}

/** 줄 수 하나의 날 표 — split belt 후보를 다 담는다(담는 한도에서 멈추면 알린다) */
export interface LineTableResult {
  spec: LinkSpec;
  lineCount: number;
  /** split belt 후보 수 */
  keptCount: number;
  /** 담는 한도에서 멈췄나 — 멈췄으면 그 뒤의 것은 담지 않았다(조용히 자르지 않고 알린다) */
  keptTruncated: boolean;
  candidates: CandidateRow[];
  /** 행 — 후보마다 줄 1 부터 차례로 */
  lines: LineRow[];
}

/** 양의 범위 — 닫힌 범위 [lo, hi] */
export type Range = readonly [number, number];

/** split belt 후보 하나의 양 — 줄마다 · 줄의 머신마다 닫힌 범위(축 · 할당 표에) */
export interface CandidateAmounts {
  /** 줄 번호(1 부터) → 줄의 양 */
  lines: Range[];
  /** 줄 k 까지의 품목 누적 양(k = 1 ~ 줄 수 − 1 — `cumulative[k − 1]`). 마지막 줄의 끝은 부모 받는 합이라 없다 */
  cumulative: Range[];
  /** `${line}:${end}:${machine}` → 그 머신이 그 줄과 주고받는 양 */
  machines: Map<string, Range>;
}

/** 부등식 하나의 끝 — `lo (≤|<) 값 (≤|<) hi`. 끝을 넣나(`loIn` · `hiIn`) 빼나까지 바르다 */
export interface Bound { lo: number; hi: number; loIn: boolean; hiIn: boolean }

/** 칸마다의 범위만으로는 모자란 곳 — 누적 칸 둘이 함께 움직여, 둘의 차(그 사이 줄들의 양)가 따로 묶인다 */
export interface Tie {
  /** 줄 `from` 까지 · 줄 `to` 까지(1 부터 · from < to) — 차는 줄 from + 1 ~ to 의 양의 합 */
  from: number;
  to: number;
  /** 차의 위 끝이 칸마다의 범위가 허락하는 것보다 좁다 */
  max: { v: number; in: boolean } | null;
  /** 차의 아래 끝이 칸마다의 범위가 허락하는 것보다 좁다 */
  min: { v: number; in: boolean } | null;
  /** 칸마다는 맞지만 묶인 조건을 어기는 보기 — 줄 from 까지 a · 줄 to 까지 b */
  example: { a: number; b: number };
}

/** split belt 후보 하나의 잎 — 부등식으로 담은 끝없는 후보 */
export interface Leaf {
  /** 줄 k 까지의 누적 양(k = 1 ~ 줄 수 − 1) — Cumulative 칸 */
  cumulative: Bound[];
  /** 줄 k 의 양(k = 1 ~ 줄 수) — 양 칸 */
  lines: Bound[];
  ties: Tie[];
}

// ── 값 표 ────────────────────────────────────────────────────────────────────
// 날 표가 읽는 값(대수 · 한 대의 양 · 줄 상한)과 그 값을 만드는 값 · 줄 표가 그 값으로 셈한 값을 행 하나에 하나씩(사용자 2026-11-07 ·
// 2026-11-08). 행은 `gamedata/valueTable.ts` 가 위저드 입력에서 내고, 줄 표가 셈한 행과 *줄 표에서* 는 [lineTableRows](./values.ts) 가 더한다.

/** 값이 정해지는 위저드 단계 — 1 레시피 · 2 조립기계 · 4 벨트(줄 표가 읽는 값을 정하는 단계만) */
export type ValueStage = 1 | 2 | 4;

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
  /** 정해졌나 */
  decided: boolean;
  /** 수로 쓰는 값 — 줄 표가 읽는 수가 이것이다. 수가 아닌 값(머신 수 정하는 법 · 레시피 · 머신 칸)이면 null */
  num: number | null;
  /** 화면의 값(수 칸) — 아직이면 null. 이 행의 수는 `{ ref: id, key }`, 레시피처럼 수가 여럿이면 저마다의 ref(설명은 `parts`) */
  text: Piece[] | null;
  /** 식 — 읽는 값의 수를 넣어. 위저드 · 게임 데이터에서 바로 온 값이면 null */
  formula: Piece[] | null;
  /** 셈 안의 규칙 — 사람의 말로 */
  rule: string | null;
  source: ValueSource;
  /** 이 값을 셈하려고 읽는 행 */
  reads: string[];
  /** 이 값이 정해지는 위저드 단계 — 제 출처와 읽는 행 가운데 가장 늦은 것(아직이어도 정해질 단계) */
  stage: ValueStage;
  /** 아직일 때 — 무엇을 정하면 정해지나 */
  waiting: string | null;
  /** 게임 데이터에 수량이 없어 셈할 수 없다 — 줄 표는 이 줄을 셈하지 않는다 */
  unknown: boolean;
  /** 이 값을 바로 읽는 날 표의 정의 — 품목 줄 하나의 값 표에서만 채운다 */
  facts: FactId[];
  /** 줄 표에서 — 줄 표가 이 값을 어디에 쓰나. null 이면 줄 표가 바로 쓰지 않는다(화면이 이 값을 읽는 행을 적는다) */
  use: Piece[] | null;
  /** 수 칸의 수 가운데 이 행 자신이 아닌 것의 설명 — 레시피의 제작 시간 · 재료 수량 · 산출 */
  parts: NumberInfo[];
  /** 줄 표가 값 표의 수로 셈한 행이다([lineTableRows](./values.ts)) — 판정 안에서 쓰는 그 식이다 */
  derived: boolean;
}
