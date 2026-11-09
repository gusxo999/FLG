/**
 * 줄 표 칸의 글 — 줄 표([LineTablePanel](./LineTablePanel.tsx))와 값 표([ValueTable](./ValueTable.tsx))가 함께 쓴다.
 * 화면의 글에는 정의 문서의 번호(C4 등)를 쓰지 않는다 — 처음 보는 사람이 읽는 문장으로 쓴다(사용자 2026-11-01).
 */
import type { RequirementId } from "../../../autoLayout/link/lineTable/sql";
import type { StepStop, StepView } from "../../../autoLayout/link/lineTable/steps";
import type { ClauseId, Removal } from "../../../autoLayout/link/lineTable/types";

/** 위저드 단계의 번호 — 저장소의 이름에서 */
export const STAGE_NO: Record<string, number> = { recipe: 1, machine: 2, inserter: 3, belt: 4, pipe: 5, review: 6 };
export const STAGE_NAME: Record<number, string> = { 1: "1. 레시피", 2: "2. 조립기계", 3: "3. 투입기", 4: "4. 벨트", 5: "5. 지하파이프", 6: "6. 검토 및 실행" };

/** 요구(지킬 것)의 짧은 이름 — 막은 요구 · 빠진 까닭별 수 · 값 표의 *켜진 요구* 에 쓴다 */
export function clauseLabel(id: ClauseId | Removal["rule"]): string {
  switch (id) {
    case "C1": return "부모는 모두 다 받는다";
    case "U10": return "자식 한 대는 낼 수 있는 양까지";
    case "C4": return "줄마다 작은 몫은 하나까지";
    case "R18": return "머신마다 줄은 둘까지";
    case "C2": return "줄 하나는 줄 상한까지";
  }
}

/** 요구의 짧은 이름 — 목표 *줄 수가 적은 것* 까지 */
export function reqLabel(id: RequirementId): string {
  return id === "O1" ? "줄 수가 적은 것" : clauseLabel(id);
}

/**
 * 요구마다의 색 — SQL 의 줄이 어느 요구에서 왔나를 글자 배경으로 가른다(사용자 2026-11-08). 요구사항들의 이름도 같은 색이다.
 * 수의 색(색상환을 황금각으로 돈 진한 칩 — `pieces.tsx`)과 겹쳐 읽히지 않게 옅은 띠로 칠하고, 요구마다 색상환의 자리를 정해 둔다(켜고 꺼도 색이 안 바뀐다).
 */
const REQ_HUE: Record<RequirementId, number> = { C1: 210, U10: 140, C4: 275, R18: 335, C2: 35, O1: 90 };
export const reqBg = (id: RequirementId) => `hsla(${REQ_HUE[id]}, 70%, 50%, 0.2)`;
export const reqEdge = (id: RequirementId) => `hsl(${REQ_HUE[id]}, 65%, 55%)`;
export const reqFg = (id: RequirementId) => `hsl(${REQ_HUE[id]}, 80%, 78%)`;

/** 요구가 멈춘 까닭 — 짧게(요구사항들) */
export function stopShort(stop: StepStop): string {
  switch (stop.kind) {
    case "children-short": return "멈춤 — 자식이 모자란다";
    case "machine-over-cap": return "멈춤 — 이 셈의 범위 밖";
    case "child-unknown": return "멈춤 — 자식 머신을 고르면 이어 간다";
    case "upper-bound": return `없다 — 줄 ${stop.max} 개까지`;
    case "blocked-before": return "앞 요구에서 멈췄다";
  }
}

/** 표 하나를 짧게 — 줄 수 · 남는 후보, 멈췄으면 그 까닭 */
export function viewShort(v: StepView): string {
  if (!v.decided) return "아직";
  if (v.stop) return stopShort(v.stop);
  return `줄 ${v.lineCount} · 남는 후보 ${v.table ? `${v.table.keptCount}${v.table.keptTruncated ? "+" : ""}` : "?"}`;
}
