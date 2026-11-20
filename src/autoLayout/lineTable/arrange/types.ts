/**
 * 도달 가능 영역 배열의 타입 — split belt 후보 하나를 두 모듈의 면에 칸으로 짓는다(정의 3판 §7 · 계획 `tempPlanDocs/도달-가능-영역-배열/`).
 *
 *   받는 것 — split belt 후보 목록의 행 그대로(`CandidateRow` — 줄마다 child · parent 의 머신 번호를 벨트가 지나는 차례대로)와 머신 대수.
 *             양(The range of Amount Table · The Cumulative Table)은 지금 받지 않는다 — 지금 배열은 줄을 짓는 정보(`CandidateRow`)만으로 짓는다.
 *   내는 것 — 배열(두 세로줄의 행마다 주인 · 사이의 세로 열마다 주인)과 그 배열대로 놓은 머신 · 인서터 · 벨트 칸(`Built`), 또는 못지음과 까닭.
 *             팔이 닿는 칸(도달 가능 영역)을 줄 여럿이 나눠 쓰므로 행마다 주인을 정한 배열로 푼다 — [shapeOf](./shape.ts) 머리.
 *
 * 지금 범위(Step 1 — 품목 하나): 시험 키트의 3×3 머신 · 팔 길이 1 · 땅속 없음. 품목 하나에서는 어느 줄도 남의 머신 앞을 지나지 않아
 * 땅속 · 옆 입구 · 지하벨트 종류를 고를 일이 없다(계획서 Step 1 전제).
 */

export type Dir = "N" | "E" | "S" | "W";

/** 기둥 쪽 — 자식(싣는 쪽 · 왼쪽) · 부모(받는 쪽 · 오른쪽) */
export type Side = "child" | "parent";

/** 머신 하나 — 위 왼쪽 칸 */
export interface MachineBox { side: Side; machine: number; x: number; y: number }

/** 인서터 하나 — 집는 쪽은 늘 서쪽(`W`)이다: 자식 쪽은 머신에서 집어 벨트에 놓고, 부모 쪽은 벨트에서 집어 머신에 넣는다 */
export interface ArmCell { side: Side; machine: number; line: number; x: number; y: number }

/** 벨트 한 칸 — 줄 하나의 일부. `part` 는 자식 면 · 두 모듈 사이 · 부모 면 */
export interface BeltCell { line: number; part: Side | "gap"; x: number; y: number; dir: Dir }

/** 줄 하나가 지은 꼴 — 자식 면에서 나가는 행 · 부모 면으로 드는 행 · 사이에서 세로로 가는 열(나가는 행과 드는 행이 같으면 없다) */
export interface LineShape { line: number; exitRow: number; entryRow: number; column: number | null }

/**
 * 세로줄 배열의 한 칸 — 그 행의 주인 줄과, 그 줄이 그 행에서 하는 일. `팔` 은 그 줄의 팔이 서는 행(머신과 주고받는다), `지나감` 은 팔 없이 지나는 행.
 * `edge` — 자식 쪽에서 두 모듈 사이로 `나감`, 부모 쪽에서 사이로부터 `들어옴` · 마지막 팔 자리에서 `멈춤`
 */
export interface RowOwner { line: number; role: "팔" | "지나감"; edge?: "나감" | "들어옴" | "멈춤" }

/** 세로로 선 칸들의 x — 왼쪽부터 */
export interface Columns {
  childChest: number; childArmIn: number; childMachine: number; childArm: number; childBelt: number;
  parentBelt: number; parentArm: number; parentMachine: number; parentArmOut: number; parentChest: number;
}

export interface Built {
  machines: MachineBox[];
  arms: ArmCell[];
  belts: BeltCell[];
  lines: LineShape[];
  /** 배열 — 두 세로줄(도달 가능 영역)의 행마다 주인. 줄 0 부터 height − 1 까지. 벨트는 이 배열대로 놓였다 */
  faces: Record<Side, (RowOwner | null)[]>;
  /** 배열 — 두 기둥 사이의 세로 열마다 주인 줄(왼쪽부터 — 0 번이 자식 쪽 세로줄에서 두 칸 오른쪽) */
  gap: number[];
  columns: Columns;
  /** 칸이 놓인 넓이 — x 는 0 ~ width − 1, y 는 0 ~ height − 1 */
  width: number;
  height: number;
}

/**
 * 배열을 다 채우지 못했을 때 — 거기까지 채운 배열(팔 자리는 다 정해진 뒤다)과, 두 줄이 함께 적히려 한 칸.
 * 배열의 칸 하나에는 값이 하나라 그 칸에서 멈춘다 — 다른 split belt 후보를 지어 보지 않는다.
 */
export interface Stuck {
  machines: MachineBox[];
  arms: ArmCell[];
  faces: Record<Side, (RowOwner | null)[]>;
  columns: Columns;
  width: number;
  height: number;
  /** `has` 가 이미 적힌 주인, `wants` 가 적히려 한 주인 */
  conflict: { side: Side; row: number; has: RowOwner; wants: RowOwner };
}

/**
 * 못지음 — `stuck` 은 세로줄 배열의 한 칸에 두 줄이 적히려 해 멈췄을 때만 있다. 머신 한 대가 줄 넷 이상과 주고받으면 배열을 채우기 전에 멈추고,
 * 사이 배열의 차례가 없으면 까닭만 낸다(격자 378 판에서 일어난 적이 없다).
 */
export type ArrangeResult = { ok: true; built: Built } | { ok: false; reason: string; stuck?: Stuck };
