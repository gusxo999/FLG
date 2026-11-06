/**
 * 머신 사이의 주고받음 — 정답 판과 U11 배치 1 에서 자식 · 부모 · 바깥 공급이 놓은 대로 나온다(relations.ts).
 */
import { describe, expect, it } from 'vitest';
import { cellsOfPlacements, gridFromPayload, prototypesOf, type LayoutLinkPayload, type Placement } from '../../layoutLink/codec';
import type { Entity, Recipe } from '../../types/gameData';
import { buildFlowGraph } from './graph';
import { machineRelations } from './relations';
import boardB from '../../../tempPlanDocs/가동률-검사-시간-흐름/정답-판/게임동작-판-B.json?raw';
import boardC from '../../../tempPlanDocs/가동률-검사-시간-흐름/정답-판/게임동작-판-C.json?raw';
import u11 from '../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/U11-줄셋.json?raw';
import kitRaw from '../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json?raw';

interface PlaceFile {
  entities?: Entity[];
  recipes: Recipe[];
  inserterOverrides?: LayoutLinkPayload['inserterOverrides'];
  place: Placement[];
}

/** 놓기 파일 → 머신마다 `(x,y)` 로 자식 · 부모 · 바깥 공급 */
function relationsOf(raw: string) {
  const f = JSON.parse(raw) as PlaceFile;
  const kit = JSON.parse(kitRaw) as { entities: Entity[] };
  const payload: LayoutLinkPayload = { v: 1, entities: f.entities ?? kit.entities, recipes: f.recipes, modules: [], cells: [] };
  const lookup = prototypesOf(payload);
  const { cells, problems } = cellsOfPlacements(f.place, lookup.entityMap);
  expect(problems).toEqual([]);
  const g = buildFlowGraph(gridFromPayload({ ...payload, cells }), { ...lookup, inserterOverrides: f.inserterOverrides });
  const at = (m: number) => `${g.machines[m].x},${g.machines[m].y}`;
  const rel = machineRelations(g);
  return (xy: string) => {
    const m = g.machines.findIndex((_, k) => at(k) === xy);
    const r = rel[m];
    return {
      children: [...r.children.keys()].map(at).sort(),
      parents: [...r.parents.keys()].map(at).sort(),
      external: [...r.external].sort(),
    };
  };
}

describe('정답 판', () => {
  it('C 위 — 톱니바퀴 머신 둘이 한 벨트에 싣고 transport-belt 머신이 받는다 · 철판은 바깥에서', () => {
    const at = relationsOf(boardC);
    expect(at('14,5')).toEqual({ children: ['2,2', '7,2'], parents: [], external: ['iron-plate'] });
    expect(at('2,2')).toEqual({ children: [], parents: ['14,5'], external: ['iron-plate'] });
  });
  it('C 아래 — 줄 끝이 상자면 부모가 없다', () => {
    expect(relationsOf(boardC)('12,14').parents).toEqual([]);
  });
  it('B — 한 머신이 부모 둘에게 대고, 줄이 닿지 않는 머신은 자식이 아니다', () => {
    const at = relationsOf(boardB);
    expect(at('4,0').parents).toEqual(['10,8', '4,13']);
    expect(at('4,13').children).toEqual(['4,0', '4,4']);
    expect(at('10,8').children).toEqual(['16,4', '4,0', '4,4']);
  });
});

describe('U11 배치 1(줄 셋) — 걸친 자식은 부모 둘에게 댄다', () => {
  it('부모 2(20,5)는 자식 셋에게서 · 자식 2(4,3)는 부모 둘에게', () => {
    const at = relationsOf(u11);
    expect(at('20,5')).toEqual({ children: ['4,3', '4,6', '4,9'], parents: [], external: [] });
    expect(at('4,3')).toEqual({ children: [], parents: ['20,2', '20,5'], external: ['plate'] });
  });
});
