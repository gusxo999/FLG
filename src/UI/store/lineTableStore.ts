/**
 * lineTableStore — 위저드 1 단계 재료 트리의 *줄 표* 단추로 고른 부모 모듈 하나.
 *
 * 줄 표는 부모 모듈마다 하나다 — 자식 모듈이 하나라도 있는 부모 모듈이 그 자식들에게서 받는 품목 줄을 함께 든다(사용자 2026-11-02 · 옛 *관계마다*).
 * 줄 표([LineTablePanel](../components/lineTable/LineTablePanel.tsx))는 위저드의 단계 화면 안에 늘 있고(사용자 2026-11-06 — 창 하나), 고르면 그 모듈의 줄 표가 된다.
 * 안 골랐으면(레시피도 안 골랐으면) 어느 모듈인지 정하지 않은 날 표를 보인다.
 * 여는 곳은 관계가 생기는 위저드의 재료 트리다(사용자 2026-11-02 — 옛 왼쪽 사이드바의 목록을 걷었다).
 * 모듈 키는 레시피 트리 안의 자리(`run/gamedata/lineTable.ts` 의 `LineModule.key`)라 배치와 상관없다 — 캔버스의 모듈 선택(`moduleInspectStore`)과 따로다.
 */
import { create } from "zustand";
import type { ClauseId } from "../../autoLayout/link/lineTable/types";

interface LineTableState {
  /** 고른 부모 모듈 */
  moduleKey: string | null;
  select: (key: string | null) => void;
  /**
   * 사람이 끈 규칙의 절(줄마다 작은 몫은 하나까지 · 머신마다 줄은 둘까지) — 끄면 그 절을 빼고 셈해, 끄는 바람에 돌아온 후보를 보인다(위저드.md §3.4).
   * 값의 절은 위저드의 선택이 켜고 끈다. 품목마다가 아니라 줄 표 전체에 건다 — 같은 규칙으로 품목들을 견주어 보게.
   */
  off: ClauseId[];
  toggleOff: (id: ClauseId) => void;
}

export const useLineTableStore = create<LineTableState>((set) => ({
  moduleKey: null,
  select: (key) => set({ moduleKey: key }),
  off: [],
  toggleOff: (id) => set((s) => ({ off: s.off.includes(id) ? s.off.filter((x) => x !== id) : [...s.off, id] })),
}));
