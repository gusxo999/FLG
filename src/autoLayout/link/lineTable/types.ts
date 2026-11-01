/**
 * 줄 표의 타입 — 흐름 2(정의 3판의 *SQL 쿼리처럼*)의 첫 조각.
 *
 * 품목 하나를 자식 모듈 한 무리에서 부모 모듈 한 무리로 나르는 줄들을 다룬다. 결과는 표 셋(관계)이다 —
 * split belt 후보 하나가 줄 여럿을, 줄 하나가 머신 여럿을 가지므로 한 표에 넣지 않고 나눈다(SQL 의 일대다):
 *
 *   후보 표     [CandidateRow]  — split belt 후보 하나에 한 행. WHERE 의 판정(남음 · 빠짐과 까닭)이 여기 붙는다
 *   줄 표       [LineRow]       — (후보, 줄 번호) 에 한 행. 두 끝의 흐름 · 작은 몫
 *   줄의 머신 표 [MachineRow]    — (후보, 줄 번호, 끝, 머신) 에 한 행. 벨트가 지나는 차례 · 걸침 · 작은 몫
 *
 * 줄의 양은 이어진 값이라 행에 수를 박지 않는다 — 양의 범위는 [amountsOf](./query.ts) 가 부등식으로 잰다(정의 3판 §3.2).
 * 지금 돌아가는 배치 코드(`module/arith/cut.ts` 등)와는 따로다 — 그 코드를 읽지도 부르지도 않는다.
 */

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
  /** 줄 하나가 나를 수 있는 양 — 고른 벨트 가운데 가장 빠른 것의 레인 하나(C2) */
  lineCap: number;
}

/**
 * 끊는 자리가 한쪽 기둥에서 어디에 떨어지나.
 * `boundary` — 머신 `i − 1` 과 `i` 사이(0 부터 센다). `inside` — 머신 `i` 안 · 작은 몫이 위 줄(`up`)인가 아래 줄(`down`)인가.
 * 정확히 반이면 두 읽기가 다 따로 후보가 된다(U9).
 */
export type CutSide =
  | { kind: "boundary"; i: number }
  | { kind: "inside"; i: number; small: "up" | "down" };

/** 끊는 자리 하나 — 부모 쪽과 자식 쪽에서 어디에 떨어지나 */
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
  /** 사람이 읽는 까닭 */
  text: string;
}

export interface CandidateRow {
  id: number;
  lineCount: number;
  cuts: Cut[];
  /** 걸친 머신 수 — 두 끝 합쳐(O5 가 읽는 값) */
  straddles: number;
  /** WHERE 의 판정. 빠진 행도 버리지 않고 까닭과 함께 남긴다 */
  removed: Removal[];
}

export interface LineRow {
  candidate: number;
  /** 1 부터 — 위에서부터 */
  line: number;
  childFlow: EndFlow;
  parentFlow: EndFlow;
}

export interface MachineRow {
  candidate: number;
  line: number;
  end: "child" | "parent";
  /** 1 부터 — 기둥의 위에서부터 */
  machine: number;
  /** 벨트가 지나는 차례(1 부터). 흐름이 자유면 위에서부터 센다 */
  order: number;
  /** 이 머신이 두 줄 이상에 걸쳤나 */
  spans: boolean;
  /** 이 줄이 이 머신의 작은 몫인가 */
  small: boolean;
}

/**
 * 쿼리 결과. 남는 행은 다 담는다. 빠진 행은 **까닭이 하나뿐인 것만** 담는다 —
 * 까닭이 둘 이상인 행까지 다 늘어놓으면 판에 따라 수십만 행이 되어(격자 실측) 늘어놓는 도중에 쳐낸다.
 * SQL 엔진이 WHERE 를 늘어놓기 안으로 밀어 넣는 것과 같다 — 남는 행은 그대로이고, *왜 없나* 의 보기만 줄어든다.
 */
export interface LineTableResult {
  spec: LinkSpec;
  lineCount: number;
  /** 남는 행 수 */
  keptCount: number;
  /** 까닭이 하나뿐인 빠진 행 수 */
  nearMissCount: number;
  /** 행 수 한도에서 멈췄나 — 멈췄으면 그 뒤의 행은 담지 않았다(조용히 자르지 않고 알린다) */
  keptTruncated: boolean;
  nearMissTruncated: boolean;
  candidates: CandidateRow[];
  lines: LineRow[];
  machines: MachineRow[];
}

/** 양의 범위 — 닫힌 범위 [lo, hi] */
export type Range = readonly [number, number];

/** split belt 후보 하나의 양 — 줄마다 · 줄의 머신마다 범위 */
export interface CandidateAmounts {
  /** 줄 번호(1 부터) → 줄의 양 */
  lines: Range[];
  /** `${line}:${end}:${machine}` → 그 머신이 그 줄과 주고받는 양 */
  machines: Map<string, Range>;
}
