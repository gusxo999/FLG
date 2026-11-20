/**
 * 인서터 운반량 측정기 — 게임이 받아 들여 돈 꼴(2026-11-19 · 2.0.77 에디터)을 그대로 내나.
 *
 * 기준은 그날 사용자가 붙여 넣어 돈 시험 문자열이다 — 측정기 넷이 다 돌고, 전선 · 조합기 설정 ·
 * 손 내용 읽기가 다 들어갔다. 그 문자열의 측정기 하나와 같은 엔티티 · 설정 · 전선이어야 한다.
 */
import { describe, it, expect } from 'vitest';
import { importBlueprint } from './blueprintCodec';
import { inserterMeterBlueprint, inserterMeterString } from './inserterMeter';
import type { Entity } from '../types/gameData';
import type { BlueprintEntity } from '../types/blueprint';

const ins = (name: string, pick: { x: number; y: number }, drop: { x: number; y: number }): Entity =>
  ({ name, type: 'inserter', tile_width: 1, tile_height: 1, inserter_pickup_position: pick, inserter_drop_position: drop, inserter_rotation_speed: 0.014 }) as unknown as Entity;

const INSERTER = ins('inserter', { x: 0, y: -1 }, { x: 0, y: 1.2 });
const LONG = ins('long-handed-inserter', { x: 0, y: -2 }, { x: 0, y: 2.2 });

const tileOf = (e: BlueprintEntity) => ({ x: Math.floor(e.position.x), y: Math.floor(e.position.y) });

describe('inserterMeterBlueprint — 게임에서 돈 꼴', () => {
  const bp = inserterMeterBlueprint({ inserter: INSERTER }).blueprint!;
  const byNo = new Map(bp.entities!.map((e) => [e.entity_number, e]));

  it('엔티티 아홉 — 공급 상자 · 인서터 · 회수 상자 · 산술 조합기 넷 · 변전소 · 전기 에너지 인터페이스', () => {
    expect(bp.entities!.map((e) => e.name)).toEqual([
      'infinity-chest', 'inserter', 'infinity-chest',
      'arithmetic-combinator', 'arithmetic-combinator', 'arithmetic-combinator', 'arithmetic-combinator',
      'substation', 'electric-energy-interface',
    ]);
  });

  it('인서터는 손 내용 읽기만 켠다(펄스는 기본값) · 묶음이 없으면 손 크기 제한도 없다', () => {
    const e = byNo.get(2)!;
    expect(e.control_behavior).toEqual({ circuit_read_hand_contents: true });
    expect(e.override_stack_size).toBeUndefined();
    expect(e.direction).toBeUndefined(); // 북쪽 — 북쪽에서 집는다
  });

  it('조합기 넷 — 나른 개수 · 틱 · 곱 · 결과', () => {
    const v = (name: string) => ({ type: 'virtual', name });
    expect(byNo.get(4)!.control_behavior!.arithmetic_conditions).toEqual({ first_signal: v('signal-each'), second_constant: 1, operation: '*', output_signal: v('signal-I') });
    expect(byNo.get(5)!.control_behavior!.arithmetic_conditions).toEqual({ first_signal: v('signal-T'), second_constant: 1, operation: '+', output_signal: v('signal-T') });
    expect(byNo.get(6)!.control_behavior!.arithmetic_conditions).toEqual({ first_signal: v('signal-I'), second_constant: 6000, operation: '*', output_signal: v('signal-M') });
    expect(byNo.get(7)!.control_behavior!.arithmetic_conditions).toEqual({ first_signal: v('signal-M'), second_signal: v('signal-T'), operation: '/', output_signal: v('signal-R') });
  });

  it('전선 여섯 — 맨 위 wires · 연결점 번호는 게임에서 확인한 것', () => {
    expect(bp.wires).toEqual([
      [2, 1, 4, 1], // 빨강 — 인서터 → 나른 개수 조합기 입력
      [4, 4, 4, 2], // 초록 — 나른 개수 고리
      [4, 4, 6, 2], // 초록 — 나른 개수 → 곱
      [5, 3, 5, 1], // 빨강 — 틱 고리
      [5, 3, 7, 1], // 빨강 — 틱 → 결과
      [6, 4, 7, 2], // 초록 — 곱 → 결과
    ]);
  });

  it('공급 상자는 철판을 채우고 회수 상자는 비운다', () => {
    expect(byNo.get(1)!.infinity_settings).toEqual({ remove_unfiltered_items: false, filters: [{ name: 'iron-plate', count: 100, mode: 'at-least', index: 1 }] });
    expect(byNo.get(3)!.infinity_settings).toEqual({ remove_unfiltered_items: true, filters: [{ name: 'iron-plate', count: 0, mode: 'at-most', index: 1 }] });
  });

  it('칸이 겹치지 않는다', () => {
    const SIZE: Record<string, [number, number]> = { 'arithmetic-combinator': [1, 2], substation: [2, 2], 'electric-energy-interface': [2, 2] };
    const seen = new Set<string>();
    for (const e of bp.entities!) {
      const [w, h] = SIZE[e.name] ?? [1, 1];
      for (let dx = 0; dx < w; dx++) for (let dy = 0; dy < h; dy++) {
        const k = `${e.position.x - w / 2 + dx},${e.position.y - h / 2 + dy}`;
        expect(seen.has(k), `${e.name} @ ${k}`).toBe(false);
        seen.add(k);
      }
    }
  });
});

describe('inserterMeterBlueprint — 인서터마다', () => {
  it('상자는 프로토타입 벡터의 칸 — 인서터는 한 칸, 긴팔은 두 칸 떨어진다', () => {
    for (const [proto, d] of [[INSERTER, 1], [LONG, 2]] as const) {
      const ents = inserterMeterBlueprint({ inserter: proto }).blueprint!.entities!;
      const [supply, inserter, sink] = ents.map(tileOf);
      expect(inserter).toEqual({ x: 0, y: 0 });
      expect(supply).toEqual({ x: 0, y: -d });
      expect(sink).toEqual({ x: 0, y: d });
    }
  });

  it('앱에 적은 묶음은 손 크기 제한으로 실린다(1 ~ 255 정수)', () => {
    const at = (stackSize: number) => inserterMeterBlueprint({ inserter: INSERTER, stackSize }).blueprint!.entities![1].override_stack_size;
    expect(at(3)).toBe(3);
    expect(at(2.6)).toBe(3);
    expect(at(0)).toBe(1);
    expect(at(999)).toBe(255);
  });

  it('문자열로 내보내고 다시 풀면 같은 블루프린트', () => {
    const input = { inserter: LONG, stackSize: 3, label: '측정기', description: '설명' };
    expect(importBlueprint(inserterMeterString(input))).toEqual(inserterMeterBlueprint(input));
  });
});
