/**
 * 줄 표 칸의 글 — 줄 표([LineTablePanel](./LineTablePanel.tsx))와 값 표([ValueTable](./ValueTable.tsx))가 함께 쓴다.
 * 화면의 글에는 정의 문서의 번호(C4 등)를 쓰지 않는다 — 처음 보는 사람이 읽는 문장으로 쓴다(사용자 2026-11-01).
 */

/** 위저드 단계의 번호 — 저장소의 이름에서 */
export const STAGE_NO: Record<string, number> = { recipe: 1, machine: 2, inserter: 3, belt: 4, pipe: 5, review: 6 };
export const STAGE_NAME: Record<number, string> = { 1: "1. 레시피", 2: "2. 조립기계", 3: "3. 투입기", 4: "4. 벨트", 5: "5. 지하파이프", 6: "6. 검토 및 실행" };
