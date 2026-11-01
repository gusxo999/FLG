/**
 * lineTableStore — 왼쪽 사이드바의 모듈 목록에서 고른 모듈 하나.
 *
 * 고르면 오른쪽 줄 표 창([LineTablePanel](../components/LineTablePanel.tsx))이 열려 그 모듈이 받고 내는 품목의 줄 표를 보인다.
 * 모듈 키는 레시피 트리 안의 자리(`run/build/lineTable.ts`)라 배치와 상관없다 — 캔버스의 모듈 선택(`moduleInspectStore`)과 따로다.
 */
import { create } from "zustand";

interface LineTableState {
  moduleKey: string | null;
  select: (key: string | null) => void;
}

export const useLineTableStore = create<LineTableState>((set) => ({
  moduleKey: null,
  select: (key) => set({ moduleKey: key }),
}));
