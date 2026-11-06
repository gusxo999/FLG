/**
 * 시간을 따라 셈하기 — 게임에서 결과를 본 정답 판 넷(`tempPlanDocs/가동률-검사-시간-흐름/정답-판`)이 게임과 같은 상태로 나오나.
 * 판과 게임 결과는 그 계획서 §6(사용자가 2026-11-04 에디터 모드에서 봤다). 놓기 파일은 진짜 레시피 · 고속 인서터(2.31/s) · 노란 벨트다.
 */
import { describe, expect, it } from 'vitest';
import { cellsOfPlacements, gridFromPayload, prototypesOf, type LayoutLinkPayload, type Placement } from '../../layoutLink/codec';
import type { Entity, Recipe } from '../../types/gameData';
import { FlowSim, insertLimit, simulateLayout, type SimResult, type SimUnit } from './simulate';
import boardA from '../../../tempPlanDocs/가동률-검사-시간-흐름/정답-판/게임동작-판-A.json?raw';
import boardB from '../../../tempPlanDocs/가동률-검사-시간-흐름/정답-판/게임동작-판-B.json?raw';
import boardC from '../../../tempPlanDocs/가동률-검사-시간-흐름/정답-판/게임동작-판-C.json?raw';
import boardD from '../../../tempPlanDocs/가동률-검사-시간-흐름/정답-판/게임동작-판-D.json?raw';
import kitRaw from '../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json?raw';

interface PlaceFile {
  entities: Entity[];
  recipes: Recipe[];
  inserterOverrides?: LayoutLinkPayload['inserterOverrides'];
  place: Placement[];
}

/** 놓기 파일(프로토타입이 파일 안에 든 것) → 그리드 · 셈의 입력 — CLI `place` 와 같은 길 */
function simulate(raw: string, unit: SimUnit = 'amount'): SimResult {
  const f = JSON.parse(raw) as PlaceFile;
  const payload: LayoutLinkPayload = { v: 1, entities: f.entities, recipes: f.recipes, modules: [], cells: [] };
  const lookup = prototypesOf(payload);
  const { cells, problems } = cellsOfPlacements(f.place, lookup.entityMap);
  expect(problems).toEqual([]);
  return simulateLayout(gridFromPayload({ ...payload, cells }), { ...lookup, inserterOverrides: f.inserterOverrides }, { unit });
}
const at = (r: SimResult, x: number, y: number) => r.machines.find((m) => m.x === x && m.y === y)!;
const got = (r: SimResult, x: number, y: number) => r.chests.find((c) => c.x === x && c.y === y)?.received[0]?.rate ?? 0;

describe('재료 넣기 한도 — 한 벌 + 1.166 초 동안 제작할 벌 수(올림), 두 벌 ~ 백 벌', () => {
  it.each([
    [2, 0.5 / 0.75, 6],   // 톱니바퀴 · 조립기계 2 — 1 + ⌈1.75⌉ = 3 벌
    [15, 1, 45],          // 시험 키트의 부모 — 1 + ⌈1.166⌉ = 3 벌
    [1, 10, 2],           // 느린 제작은 두 벌이 바닥
    [1, 0.01, 100],       // 빠른 제작은 백 벌이 천장
  ])('한 벌 %f · 제작 %f 초 → %f', (per, secs, want) => {
    expect(insertLimit(per, secs)).toBeCloseTo(want, 9);
  });
});

describe.each(['amount', 'items'] as const)('정답 판 — 게임에서 본 상태가 나온다(%s)', (unit) => {
  it('A 위 — 한 머신의 팔 둘이 두 벨트에 반씩: 두 상자에 같은 양', () => {
    const r = simulate(boardA, unit);
    expect(at(r, 2, 0).u).toBeGreaterThan(0.999);
    expect(got(r, 11, 0)).toBeCloseTo(0.75, 2);
    expect(got(r, 11, 2)).toBeCloseTo(0.75, 2);
  });
  it('A 아래 — 한 벨트 끝이 막혀도 머신은 돌고, 열린 쪽이 다 받는다(위 판 두 상자의 합)', () => {
    const r = simulate(boardA, unit);
    expect(at(r, 2, 6).u).toBeGreaterThan(0.999);
    expect(got(r, 11, 8)).toBeCloseTo(got(r, 11, 0) + got(r, 11, 2), 2);
  });
  it('B — 다섯 머신이 다 돌고, 아래 머신에 재료 없음이 안 뜬다(받는 팔 메우기 · 남은 것은 줄 끝으로)', () => {
    const r = simulate(boardB, unit);
    expect(r.machines).toHaveLength(5);
    for (const m of r.machines) {
      expect(m.u).toBeGreaterThan(0.999);
      expect(m.starved).toBeLessThan(0.001); // 한 걸음 안의 끝자리만 — 화면에 뜰 만큼이 아니다
    }
  });
  it('C 위 — 한 레인에 둘이 싣고 끝이 하나만 쓰면, 출구 쪽 머신에만 출력 가득 참(빈자리는 상류가 먼저)', () => {
    const r = simulate(boardC, unit);
    expect(at(r, 2, 2).u).toBeGreaterThan(0.999);
    expect(at(r, 7, 2).outputFull).toBeGreaterThan(0.9);
    expect(at(r, 2, 2).outputFull).toBeLessThan(0.001);
  });
  it('C 아래 — 다섯이 노란 벨트 한 레인(7.5/s)을 딱 채워도 다 돈다(꽉 찬 줄)', () => {
    const r = simulate(boardC, unit);
    for (const x of [2, 7, 12, 17, 22]) expect(at(r, x, 14).u).toBeGreaterThan(0.999);
  });
  it('D — 두 줄 끝에서 팔 하나씩 받으면 반씩: 두 생산 머신이 다 출력 가득 참으로 같이 선다', () => {
    const r = simulate(boardD, unit);
    for (const x of [4, 16]) {
      // 양으로 셈하면 창마다 1 ~ 2%p 오르내린다 — 게임에서 본 것은 *둘 다 출력 가득 참* 이다
      expect(Math.abs(at(r, x, 0).u - 0.75)).toBeLessThan(0.03);
      expect(at(r, x, 0).outputFull).toBeGreaterThan(0.2);
    }
    expect(at(r, 10, 4).u).toBeGreaterThan(0.999);
  });
});

describe('처음 돌기 시작한 뒤 쌓이는 과정', () => {
  it('빈 벨트에서 시작해 받는 머신의 첫 창은 100% 밑이고, 자리 잡으면 창마다 값이 같다', () => {
    const r = simulate(boardB);
    const end = at(r, 4, 13);
    expect(end.timeline[0]).toBeLessThan(0.99);
    expect(r.settled).toBe(true);
    expect(Math.abs(end.timeline.at(-1)! - end.timeline.at(-2)!)).toBeLessThanOrEqual(0.002);
  });
});

describe('땅속 구간 — 지하벨트 입구와 출구 사이 땅속 칸마다 곧은 벨트 한 칸(계획 움직임.md §2.1)', () => {
  // 무한 상자 → 인서터 → 벨트 → 지하 입구(3,0) · 땅속 칸 셋 · 출구(7,0) → 벨트(8,0) — 끝이 막혀 물건이 쌓인다
  const place: Placement[] = [
    { x: 0, y: 0, name: 'infinity-chest', supply: ['plate'] },
    { x: 1, y: 0, name: 'inserter', dir: 'W' },
    { x: 2, y: 0, name: 'belt', dir: 'E' },
    { x: 3, y: 0, name: 'underground-belt', dir: 'E', ug: 'input' },
    { x: 7, y: 0, name: 'underground-belt', dir: 'E', ug: 'output' },
    { x: 8, y: 0, name: 'belt', dir: 'E' },
  ];
  it.each(['amount', 'items'] as const)('땅속 칸마다 레인 둘이 생기고, 끝이 막히면 거기에도 레인마다 넷이 선다(%s)', (unit) => {
    const kit = JSON.parse(kitRaw) as { entities: Entity[] };
    const payload: LayoutLinkPayload = { v: 1, entities: kit.entities, recipes: [], modules: [], cells: [] };
    const lookup = prototypesOf(payload);
    const { cells, problems } = cellsOfPlacements(place, lookup.entityMap);
    expect(problems).toEqual([]);
    const sim = new FlowSim(gridFromPayload({ ...payload, cells }), lookup, { unit });
    expect(sim.tunnel.map((t) => `${t.x},${t.y} ${t.side}`).sort()).toEqual(
      ['4,0 left', '4,0 right', '5,0 left', '5,0 right', '6,0 left', '6,0 right'],
    );
    for (let t = 0; t < 120 * 60; t++) sim.step();
    const base = sim.g.lanes.length;
    const full = sim.tunnel.map((t, h) => ({ side: t.side, n: sim.laneTotal[base + h] })).filter((x) => x.n > 0);
    expect(full).toHaveLength(3); // 인서터가 놓는 레인 하나만 찬다
    for (const x of full) expect(x.n).toBeCloseTo(4, 6);
  });
});
