/**
 * 줄 표의 타입 — 흐름 2(정의 3판의 *SQL 쿼리처럼*)의 첫 조각.
 *
 * 품목 하나를 자식 모듈 한 무리에서 부모 모듈 한 무리로 나르는 줄들을 다룬다. 결과는 **표 하나**다(사용자 2026-11-03 — 옛 표 셋을 날 표로 합쳤다):
 *
 *   행 [LineRow]            — (split belt 후보, 줄 번호) 에 한 행. From(싣는 쪽) · To(받는 쪽)의 머신(벨트가 지나는 차례대로) · 흐름 · 작은 몫의 수
 *   행 묶음 [CandidateRow]  — split belt 후보 하나. 절이 남기고 빼는 단위다 — 줄이 나뉘는 곳마다 그 자리 · 걸친 머신 수 · 빠진 까닭
 *
 * 옛 표 셋(후보 · 줄 · 줄의 머신 — 2026-11-01)은 *칸 하나에 값 하나* 를 지키려 일대다를 표로 나눈 것이었다. 그런데 빼는 절이 읽는 값
 * (줄마다 작은 몫 · 머신마다 주고받는 줄)은 표 2 · 3 에 있고 빼는 행은 표 1 에 있어, 한 판정을 따라가려면 세 표를 오가야 했다.
 * 지금은 줄 하나가 행이고 머신은 그 행의 칸에 목록으로 든다. 줄 기록(줄 · From · To · 작은 몫 · 양 — 2026-11-04 한 꼴)은
 * 행에서 [lineRecord](./record.ts) 가 적는다. 행은 벨트가 지나는 차례와 흐름도 든다 — 줄 기록에는 작은 몫에서 따라 나와 적지 않지만 배열이 받을 값이다.
 * 줄이 나뉘는 곳은 행 묶음의 `cuts` 에 든다 — 행의 머신 칸에서도 읽히는 것을 늘어놓기의 열쇠로 든다. 절은 행 묶음(split belt 후보)을 통째로 남기거나 뺀다.
 *
 * *줄 표* 는 이 표를 보이는 창 전체의 이름이다(사용자 2026-11-01).
 * 줄의 양은 이어진 값이라 행에 수를 박지 않는다 — 양의 범위는 [amountsOf](./query.ts) 가 부등식으로 잰다(정의 3판 §3.2).
 * 지금 돌아가는 배치 코드(`module/arith/cut.ts` 등)와는 따로다 — 그 코드를 읽지도 부르지도 않는다.
 */

/**
 * 줄 표가 거는 절 — 날 표(FROM)에 값이 정해지는 차례로 하나씩 건다([lineTableSteps](./steps.ts)). 화면에는 번호 대신 문장이 나간다.
 *
 * `C1` 부모는 모두 다 받는다 · `U10` 자식 한 대는 낼 수 있는 양까지(아무 자식이나 덜 낸다) — 양만 읽는다. 행의 부등식 영역을 좁힌다.
 *   이 둘이 머신 칸(부모 i 가 맡는 [i·d, (i+1)·d] · 자식 c 가 맡는 [y(c−1), y(c)])을 정하므로 줄 둘부터는 늘 걸려 있다.
 * `C4` 줄마다 작은 몫 하나 · `R18` 머신마다 줄 둘 — 줄마다 맡는 머신을 읽는다. split belt 후보를 뺀다.
 * `C2` 줄 하나는 줄 상한까지 — 양만 읽는다. 줄 상한은 위저드에서 벨트를 고르면 정해진다.
 */
export type ClauseId = "C1" | "U10" | "C4" | "R18" | "C2";

/** 품목 하나의 줄을 셈하는 데 드는 입력. 양은 모두 /s. */
export interface LinkSpec {
  /** 부모(받는) 머신 대수 N */
  parentCount: number;
  /** 부모 한 대가 쓰는 양 d — 부모는 모두 100% 돈다(C1) */
  parentRate: number;
  /** 자식(싣는) 머신 대수 M */
  childCount: number;
  /** 자식 한 대가 낼 수 있는 양 p — 아무 자식이나 덜 돌아도 된다(U10) */
  childRate: number;
  /** 줄 하나가 나를 수 있는 양 — 고른 벨트 가운데 가장 빠른 것의 레인 하나(C2). `C2` 를 걸지 않으면 읽지 않는다 */
  lineCap: number;
}

/**
 * 줄 k 와 k + 1 이 한쪽 기둥에서 어디서 나뉘나 — 행의 머신 칸(줄마다 맡는 머신 · 작은 몫)에서도 읽히는 것을, 늘어놓기가 위에서부터 놓으며
 * 절을 판정하는 열쇠로 미리 든다. 정의에는 따로 이름이 없다 — 줄 기록에서 읽는다(정의 3판 §0.2 · 옛 이름 *끊는 자리* 는 2026-11-04 에 거뒀다).
 * `boundary` — 머신 `i − 1` 과 `i` 사이(0 부터 센다). `inside` — 머신 `i` 안 · 작은 몫이 위 줄(`up`)인가 아래 줄(`down`)인가.
 * 정확히 반이면 두 읽기가 다 따로 후보가 된다(U9).
 */
export type CutSide =
  | { kind: "boundary"; i: number }
  | { kind: "inside"; i: number; small: "up" | "down" };

/** 줄 k 와 k + 1 이 나뉘는 곳 하나 — 부모 쪽과 자식 쪽에서 어디인가 */
export interface Cut {
  parent: CutSide;
  child: CutSide;
}

/** 줄 한 끝의 흐름 — 작은 몫을 가진 머신이 하류 끝이 되는 쪽(C3). 한 대뿐이면 흐름이 뜻이 없다 */
export type EndFlow = "아래로" | "위로" | "자유" | "—" | "충돌";

/** WHERE 가 뺀 까닭 하나 — 어느 요구가 무엇을 읽고 뺐나 */
export interface Removal {
  rule: "C4" | "R18";
  /** 걸린 줄(1 부터) — C4 */
  line?: number;
  /** 사람이 읽는 까닭 — 화면에 그대로 나간다(정의 문서의 번호를 쓰지 않는다) */
  text: string;
}

/** 행 묶음 — split belt 후보 하나. 절은 이것을 통째로 남기거나 뺀다 */
export interface CandidateRow {
  id: number;
  lineCount: number;
  /** 줄이 나뉘는 곳마다(위에서부터) 부모 쪽 · 자식 쪽에서 어디인가 — 줄 k 와 k + 1 사이가 `cuts[k − 1]` */
  cuts: Cut[];
  /** 걸친 머신 수 — 두 끝 합쳐(O5 가 읽는 값) */
  straddles: number;
  /** 빼는 절의 판정. 빠진 행도 버리지 않고 까닭과 함께 남긴다 */
  removed: Removal[];
}

/** 행의 머신 칸 하나 — 머신 하나가 이 줄과 주고받는 것 */
export interface MachineCell {
  /** 1 부터 — 기둥의 위에서부터 */
  machine: number;
  /** 이 머신이 주고받는 줄 번호 전부 — 둘이면 걸침, 셋이면 *머신마다 줄 둘* 에 걸린다(그 절이 읽는 값) */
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
  /** 이 줄이 받는 작은 몫 — 두 끝 합쳐, 부모 쪽 먼저. 그 수가 *줄마다 작은 몫 하나* 가 읽는 값이다 */
  smalls: { end: "child" | "parent"; machine: number }[];
}

/**
 * 쿼리 결과 — 줄 수 하나에서 건 절까지의 표. 남는 split belt 후보는 다 담는다. 빠진 것은 **까닭이 하나뿐인 것만** 담는다 —
 * 까닭이 둘 이상인 것까지 다 늘어놓으면 판에 따라 수십만이 되어(격자 실측) 늘어놓는 도중에 쳐낸다.
 * SQL 엔진이 WHERE 를 늘어놓기 안으로 밀어 넣는 것과 같다 — 남는 것은 그대로이고, *왜 없나* 의 보기만 줄어든다.
 */
export interface LineTableResult {
  spec: LinkSpec;
  lineCount: number;
  /** 남는 split belt 후보 수 */
  keptCount: number;
  /** 까닭이 하나뿐인 빠진 split belt 후보 수 */
  nearMissCount: number;
  /** 담는 한도에서 멈췄나 — 멈췄으면 그 뒤의 것은 담지 않았다(조용히 자르지 않고 알린다) */
  keptTruncated: boolean;
  nearMissTruncated: boolean;
  /** 건 절 */
  clauses: ClauseId[];
  candidates: CandidateRow[];
  /** 행 — 후보마다 줄 1 부터 차례로 */
  lines: LineRow[];
}

/** 양의 범위 — 닫힌 범위 [lo, hi] */
export type Range = readonly [number, number];

/** split belt 후보 하나의 양 — 줄마다 · 줄의 머신마다 범위 */
export interface CandidateAmounts {
  /** 줄 번호(1 부터) → 줄의 양 */
  lines: Range[];
  /** 줄 k 까지의 품목 누적 양(k = 1 ~ 줄 수 − 1 — `cumulative[k − 1]`). 마지막 줄의 끝은 부모 받는 합이라 없다 */
  cumulative: Range[];
  /** `${line}:${end}:${machine}` → 그 머신이 그 줄과 주고받는 양 */
  machines: Map<string, Range>;
}

// ── 값 표 ────────────────────────────────────────────────────────────────────
// 줄 표의 절이 읽는 값(대수 · 한 대의 양 · 줄 상한)과 그 값을 만드는 값 · 줄 표가 그 값으로 셈한 값을 행 하나에 하나씩(사용자 2026-11-07 ·
// 2026-11-08). 행은 `run/gamedata/lineValues.ts` 가 위저드 입력에서 내고, 줄 표가 셈한 행과 *줄 표에서* 는 [lineTableRows](./values.ts) 가 더한다.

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
  /** 이 값을 바로 읽는 절 — 품목 줄 하나의 값 표에서만 채운다 */
  clauses: ClauseId[];
  /** 줄 표에서 — 줄 표가 이 값을 어디에 쓰나. null 이면 줄 표가 바로 쓰지 않는다(화면이 이 값을 읽는 행을 적는다) */
  use: Piece[] | null;
  /** 수 칸의 수 가운데 이 행 자신이 아닌 것의 설명 — 레시피의 제작 시간 · 재료 수량 · 산출 */
  parts: NumberInfo[];
  /** 줄 표가 값 표의 수로 셈한 행이다([lineTableRows](./values.ts)) — 판정 안에서 쓰는 그 식이다 */
  derived: boolean;
}
