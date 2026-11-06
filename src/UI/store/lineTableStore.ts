/**
 * lineTableStore — 위저드 1 단계 재료 트리의 *줄 표* 단추로 고른 부모 모듈 하나.
 *
 * 줄 표는 부모 모듈마다 하나다 — 자식 모듈이 하나라도 있는 부모 모듈이 그 자식들에게서 받는 품목 줄을 함께 든다(사용자 2026-11-02 · 옛 *관계마다*).
 * 고르면 위저드 옆에 줄 표 창([LineTablePanel](../components/lineTable/LineTablePanel.tsx))이 열리고, 위저드 단계를 지나도 열려 있다.
 * 여는 곳은 관계가 생기는 위저드의 재료 트리다(사용자 2026-11-02 — 옛 왼쪽 사이드바의 목록을 걷었다).
 * 모듈 키는 레시피 트리 안의 자리(`run/build/lineTable.ts` 의 `LineModule.key`)라 배치와 상관없다 — 캔버스의 모듈 선택(`moduleInspectStore`)과 따로다.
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
