/**
 * 줄 표 칸의 글 — 줄 표([LineTablePanel](./LineTablePanel.tsx))와 값 표([ValueTable](./ValueTable.tsx))가 함께 쓴다.
 * 화면의 글에는 정의 문서의 번호(C4 등)를 쓰지 않는다 — 처음 보는 사람이 읽는 문장으로 쓴다(사용자 2026-11-01).
 */
import type { FactId } from "../../../autoLayout/lineTable/types";
import { FACT } from "../../../autoLayout/lineTable/values";

/** 위저드 단계의 번호 — 저장소의 이름에서 */
export const STAGE_NO: Record<string, number> = { recipe: 1, machine: 2, inserter: 3, belt: 4, pipe: 5, review: 6 };
export const STAGE_NAME: Record<number, string> = { 1: "1. 레시피", 2: "2. 조립기계", 3: "3. 투입기", 4: "4. 벨트", 5: "5. 지하파이프", 6: "6. 검토 및 실행" };

/** 날 표를 정하는 것의 이름 — 요구가 아니다(게임 사실 · 앱의 목적 — 사용자 2026-11-11) */
export const factLabel = (id: FactId) => FACT[id].name;
export const factKind = (id: FactId) => FACT[id].kind;

/**
 * 날 표를 정하는 것마다의 색 — SQL 의 줄 · 표들의 카드가 어느 것에서 왔나를 글자 배경으로 가른다(사용자 2026-11-08). 날 표 정의 상자의 이름도 같은 색이다.
 * 수의 색(색상환을 황금각으로 돈 진한 칩 — `pieces.tsx`)과 겹쳐 읽히지 않게 옅은 띠로 칠하고, 색상환의 자리를 정해 둔다.
 */
const FACT_HUE: Record<FactId, number> = { C1: 210, U10: 140, C2: 35 };
export const factBg = (id: FactId) => `hsla(${FACT_HUE[id]}, 70%, 50%, 0.2)`;
export const factEdge = (id: FactId) => `hsl(${FACT_HUE[id]}, 65%, 55%)`;
export const factFg = (id: FactId) => `hsl(${FACT_HUE[id]}, 80%, 78%)`;
