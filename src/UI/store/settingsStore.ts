import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_GROUPS, type GroupKey } from '../../autoLayout/lineTable/tree';

export type Theme = 'dark' | 'light';
export type GridOverlay = 'none' | 'lines' | 'dots';
/** 캔버스에 칸 설명을 어디까지 그리나 — 글까지 · 번호만 · 숨김. 열어 둔 설명의 칸은 늘 다 그린다(`pixi-renderer` 칸 설명) */
export type CellNoteShow = 'all' | 'numbers' | 'hide';

interface Settings {
  theme: Theme;
  gridOverlay: GridOverlay;
  showEntityLabels: boolean;
  showRecipeIcons: boolean;
  /** Tile size in pixels at zoom=1 */
  baseTileSize: number;
  /** Whether to snap entities to grid automatically */
  snapToGrid: boolean;
  /** Show chunk boundaries (32x32 tile chunks) */
  showChunkBoundaries: boolean;
  /** Sidebar width in pixels */
  sidebarWidth: number;
  /** Auto layout sidebar width in pixels */
  autoLayoutSidebarWidth: number;
  /** 오른쪽 위저드를 숨겼나 — 숨기면 가장자리에 다시 여는 단추만 남는다(줄 표도 위저드 안이라 함께 숨는다) */
  autoLayoutSidebarCollapsed: boolean;
  /** 위저드를 창 전체로 폈나 — 값 표 · 줄 표를 넓게 볼 때. 폭(`autoLayoutSidebarWidth`)은 그대로 두었다가 돌아온다 */
  autoLayoutSidebarFullscreen: boolean;
  /** 칸 설명 목록(캔버스 왼쪽 아래)의 단추 — 보는 사람의 고름이라 링크로 연 탭에서도 저장한다 */
  cellNoteShow: CellNoteShow;
  /** 줄 표의 묶는 값 — 고른 차례가 나무의 겹의 차례(줄 수 · From-To · 걸친 머신 수). 보는 사람의 고름이라 저장한다 */
  lineTableGroups: GroupKey[];
}

interface SettingsState extends Settings {
  setTheme: (theme: Theme) => void;
  setGridOverlay: (overlay: GridOverlay) => void;
  toggleEntityLabels: () => void;
  toggleRecipeIcons: () => void;
  setBaseTileSize: (size: number) => void;
  toggleSnapToGrid: () => void;
  toggleChunkBoundaries: () => void;
  setSidebarWidth: (px: number) => void;
  setAutoLayoutSidebarWidth: (px: number) => void;
  setAutoLayoutSidebarCollapsed: (v: boolean) => void;
  setAutoLayoutSidebarFullscreen: (v: boolean) => void;
  setCellNoteShow: (v: CellNoteShow) => void;
  setLineTableGroups: (v: GroupKey[]) => void;
  resetToDefaults: () => void;
}

const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  gridOverlay: 'lines',
  showEntityLabels: true,
  showRecipeIcons: true,
  baseTileSize: 32,
  snapToGrid: true,
  showChunkBoundaries: false,
  sidebarWidth: 256,
  autoLayoutSidebarWidth: 320,
  autoLayoutSidebarCollapsed: false,
  autoLayoutSidebarFullscreen: false,
  cellNoteShow: 'all',
  lineTableGroups: [...DEFAULT_GROUPS],
};

const MIN_SIDEBAR_WIDTH = 180;
const MAX_SIDEBAR_WIDTH = 600;
const MIN_AUTO_LAYOUT_SIDEBAR_WIDTH = 240;
// 줄 표 · 값 표가 위저드 안에 들어 넓게 펼 수 있어야 한다 — 창보다 넓게는 화면이 막는다(위저드의 maxWidth · 끌 때의 끝)
// 2026-11-08 사용자 — *왼쪽으로 드래그할 수 있는 범위를 넓혀 주세요*(옛 1000)
const MAX_AUTO_LAYOUT_SIDEBAR_WIDTH = 4000;

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,

      setTheme: (theme) => set({ theme }),
      setGridOverlay: (gridOverlay) => set({ gridOverlay }),
      toggleEntityLabels: () =>
        set((s) => ({ showEntityLabels: !s.showEntityLabels })),
      toggleRecipeIcons: () =>
        set((s) => ({ showRecipeIcons: !s.showRecipeIcons })),
      setBaseTileSize: (baseTileSize) => set({ baseTileSize }),
      toggleSnapToGrid: () => set((s) => ({ snapToGrid: !s.snapToGrid })),
      toggleChunkBoundaries: () =>
        set((s) => ({ showChunkBoundaries: !s.showChunkBoundaries })),
      setSidebarWidth: (px) =>
        set({ sidebarWidth: Math.max(MIN_SIDEBAR_WIDTH, Math.min(MAX_SIDEBAR_WIDTH, px)) }),
      setAutoLayoutSidebarWidth: (px) =>
        set({ autoLayoutSidebarWidth: Math.max(MIN_AUTO_LAYOUT_SIDEBAR_WIDTH, Math.min(MAX_AUTO_LAYOUT_SIDEBAR_WIDTH, px)) }),
      setAutoLayoutSidebarCollapsed: (autoLayoutSidebarCollapsed) => set({ autoLayoutSidebarCollapsed }),
      setAutoLayoutSidebarFullscreen: (autoLayoutSidebarFullscreen) => set({ autoLayoutSidebarFullscreen }),
      setCellNoteShow: (cellNoteShow) => set({ cellNoteShow }),
      setLineTableGroups: (lineTableGroups) => set({ lineTableGroups }),
      resetToDefaults: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: 'factorio-layout-settings',
    }
  )
);
