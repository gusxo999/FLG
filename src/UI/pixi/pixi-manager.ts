/**
 * pixi-manager.ts
 *
 * React lifecycle 완전 독립 PixiJS 모듈.
 * - initPixi(container, coordsEl) 로 초기화
 * - destroyPixi() 로 정리
 * - zustand store를 직접 subscribe해서 렌더 트리거 (useEffect 없음)
 * - 이벤트를 canvas에 직접 등록 (React passive wheel 문제 없음)
 *
 * 공유 상태(pixiObjects, dragState 등)는 pixi-renderer.ts 에 정의된 객체를 mutate.
 * 드로잉 유틸은 pixi-draw-utils.ts 에 위치.
 */

import * as PIXI from 'pixi.js';
import { useLayoutStore, canvasToGrid } from '../store/layoutStore';
import { useSettingsStore } from '../store/settingsStore';
import { useGameDataStore } from '../store/gameDataStore';
import { useInspectStore } from '../store/inspectStore';
import { noteAt, useCellNoteStore } from '../store/cellNoteStore';
import { EntityType, getCell } from '../../types/layout';
import { getEntitySizeRotated } from '../../factorio/entitySize';
import { isOverwriteAllowed, centerAnchorOrigin } from './pixi-draw-utils';
import {
  BG_COLOR,
  pixiObjects,
  inputState,
  placementDrag,
  selectionDrag,
  infinityDrag,
  unsubFns,
  getCanvasCoords,
  renderGrid,
  renderHoverPreview,
  renderAll,
  clearHoverPreview,
} from './pixi-renderer';
import { isBeltLike } from '../../analysis/flow/graph';
import { useFlowStore } from '../store/flowStore';
import { useWizardStore } from '../store/wizardStore';
import { advanceFrame, clearHover, currentPlayer, hoverAt, inRelationPanel, useSimPlayerStore } from '../store/simPlayerStore';
import { clearSimLayer, drawSimFrame } from './pixi-draw-sim';

// ---------------------------------------------------------------------------
// 이벤트 핸들러
// ---------------------------------------------------------------------------

function handleWheel(e: WheelEvent) {
  e.preventDefault();
  const { pan, zoom } = useLayoutStore.getState();
  const { cx, cy }    = getCanvasCoords(e);

  if (e.ctrlKey) {
    zoom(e.deltaY < 0 ? 0.1 : -0.1, cx, cy);
  } else if (e.altKey) {
    pan(e.deltaY < 0 ? 80 : -80, 0);
  } else {
    pan(0, e.deltaY < 0 ? 80 : -80);
  }
}

function handlePointerDown(e: PointerEvent) {
  pixiObjects.app!.canvas.setPointerCapture(e.pointerId);
  inputState.lastPointer = { x: e.clientX, y: e.clientY };

  if (e.button === 1 || e.button === 2) {
    inputState.isDragging = true;
    return;
  }

  if (e.button === 0) {
    const { cx, cy } = getCanvasCoords(e);
    const store = useLayoutStore.getState();
    const {
      grid, viewport, tileSize,
      placeEntity, selectedEntityType, selectedEntityName, selectedDirection,
      clearMultiSelection, setSelection,
    } = store;
    const { x: gx, y: gy } = canvasToGrid(cx, cy, viewport, tileSize);
    const hitCell = getCell(grid, gx, gy);

    // 엔티티 선택 모드
    if (selectedEntityType !== EntityType.Empty) {
      const isOverwrite =
        hitCell?.entityType !== undefined &&
        isOverwriteAllowed(selectedEntityType, hitCell.entityType);

      // 점유된 셀 클릭 → 정보 모달 (벨트류면 클릭 지점 흐름량 표시용 셀 좌표 포함)
      if (hitCell?.entityName && !isOverwrite) {
        useInspectStore.getState().inspect(hitCell.entityName, hitCell.entityId, { x: gx, y: gy });
        return;
      }
      const size = getEntitySizeRotated(selectedEntityType, selectedEntityName, selectedDirection);
      const { x: ox, y: oy } = centerAnchorOrigin(gx, gy, size);
      const placed = placeEntity(ox, oy);
      if (placed) {
        placementDrag.active        = true;
        placementDrag.lastPlacedCell = { x: gx, y: gy };
      }
      return;
    }

    // 빈손 모드에서 벨트류 셀 클릭 → 그 지점 흐름 정보 모달 (선택 드래그보다 우선). 머신은 아래
    // 선택 드래그의 단일 클릭 분기가 모달을 연다 — 흐름 섹션은 entityId 로 머신 판정을 찾는다.
    if (hitCell?.entityName && isBeltLike(hitCell.entityType)) {
      useInspectStore.getState().inspect(hitCell.entityName, hitCell.entityId, { x: gx, y: gy });
      return;
    }

    // Eraser/no-entity 모드: drag rectangle multi-select 시작
    clearMultiSelection();
    selectionDrag.active    = true;
    selectionDrag.startCell = { x: gx, y: gy };
    setSelection({ active: true, startX: gx, startY: gy, endX: gx, endY: gy });
  }
}

function handlePointerMove(e: PointerEvent) {
  const { cx, cy } = getCanvasCoords(e);
  inputState.lastCanvasPos = { cx, cy };

  // 움직임 — 머신 위에 마우스를 올리면 그 머신 + 바로 위 부모 + 바로 아래 자식(움직임.md §9.6). 다른 hover 와 함께 돈다.
  if (!inputState.isDragging && currentPlayer()) {
    const { viewport, tileSize } = useLayoutStore.getState();
    const s = tileSize * viewport.zoom;
    hoverAt((cx - viewport.offsetX) / s, (cy - viewport.offsetY) / s);
  }

  // InfinityChest/InfinityPipe 이동 드래그 중
  if (infinityDrag.active) {
    renderHoverPreview(
      cx, cy,
      infinityDrag.entityType,
      infinityDrag.entityName ?? undefined,
      infinityDrag.entityDir,
    );
    return;
  }

  renderHoverPreview(cx, cy);

  // 뷰포트 팬
  if (inputState.isDragging) {
    const dx = e.clientX - inputState.lastPointer.x;
    const dy = e.clientY - inputState.lastPointer.y;
    inputState.lastPointer = { x: e.clientX, y: e.clientY };
    useLayoutStore.getState().pan(dx, dy);
    return;
  }

  // drag-place
  if (placementDrag.active) {
    const {
      viewport, tileSize, placeEntitySilent,
      selectedEntityType, selectedEntityName, selectedDirection,
    } = useLayoutStore.getState();
    const { x: gx, y: gy } = canvasToGrid(cx, cy, viewport, tileSize);
    if (!placementDrag.lastPlacedCell || gx !== placementDrag.lastPlacedCell.x || gy !== placementDrag.lastPlacedCell.y) {
      const size = getEntitySizeRotated(selectedEntityType, selectedEntityName, selectedDirection);
      const { x: ox, y: oy } = centerAnchorOrigin(gx, gy, size);
      placeEntitySilent(ox, oy);
      placementDrag.lastPlacedCell = { x: gx, y: gy };
    }
    return;
  }

  // drag-select
  if (selectionDrag.active && selectionDrag.startCell) {
    const { viewport, tileSize, setSelection } = useLayoutStore.getState();
    const { x: gx, y: gy } = canvasToGrid(cx, cy, viewport, tileSize);
    setSelection({
      active: true,
      startX: selectionDrag.startCell.x,
      startY: selectionDrag.startCell.y,
      endX: gx,
      endY: gy,
    });
  }
}

function handlePointerUp() {
  inputState.isDragging = false;

  // InfinityChest/InfinityPipe 이동 드래그 완료
  if (infinityDrag.active) {
    if (inputState.lastCanvasPos && infinityDrag.entityId && infinityDrag.originCell) {
      const { viewport, tileSize } = useLayoutStore.getState();
      const { x: gx, y: gy } = canvasToGrid(
        inputState.lastCanvasPos.cx, inputState.lastCanvasPos.cy, viewport, tileSize,
      );
      if (gx !== infinityDrag.originCell.x || gy !== infinityDrag.originCell.y) {
        useLayoutStore.getState().moveEntityById(infinityDrag.entityId, gx, gy);
      }
    }
    infinityDrag.active     = false;
    infinityDrag.entityId   = null;
    infinityDrag.entityType = EntityType.Empty;
    infinityDrag.entityName = null;
    infinityDrag.originCell = null;
    renderAll();
    return;
  }

  if (placementDrag.active) {
    placementDrag.active        = false;
    placementDrag.lastPlacedCell = null;
  }

  if (selectionDrag.active && selectionDrag.startCell) {
    const store = useLayoutStore.getState();
    const { startCell } = selectionDrag;
    const isClick =
      store.selection.endX === startCell.x && store.selection.endY === startCell.y;
    const hitCell = isClick ? getCell(store.grid, startCell.x, startCell.y) : null;

    if (hitCell?.entityName) {
      // 미선택 모드에서 엔티티 단일 클릭 → 정보 모달 (벨트 포함)
      useInspectStore.getState().inspect(hitCell.entityName, hitCell.entityId);
      store.clearMultiSelection();
    } else {
      // 빈칸 단일 클릭 — 그 칸에 설명이 있으면 설명 창을 연다(엔티티 칸의 설명은 정보 모달 아래에 뜬다).
      // 칸 설명을 숨겼으면 열지 않는다 — 안 보이는 설명 창이 빈칸에서 튀어나온다(목록에서는 연다).
      if (isClick && useSettingsStore.getState().cellNoteShow !== 'hide'
        && noteAt(useCellNoteStore.getState().notes, startCell.x, startCell.y)) {
        useCellNoteStore.getState().open({ x: startCell.x, y: startCell.y });
      }
      store.selectEntitiesInRect(
        startCell.x, startCell.y,
        store.selection.endX, store.selection.endY,
      );
    }
    store.clearSelection();
    selectionDrag.active    = false;
    selectionDrag.startCell = null;
  }
}

function handlePointerLeave(e: PointerEvent) {
  inputState.isDragging = false;
  // 관계 창으로 들어갔으면 관계를 그대로 둔다 — 창을 굴려 읽는다(움직임.md §9.6)
  if (!inRelationPanel(e.relatedTarget)) clearHover();
  if (placementDrag.active) {
    placementDrag.active        = false;
    placementDrag.lastPlacedCell = null;
  }
  if (selectionDrag.active) {
    selectionDrag.active    = false;
    selectionDrag.startCell = null;
    useLayoutStore.getState().clearSelection();
  }
  if (infinityDrag.active) {
    infinityDrag.active     = false;
    infinityDrag.entityId   = null;
    infinityDrag.entityType = EntityType.Empty;
    infinityDrag.entityName = null;
    infinityDrag.originCell = null;
  }
  clearHoverPreview();
}

function handleContextMenu(e: Event) {
  e.preventDefault();
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export async function initPixi(
  container: HTMLElement,
  coords: HTMLElement | null,
) {
  if (pixiObjects.app || pixiObjects.initPending) return;
  pixiObjects.initPending = true;
  pixiObjects.coordsEl    = coords;

  const newApp = new PIXI.Application();
  pixiObjects.app = newApp;

  await newApp.init({
    background: BG_COLOR,
    resizeTo:   container,
    antialias:  false,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  // await 중 destroyPixi()가 호출된 경우 중단
  if (!pixiObjects.initPending || pixiObjects.app !== newApp) {
    try { newApp.destroy(true, { children: true }); } catch { /* ignore */ }
    return;
  }
  pixiObjects.initPending = false;

  pixiObjects.appCanvas = newApp.canvas as HTMLCanvasElement;
  container.appendChild(pixiObjects.appCanvas);

  pixiObjects.gridContainer = new PIXI.Container();
  newApp.stage.addChild(pixiObjects.gridContainer);

  pixiObjects.simContainer = new PIXI.Container();
  newApp.stage.addChild(pixiObjects.simContainer);

  pixiObjects.hoverGfx = new PIXI.Graphics();
  newApp.stage.addChild(pixiObjects.hoverGfx);

  // 움직임 — 프레임마다 걸음을 돌리고(재생 중이면) 움직임 층만 다시 그린다. 그리드 그림은 건드리지 않는다.
  let simDrawn = false;
  newApp.ticker.add((ticker) => {
    const layer = pixiObjects.simContainer;
    if (!layer) return;
    const p = advanceFrame(ticker.deltaMS) ? currentPlayer() : null;
    if (!p) {
      if (simDrawn) { clearSimLayer(layer); simDrawn = false; }
      return;
    }
    const { viewport, tileSize, grid } = useLayoutStore.getState();
    const scaledTile = tileSize * viewport.zoom;
    drawSimFrame(layer, p, {
      scaledTile, offsetX: viewport.offsetX, offsetY: viewport.offsetY,
      x1: Math.max(0, Math.floor(-viewport.offsetX / scaledTile)),
      y1: Math.max(0, Math.floor(-viewport.offsetY / scaledTile)),
      x2: Math.min(grid.width, Math.ceil((newApp.screen.width - viewport.offsetX) / scaledTile)),
      y2: Math.min(grid.height, Math.ceil((newApp.screen.height - viewport.offsetY) / scaledTile)),
    });
    simDrawn = true;
  });

  // 이벤트를 canvas에 직접 등록 — React passive 문제 없음
  const canvas = pixiObjects.appCanvas;
  canvas.addEventListener('wheel',        handleWheel,        { passive: false });
  canvas.addEventListener('pointerdown',  handlePointerDown);
  canvas.addEventListener('pointermove',  handlePointerMove);
  canvas.addEventListener('pointerup',    handlePointerUp);
  canvas.addEventListener('pointerleave', handlePointerLeave);
  canvas.addEventListener('contextmenu',  handleContextMenu);

  // zustand store 직접 구독 — React useEffect/useCallback 없음
  unsubFns.push(useLayoutStore.subscribe(() => renderAll()));
  unsubFns.push(useSettingsStore.subscribe(() => renderAll()));
  // gameData 가 늦게 로드돼도 파이프 네트워크 색/터널이 정확히 그려지도록 재렌더 트리거
  unsubFns.push(useGameDataStore.subscribe(() => renderAll()));
  // 가동률 테두리 — 표시 토글과, 분석의 입력인 인서터 보정(위저드 3단계)이 바뀌면 다시 그린다.
  unsubFns.push(useFlowStore.subscribe(() => renderAll()));
  // 칸 설명 — 쓰고 지우고 짚는 칸이 바뀌면 다시 그린다.
  unsubFns.push(useCellNoteStore.subscribe(() => renderAll()));
  // 움직임을 열고 닫을 때만 — 벨트 화살표를 그리드 그림에서 빼고 넣는다(걸음마다는 움직임 층만 그린다)
  unsubFns.push(useSimPlayerStore.subscribe((s, prev) => {
    if (s.open !== prev.open) renderAll();
  }));
  unsubFns.push(useWizardStore.subscribe((s, prev) => {
    if (s.inserterOverrides !== prev.inserterOverrides) renderAll();
  }));

  // 브라우저 줌(DPR 변경) 감지 — PixiJS resolution 동기화
  const watchDpr = () => {
    const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    const onDprChange = () => {
      mq.removeEventListener('change', onDprChange);
      if (!pixiObjects.app) return;
      pixiObjects.app.renderer.resolution = window.devicePixelRatio || 1;
      pixiObjects.app.renderer.resize(container.clientWidth, container.clientHeight);
      renderAll();
      watchDpr();
    };
    mq.addEventListener('change', onDprChange);
    unsubFns.push(() => mq.removeEventListener('change', onDprChange));
  };
  watchDpr();

  // 캔버스 칸의 크기는 창 크기 말고도 바뀐다(오른쪽 위저드를 숨기고 열 때 · 사이드바 폭을 끌 때) — resizeTo 는 창 크기만 듣는다
  const containerObserver = new ResizeObserver(() => pixiObjects.app?.queueResize());
  containerObserver.observe(container);
  unsubFns.push(() => containerObserver.disconnect());

  renderGrid();
}

export function destroyPixi() {
  pixiObjects.initPending = false; // await 중이라면 initPixi가 중단 조건을 확인하도록

  unsubFns.forEach(fn => fn());
  unsubFns.length = 0;

  if (pixiObjects.appCanvas) {
    const canvas = pixiObjects.appCanvas;
    canvas.removeEventListener('wheel',        handleWheel);
    canvas.removeEventListener('pointerdown',  handlePointerDown);
    canvas.removeEventListener('pointermove',  handlePointerMove);
    canvas.removeEventListener('pointerup',    handlePointerUp);
    canvas.removeEventListener('pointerleave', handlePointerLeave);
    canvas.removeEventListener('contextmenu',  handleContextMenu);
    pixiObjects.appCanvas = null;
  }

  if (pixiObjects.app) {
    try { pixiObjects.app.destroy(true, { children: true }); } catch { /* init 미완료 시 무시 */ }
    pixiObjects.app = null;
  }

  pixiObjects.gridContainer = null;
  pixiObjects.simContainer  = null;
  pixiObjects.hoverGfx      = null;
  pixiObjects.coordsEl      = null;
  inputState.lastCanvasPos  = null;
  inputState.isDragging     = false;

  infinityDrag.active     = false;
  infinityDrag.entityId   = null;
  infinityDrag.entityType = EntityType.Empty;
  infinityDrag.entityName = null;
  infinityDrag.originCell = null;
}
