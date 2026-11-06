/**
 * 시간 셈의 레인 자리 → 칸 좌표 — 움직임(계획 `tempPlanDocs/가동률-검사-시간-흐름/움직임.md` §3.3)이 점과 화살표를 어디에 그리나.
 *
 * 시간 셈([FlowSim](../../analysis/flow/simulate.ts))은 물건의 자리를 *레인 하나 · 칸 안에서 0 ~ 1(뒤 끝 → 앞 끝)* 로 든다.
 * 여기서 그것을 그리드 좌표(칸 단위 · 칸의 왼쪽 위가 정수)로 바꾼다. Pixi 를 모른다 — 시험으로 묶는다.
 *
 *  곧은 칸   진행 방향으로 뒤 끝에서 앞 끝까지. 레인은 가운데 줄에서 1/4 칸 옆(오른쪽 레인은 진행 방향의 오른쪽).
 *  곡선 칸   유입이 옆 하나뿐인 칸(belt-lane-semantics ⑥ — 지하벨트 칸은 예외). 들어오는 옆 칸의 가장자리에서 앞 끝까지 사분원을 따라.
 *           안쪽 레인은 반지름 1/4, 바깥은 3/4 — 시간 셈은 두 레인을 같은 길이로 셈한다(움직임.md §2 의 4).
 *  땅속 칸   시간 셈이 끼운 땅속 레인(움직임.md §2.1) — 입구 방향의 곧은 칸.
 */

import type { FlowSim } from '../../analysis/flow/simulate';
import type { LaneSide } from '../../analysis/flow/types';
import { EntityType, type Direction, type LayoutGrid } from '../../types/layout';

export interface LaneGeom {
  x: number;
  y: number;
  dir: Direction;
  side: LaneSide;
  /** 곡선 칸이면 들어오는 옆 — 진행 방향 기준 */
  turnFrom: LaneSide | null;
  /** 시간 셈이 끼운 땅속 레인 */
  hidden: boolean;
  /** 지하벨트 칸의 덮개 쪽 반 — 입구는 앞쪽 반(`front`), 출구는 뒤쪽 반(`back`) */
  cover: 'front' | 'back' | null;
}

const vec = (d: number) => (d === 4 ? { x: 1, y: 0 } : d === 8 ? { x: 0, y: 1 } : d === 12 ? { x: -1, y: 0 } : { x: 0, y: -1 });

/** 시간 셈의 레인마다(`sim.lanes` 와 같은 번호) 그리는 자리 */
export function laneGeoms(sim: FlowSim, grid: Readonly<LayoutGrid>): LaneGeom[] {
  const { belts } = sim.g;
  const base = sim.g.lanes.length;
  return sim.lanes.map((ln, l) => {
    if (l >= base) {
      const t = sim.tunnel[l - base];
      return { x: t.x, y: t.y, dir: t.dir as Direction, side: t.side, turnFrom: null, hidden: true, cover: null };
    }
    const b = belts[ln.cell];
    const cell = grid.cells[b.y * grid.width + b.x];
    const ug = cell?.entityType === EntityType.UndergroundBelt ? cell.undergroundType ?? null : null;
    let turnFrom: LaneSide | null = null;
    if (!ug && b.inflows.length === 1 && b.inflows[0].kind === 'side') {
      const from = belts[b.inflows[0].cell];
      const r = { x: -vec(b.dir).y, y: vec(b.dir).x };
      turnFrom = Math.sign(from.x - b.x) === r.x && Math.sign(from.y - b.y) === r.y ? 'right' : 'left';
    }
    return {
      x: b.x, y: b.y, dir: b.dir, side: ln.side, turnFrom, hidden: false,
      cover: ug === 'input' ? 'front' : ug === 'output' ? 'back' : null,
    };
  });
}

/** 물건이 서는 줄 — 벨트 가운데 줄에서 레인 쪽으로 1/4 칸 */
export const ITEM_OFFSET = 0.25;
/** 레인 화살표의 줄 — 레인의 바깥 가장자리 쪽(물건 점과 겹치지 않게 — 움직임.md §3.3.1) */
export const ARROW_OFFSET = 0.42;

/**
 * 레인 위 자리 p(0 뒤 끝 ~ 1 앞 끝)의 좌표와 그 자리의 진행 방향(단위 벡터). `offset` 은 벨트 가운데 줄에서 레인 쪽으로 떨어진 거리 —
 * 물건은 `ITEM_OFFSET`, 화살표는 `ARROW_OFFSET`.
 */
export function lanePoint(gm: LaneGeom, p: number, offset = ITEM_OFFSET): { x: number; y: number; dx: number; dy: number } {
  const f = vec(gm.dir);
  const r = { x: -f.y, y: f.x };
  const cx = gm.x + 0.5, cy = gm.y + 0.5;
  const s = gm.side === 'right' ? 1 : -1;
  if (!gm.turnFrom) {
    return { x: cx + (p - 0.5) * f.x + offset * s * r.x, y: cy + (p - 0.5) * f.y + offset * s * r.y, dx: f.x, dy: f.y };
  }
  // 왼쪽에서 들어오면 앞 왼쪽 모서리가 중심(왼쪽 레인이 안쪽), 오른쪽에서 들어오면 앞 오른쪽 모서리(오른쪽 레인이 안쪽)
  const k = gm.turnFrom === 'left' ? -1 : 1;
  const ox = cx + 0.5 * k * r.x + 0.5 * f.x, oy = cy + 0.5 * k * r.y + 0.5 * f.y;
  const inner = gm.side === gm.turnFrom;
  const R = inner ? 0.5 - offset : 0.5 + offset;
  const phi = (p * Math.PI) / 2;
  const c = Math.cos(phi), sn = Math.sin(phi);
  // 중심에서 본 방향 — 뒤(−f)에서 시작해 들어온 쪽의 반대 옆(−k·r)으로 돈다
  const ux = -c * f.x - sn * k * r.x, uy = -c * f.y - sn * k * r.y;
  return { x: ox + R * ux, y: oy + R * uy, dx: sn * f.x - c * k * r.x, dy: sn * f.y - c * k * r.y };
}

/** 지하벨트 칸에서 p 가 덮개 밑인가 */
export function underCover(gm: LaneGeom, p: number): boolean {
  return gm.cover === 'front' ? p > 0.5 : gm.cover === 'back' ? p < 0.5 : false;
}
