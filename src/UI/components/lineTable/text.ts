/**
 * 줄 표 칸의 글 — 줄 표([LineTablePanel](./LineTablePanel.tsx))와 값 표([ValueTable](./ValueTable.tsx))가 함께 쓴다.
 * 화면의 글에는 정의 문서의 번호(C4 등)를 쓰지 않는다 — 처음 보는 사람이 읽는 문장으로 쓴다(사용자 2026-11-01).
 */
import type { StepStop, StepView } from "../../../autoLayout/link/lineTable/steps";
import type { ClauseId, Removal } from "../../../autoLayout/link/lineTable/types";

/** 위저드 단계의 번호 — 저장소의 이름에서 */
export const STAGE_NO: Record<string, number> = { recipe: 1, machine: 2, inserter: 3, belt: 4, pipe: 5, review: 6 };
export const STAGE_NAME: Record<number, string> = { 1: "1. 레시피", 2: "2. 조립기계", 3: "3. 투입기", 4: "4. 벨트", 5: "5. 지하파이프", 6: "6. 검토 및 실행" };

/** 절의 짧은 이름 — 막은 절 · 빠진 까닭별 수 · 값 표의 *읽는 절* 에 쓴다 */
export function clauseLabel(id: ClauseId | Removal["rule"]): string {
  switch (id) {
    case "C1": return "부모는 모두 다 받는다";
    case "U10": return "자식 한 대는 낼 수 있는 양까지";
    case "C4": return "줄마다 작은 몫은 하나까지";
    case "R18": return "머신마다 줄은 둘까지";
    case "C2": return "줄 하나는 줄 상한까지";
  }
}

/** 절이 멈춘 까닭 — 짧게(절 목록) */
export function stopShort(stop: StepStop): string {
  switch (stop.kind) {
    case "children-short": return "멈춤 — 자식이 모자란다";
    case "machine-over-cap": return "멈춤 — 이 셈의 범위 밖";
    case "child-unknown": return "멈춤 — 자식 머신을 고르면 이어 간다";
    case "upper-bound": return `없다 — 줄 ${stop.max} 개까지`;
    case "blocked-before": return "앞 절에서 멈췄다";
  }
}

/** 표 하나를 짧게 — 줄 수 · 남는 후보, 멈췄으면 그 까닭 */
export function viewShort(v: StepView): string {
  if (!v.decided) return "아직";
  if (v.stop) return stopShort(v.stop);
  return `줄 ${v.lineCount} · 남는 후보 ${v.table ? `${v.table.keptCount}${v.table.keptTruncated ? "+" : ""}` : "?"}`;
}
