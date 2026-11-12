/**
 * lineTableStore — 위저드 1 단계 재료 트리의 *줄 표* 단추로 고른 부모 모듈 하나.
 *
 * 줄 표는 부모 모듈마다 하나다 — 자식 모듈이 하나라도 있는 부모 모듈이 그 자식들에게서 받는 품목 줄을 함께 든다(사용자 2026-11-02 · 옛 *관계마다*).
 * 줄 표([LineTablePanel](../components/lineTable/LineTablePanel.tsx))는 위저드의 단계 화면 안에 늘 있고(사용자 2026-11-06 — 창 하나), 고르면 그 모듈의 줄 표가 된다.
 * 안 골랐으면(레시피도 안 골랐으면) 준비 상자와 모듈 밖의 값 표만 보인다 — 줄 표는 레시피 · 머신 · 벨트가 다 정해져야 선다(사용자 2026-11-11).
 * 여는 곳은 관계가 생기는 위저드의 재료 트리다(사용자 2026-11-02 — 옛 왼쪽 사이드바의 목록을 걷었다).
 * 모듈 키는 레시피 트리 안의 자리(`lineTable/gamedata/modules.ts` 의 `LineModule.key`)라 배치와 상관없다 — 캔버스의 모듈 선택(`moduleInspectStore`)과 따로다.
 *
 * 옛 *요구 끄기*(`off`)는 걷었다 — split belt 후보 목록을 만드는 것은 끄는 것이 아니고, 끄던 요구(줄마다 작은 몫 · 머신마다 줄 둘)는 보류해 코드에 없다(사용자 2026-11-11).
 * 묶는 값은 보는 사람의 고름이라 `settingsStore` 에 저장한다.
 */
import { create } from "zustand";

interface LineTableState {
  /** 고른 부모 모듈 */
  moduleKey: string | null;
  select: (key: string | null) => void;
}

export const useLineTableStore = create<LineTableState>((set) => ({
  moduleKey: null,
  select: (key) => set({ moduleKey: key }),
}));
