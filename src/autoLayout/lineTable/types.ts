/**
 * split belt 후보 목록 · 추가정보표 1 · 줄 표의 타입 — 흐름 2(정의 3판의 *SQL 쿼리처럼*)의 첫 조각.
 *
 * 품목 하나를 자식 모듈 한 무리에서 부모 모듈 한 무리로 나르는 줄들을 다룬다.
 *
 *   후보 하나(할당 표)              — 머신마다 줄마다 주고받는 양이 다 정해진 것. 양이 이어진 값이라 끝없이 많다
 *   split belt 후보                 — 줄을 짓는 데 필요한 정보(줄 수 · 줄마다 From · To 의 머신과 벨트가 그 머신들을 지나는 차례)가 같고,
 *                                     C3(작은 몫을 주고받는 머신은 그 줄의 하류 끝에 선다)이 허락하는 할당 표 전부
 *
 * **데이터는 표 둘이다**(사용자 2026-11-12). 두 표의 행은 split belt 후보 하나씩이고, 이름 「줄 수 L - n」으로 짝짓는다.
 *   split belt 후보 목록 [CandidateList · 행 CandidateRow] — (가) 줄을 짓는 데 꼭 필요한 정보만: 줄 수 · 줄마다 From · To(벨트가 지나는 차례).
 *                                     흐름 2 의 SQL 이 FROM 으로 부르는 표이고, 배열이 이 꼴 그대로 받는다
 *   추가정보표 1 [ExtraInfo1Row]     — (나) 지은 줄이 받는 머신을 다 돌리는지 따지는 데 꼭 필요한 정보: 줄의 양의 범위(Cumulative · 양의 부등식 · 묶임).
 *                                     split belt 후보 목록의 행에서 셈으로 나와 읽을 때 셈한다([extraInfo1Of](./query.ts)). 이름은 임시(사용자)
 * 작은 몫 · 걸친 머신 수처럼 두 표에서 셈으로 나오는 값은 요구 · 묶는 값이 읽을 때나 화면이 설명할 때 셈한다([smallsOf](./query.ts) · [straddlesOf](./query.ts)).
 * 어느 행이 split belt 후보 목록에 드나는 추가정보표 1 의 범위가 비지 않았나로 정해진다 — 둘은 한 번에 셈하고 내놓는 꼴만 둘이다.
 *
 * **지금 split belt 후보 목록에 드는 행은 *계획한 양으로는* 받는 머신을 다 돌릴 수 있는 짓는 법이다**(사용자 2026-11-13) — 게임에서 다 돈다는 뜻이 아니다.
 * 게임에서 양을 나누는 것은 인서터라, 계획한 범위 안에 나눈다는 보장이 없다(배치-2-문제 §1.1 의 제안 배치 = 줄 수 4 - 74 는 이 목록에 있는데 게임에서
 * 부모 1 83% · 자식 5 72%). 받는 머신을 다 돌리는 행만 담는 것은 마지막 단계의 목표다 — 차례는 `tempPlanDocs/줄-표/줄-표.md` §1.3.
 *
 * 양은 짓는 데 시키는 값이 아니다(인서터에게 몇 개를 옮기라고 시킬 수 없다) — 그래서 배열이 받는 표(split belt 후보 목록)에 없다.
 * 두 표는 레시피 · 머신 · 벨트가 다 정해진 데서 선다(사용자 2026-11-11). 요구는 그 위에 SQL 의 줄로 더한다. 보류한 요구(줄마다 작은 몫 · 머신마다 줄 둘 ·
 * 줄 수가 적은 것 · 한 대의 양 ≤ 줄 상한 …)는 다시 필수인지 따지기로 해 코드에 없다 — 문서에만 남는다(`tempPlanDocs/줄-표/줄-표.md` §2.3).
 *
 * 화면(**줄 표** — `src/UI/components/lineTable/`)은 두 표를 짝지어 split belt 후보마다 줄을 한 행씩 펼치고, 보는 사람이 고른 값(줄 수 · From-To · 걸친 머신 수)으로
 * 묶어 보인다([groupItems](./group.ts)). 화면은 데이터를 읽기만 한다.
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
 * 줄 k 와 k + 1 이 한쪽 기둥에서 어디서 나뉘나 — split belt 후보 목록의 칸이 아니다. 줄마다의 From · To 와 차례에서 되읽어([cutsOf](./query.ts))
 * 늘어놓기와 양의 부등식이 쓴다. 정의에는 따로 이름이 없다 — 줄 기록에서 읽는다(정의 3판 §0.2).
 * `boundary` — 머신 `i − 1` 과 `i` 사이(0 부터 센다). `inside` — 머신 `i` 안(두 줄에 걸친다). `small` 은 C3 이 그 머신의 작은 몫을 허락하는 줄이다 —
 * 그 머신을 하류 끝에 둔 줄만 작은 몫을 받을 수 있다(3판 C3 — 상류의 인서터가 먼저 집는다).
 *   `up`   — 위 줄만 그 머신을 하류 끝에 둔다(위 줄은 아래로 흐르거나 한 대 · 아래 줄은 아래로 흐른다) → 작은 몫은 위 줄
 *   `down` — 아래 줄만(위 줄은 위로 흐른다 · 아래 줄은 위로 흐르거나 한 대) → 작은 몫은 아래 줄
 *   `both` — 두 줄 다 그 머신을 하류 끝에 둔다 → 작은 몫이 어느 줄이어도 된다. 두 영역(위 줄이 작은 몫 · 아래 줄이 작은 몫)은 가운데에서 맞닿아
 *            합친 것이 부등식 하나다 — 작은 몫의 조건이 없는 것과 같다
 *   `none` — 그 머신이 줄 셋 이상과 주고받는다(나뉘는 곳 둘 이상이 한 머신 안) — 작은 몫이 정의되지 않는다(3판 §0.2 — 두 줄 가운데 적은 쪽 · 계획서 어긋난 곳 21)
 * 두 줄 다 그 머신을 상류 끝에 두는 차례(위 줄은 위로 · 아래 줄은 아래로)는 C3 이 허락하는 할당 표가 없어 split belt 후보가 아니다 — 옛 *충돌* 이 생기지 않는다.
 * 정확히 반은 두 줄 가운데 어느 쪽을 작은 몫으로 읽어도 된다(U9) — 그래서 `up` 의 영역도 `down` 의 영역도 반을 넣는다.
 */
export type CutSide =
  | { kind: "boundary"; i: number }
  | { kind: "inside"; i: number; small: "up" | "down" | "both" | "none" };

/** 줄 k 와 k + 1 이 나뉘는 곳 하나 — 부모 쪽과 자식 쪽에서 어디인가 */
export interface Cut {
  parent: CutSide;
  child: CutSide;
}

/** 줄 한 끝에서 벨트가 머신들을 지나는 쪽 — 아래로(위의 머신부터) · 위로(아래의 머신부터) · 머신이 한 대뿐이면 —. From · To 의 차례에서 셈으로 나온다([flowOf](./query.ts)) */
export type EndFlow = "아래로" | "위로" | "—";

/** split belt 후보 하나 — split belt 후보 목록의 행. 칸은 (가) 줄을 짓는 데 꼭 필요한 정보뿐이고, 배열이 이 꼴 그대로 받는다 */
export interface CandidateRow {
  /** 줄 수 안에서 늘어놓은 차례(0 부터) — 이름 *줄 수 L - n* 의 n − 1. 늘어놓을 때 한 번 매기고 묶음이 바꾸지 않는다. 추가정보표 1 의 행과 짝짓는 열쇠 */
  id: number;
  /** 줄 수 */
  lineCount: number;
  /** 줄마다 From · To — 줄 1 부터(위에서부터) */
  lines: LineRow[];
}

/** 줄 하나의 짓는 정보 — 줄 기록 `{ From, To }` */
export interface LineRow {
  /** 1 부터 — 위에서부터 */
  line: number;
  /** From(싣는 쪽 · 자식)의 머신 번호(1 부터 · 기둥의 위에서부터) — 벨트가 지나는 차례대로. 마지막이 그쪽의 하류 끝이다 */
  from: number[];
  /** To(받는 쪽 · 부모)의 머신 번호 — 벨트가 지나는 차례대로 */
  to: number[];
}

/** split belt 후보 목록 — 품목 하나 · 줄 수 하나의 split belt 후보를 다 담는다(담는 한도에서 멈추면 알린다) */
export interface CandidateList {
  spec: LinkSpec;
  lineCount: number;
  /** split belt 후보 수 */
  keptCount: number;
  /** 담는 한도에서 멈췄나 — 멈췄으면 그 뒤의 것은 담지 않았다(조용히 자르지 않고 알린다) */
  keptTruncated: boolean;
  candidates: CandidateRow[];
}

/** 걸친 머신이 두 줄 가운데 어느 줄에 작은 몫을 주고받나 — 셈한 칸([smallsOf](./query.ts)). 줄 셋 이상과 주고받는 머신은 들지 않는다 */
export interface SmallShare {
  end: "child" | "parent";
  machine: number;
  /** 위 줄(작은 번호) */
  upper: number;
  /** 위 줄이 작은 몫일 수 있나 · 아래 줄이 작은 몫일 수 있나 — 둘 다면 양에 따라 갈린다 */
  onUpper: boolean;
  onLower: boolean;
}

/** 양의 범위 — 닫힌 범위 [lo, hi] */
export type Range = readonly [number, number];

/** split belt 후보 하나의 양 — 줄마다 · 줄의 머신마다 닫힌 범위. 화면(축 · 줄 기록)이 쓰는 것이라 추가정보표 1 의 칸이 아니다 — 끝을 넣나 빼나 · 묶임은 추가정보표 1 이 말한다 */
export interface CandidateAmounts {
  /** 줄 번호(1 부터) → 줄의 양 */
  lines: Range[];
  /** 줄 k 까지의 품목 누적 양(k = 1 ~ 줄 수 — `cumulative[k − 1]`). 마지막 줄은 늘 그 품목의 받는 합이다(값은 판마다 다르다) */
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

/**
 * 추가정보표 1 의 행 — split belt 후보 하나가 허락하는 줄의 양 전체를 칸마다의 부등식과 묶임으로 담는다(칸 (나)).
 * 끝없는 할당 표를 칸으로 적은 것이다. 범위가 비면 그 짓는 법은 계획한 양으로도 받는 머신을 다 못 돌려 split belt 후보가 아니다.
 * 범위가 있어도 게임이 그 안에 나눈다는 보장은 없다(위 머리).
 */
export interface ExtraInfo1Row {
  /** 짝인 split belt 후보 목록의 행 — `CandidateRow.id` */
  id: number;
  /** 줄 k 까지의 누적 양(k = 1 ~ 줄 수) — Cumulative 칸. 마지막 줄은 늘 받는 합 하나로 정해진다 */
  cumulative: Bound[];
  /** 줄 k 의 양(k = 1 ~ 줄 수) — 양 칸 */
  lines: Bound[];
  ties: Tie[];
}

// ── 값 표 ────────────────────────────────────────────────────────────────────
// 줄 표가 읽는 값(대수 · 한 대의 양 · 줄 상한)과 그 값을 만드는 값 · 줄 표가 그 값으로 셈한 값을 행 하나에 하나씩(사용자 2026-11-07 ·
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
  /** 줄 표에서 — 줄 표가 이 값을 어디에 쓰나. null 이면 줄 표가 바로 쓰지 않는다(화면이 이 값을 읽는 행을 적는다) */
  use: Piece[] | null;
  /** 수 칸의 수 가운데 이 행 자신이 아닌 것의 설명 — 레시피의 제작 시간 · 재료 수량 · 산출 */
  parts: NumberInfo[];
  /** 줄 표가 값 표의 수로 셈한 행이다([lineTableRows](./values.ts)) — 판정 안에서 쓰는 그 식이다 */
  derived: boolean;
}
