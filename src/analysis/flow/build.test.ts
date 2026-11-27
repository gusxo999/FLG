/**
 * 가동률 분석 — **의도**를 시험한다(스냅샷 수치가 아니다).
 *
 * 좌표 그림에서 인서터 방향은 **픽업 방향**이다(향한 쪽에서 집고 반대쪽에 놓는다).
 */

import { describe, expect, it } from 'vitest';
import { analyzeLayout, machineVerdictAt } from './build';
import type { FlowCtx, FlowResult, MachineVerdict } from './types';
import {
  EntityType,
  createEmptyGrid,
  getCell,
  type Direction,
  type LayoutGrid,
} from '../../types/layout';
import type { Entity, Module, Recipe } from '../../types/gameData';
import type { InfinitySettings } from '../../types/blueprint';

// ─────────────────────────────────────────────────────────────────────────────
// 픽스처
// ─────────────────────────────────────────────────────────────────────────────

const ent = (name: string, extra: Partial<Entity> = {}): Entity =>
  ({ id: 1, name, localised_name: name, type: 'test', tile_width: 1, tile_height: 1, ...extra }) as Entity;

const item = (name: string, amount: number) => ({ name, amount, type: 'item' as const });
const recipe = (name: string, ingredients: Recipe['ingredients'], products: Recipe['products'], time = 1): Recipe =>
  ({ id: 1, name, localised_name: name, category: 'crafting', energy_required: time, ingredients, products }) as Recipe;

/** 벨트 15/s → 레인 7.5/s · 느린 벨트 2/s → 레인 1/s. */
const ENTITIES: Entity[] = [
  ent('transport-belt', { belt_speed: 15 / 480 }),
  ent('slow-belt', { belt_speed: 2 / 480 }),
  ent('underground-belt', { belt_speed: 15 / 480 }),
  ent('assembler', { crafting_speed: 1, tile_width: 3, tile_height: 3 }),
  ent('lab', { tile_width: 3, tile_height: 3 }),
  ent('inserter'),
  ent('slow-inserter'),
  ent('unscaled-inserter'),
];

const RECIPES: Recipe[] = [
  recipe('gear', [item('plate', 2)], [item('gear', 1)]),                 // plate 2/s → gear 1/s
  recipe('widget', [item('gear', 1)], [item('widget', 1)], 2),           // gear 0.5/s → widget 0.5/s
  recipe('rod', [item('gear', 1)], [item('rod', 1)]),                    // gear 1/s → rod 1/s
  recipe('rodbox', [item('rod', 1)], [item('rodbox', 1)]),               // rod 1/s → rodbox 1/s
  recipe('eat', [item('plate', 1)], [item('crumb', 1)]),                 // plate 1/s
  recipe('fast-eat', [item('plate', 1)], [item('crumb', 1)], 0.5),       // plate 2/s
  recipe('circuit', [item('plate', 1), item('cable', 3)], [item('circuit', 1)]), // plate 1/s · cable 3/s
  recipe('mystery', [item('plate', 1)], [{ name: 'dust', type: 'item' }]),       // 수율 미상
  recipe('plastic', [item('coal', 1), { name: 'gas', amount: 20, type: 'fluid' }], [item('plastic', 2)]),
  recipe('trio', [item('plate', 1)], [item('trio', 3)]),                 // plate 1/s → trio 3/s
  recipe('gulp', [item('plate', 4)], [item('crumb', 1)]),                // plate 4/s
];

function makeCtx(): FlowCtx {
  return {
    entityMap: new Map(ENTITIES.map((e) => [e.name, e])),
    recipeMap: new Map(RECIPES.map((r) => [r.name, r])),
    moduleMap: new Map<string, Module>(),
    // 인서터는 저울을 override 로 고정한다(프로토타입 회전 속도 없이도 결정적).
    inserterOverrides: { inserter: { throughput: 4 }, 'slow-inserter': { throughput: 1 } },
  };
}

let nextId = 0;

function put(grid: LayoutGrid, x: number, y: number, patch: Record<string, unknown>) {
  Object.assign(getCell(grid, x, y)!, { entityId: `t${nextId++}`, isOrigin: true, direction: 0, ...patch });
}

function belt(grid: LayoutGrid, x: number, y: number, dir: Direction, name = 'transport-belt') {
  put(grid, x, y, { entityType: EntityType.Belt, entityName: name, direction: dir });
}
function beltRow(grid: LayoutGrid, y: number, x1: number, x2: number, name = 'transport-belt') {
  for (let x = x1; x <= x2; x++) belt(grid, x, y, 4, name);
}
/** 공급 상자 — `at-least` 필터(자동 배치가 합성하는 모양). */
function supply(grid: LayoutGrid, x: number, y: number, it: string) {
  put(grid, x, y, {
    entityType: EntityType.InfinityChest, entityName: 'infinity-chest',
    infinitySettings: { remove_unfiltered_items: false, filters: [{ name: it, count: 100, mode: 'at-least', index: 1 }] } as InfinitySettings,
  });
}
/** 회수 상자 — `remove_unfiltered_items`. */
function sink(grid: LayoutGrid, x: number, y: number) {
  put(grid, x, y, {
    entityType: EntityType.InfinityChest, entityName: 'infinity-chest',
    infinitySettings: { remove_unfiltered_items: true, filters: [] } as InfinitySettings,
  });
}
function arm(grid: LayoutGrid, x: number, y: number, pickDir: Direction, name = 'inserter') {
  put(grid, x, y, { entityType: EntityType.Inserter, entityName: name, direction: pickDir });
}
function machine(grid: LayoutGrid, ox: number, oy: number, rec: string | undefined, name = 'assembler', type: EntityType = EntityType.Assembler) {
  const id = `m${nextId++}`;
  for (let dx = 0; dx < 3; dx++) {
    for (let dy = 0; dy < 3; dy++) {
      Object.assign(getCell(grid, ox + dx, oy + dy)!, {
        entityId: id, entityName: name, entityType: type, direction: 0,
        tileOffset: { x: dx, y: dy }, isOrigin: dx === 0 && dy === 0,
        recipe: dx === 0 && dy === 0 ? rec : undefined,
      });
    }
  }
}

/** 머신 (ox,oy) 왼쪽 가운데로 공급 상자를 직결한다: 상자(ox-2) → 팔(ox-1, W 집기) → 머신. */
function feedLeft(grid: LayoutGrid, ox: number, oy: number, it: string, armName = 'inserter') {
  supply(grid, ox - 2, oy + 1, it);
  arm(grid, ox - 1, oy + 1, 12, armName);
}
/** 머신 (ox,oy) 오른쪽 가운데로 회수 상자를 직결한다: 머신 → 팔(ox+3, W 집기) → 상자(ox+4). */
function drainRight(grid: LayoutGrid, ox: number, oy: number, armName = 'inserter') {
  arm(grid, ox + 3, oy + 1, 12, armName);
  sink(grid, ox + 4, oy + 1);
}

const at = (r: FlowResult, x: number, y: number): MachineVerdict => machineVerdictAt(r, x, y)!;

// ─────────────────────────────────────────────────────────────────────────────
// 시험
// ─────────────────────────────────────────────────────────────────────────────

describe('analyzeLayout — 머신 가동률', () => {
  it('① 공급 = 소비인 머신은 100%', () => {
    const grid = createEmptyGrid(12, 10);
    machine(grid, 3, 3, 'gear');
    feedLeft(grid, 3, 3, 'plate');
    drainRight(grid, 3, 3);
    const v = at(analyzeLayout(grid, makeCtx()), 3, 3);
    expect(v.state).toBe('full');
    expect(v.u).toBeCloseTo(1);
    expect(v.inputs).toEqual([{ item: 'plate', got: 2, need: 2 }]);
  });

  /**
   * P(gear 1/s) ─▶ 벨트 ─▶ Q(widget, gear 0.5/s)
   *
   *   y=4..6  P (2,4)            y=8  벨트 → → → (x=1..12, 막다른 끝)
   *   y=7     P 출력 팔 (3,7) N    y=9  Q 입력 팔 (9,9) N  ·  Q (8,10)
   */
  function overproduce(): LayoutGrid {
    const grid = createEmptyGrid(16, 16);
    machine(grid, 2, 4, 'gear');
    feedLeft(grid, 2, 4, 'plate');
    arm(grid, 3, 7, 0);
    beltRow(grid, 8, 1, 12);
    arm(grid, 9, 9, 0);
    machine(grid, 8, 10, 'widget');
    drainRight(grid, 8, 10);
    return grid;
  }

  it('② 과잉 생산 → 생산자가 미달(출력 막힘) · 소비자는 100%', () => {
    const r = analyzeLayout(overproduce(), makeCtx());
    const p = at(r, 2, 4);
    const q = at(r, 8, 10);
    expect(q.state).toBe('full');
    expect(p.state).toBe('short');
    expect(p.u).toBeCloseTo(0.5);
    expect(p.limit).toEqual({ side: 'output', item: 'gear', by: 'belt' });
  });

  it('② 대조 — 막다른 끝에 회수를 붙이면 생산자도 100% (정체가 풀린다)', () => {
    const grid = overproduce();
    arm(grid, 12, 7, 8); // (12,8) 에서 집어 북쪽 (12,6) 에
    sink(grid, 12, 6);
    const r = analyzeLayout(grid, makeCtx());
    expect(at(r, 2, 4).state).toBe('full');
  });

  /**
   * 느린 벨트(레인 1/s) 에 공급 팔 둘 — 소비자 fast-eat 은 판 2/s.
   * 팔이 **같은 쪽**이면 둘 다 먼 레인 하나에 실어 1/s, **양쪽**이면 두 레인에 실어 2/s.
   */
  function laneGrid(bothSides: boolean): LayoutGrid {
    const grid = createEmptyGrid(16, 16);
    beltRow(grid, 5, 1, 10, 'slow-belt');
    supply(grid, 2, 3, 'plate');
    arm(grid, 2, 4, 0); // 북쪽에서 → 먼(남) 레인
    if (bothSides) {
      supply(grid, 4, 7, 'plate');
      arm(grid, 4, 6, 8); // 남쪽에서 → 먼(북) 레인
    } else {
      supply(grid, 4, 3, 'plate');
      arm(grid, 4, 4, 0);
    }
    arm(grid, 8, 6, 0); // (8,5) 에서 집어 (8,7) 머신에
    machine(grid, 7, 7, 'fast-eat');
    drainRight(grid, 7, 7);
    return grid;
  }

  it('③ 한쪽 팔들이 싣는 줄은 벨트 절반에서 막힌다 → 소비자 미달', () => {
    const r = analyzeLayout(laneGrid(false), makeCtx());
    const v = at(r, 7, 7);
    expect(v.state).toBe('short');
    expect(v.u).toBeCloseTo(0.5);
    expect(v.limit).toEqual({ side: 'input', item: 'plate', by: 'belt' });
    const cell = r.belts.get('6,5')!;
    expect(cell.lanes.right.rate).toBeCloseTo(1);
    expect(cell.lanes.right.saturated).toBe(true);
    expect(cell.lanes.left.rate).toBeCloseTo(0);
  });

  it('③ 대조 — 양쪽에서 실으면 두 레인이 차서 100%', () => {
    const r = analyzeLayout(laneGrid(true), makeCtx());
    expect(at(r, 7, 7).state).toBe('full');
  });

  /**
   * 본선(느린 벨트, y=5, 동쪽) 오른(남) 레인을 P1 이 채운다. P2 는 남쪽 지선(x=6, 북쪽으로)에서
   * 본선 (6,5) 로 **옆에서** 올라탄다 — 닿은 쪽이 남쪽이라 오른 레인으로 접힌다(③). 본선에 뒤
   * 유입이 있으니 직진이 먼저다(⑦).
   */
  function mergeGrid(withP1: boolean): LayoutGrid {
    const grid = createEmptyGrid(16, 12);
    beltRow(grid, 5, 0, 12, 'slow-belt');
    machine(grid, 2, 1, 'gear');
    feedLeft(grid, 2, 1, 'plate');
    if (withP1) arm(grid, 3, 4, 0); // (3,3) P1 → (3,5) 본선, 북쪽에서 → 먼(남=오른) 레인
    for (let y = 6; y <= 8; y++) belt(grid, 6, y, 0, 'slow-belt');
    machine(grid, 8, 6, 'gear');
    arm(grid, 7, 7, 4); // (8,7) P2 → (6,7) 지선
    supply(grid, 12, 7, 'plate');
    arm(grid, 11, 7, 4);
    arm(grid, 11, 4, 8); // (11,5) 에서 집어 (11,3) 회수에
    sink(grid, 11, 3);
    return grid;
  }

  it('④ 합류 칸에서 직진이 레인을 채우면 옆 유입의 생산자가 미달', () => {
    const r = analyzeLayout(mergeGrid(true), makeCtx());
    expect(at(r, 2, 1).state).toBe('full');
    const p2 = at(r, 8, 6);
    expect(p2.state).toBe('short');
    expect(p2.u).toBeCloseTo(0);
    expect(p2.limit).toEqual({ side: 'output', item: 'gear', by: 'belt' });
  });

  it('④ 대조 — 직진이 비면 옆 유입이 100%', () => {
    const r = analyzeLayout(mergeGrid(false), makeCtx());
    expect(at(r, 8, 6).state).toBe('full');
  });

  /**
   * circuit 머신(plate 1/s · cable 3/s) 이 두 벨트에서 제 재료를 각각 받는다.
   *   y=1 판 벨트 ← 공급 팔 (2,0)   ·   y=9 선 벨트 ← 공급 팔 (2,10)
   *   머신 (4,4)~(6,6) · 판 팔 (5,2)→(5,3)?  — 판 팔은 (5,3) 에서 N 집기: (5,2) 벨트…
   */
  function circuitGrid(): LayoutGrid {
    const grid = createEmptyGrid(14, 14);
    beltRow(grid, 2, 1, 8);
    supply(grid, 2, 0, 'plate');
    arm(grid, 2, 1, 0);          // (2,0) → (2,2)
    arm(grid, 5, 3, 0);          // (5,2) 판 벨트 → (5,4) 머신
    machine(grid, 4, 4, 'circuit');
    arm(grid, 5, 7, 8);          // (5,8) 선 벨트 → (5,6) 머신
    beltRow(grid, 8, 1, 8);
    supply(grid, 2, 10, 'cable');
    arm(grid, 2, 9, 8);          // (2,10) → (2,8)
    drainRight(grid, 4, 4);
    return grid;
  }

  // 옛 beltFlow 는 같은 그리드의 선 벨트 집기를 **첫 재료(판) 율 1/s** 로 잡았다(결함 ㉡, 2026-09-22 삭제 직전 시험으로 확인).
  it('⑤ 다재료 머신은 벨트에 실린 것으로 제 재료를 고른다', () => {
    const grid = circuitGrid();
    const r = analyzeLayout(grid, makeCtx());
    const v = at(r, 4, 4);
    expect(v.state).toBe('full');
    expect(v.inputs).toEqual(expect.arrayContaining([
      { item: 'plate', got: 1, need: 1 },
      { item: 'cable', got: 3, need: 3 },
    ]));
    const cableTap = r.belts.get('5,8')!.taps.find((t) => t.kind === 'pick')!;
    expect(cableTap.rate).toBeCloseTo(3);
  });

  /** A(gear) → B(rod) → C(rodbox) 직결. 공급 팔·회수 팔 이름으로 병목을 고른다. */
  function chainGrid(feedArm: string, drainArm: string): LayoutGrid {
    const grid = createEmptyGrid(20, 8);
    machine(grid, 2, 2, 'gear');
    feedLeft(grid, 2, 2, 'plate', feedArm);
    arm(grid, 5, 3, 12);         // (4,3) A → (6,3) B
    machine(grid, 6, 2, 'rod');
    arm(grid, 9, 3, 12);         // (8,3) B → (10,3) C
    machine(grid, 10, 2, 'rodbox');
    drainRight(grid, 10, 2, drainArm);
    return grid;
  }

  it('⑥ 굶주림이 사슬을 타고 번진다 — A 가 굶으면 B·C 까지', () => {
    const r = analyzeLayout(chainGrid('slow-inserter', 'inserter'), makeCtx());
    const a = at(r, 2, 2);
    expect(a.u).toBeCloseTo(0.5);
    expect(a.limit).toEqual({ side: 'input', item: 'plate', by: 'arms' });
    expect(at(r, 6, 2).u).toBeCloseTo(0.5);
    expect(at(r, 10, 2).u).toBeCloseTo(0.5);
    expect(at(r, 10, 2).limit?.side).toBe('input');
  });

  it('⑦ 정체가 거꾸로 번진다 — C 의 출력이 막히면 B·A 까지', () => {
    const grid = chainGrid('inserter', 'slow-inserter');
    // C 의 회수 팔을 0.5/s 로 — slow-inserter 는 1/s 라 하나 더 느리게 덮어쓴다.
    const ctx = makeCtx();
    ctx.inserterOverrides = { ...ctx.inserterOverrides, 'slow-inserter': { throughput: 0.5 } };
    const r = analyzeLayout(grid, ctx);
    expect(at(r, 10, 2).u).toBeCloseTo(0.5);
    expect(at(r, 10, 2).limit).toEqual({ side: 'output', item: 'rodbox', by: 'arms' });
    expect(at(r, 6, 2).u).toBeCloseTo(0.5);
    expect(at(r, 2, 2).u).toBeCloseTo(0.5);
    expect(at(r, 2, 2).limit?.side).toBe('output');
  });

  /**
   * 느린 벨트(레인 1/s) 한 줄에 소비자 둘(각 1/s) — 모자란 것은 **줄**이다.
   * 공급 팔로는 모자람을 못 만든다: 바깥 공급 상자의 팔은 벨트 한 줄 운반량으로 본다(사용자 결정).
   */
  function priorityGrid(): LayoutGrid {
    const grid = createEmptyGrid(20, 12);
    beltRow(grid, 2, 1, 16, 'slow-belt');
    supply(grid, 2, 0, 'plate');
    arm(grid, 2, 1, 0);
    arm(grid, 5, 3, 0);          // (5,2) → (5,4) Q1
    machine(grid, 4, 4, 'eat');
    drainRight(grid, 4, 4);
    arm(grid, 12, 3, 0);         // (12,2) → (12,4) Q2
    machine(grid, 11, 4, 'eat');
    drainRight(grid, 11, 4);
    return grid;
  }

  it('⑧ 같은 줄의 상류 소비자가 먼저 채워진다', () => {
    const r = analyzeLayout(priorityGrid(), makeCtx());
    const q1 = at(r, 4, 4);
    const q2 = at(r, 11, 4);
    expect(q1.state).toBe('full');
    expect(q2.u).toBeCloseTo(0);
    expect(q2.limit).toEqual({ side: 'input', item: 'plate', by: 'belt' });
  });

  it('⑨ 아무것도 안 이어진 머신은 0% — 팔이 없으니 까닭은 arms', () => {
    const grid = createEmptyGrid(8, 8);
    machine(grid, 2, 2, 'gear');
    const v = at(analyzeLayout(grid, makeCtx()), 2, 2);
    expect(v.state).toBe('short');
    expect(v.u).toBe(0);
    expect(v.limit).toEqual({ side: 'input', item: 'plate', by: 'arms' });
  });
});

describe('analyzeLayout — ⑩ 판정 불가', () => {
  it('레시피가 없으면 no-recipe · 가동률은 NaN', () => {
    const grid = createEmptyGrid(10, 8);
    machine(grid, 3, 2, undefined);
    const v = at(analyzeLayout(grid, makeCtx()), 3, 2);
    expect(v.state).toBe('unknown');
    expect(v.unknown).toEqual(['no-recipe']);
    expect(Number.isNaN(v.u)).toBe(true);
  });

  it('연구실은 kind', () => {
    const grid = createEmptyGrid(10, 8);
    machine(grid, 3, 2, undefined, 'lab', EntityType.Lab);
    expect(at(analyzeLayout(grid, makeCtx()), 3, 2).unknown).toEqual(['kind']);
  });

  it('수율 미상 산출은 비율에서 빠지고 yield — 나머지가 충분하면 판정 불가', () => {
    const grid = createEmptyGrid(12, 8);
    machine(grid, 3, 2, 'mystery');
    feedLeft(grid, 3, 2, 'plate');
    drainRight(grid, 3, 2);
    const v = at(analyzeLayout(grid, makeCtx()), 3, 2);
    expect(v.state).toBe('unknown');
    expect(v.unknown).toEqual(['yield']);
  });

  it('저울 없는 팔은 무한으로 가정하고 scale — 충분하면 판정 불가', () => {
    const grid = createEmptyGrid(12, 8);
    machine(grid, 3, 2, 'gear');
    feedLeft(grid, 3, 2, 'plate', 'unscaled-inserter');
    drainRight(grid, 3, 2);
    const v = at(analyzeLayout(grid, makeCtx()), 3, 2);
    expect(v.state).toBe('unknown');
    expect(v.unknown).toEqual(['scale']);
  });

  it('유체 상자 연결을 모르는데 아이템이 충분하면 fluid 로 판정 불가', () => {
    const grid = createEmptyGrid(12, 8);
    machine(grid, 3, 2, 'plastic');
    feedLeft(grid, 3, 2, 'coal');
    drainRight(grid, 3, 2);
    const v = at(analyzeLayout(grid, makeCtx()), 3, 2);
    expect(v.state).toBe('unknown');
    expect(v.unknown).toEqual(['fluid']);
  });

  it('유체 상자 연결을 몰라도 아이템이 모자라면 미달이 확정이다 — 낙관 가정 아래서도 모자라므로', () => {
    const grid = createEmptyGrid(12, 8);
    machine(grid, 3, 2, 'plastic');
    feedLeft(grid, 3, 2, 'coal', 'slow-inserter');
    const ctx = makeCtx();
    ctx.inserterOverrides = { ...ctx.inserterOverrides, 'slow-inserter': { throughput: 0.25 } };
    drainRight(grid, 3, 2);
    const v = at(analyzeLayout(grid, ctx), 3, 2);
    expect(v.state).toBe('short');
    expect(v.u).toBeCloseTo(0.25);
    expect(v.unknown).toEqual(['fluid']);
  });

  it('율을 모르는 머신과 벨트를 나눠 쓰면 assumed', () => {
    const grid = createEmptyGrid(16, 12);
    beltRow(grid, 2, 1, 14);
    supply(grid, 2, 0, 'plate');
    arm(grid, 2, 1, 0);
    arm(grid, 5, 3, 0);
    machine(grid, 4, 4, undefined);
    arm(grid, 11, 3, 0);
    machine(grid, 10, 4, 'eat');
    drainRight(grid, 10, 4);
    const r = analyzeLayout(grid, makeCtx());
    expect(at(r, 10, 4).assumed).toBe(true);
    expect(at(r, 10, 4).state).toBe('full');
  });
});

describe('analyzeLayout — ⑪ 벨트 칸 흐름(옛 beltFlow 시험의 의도를 정상상태로)', () => {
  it('투입기 지점마다 흐름량이 달라진다 — 드랍 둘 + 픽업 둘', () => {
    // 느린 벨트(레인 1/s) — 바깥 공급 팔이 벨트 운반량이라 **눈금은 레인과 집기가 만든다**.
    const grid = createEmptyGrid(14, 10);
    beltRow(grid, 5, 1, 10, 'slow-belt');
    supply(grid, 2, 3, 'plate');
    arm(grid, 2, 4, 0);          // 북쪽에서 → 오른 레인(1/s 까지)
    supply(grid, 5, 7, 'plate');
    arm(grid, 5, 6, 8);          // 남쪽에서 → 왼 레인(1/s 까지)
    arm(grid, 7, 4, 8, 'slow-inserter'); // −1 @ x=7 → 회수 (7,3)
    sink(grid, 7, 3);
    arm(grid, 9, 4, 8);          // 남은 것 전부 @ x=9 → 회수 (9,3)
    sink(grid, 9, 3);
    const r = analyzeLayout(grid, makeCtx());
    const flow = (x: number) => {
      const c = r.belts.get(`${x},5`)!;
      return c.lanes.left.rate + c.lanes.right.rate;
    };
    expect(flow(3)).toBeCloseTo(1);
    expect(flow(6)).toBeCloseTo(2);
    expect(flow(8)).toBeCloseTo(1);
    expect(flow(10)).toBeCloseTo(0); // 마지막 픽업 뒤는 비어 있다(정상상태)
    expect(r.belts.get('3,5')!.lanes.right.items).toEqual([{ item: 'plate', rate: 1 }]);
  });

  it('하류에 소비가 없으면 투입이 막힌다 — 옛 beltFlow 는 여기서 4/s 가 흐른다고 했다(결함 ㉢)', () => {
    const grid = createEmptyGrid(14, 8);
    beltRow(grid, 5, 1, 10);
    supply(grid, 2, 3, 'plate');
    arm(grid, 2, 4, 0);
    const r = analyzeLayout(grid, makeCtx());
    expect(r.belts.get('6,5')!.lanes.right.rate).toBe(0);
    const tap = r.belts.get('2,5')!.taps[0];
    expect(tap.rate).toBe(0);
    // 넣으려던 양 = 레인 한 줄(바깥 공급 팔은 벨트 운반량이라 팔이 상한이 아니다).
    expect(tap.refused).toBeCloseTo(7.5);
  });

  it('머신 생산율이 인서터 처리량보다 작으면 머신율로 캡', () => {
    const grid = createEmptyGrid(14, 10);
    beltRow(grid, 5, 1, 10);
    machine(grid, 3, 1, 'gear');
    feedLeft(grid, 3, 1, 'plate');
    arm(grid, 4, 4, 0);          // (4,3) 머신 → (4,5)
    arm(grid, 9, 4, 8);
    sink(grid, 9, 3);
    const r = analyzeLayout(grid, makeCtx());
    expect(r.belts.get('6,5')!.lanes.right.rate).toBeCloseTo(1);
    expect(r.belts.get('6,5')!.lanes.right.items[0].item).toBe('gear');
  });

  it('지하벨트 페어를 건너 흐름이 이어진다', () => {
    const grid = createEmptyGrid(14, 8);
    belt(grid, 1, 5, 4);
    put(grid, 2, 5, { entityType: EntityType.UndergroundBelt, entityName: 'underground-belt', direction: 4, undergroundType: 'input' });
    put(grid, 5, 5, { entityType: EntityType.UndergroundBelt, entityName: 'underground-belt', direction: 4, undergroundType: 'output' });
    beltRow(grid, 5, 6, 9);
    supply(grid, 1, 3, 'copper');
    arm(grid, 1, 4, 0);
    arm(grid, 8, 4, 8);
    sink(grid, 8, 3);
    const r = analyzeLayout(grid, makeCtx());
    expect(r.belts.get('6,5')!.lanes.right.rate).toBeCloseTo(4);
    expect(r.belts.get('6,5')!.lanes.right.items[0].item).toBe('copper');
  });

  it('레인 용량으로 막히고 saturated — 둘째 드랍은 거절된다', () => {
    const grid = createEmptyGrid(14, 8);
    beltRow(grid, 5, 1, 10, 'slow-belt');
    supply(grid, 2, 3, 'plate');
    arm(grid, 2, 4, 0);
    supply(grid, 5, 3, 'plate');
    arm(grid, 5, 4, 0);
    arm(grid, 8, 4, 8);
    sink(grid, 8, 3);
    const r = analyzeLayout(grid, makeCtx());
    const lane = r.belts.get('7,5')!.lanes.right;
    expect(lane.rate).toBeCloseTo(1);
    expect(lane.capacity).toBeCloseTo(1);
    expect(lane.saturated).toBe(true);
    expect(r.belts.get('5,5')!.taps.find((t) => t.kind === 'drop')!.rate).toBeCloseTo(0);
  });

  it('side-load 합류: 두 상류가 각자의 레인으로 더해진다', () => {
    // 느린 벨트(레인 1/s) — 두 줄이 각자 1/s 를 싣는다(바깥 공급 팔은 벨트 운반량이라 안 깎는다).
    const grid = createEmptyGrid(14, 10);
    beltRow(grid, 5, 1, 9, 'slow-belt');
    for (let y = 2; y <= 4; y++) belt(grid, 3, y, 8, 'slow-belt'); // 지선 남향 → (3,5) 에 북쪽에서 옆 유입
    supply(grid, 1, 3, 'plate');
    arm(grid, 1, 4, 0);          // 본선 (1,5), 북쪽에서 → 오른(남) 레인
    supply(grid, 1, 2, 'plate');
    arm(grid, 2, 2, 12);         // 지선 (3,2)
    arm(grid, 7, 6, 0);          // (7,5) 에서 집어 (7,7) 회수에
    sink(grid, 7, 7);
    arm(grid, 8, 4, 8);          // 한 팔(4/s)로는 8/s 를 못 받으니 하나 더
    sink(grid, 8, 3);
    const r = analyzeLayout(grid, makeCtx());
    const c = r.belts.get('5,5')!;
    expect(c.lanes.right.rate).toBeCloseTo(1); // 본선 직진
    expect(c.lanes.left.rate).toBeCloseTo(1);  // 지선은 닿은(북=왼) 레인으로 접힌다
  });
});

/**
 * 끊김 — 풀이가 **조용히 건너뛰는** 그리드 사실. 머신 판정에는 0 만 남고 까닭은 *"벨트가 덜 준다"* ·
 * *"팔이 모자란다"* 라, 어디서 끊겼는지는 `breaks` 가 아니면 안 보인다(2026-09-25 실측: 외곽 경로가 포트
 * 벨트에 정면으로 닿고 링크 셋이 인서터만 남긴 채 사라졌는데 `flg.check()` 는 통과였다).
 *
 *   y=3  공급 상자 (2,3)        y=5  벨트 → → → → (x=1..4) · (5,5) 는 시험마다 다르다
 *   y=4  공급 팔 (2,4) N        y=6  소비 팔 (5,6) N  ·  y=7..9 머신 eat (4,7)
 */
describe('analyzeLayout — ⑫ 끊김', () => {
  function line(end: 'same' | 'opposite' | 'none'): LayoutGrid {
    const grid = createEmptyGrid(16, 16);
    supply(grid, 2, 3, 'plate');
    arm(grid, 2, 4, 0);
    beltRow(grid, 5, 1, 4);
    if (end !== 'none') belt(grid, 5, 5, end === 'same' ? 4 : 12);
    arm(grid, 5, 6, 0);
    machine(grid, 4, 7, 'eat');
    drainRight(grid, 4, 7);
    return grid;
  }

  it('정면으로 마주 본 벨트는 아이템이 안 건너간다 — 머신 0% · 쌍 하나로 적힌다', () => {
    const r = analyzeLayout(line('opposite'), makeCtx());
    expect(at(r, 4, 7).u).toBe(0);
    expect(r.breaks.headOn).toHaveLength(1);
    const pair = [r.breaks.headOn[0].a, r.breaks.headOn[0].b].map((p) => `${p.x},${p.y}`).sort();
    expect(pair).toEqual(['4,5', '5,5']);
  });

  it('정면 대조 — 끝 칸이 같은 방향이면 100% · 끊김 없음', () => {
    const r = analyzeLayout(line('same'), makeCtx());
    expect(at(r, 4, 7).state).toBe('full');
    expect(r.breaks).toEqual({ deadArms: [], headOn: [] });
  });

  it('집는 칸이 빈 팔은 풀이에서 빠지지만 끊김에는 남는다', () => {
    const r = analyzeLayout(line('none'), makeCtx());
    expect(at(r, 4, 7).u).toBe(0);
    expect(r.breaks.deadArms).toEqual([
      expect.objectContaining({ x: 5, y: 6, ends: [{ end: 'pick', x: 5, y: 5, found: EntityType.Empty }] }),
    ]);
  });
});

/**
 * ⑬ **바깥 공급 팔은 벨트 한 줄 운반량으로 본다**(사용자 결정 2026-09-28 · `flow-model` §2.6).
 *
 * 블루프린트 그대로면 그 팔이 병목이지만, 사용자는 **자기 외부 입력을 바깥 상자에 잇는다** — 그러니
 * 검사가 그 팔 때문에 머신을 빨갛게 칠하면 거짓 경보다. 안쪽에 갇힌 상자는 그 근거가 없으므로 예외다.
 */
describe('analyzeLayout — ⑬ 바깥 공급 팔 가정', () => {
  /** 상자 (1,1) → 팔 (1,2) → 벨트 y=3 → 팔 (5,4) → 머신 (4,5) gear(판 2/s). */
  function supplyLine(): LayoutGrid {
    const grid = createEmptyGrid(14, 12);
    supply(grid, 1, 1, 'plate');
    arm(grid, 1, 2, 0, 'slow-inserter');   // 프로토타입 저울로는 1/s — 수요(2/s)의 절반
    beltRow(grid, 3, 1, 6);
    arm(grid, 5, 4, 0);
    machine(grid, 4, 5, 'gear');
    drainRight(grid, 4, 5);
    return grid;
  }

  it('느린 팔이 물고 있어도 100% — 줄이 감당하면 바깥은 병목이 아니다', () => {
    const r = analyzeLayout(supplyLine(), makeCtx());
    const v = at(r, 4, 5);
    expect(v.state).toBe('full');
    expect(v.inputs).toEqual([{ item: 'plate', got: 2, need: 2 }]);
  });

  it('대조 — 그 상자가 안쪽에 갇혀 있으면 가정이 안 걸린다(프로토타입 저울 1/s → 50%)', () => {
    const r = analyzeLayout(supplyLine(), { ...makeCtx(), interiorBbox: { x: 0, y: 0, w: 14, h: 12 } });
    const v = at(r, 4, 5);
    expect(v.u).toBeCloseTo(0.5);
    // 까닭은 **줄**이다 — 머신 제 팔(4/s)은 놀고, 모자란 것은 줄에 실린 양이다(그 상자의 팔이 1/s).
    expect(v.limit).toEqual({ side: 'input', item: 'plate', by: 'belt' });
    // bbox 가 그리드 전체라 회수 상자도 갇힌 것이 된다 — 공급 쪽이 들어 있는지만 본다.
    expect(v.portFail).toEqual(expect.arrayContaining([
      expect.objectContaining({ role: 'input', chest: { x: 1, y: 1 } }),
    ]));
  });

  it('대조 — 줄이 모자라면 여전히 미달이다(가정이 레인까지 지우지는 않는다)', () => {
    const grid = supplyLine();
    for (let x = 1; x <= 6; x++) getCell(grid, x, 3)!.entityName = 'slow-belt'; // 레인 1/s
    const v = at(analyzeLayout(grid, makeCtx()), 4, 5);
    expect(v.u).toBeCloseTo(0.5);
    expect(v.limit).toEqual({ side: 'input', item: 'plate', by: 'belt' });
  });
});

/**
 * ⑭ **갇힌 상자 — 밖과 안 이어진 포트는 머신의 실패다**(사용자 결정 2026-09-28).
 *
 * 무한상자는 게임에서 무한히 대 주고 받아 주므로 가동률은 100% 로 나온다. 그런데 그 상자가
 * 블루프린트 **안쪽**에 있으면 사용자가 거기에 아무것도 못 잇는다 — 그 포트는 실패이고,
 * 가동률과 **다른 축**으로 센다(`summary.failed`).
 */
describe('analyzeLayout — ⑭ 갇힌 상자', () => {
  /** 머신 (5,5) eat(판 1/s). 공급은 바깥(1,6), 회수는 `sinkAt` 칸. bbox = x 4..9 · y 4..9. */
  function portGrid(sinkAt: { x: number; y: number }): LayoutGrid {
    const grid = createEmptyGrid(16, 14);
    supply(grid, 1, 6, 'plate');
    arm(grid, 2, 6, 12);                 // (1,6) 상자 → (3,6) 벨트
    belt(grid, 3, 6, 4);
    arm(grid, 4, 6, 12);                 // (3,6) 벨트 → (5,6) 머신
    machine(grid, 5, 5, 'eat');
    arm(grid, 8, 6, 12);                 // (7,6) 머신 → 회수 상자
    sink(grid, sinkAt.x, sinkAt.y);
    return grid;
  }
  const INTERIOR = { x: 4, y: 4, w: 6, h: 6 };

  it('회수 상자가 안쪽에 갇히면 — 가동률 100% 여도 **실패**다', () => {
    const r = analyzeLayout(portGrid({ x: 9, y: 6 }), { ...makeCtx(), interiorBbox: INTERIOR });
    const v = at(r, 5, 5);
    expect(v.state).toBe('full');                     // 무한상자가 받아 주므로 가동률은 100%
    expect(v.portFail).toEqual([{ role: 'output', chest: { x: 9, y: 6 }, items: [] }]);
    expect(r.summary.failed).toBe(1);
    expect(r.orphanChests).toEqual([{ x: 9, y: 6, items: [], role: 'sink' }]);
  });

  it('대조 — 같은 상자가 테두리 밖이면 실패가 아니다', () => {
    const r = analyzeLayout(portGrid({ x: 10, y: 6 }), { ...makeCtx(), interiorBbox: INTERIOR });
    expect(at(r, 5, 5).portFail).toEqual([]);
    expect(r.summary.failed).toBe(0);
    expect(r.orphanChests).toEqual([]);
  });

  it('공급 상자가 안쪽에 갇히면 입력 쪽 실패 — 어느 상자인지도 함께 낸다', () => {
    const grid = portGrid({ x: 10, y: 6 });
    // 공급 상자를 안쪽(4,8)로 옮겨 다시 잇는다: (4,8) 상자 → 팔 (4,7) → 머신 (5,7)… 대신 벨트 줄을 쓴다.
    getCell(grid, 1, 6)!.entityType = EntityType.Empty;
    getCell(grid, 1, 6)!.entityId = null;
    supply(grid, 5, 9, 'plate');         // bbox(4..9) 안 — 갇힌 공급 상자
    arm(grid, 5, 8, 8);                  // (5,9) 상자 → (5,7) 머신
    const r = analyzeLayout(grid, { ...makeCtx(), interiorBbox: INTERIOR });
    const v = at(r, 5, 5);
    expect(v.portFail).toEqual([{ role: 'input', chest: { x: 5, y: 9 }, items: ['plate'] }]);
    expect(r.summary.failed).toBe(1);
  });

  it('bbox 를 모르면(손으로 만든 그리드) 아무 상자도 갇힌 것으로 안 본다', () => {
    const r = analyzeLayout(portGrid({ x: 9, y: 6 }), makeCtx());
    expect(r.orphanChests).toEqual([]);
    expect(at(r, 5, 5).portFail).toEqual([]);
  });
});

// education/analysis/flow-model-교육.md 3.3 이 이 describe 의 수(1.5 · 1.5 · 1 · 2 · 1 · 1 과 2/3)를 쓴다 — 수가 바뀌면 그 글도 고친다
describe('analyzeLayout — ⑮ 한 머신의 팔 여럿은 몫을 반반 나눈다 · 막히면 다른 쪽으로', () => {
  /**
   * P(trio 3/s) 가 벨트 둘에 싣는다. 벨트는 끝의 회수 팔이 집는 만큼만 받아들인다(정체).
   *
   *   y=0   회수 (9,0)                      y=1   회수 팔 (9,1) S
   *   y=2   위 벨트 → → →                   y=3   P 출력 팔 (5,3) S
   *   y=4..6  P (4,4)                       y=7   P 출력 팔 (5,7) N
   *   y=8   아래 벨트 → → →                 y=9   회수 팔 (9,9) N  ·  y=10  회수 (9,10)
   */
  function twoBelts(o: { upDrain?: string; downDrain?: string; upArm?: string } = {}): LayoutGrid {
    const grid = createEmptyGrid(14, 12);
    machine(grid, 4, 4, 'trio');
    feedLeft(grid, 4, 4, 'plate');
    arm(grid, 5, 3, 8, o.upArm);     // (5,4) P → (5,2) 위 벨트
    beltRow(grid, 2, 1, 10);
    arm(grid, 9, 1, 8, o.upDrain);   // (9,2) → (9,0) 회수
    sink(grid, 9, 0);
    arm(grid, 5, 7, 0);              // (5,6) P → (5,8) 아래 벨트
    beltRow(grid, 8, 1, 10);
    arm(grid, 9, 9, 0, o.downDrain); // (9,8) → (9,10) 회수
    sink(grid, 9, 10);
    return grid;
  }
  const dropped = (r: FlowResult, key: string) => r.belts.get(key)!.taps.find((t) => t.kind === 'drop')!.rate;

  // 예전 풀이는 처리 순서가 앞선 팔이 벨트가 받는 만큼 다 가져가 3 · 0 을 냈다.
  it('두 벨트가 다 넉넉하면 반반 싣는다 — 3/s 가 1.5 · 1.5', () => {
    const r = analyzeLayout(twoBelts(), makeCtx());
    expect(at(r, 4, 4).state).toBe('full');
    expect(dropped(r, '5,2')).toBeCloseTo(1.5);
    expect(dropped(r, '5,8')).toBeCloseTo(1.5);
  });

  it('한쪽 벨트가 1/s 만 받으면 그 팔은 1 에서 막히고 남은 몫이 다른 팔로 간다 — 1 · 2', () => {
    const r = analyzeLayout(twoBelts({ upDrain: 'slow-inserter' }), makeCtx());
    expect(at(r, 4, 4).state).toBe('full');
    expect(dropped(r, '5,2')).toBeCloseTo(1);
    expect(dropped(r, '5,8')).toBeCloseTo(2);
  });

  it('막는 것이 벨트가 아니라 그 팔의 처리량이어도 같다 — 1 · 2', () => {
    const r = analyzeLayout(twoBelts({ upArm: 'slow-inserter' }), makeCtx());
    expect(at(r, 4, 4).state).toBe('full');
    expect(dropped(r, '5,2')).toBeCloseTo(1);
    expect(dropped(r, '5,8')).toBeCloseTo(2);
  });

  it('대조 — 두 벨트가 다 막히면 넘길 곳이 없다: 1 · 1 이고 머신이 2/3 로 돈다', () => {
    const r = analyzeLayout(twoBelts({ upDrain: 'slow-inserter', downDrain: 'slow-inserter' }), makeCtx());
    const p = at(r, 4, 4);
    expect(p.u).toBeCloseTo(2 / 3);
    expect(p.limit).toEqual({ side: 'output', item: 'trio', by: 'belt' });
    expect(dropped(r, '5,2')).toBeCloseTo(1);
    expect(dropped(r, '5,8')).toBeCloseTo(1);
  });

  /**
   * Q(gulp, 판 4/s) 가 벨트 둘에서 집는다. 느린 벨트는 레인 하나가 1/s 라 그만큼만 실려 온다.
   *
   *   y=0   공급 (2,0)  ·  y=1  공급 팔 (2,1) N      y=2   위 벨트 → → →
   *   y=3   Q 입력 팔 (5,3) N                       y=4..6  Q (4,4)
   *   y=7   Q 입력 팔 (5,7) S                       y=8   아래 벨트 → → →
   *   y=9   공급 팔 (2,9) S  ·  y=10  공급 (2,10)
   */
  function twoSources(upBelt = 'transport-belt', downBelt = 'transport-belt'): LayoutGrid {
    const grid = createEmptyGrid(14, 12);
    beltRow(grid, 2, 1, 10, upBelt);
    supply(grid, 2, 0, 'plate');
    arm(grid, 2, 1, 0);              // (2,0) → (2,2)
    arm(grid, 5, 3, 0);              // (5,2) 위 벨트 → (5,4) Q
    machine(grid, 4, 4, 'gulp');
    arm(grid, 5, 7, 8);              // (5,8) 아래 벨트 → (5,6) Q
    beltRow(grid, 8, 1, 10, downBelt);
    supply(grid, 2, 10, 'plate');
    arm(grid, 2, 9, 8);              // (2,10) → (2,8)
    drainRight(grid, 4, 4);
    return grid;
  }
  const picked = (r: FlowResult, key: string) => r.belts.get(key)!.taps.find((t) => t.kind === 'pick')!.rate;

  it('받는 쪽도 같다 — 두 벨트가 다 넉넉하면 4/s 를 2 · 2 로 집는다', () => {
    const r = analyzeLayout(twoSources(), makeCtx());
    expect(at(r, 4, 4).state).toBe('full');
    expect(picked(r, '5,2')).toBeCloseTo(2);
    expect(picked(r, '5,8')).toBeCloseTo(2);
  });

  it('한쪽 벨트에 1/s 만 실려 오면 모자란 몫을 다른 벨트에서 집는다 — 1 · 3', () => {
    const r = analyzeLayout(twoSources('slow-belt'), makeCtx());
    expect(at(r, 4, 4).state).toBe('full');
    expect(picked(r, '5,2')).toBeCloseTo(1);
    expect(picked(r, '5,8')).toBeCloseTo(3);
  });

  it('대조 — 두 벨트가 다 모자라면 1 · 1 이고 머신이 절반으로 돈다', () => {
    const r = analyzeLayout(twoSources('slow-belt', 'slow-belt'), makeCtx());
    const q = at(r, 4, 4);
    expect(q.u).toBeCloseTo(0.5);
    expect(q.limit).toEqual({ side: 'input', item: 'plate', by: 'belt' });
  });
});
