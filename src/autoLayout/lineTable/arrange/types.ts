/**
 * 도달 가능 영역 배열의 타입 — split belt 후보 하나를 두 모듈의 면에 칸으로 짓는다(정의 3판 §7 · 계획 `tempPlanDocs/도달-가능-영역-배열/`).
 *
 *   받는 것 — split belt 후보 목록의 행 그대로(`CandidateRow` — 줄마다 From · To 의 머신 번호를 벨트가 지나는 차례대로)와 머신 대수.
 *             양(추가정보표 1)은 받지 않는다 — 인서터에게 몇 개를 옮기라고 시킬 수 없어 짓는 데 쓰지 않는다.
 *   내는 것 — 지은 두 면과 그 사이(`Built` — 머신 · 인서터 · 벨트 칸), 또는 못지음과 까닭.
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
  columns: Columns;
  /** 칸이 놓인 넓이 — x 는 0 ~ width − 1, y 는 0 ~ height − 1 */
  width: number;
  height: number;
}

export type ArrangeResult = { ok: true; built: Built } | { ok: false; reason: string };
