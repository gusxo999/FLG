/**
 * pixi-renderer.ts
 *
 * 공유 상태 오브젝트 + 렌더링 함수 모음.
 * 이벤트 핸들러와 lifecycle 은 pixi-manager.ts 에 있다.
 *
 * 상태는 exported const 오브젝트의 프로퍼티로 관리하므로
 * pixi-manager.ts 에서 자유롭게 mutate 할 수 있다.
 */

import * as PIXI from 'pixi.js';
import { useLayoutStore, canvasToGrid } from '../store/layoutStore';
import { useSettingsStore } from '../store/settingsStore';
import { useGameDataStore } from '../store/gameDataStore';
import { EntityType, getCell, type Direction } from '../../types/layout';
import { getEntitySizeRotated } from '../../factorio/entitySize';
import { getDynamicEntityColor, collectPlacedEntityNames } from './entityColors';
import {
  computePipeNetworks,
  computeHoverPipeConnections,
  isPipeCell,
  type PipeNetworkResult,
} from '../../analysis/pipeNetwork';
import { computeBeltNetworks } from '../../analysis/beltNetwork';
import { isBeltLike, undergroundExitOf } from '../../analysis/flow/graph';
import { centerAnchorOrigin, directionToVec, isOverwriteAllowed } from './pixi-draw-utils';
import { drawPipeShape } from './pixi-draw-pipe';
import { drawInteractionPoints } from './pixi-draw-entity';
import { drawUndergroundBeltCover } from './pixi-draw-belt';
import { drawFlowOverlay } from './pixi-draw-flow';
import { currentFlow, useFlowStore } from '../store/flowStore';
import { useSimPlayerStore } from '../store/simPlayerStore';
import { useCellNoteStore } from '../store/cellNoteStore';

// ---------------------------------------------------------------------------
// 그리드 보조 색상 상수
// ---------------------------------------------------------------------------
const GRID_LINE_COLOR    = 0x3a3a5f;
const CHUNK_LINE_COLOR   = 0x7a3a3a;
export const BG_COLOR    = 0x1a1a2e;
const EMPTY_CELL_COLOR   = 0x12121f;
const NOTE_COLOR             = 0x7dd3fc;  // 칸 설명 — 하늘색(모듈 앰버 · 문제 빨강 · 선택 노랑과 겹치지 않게)
const NOTE_FOCUS_COLOR       = 0xffffff;  // 짚고 있는 칸의 설명 — 흰색
const NOTE_MAX_CHARS         = 24;        // 캔버스에 쓰는 글의 길이 — 넘으면 줄이고 전문은 설명 창에서
const NOTE_TEXT_MIN_TILE     = 20;        // 칸이 이보다 작으면 글을 안 쓴다(번호만) — 글자가 칸보다 커져 배치를 덮는다

// ---------------------------------------------------------------------------
// 공유 PIXI 오브젝트 — pixi-manager.ts 에서 프로퍼티를 직접 mutate
// ---------------------------------------------------------------------------
export const pixiObjects = {
  app:           null as PIXI.Application | null,
  gridContainer: null as PIXI.Container   | null,
  /** 움직임(애니메이션) 층 — 그리드 위. 프레임마다 다시 그린다(`pixi-draw-sim`) */
  simContainer:  null as PIXI.Container   | null,
  hoverGfx:      null as PIXI.Graphics    | null,
  coordsEl:      null as HTMLElement      | null,
  appCanvas:     null as HTMLCanvasElement | null,
  initPending:   false,
};

// ---------------------------------------------------------------------------
// 공유 입력/드래그 상태 — pixi-manager.ts 에서 프로퍼티를 직접 mutate
// ---------------------------------------------------------------------------

/** 뷰포트 팬 드래그 + 마지막 커서 위치 */
export const inputState = {
  isDragging:    false,
  lastPointer:   { x: 0, y: 0 },
  lastCanvasPos: null as { cx: number; cy: number } | null,
};

/** 엔티티 배치 드래그 */
export const placementDrag = {
  active:        false,
  lastPlacedCell: null as { x: number; y: number } | null,
};

/** 다중 선택 rectangle 드래그 */
export const selectionDrag = {
  active:    false,
  startCell: null as { x: number; y: number } | null,
};

/** InfinityChest / InfinityPipe 이동 드래그 */
export const infinityDrag = {
  active:     false,
  entityId:   null as string | null,
  entityType: EntityType.Empty as EntityType,
  entityName: null as string | null,
  entityDir:  0 as Direction,
  originCell: null as { x: number; y: number } | null,
};

/** store subscription 해제 함수 목록 */
export const unsubFns: Array<() => void> = [];

// ---------------------------------------------------------------------------
// 좌표 유틸
// ---------------------------------------------------------------------------

export function getCanvasCoords(e: PointerEvent | WheelEvent): { cx: number; cy: number } {
  const rect = pixiObjects.appCanvas!.getBoundingClientRect();
  return { cx: e.clientX - rect.left, cy: e.clientY - rect.top };
}

// ---------------------------------------------------------------------------
// 그리드 렌더
// ---------------------------------------------------------------------------

export function renderGrid() {
  const { app, gridContainer } = pixiObjects;
  if (!app || !gridContainer) return;

  gridContainer.removeChildren();

  const {
    grid, viewport, tileSize, selectedEntityIds, selection,
  } = useLayoutStore.getState();
  const { gridOverlay, showChunkBoundaries } = useSettingsStore.getState();

  const scaledTile          = tileSize * viewport.zoom;
  const { offsetX, offsetY } = viewport;
  const { width, height, cells } = grid;

  const startX = Math.max(0, Math.floor(-offsetX / scaledTile));
  const startY = Math.max(0, Math.floor(-offsetY / scaledTile));
  const endX   = Math.min(width,  Math.ceil((app.screen.width  - offsetX) / scaledTile));
  const endY   = Math.min(height, Math.ceil((app.screen.height - offsetY) / scaledTile));

  const gfx = new PIXI.Graphics();
  gridContainer.addChild(gfx);

  const placedNames = collectPlacedEntityNames(cells);
  const { entityMap } = useGameDataStore.getState();
  const pipeNetworks: PipeNetworkResult = computePipeNetworks(grid, entityMap);
  // 벨트 망 — 물건이 서로 넘어가는 벨트 · 지하벨트 · 분배기는 한 색(레인 합류 · 지하 짝 포함, 인서터는 제외).
  const beltNetworks = computeBeltNetworks(grid, entityMap);
  const beltNetworkColor = (i: number): number | undefined => {
    const nid = beltNetworks.networkOf.get(i);
    return nid === undefined ? undefined : beltNetworks.colorOf.get(nid);
  };

  const interactionPoints: { x: number; y: number; entityType: EntityType; entityName: string; direction: Direction }[] = [];
  for (let y = startY; y < endY; y++) {
    for (let x = startX; x < endX; x++) {
      const px   = x * scaledTile + offsetX;
      const py   = y * scaledTile + offsetY;
      const cell = cells[y * width + x];

      if (!cell || cell.entityType === EntityType.Empty || !cell.isOrigin) {
        if (!cell || cell.entityType === EntityType.Empty) {
          gfx.rect(px, py, scaledTile, scaledTile).fill({ color: EMPTY_CELL_COLOR });
        }
      } else {
        const isPipe = !!cell.entityId && isPipeCell(cell.entityType);

        let color: number;
        if (isPipe && cell.entityId && pipeNetworks.networkOf.has(cell.entityId)) {
          const nid = pipeNetworks.networkOf.get(cell.entityId)!;
          color = pipeNetworks.colorOf.get(nid) ?? getDynamicEntityColor(cell.entityName, placedNames);
        } else {
          color = beltNetworkColor(y * width + x) ?? getDynamicEntityColor(cell.entityName, placedNames);
        }

        const isSelected = cell.entityId !== null && selectedEntityIds.has(cell.entityId);

        if (isPipe) {
          drawPipeShape(
            gfx,
            x, y, cell.entityType, cell.direction,
            color, scaledTile, offsetX, offsetY,
            pipeNetworks.cellConnections,
          );
          if (isSelected) {
            gfx.rect(px + 1, py + 1, scaledTile - 2, scaledTile - 2)
               .stroke({ width: 2.5, color: 0xffee44, alpha: 1 });
          }
        } else {
          const size = getEntitySizeRotated(cell.entityType, cell.entityName, cell.direction);
          const fw   = size.width  * scaledTile - 2;
          const fh   = size.height * scaledTile - 2;

          gfx.rect(px + 1, py + 1, fw, fh).fill({ color });

          // 지하벨트 입구 · 출구 — 덮개 쪽 반. 값이 없는 칸(손으로 놓은 것)은 그리지 않는다.
          if (cell.entityType === EntityType.UndergroundBelt && cell.undergroundType) {
            drawUndergroundBeltCover(
              gfx, x, y, cell.direction, cell.undergroundType,
              scaledTile, offsetX, offsetY,
            );
          }

          if (isSelected) {
            gfx.rect(px + 1, py + 1, fw, fh).stroke({ width: 2.5, color: 0xffee44, alpha: 1 });
          } else {
            gfx.rect(px + 1, py + 1, fw, fh).stroke({ width: 1.5, color: 0xffffff, alpha: 0.25 });
          }

          if (cell.entityName && scaledTile >= 16) {
            interactionPoints.push({ x, y, entityType: cell.entityType, entityName: cell.entityName, direction: cell.direction });
          }
        }
      }
    }
  }

  // 상호작용 점은 몸통을 다 그린 뒤에 — 인서터의 고리 · 화살표는 이웃 칸까지 뻗는데,
  // 칸을 그리는 차례대로 그리면 뒤에 그려지는 이웃(오른쪽 · 아래)의 몸통이 덮는다.
  // 움직임이 열려 있으면 벨트의 화살표는 움직임 층이 레인마다 그린다 — 겹치지 않게 여기서는 뺀다(움직임.md §3.3.1).
  const simOpen = useSimPlayerStore.getState().open;
  for (const p of interactionPoints) {
    if (simOpen && isBeltLike(p.entityType)) continue;
    drawInteractionPoints(
      gfx,
      p.x, p.y, p.entityType, p.entityName, p.direction,
      scaledTile, offsetX, offsetY,
      0.55,
    );
  }

  // ── 머신 가동률 — 그리드를 정상상태로 푼 결과(`analysis/flow`). 100% 가 아닌 머신만 그린다.
  //    게임데이터가 없으면 전부 판정 불가라 그리지 않는다(칩이 그 사실을 말한다).
  if (useFlowStore.getState().showMachines && useGameDataStore.getState().loaded) {
    drawFlowOverlay(gridContainer, currentFlow(), scaledTile, offsetX, offsetY,
      { x1: startX, y1: startY, x2: endX, y2: endY });
  }

  // 지하 터널 짝 시각화
  if (pipeNetworks.undergroundLinks.length) {
    const undergroundWidth = Math.max(1.5, scaledTile * 0.12);
    const dividerHalfThin  = Math.max(1.5, scaledTile * 0.09);

    for (const link of pipeNetworks.undergroundLinks) {
      const nid = pipeNetworks.networkOf.get(link.fromId);
      if (nid === undefined) continue;
      const color = pipeNetworks.colorOf.get(nid)!;
      const x1  = link.x1 * scaledTile + offsetX;
      const y1  = link.y1 * scaledTile + offsetY;
      const x2  = link.x2 * scaledTile + offsetX;
      const y2  = link.y2 * scaledTile + offsetY;
      const dxn = x2 - x1;
      const dyn = y2 - y1;
      const len = Math.sqrt(dxn * dxn + dyn * dyn);
      if (len < 0.001) continue;
      const ux = dxn / len;
      const uy = dyn / len;
      gfx
        .moveTo(x1 + ux * dividerHalfThin, y1 + uy * dividerHalfThin)
        .lineTo(x2 - ux * dividerHalfThin, y2 - uy * dividerHalfThin)
        .stroke({ width: undergroundWidth, color, alpha: 0.85 });
    }
  }

  // 지하벨트 터널 — 짝을 이룬 입구의 앞 변에서 출구의 뒤 변까지, 땅속으로 지나는 칸에 가는 선.
  // 짝짓기는 흐름 검사와 같은 함수다. 사거리는 그 지하벨트의 것(지하파이프 선과 같다). 색은 그 벨트 망의 색.
  {
    const tunnelWidth = Math.max(1.5, scaledTile * 0.12);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (c.entityType !== EntityType.UndergroundBelt || c.undergroundType !== 'input' || !c.isOrigin) continue;
      const x = i % width;
      const y = Math.floor(i / width);
      const reach = c.entityName ? entityMap.get(c.entityName)?.max_underground_distance : undefined;
      const exit = undergroundExitOf(grid, x, y, c, reach);
      if (!exit) continue;
      const v  = directionToVec(c.direction);
      const x1 = (x + 0.5 + v.x * 0.5) * scaledTile + offsetX;
      const y1 = (y + 0.5 + v.y * 0.5) * scaledTile + offsetY;
      const x2 = (exit.x + 0.5 - v.x * 0.5) * scaledTile + offsetX;
      const y2 = (exit.y + 0.5 - v.y * 0.5) * scaledTile + offsetY;
      if (x1 === x2 && y1 === y2) continue; // 붙어 있는 짝 — 땅속 칸이 없다
      gfx
        .moveTo(x1, y1)
        .lineTo(x2, y2)
        .stroke({ width: tunnelWidth, color: beltNetworkColor(i) ?? getDynamicEntityColor(c.entityName, placedNames), alpha: 0.85 });
    }
  }

  if (gridOverlay !== 'none' && scaledTile >= 6) {
    // KNOWN ISSUE: 브라우저 줌 변경 시 일부 배율에서 그리드 선이 사라질 수 있음.
    // 원인: PixiJS resolution(초기화 시 고정)과 실제 devicePixelRatio가 일시적으로 불일치.
    // pixi-manager.ts의 watchDpr()가 변경을 감지해 동기화하지만,
    // matchMedia 이벤트 특성상 일부 비표준 배율에서 감지가 누락될 수 있음.
    const dpr    = pixiObjects.app?.renderer.resolution || window.devicePixelRatio || 1;
    const snapPx = (v: number) => Math.round(v * dpr) / dpr;
    const lineW  = 1 / dpr;

    for (let x = startX; x <= endX; x++) {
      const px      = snapPx(x * scaledTile + offsetX);
      const isChunk = showChunkBoundaries && x % 32 === 0;
      const lw      = isChunk ? lineW * 2 : lineW;
      gfx.rect(px, startY * scaledTile + offsetY, lw, (endY - startY) * scaledTile)
         .fill({ color: isChunk ? CHUNK_LINE_COLOR : GRID_LINE_COLOR });
    }
    for (let y = startY; y <= endY; y++) {
      const py      = snapPx(y * scaledTile + offsetY);
      const isChunk = showChunkBoundaries && y % 32 === 0;
      const lh      = isChunk ? lineW * 2 : lineW;
      gfx.rect(startX * scaledTile + offsetX, py, (endX - startX) * scaledTile, lh)
         .fill({ color: isChunk ? CHUNK_LINE_COLOR : GRID_LINE_COLOR });
    }
  }

  // 드래그 선택 사각형
  if (selection.active) {
    const sx = Math.min(selection.startX, selection.endX);
    const sy = Math.min(selection.startY, selection.endY);
    const ex = Math.max(selection.startX, selection.endX) + 1;
    const ey = Math.max(selection.startY, selection.endY) + 1;
    const rx = sx * scaledTile + offsetX;
    const ry = sy * scaledTile + offsetY;
    const rw = (ex - sx) * scaledTile;
    const rh = (ey - sy) * scaledTile;
    gfx.rect(rx, ry, rw, rh)
       .fill({ color: 0xffee44, alpha: 0.15 })
       .stroke({ width: 1.5, color: 0xffee44, alpha: 0.9 });
  }

  // ── 칸 설명(`cellNoteStore`) — 사람과 AI 가 같은 칸을 가리키는 자리라 **맨 위에** 얹는다.
  //
  //    둘을 함께 지킨다: *글끼리 겹치지 않는다* 와 *글이 어느 칸의 것인지 보인다*. 그래서 칸 안에는 **번호를 늘** 찍고,
  //    글은 **자리가 날 때만** 칸에 닿는 자리(위 → 아래 → 오른쪽 → 왼쪽 → 네 귀)에 번호를 붙여 쓴다. 이미 앉은 글이나
  //    다른 설명 칸과 겹치는 자리는 건너뛰고, 자리가 없으면 글을 안 쓴다 — 번호가 목록(`CellNoteList`)과 이어 주므로
  //    어느 칸의 설명인지는 잃지 않는다. 짚고 있는 칸(정보 모달 · 설명 창이 열린 칸)의 글을 먼저 앉히고 흰색으로 그린다.
  //
  //    어디까지 그리나는 보는 사람이 고른다(`cellNoteShow` — 목록의 단추): 글까지 · 번호만(테두리와 번호) · 숨김.
  //    짚은 칸은 고른 것과 상관없이 다 그린다 — 목록이나 정보 모달에서 연 설명이 어느 칸인지 보이게.
  const { notes, focus } = useCellNoteStore.getState();
  const { cellNoteShow } = useSettingsStore.getState();
  if (notes.length > 0 && scaledTile >= 6) {
    type Rect = { x: number; y: number; w: number; h: number };
    const hit = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const cellRect = (n: { x: number; y: number }): Rect =>
      ({ x: n.x * scaledTile + offsetX, y: n.y * scaledTile + offsetY, w: scaledTile, h: scaledTile });
    const focused = (n: { x: number; y: number }) => focus.some((f) => f.x === n.x && f.y === n.y);
    const shown = (n: { x: number; y: number }) => cellNoteShow !== 'hide' || focused(n);
    const withText = (n: { x: number; y: number }) => cellNoteShow === 'all' || focused(n);
    const noteGfx = new PIXI.Graphics();
    gridContainer.addChild(noteGfx);
    const texts: PIXI.Text[] = [];
    const cells = notes.map(cellRect);

    // ① 테두리 + 칸 안 왼쪽 위의 번호 — 칸마다 하나라 서로 겹치지 않는다.
    notes.forEach((n, i) => {
      if (!shown(n)) return;
      const r = cells[i];
      const color = focused(n) ? NOTE_FOCUS_COLOR : NOTE_COLOR;
      noteGfx.rect(r.x, r.y, r.w, r.h).stroke({ width: focused(n) ? 3 : 2, color, alpha: 1 });
      if (scaledTile < 12) return;
      const num = new PIXI.Text({
        text: String(i + 1),
        style: { fontSize: Math.max(8, Math.floor(scaledTile * 0.3)), fill: BG_COLOR, fontWeight: 'bold' },
      });
      const bw = Math.max(num.width + 4, num.height);
      noteGfx.rect(r.x, r.y, bw, num.height).fill({ color, alpha: 0.95 });
      num.x = r.x + (bw - num.width) / 2;
      num.y = r.y;
      texts.push(num);
    });

    // ② 글 — 짚은 칸 먼저, 그다음 번호 순. 칸이 작아지면(축소) 글이 배치를 덮으므로 번호만 남긴다.
    if (scaledTile >= NOTE_TEXT_MIN_TILE) {
      const order = notes.map((n, i) => ({ n, i })).filter(({ n }) => withText(n))
        .sort((a, b) => Number(focused(b.n)) - Number(focused(a.n)) || a.i - b.i);
      const placed: Rect[] = [];
      for (const { n, i } of order) {
        const r = cells[i];
        const body = n.text.length > NOTE_MAX_CHARS ? `${n.text.slice(0, NOTE_MAX_CHARS - 1)}…` : n.text;
        const text = new PIXI.Text({
          text: `${i + 1} ${body}`,
          style: { fontSize: Math.max(9, Math.floor(scaledTile * 0.36)), fill: BG_COLOR, fontWeight: 'bold' },
        });
        const w = text.width + 6;
        const h = text.height + 2;
        const g = 2;
        const midX = r.x + r.w / 2 - w / 2;
        const midY = r.y + r.h / 2 - h / 2;
        // 화면 가장자리의 칸이면 위 · 아래 자리는 옆으로, 왼쪽 · 오른쪽 자리는 위아래로 밀어 화면 안에 둔다 —
        // 밀어도 칸의 열 · 행에 걸쳐 있어 그 칸의 글로 읽힌다. 그래도 화면 밖이면 그 자리는 버린다.
        const W = app.screen.width;
        const H = app.screen.height;
        const clampX = (x: number) => Math.min(Math.max(x, 0), W - w);
        const clampY = (y: number) => Math.min(Math.max(y, 0), H - h);
        const spots: Rect[] = [
          { x: clampX(midX), y: r.y - h - g, w, h },
          { x: clampX(midX), y: r.y + r.h + g, w, h },
          { x: r.x + r.w + g, y: clampY(midY), w, h },
          { x: r.x - w - g, y: clampY(midY), w, h },
          { x: r.x + r.w + g, y: r.y - h - g, w, h },
          { x: r.x - w - g, y: r.y - h - g, w, h },
          { x: r.x + r.w + g, y: r.y + r.h + g, w, h },
          { x: r.x - w - g, y: r.y + r.h + g, w, h },
        ];
        const spot = spots.find((s) =>
          s.x >= 0 && s.y >= 0 && s.x + s.w <= W && s.y + s.h <= H
          && !placed.some((p) => hit(p, s)) && !cells.some((c, k) => k !== i && shown(notes[k]) && hit(c, s)));
        if (!spot) {
          text.destroy();
          continue;
        }
        placed.push(spot);
        noteGfx.rect(spot.x, spot.y, spot.w, spot.h)
          .fill({ color: focused(n) ? NOTE_FOCUS_COLOR : NOTE_COLOR, alpha: 0.95 });
        text.x = spot.x + 3;
        text.y = spot.y + 1;
        texts.push(text);
      }
    }
    for (const t of texts) gridContainer.addChild(t);
  }

  // 자동 레이아웃 hover 미리보기 오버레이는 **없앴다**(2026-08-04). 후보 목록/트리 로그에
  // 마우스를 올렸을 때 그 후보를 반투명으로 겹쳐 보여 주던 것인데, 고를 후보가 하나뿐이라
  // 그 UI 자체가 사라졌다. 결과는 생성 즉시 그리드에 그대로 적용된다.
}

// ---------------------------------------------------------------------------
// 호버 프리뷰 렌더
// overrideType/Name/Dir 를 지정하면 store 의 선택 엔티티 대신 해당 값 사용
// ---------------------------------------------------------------------------

export function renderHoverPreview(
  cx: number,
  cy: number,
  overrideType?: EntityType,
  overrideName?: string,
  overrideDir?: Direction,
) {
  if (!pixiObjects.hoverGfx) return;
  pixiObjects.hoverGfx.clear();

  const {
    grid, viewport, tileSize,
    selectedEntityType, selectedEntityName, selectedDirection,
  } = useLayoutStore.getState();
  const { x: hx, y: hy } = canvasToGrid(cx, cy, viewport, tileSize);
  const scaledTile = tileSize * viewport.zoom;

  if (pixiObjects.coordsEl) {
    // 좌표계가 하나다 — 예전엔 `gridOriginX/Y` 를 더해 "표시 좌표"를 따로 냈다.
    // 음수 좌표를 금지하면서 그 누적이 사라졌다(사용자 결정, 2026-08-05).
    pixiObjects.coordsEl.textContent = `${hx}, ${hy}`;
    (pixiObjects.coordsEl as HTMLElement).style.display = '';
  }

  // 모듈 포트 강조는 renderGrid 가 active 모듈(이름표/본체 hover·선택) 기준으로 그린다
  // — 이름표 hover 와 본체 hover 의 강조가 완전히 동일하도록 단일 경로로 통일.

  const actualType = overrideType ?? selectedEntityType;
  const actualName = overrideName ?? selectedEntityName;
  const actualDir  = overrideDir  ?? selectedDirection;

  if (actualType === EntityType.Empty) {
    const px = hx * scaledTile + viewport.offsetX;
    const py = hy * scaledTile + viewport.offsetY;
    pixiObjects.hoverGfx
      .rect(px + 1, py + 1, scaledTile - 2, scaledTile - 2)
      .fill({ color: 0xff4444, alpha: 0.2 })
      .stroke({ width: 2, color: 0xff4444, alpha: 0.9 });
    return;
  }

  const size = getEntitySizeRotated(actualType, actualName, actualDir);
  const { x, y } = centerAnchorOrigin(hx, hy, size);
  const px = x * scaledTile + viewport.offsetX;
  const py = y * scaledTile + viewport.offsetY;
  const fw = size.width  * scaledTile - 2;
  const fh = size.height * scaledTile - 2;

  // x/y < 0 는 placeEntity 가 shift 로 처리 — 우/하 경계만 진짜 out-of-bounds
  const outOfBounds =
    x + size.width  > grid.width ||
    y + size.height > grid.height;

  let occupied = false;
  if (!outOfBounds) {
    outer:
    for (let dy = 0; dy < size.height; dy++) {
      for (let dx = 0; dx < size.width; dx++) {
        const cell = getCell(grid, x + dx, y + dy);
        // 드래그 중인 InfinityChest/Pipe 자신의 셀은 점유로 보지 않음
        if (cell?.entityId !== null && cell?.entityId !== infinityDrag.entityId) {
          occupied = true; break outer;
        }
      }
    }
  }

  // 동일 카테고리(Belt, Pipe) 위는 덮어쓰기 가능 → "막힘"으로 표시하지 않음
  const overwritable = !outOfBounds && occupied && (() => {
    for (let dy = 0; dy < size.height; dy++) {
      for (let dx = 0; dx < size.width; dx++) {
        const cell = getCell(grid, x + dx, y + dy);
        if (!cell?.entityId) return false;
        if (!isOverwriteAllowed(actualType, cell.entityType)) return false;
      }
    }
    return true;
  })();

  const placeable = !outOfBounds && (!occupied || overwritable);
  const color     = placeable ? 0x00ff66 : 0xff3333;

  const isPipePreview =
    placeable && (actualType === EntityType.Pipe || actualType === EntityType.PipeUnderground);

  if (isPipePreview) {
    const hoverConn = computeHoverPipeConnections(
      grid, useGameDataStore.getState().entityMap,
      x, y, actualType, actualDir, actualName,
    );
    drawPipeShape(
      pixiObjects.hoverGfx,
      x, y, actualType, actualDir,
      color, scaledTile, viewport.offsetX, viewport.offsetY,
      hoverConn,
    );
    pixiObjects.hoverGfx.rect(px + 1, py + 1, fw, fh).stroke({ width: 2, color, alpha: 0.6 });
  } else {
    pixiObjects.hoverGfx
      .rect(px + 1, py + 1, fw, fh)
      .fill({ color, alpha: 0.15 })
      .stroke({ width: 2, color, alpha: 0.9 });

    if (actualName) {
      drawInteractionPoints(
        pixiObjects.hoverGfx,
        x, y, actualType, actualName, actualDir,
        scaledTile, viewport.offsetX, viewport.offsetY,
        0.9,
      );
    }
  }
}

// ---------------------------------------------------------------------------
// 전체 재렌더 / 호버 초기화
// ---------------------------------------------------------------------------

export function clearHoverPreview() {
  pixiObjects.hoverGfx?.clear();
  if (pixiObjects.coordsEl) (pixiObjects.coordsEl as HTMLElement).style.display = 'none';
  inputState.lastCanvasPos = null;
}

export function renderAll() {
  renderGrid();
  if (inputState.lastCanvasPos) {
    if (infinityDrag.active) {
      renderHoverPreview(
        inputState.lastCanvasPos.cx, inputState.lastCanvasPos.cy,
        infinityDrag.entityType,
        infinityDrag.entityName ?? undefined,
        infinityDrag.entityDir,
      );
    } else {
      renderHoverPreview(inputState.lastCanvasPos.cx, inputState.lastCanvasPos.cy);
    }
  }
}
