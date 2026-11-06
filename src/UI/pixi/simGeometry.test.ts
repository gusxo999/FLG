/**
 * 움직임의 좌표 — 점과 화살표가 시간 셈의 *레인 하나 · 칸 안 자리* 를 그리드의 어디에 그리나(계획 움직임.md §3.3 · §6 의 3-2).
 */
import { describe, expect, it } from 'vitest';
import { cellsOfPlacements, gridFromPayload, prototypesOf, type LayoutLinkPayload, type Placement } from '../../layoutLink/codec';
import { FlowSim, type MachineSim } from '../../analysis/flow/simulate';
import type { Entity } from '../../types/gameData';
import type { MachineRelations } from '../../analysis/flow/relations';
import { ARROW_OFFSET, GROUP_PAD, ITEM_OFFSET, lanePoint, laneGeoms, productDots, relationGroup, underCover, type LaneGeom } from './simGeometry';
import kitRaw from '../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json?raw';

const g = (o: Partial<LaneGeom>): LaneGeom => ({ x: 0, y: 0, dir: 0, side: 'left', turnFrom: null, hidden: false, cover: null, ...o });
const near = (a: { x: number; y: number }, x: number, y: number) => {
  expect(a.x).toBeCloseTo(x, 9);
  expect(a.y).toBeCloseTo(y, 9);
};

describe('곧은 칸 — 뒤 끝에서 앞 끝으로 · 레인은 가운데 줄에서 1/4 칸 옆', () => {
  it('북쪽으로 가는 칸(2,3) — 오른쪽 레인은 동쪽 반, p 0 은 아래 끝', () => {
    near(lanePoint(g({ x: 2, y: 3, side: 'right' }), 0), 2.75, 4);
    near(lanePoint(g({ x: 2, y: 3, side: 'right' }), 1), 2.75, 3);
    near(lanePoint(g({ x: 2, y: 3, side: 'left' }), 0.5), 2.25, 3.5);
  });
  it.each([
    [4, 'right', 0, 0.75, 1, 0],   // 동쪽 — 오른쪽 레인은 남쪽 반
    [8, 'right', 0.25, 0, 0, 1],   // 남쪽 — 오른쪽 레인은 서쪽 반
    [12, 'right', 1, 0.25, -1, 0], // 서쪽 — 오른쪽 레인은 북쪽 반
  ] as const)('방향 %i · %s 레인의 뒤 끝', (dir, side, x, y, dx, dy) => {
    const p = lanePoint(g({ dir, side }), 0);
    near(p, x, y);
    expect([p.dx, p.dy]).toEqual([dx, dy]);
  });
});

describe('화살표 줄 — 레인의 바깥 가장자리 쪽이라 물건 점(반지름 0.1)과 안 겹친다', () => {
  it('북쪽 칸의 오른쪽 레인 — 화살표는 가운데 줄에서 0.42, 물건은 0.25', () => {
    expect(lanePoint(g({ side: 'right' }), 0.5, ARROW_OFFSET).x - 0.5).toBeCloseTo(0.42, 9);
    expect(lanePoint(g({ side: 'right' }), 0.5).x - 0.5).toBeCloseTo(0.25, 9);
    expect(ARROW_OFFSET - 0.06 - (ITEM_OFFSET + 0.1)).toBeGreaterThan(0); // 화살표 반폭 0.06 · 점 반지름 0.1
  });
  it('곡선의 안쪽 레인 화살표는 모서리에 더 붙는다(반지름 0.08)', () => {
    near(lanePoint(g({ side: 'left', turnFrom: 'left' }), 0, ARROW_OFFSET), 0, 0.08);
  });
});

describe('곡선 칸 — 들어오는 옆 가장자리에서 앞 끝까지 사분원', () => {
  it('북쪽으로 나가고 왼쪽(서)에서 들어오면 — 왼쪽 레인이 안쪽(반지름 1/4)', () => {
    const left = g({ side: 'left', turnFrom: 'left' });
    near(lanePoint(left, 0), 0, 0.25);
    near(lanePoint(left, 1), 0.25, 0);
    const a = lanePoint(left, 0), b = lanePoint(left, 1);
    expect([a.dx, a.dy].map((v) => Math.round(v))).toEqual([1, 0]);  // 동쪽으로 들어와
    expect([b.dx, b.dy].map((v) => Math.round(v))).toEqual([0, -1]); // 북쪽으로 나간다
    near(lanePoint(g({ side: 'right', turnFrom: 'left' }), 0), 0, 0.75);
    near(lanePoint(g({ side: 'right', turnFrom: 'left' }), 1), 0.75, 0);
  });
  it('북쪽으로 나가고 오른쪽(동)에서 들어오면 — 오른쪽 레인이 안쪽', () => {
    near(lanePoint(g({ side: 'right', turnFrom: 'right' }), 0), 1, 0.25);
    near(lanePoint(g({ side: 'right', turnFrom: 'right' }), 1), 0.75, 0);
    near(lanePoint(g({ side: 'left', turnFrom: 'right' }), 0), 1, 0.75);
    near(lanePoint(g({ side: 'left', turnFrom: 'right' }), 1), 0.25, 0);
  });
});

describe('그리드에서 — 곡선 · 땅속 칸 · 덮개', () => {
  const kit = JSON.parse(kitRaw) as { entities: Entity[] };
  const simOf = (place: Placement[]) => {
    const payload: LayoutLinkPayload = { v: 1, entities: kit.entities, recipes: [], modules: [], cells: [] };
    const lookup = prototypesOf(payload);
    const { cells, problems } = cellsOfPlacements(place, lookup.entityMap);
    expect(problems).toEqual([]);
    const grid = gridFromPayload({ ...payload, cells });
    return { sim: new FlowSim(grid, lookup), grid };
  };

  it('동쪽 벨트 끝에 북쪽 벨트가 서면 그 칸은 왼쪽에서 들어오는 곡선이다', () => {
    const { sim, grid } = simOf([
      { x: 0, y: 1, name: 'belt', dir: 'E' },
      { x: 1, y: 1, name: 'belt', dir: 'N' },
    ]);
    const geo = laneGeoms(sim, grid);
    expect(geo.filter((x) => x.x === 1).map((x) => x.turnFrom)).toEqual(['left', 'left']);
    expect(geo.filter((x) => x.x === 0).map((x) => x.turnFrom)).toEqual([null, null]);
  });

  it('지하 입구(3,0) · 출구(7,0) — 땅속 칸 셋에 레인 둘씩 · 입구는 앞쪽 반이 덮개, 출구는 뒤쪽 반', () => {
    const { sim, grid } = simOf([
      { x: 2, y: 0, name: 'belt', dir: 'E' },
      { x: 3, y: 0, name: 'underground-belt', dir: 'E', ug: 'input' },
      { x: 7, y: 0, name: 'underground-belt', dir: 'E', ug: 'output' },
      { x: 8, y: 0, name: 'belt', dir: 'E' },
    ]);
    const geo = laneGeoms(sim, grid);
    expect(geo.filter((x) => x.hidden).map((x) => x.x).sort()).toEqual([4, 4, 5, 5, 6, 6]);
    const entrance = geo.find((x) => x.x === 3)!, exit = geo.find((x) => x.x === 7)!;
    expect([entrance.cover, exit.cover]).toEqual(['front', 'back']);
    expect([underCover(entrance, 0.75), underCover(entrance, 0.25), underCover(exit, 0.25)]).toEqual([true, false, true]);
  });
});

describe('머신 안의 완성된 물건 — 가운데 칸에 4 × 4 까지 · 넘으면 +나머지', () => {
  const ms = (o: { prod: { i: number; per: number }[]; outputs: number[]; holding?: boolean }) =>
    ({ prod: o.prod, outputs: Float64Array.from(o.outputs), holding: o.holding ?? false }) as unknown as MachineSim;

  it('3 × 3 머신(10,20) — 가운데 칸(11,21)의 왼쪽 위부터 줄마다 넷', () => {
    const { dots, more } = productDots({ x: 10, y: 20, w: 3, h: 3 }, ms({ prod: [{ i: 0, per: 1 }], outputs: [6] }));
    expect(more).toBe(0);
    expect(dots).toHaveLength(6);
    near(dots[0], 11.125, 21.125);
    near(dots[3], 11.875, 21.125);
    near(dots[4], 11.125, 21.375);
  });

  it('2 × 2 머신 — 가운데가 칸 경계라 한 칸을 가운데에 걸친다', () => {
    const { dots } = productDots({ x: 0, y: 0, w: 2, h: 2 }, ms({ prod: [{ i: 0, per: 1 }], outputs: [1] }));
    near(dots[0], 0.625, 0.625);
  });

  it('출력 칸 다음에 제작 칸에 든 한 벌 — 산출 차례로', () => {
    const { dots } = productDots({ x: 0, y: 0, w: 3, h: 3 },
      ms({ prod: [{ i: 2, per: 1 }, { i: 5, per: 2 }], outputs: [0, 0, 2, 0, 0, 3], holding: true }));
    expect(dots.map((d) => `${d.item}${d.held ? '*' : ''}`)).toEqual(['2', '2', '5', '5', '5', '2*', '5*', '5*']);
  });

  it('16 을 넘으면 점은 16 · 나머지는 more', () => {
    const { dots, more } = productDots({ x: 0, y: 0, w: 3, h: 3 }, ms({ prod: [{ i: 0, per: 10 }], outputs: [20], holding: true }));
    expect(dots).toHaveLength(16);
    expect(more).toBe(14);
    near(dots[15], 1.875, 1.875);
  });
});

describe('관계 — 부모 · 그 머신 · 자식 차례와 감싸는 사각형', () => {
  // 0 부모(20,3) · 1 ~ 3 자식 · 4 관계 없는 머신
  const machines = [
    { x: 20, y: 3, w: 3, h: 3 }, { x: 4, y: 6, w: 3, h: 3 }, { x: 4, y: 0, w: 3, h: 3 }, { x: 4, y: 3, w: 3, h: 3 }, { x: 20, y: 0, w: 3, h: 3 },
  ];
  const r = (children: number[], parents: number[]): MachineRelations => ({
    children: new Map(children.map((c) => [c, new Set(['x'])])), parents: new Map(parents.map((c) => [c, new Set(['x'])])), external: new Set(),
  });
  const rel = [r([1, 2, 3], []), r([], [0]), r([], [0]), r([], [0]), r([], [])];

  it('부모에 올리면 그 머신 다음 자식이 위에서 아래로', () => {
    const { rows, box } = relationGroup(rel, machines, 0);
    expect(rows).toEqual([{ m: 0, role: 'self' }, { m: 2, role: 'child' }, { m: 3, role: 'child' }, { m: 1, role: 'child' }]);
    expect(box).toEqual({ x: 4 - GROUP_PAD, y: -GROUP_PAD, w: 19 + 2 * GROUP_PAD, h: 9 + 2 * GROUP_PAD });
  });
  it('자식에 올리면 부모가 먼저', () => {
    expect(relationGroup(rel, machines, 3).rows).toEqual([{ m: 0, role: 'parent' }, { m: 3, role: 'self' }]);
  });
  it('관계가 없으면 그 머신 하나', () => {
    expect(relationGroup(rel, machines, 4).rows).toEqual([{ m: 4, role: 'self' }]);
  });
});
