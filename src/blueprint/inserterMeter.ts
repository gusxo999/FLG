/**
 * 인서터 운반량 측정기 — 게임에 붙여 넣으면 인서터 하나가 초당 몇 개를 나르는지 회로가 셈해 보이는
 * 블루프린트(2026-11-19). 위저드 인서터 단계의 *측정기* 단추가 부른다.
 *
 * ## 무엇을 재나
 *
 * 무한 상자에서 집어 무한 상자에 놓는 인서터 — 기다리는 시간이 없어 인서터가 낼 수 있는 상한이
 * 나온다(앱의 인서터 운반량이 그 상한 하나다 · `autoLayout/shared/arith/inserter.ts`). 품목은 철판.
 * 에디터 모드에서 쓴다 — 무한 상자와 전기 에너지 인터페이스는 에디터에서 놓는 엔티티다.
 *
 * ## 회로가 셈하는 법
 *
 * 인서터의 *손 내용 읽기*(펄스)는 집는 순간 손에 든 개수를 한 틱 동안 보낸다. 회로는 틱마다
 * 바뀌므로 출력을 제 입력에 이은 산술 조합기는 집기 한 번을 꼭 한 번 더한다.
 *
 *   나른 개수 조합기   입력의 모든 신호(Each) × 1 → I      (철판 펄스 + 지난 틱의 I)
 *   틱 조합기          T + 1 → T                           (지난 틱 수)
 *   곱 조합기          I × 6000 → M
 *   결과 조합기        M ÷ T → R                           R ÷ 100 = 초당 개수
 *
 * 나른 개수 조합기는 입력을 다 더하므로 그 망(빨강 펄스 · 초록 고리)에 T 나 M 이 섞이면 안 된다 —
 * 망을 넷으로 나눴다. 결과는 읽는 순간에 따라 한 손 분량만큼 흔들리고, 그 어긋남 ÷ 참값은
 * *한 번 오가는 틱 ÷ 지난 틱* 이하다 — 1% 안까지 한 번 오가는 틱의 100 배를 기다린다. 넘침은
 * 나른 개수 357,913 개(× 6000 이 32비트를 넘는다)부터라 초당 40 개여도 두 시간 반이다.
 *
 * ## 형식 — 게임에서 확인했다(2026-11-19 · 사용자가 2.0.77 에디터에 붙여 넣어 돌았다)
 *
 * 전선은 블루프린트 맨 위의 `wires` · 연결점 번호는 `types/blueprint.BlueprintWire` 머리말.
 * 인서터 `control_behavior.circuit_read_hand_contents` · 산술 조합기 `control_behavior.arithmetic_conditions`
 * (`first_signal` · `second_constant` · `second_signal` · `operation` · `output_signal`) · 무한 상자와
 * 전력(변전소 + 전기 에너지 인터페이스)의 꼴은 앞서 게임에서 돈 판과 같다. 펄스는 기본값이라 적지 않는다.
 *
 * 그리드를 거치지 않는다 — 그리드 칸에는 전선과 조합기 설정을 담는 칸이 없다
 * (`docs/blueprint/metadata-coverage.md` 3 · 4 단계).
 */

import type { Entity } from '../types/gameData';
import type { BlueprintEntity, BlueprintWire, BlueprintWrapper, SignalID } from '../types/blueprint';
import { exportBlueprint } from './blueprintCodec';
import { inserterReach } from '../autoLayout/shared/arith/inserter';

/** 2.0 — 앱의 블루프린트 내보내기와 같은 버전 수 */
const VERSION = 562949953421312;
const ITEM = 'iron-plate';
/** 북쪽을 볼 때 [가로, 세로] */
const SIZE: Record<string, [number, number]> = {
  'arithmetic-combinator': [1, 2],
  substation: [2, 2],
  'electric-energy-interface': [2, 2],
};
/** 연결점 번호 — 게임에서 확인(2026-11-19) */
const CONN = { red: 1, inRed: 1, inGreen: 2, outRed: 3, outGreen: 4 } as const;

export interface InserterMeterInput {
  /** 게임데이터의 인서터 프로토타입 — 집는 칸 · 놓는 칸을 벡터에서 읽는다 */
  inserter: Entity;
  /** 앱에 적은 묶음. 있으면 인서터의 손 크기 제한(`override_stack_size`)으로 싣는다 */
  stackSize?: number;
  label?: string;
  description?: string;
}

const virtual = (name: string): SignalID => ({ type: 'virtual', name });

/** 프로토타입 벡터를 반올림한 칸(인서터는 북쪽을 본다 — 방향 0 = 북쪽에서 집는다). 0 칸이면 집기 거리로 */
function reachCells(ins: Entity): { pick: { x: number; y: number }; drop: { x: number; y: number } } {
  const reach = inserterReach(ins);
  const round = (v: { x: number; y: number } | undefined) => (v ? { x: Math.round(v.x), y: Math.round(v.y) } : null);
  let pick = round(ins.inserter_pickup_position);
  if (!pick || (pick.x === 0 && pick.y === 0)) pick = { x: 0, y: -reach };
  let drop = round(ins.inserter_drop_position);
  if (!drop || (drop.x === 0 && drop.y === 0)) drop = { x: -pick.x, y: -pick.y };
  return { pick, drop };
}

/** 측정기 블루프린트 — 인서터는 (0, 0) 칸, 조합기 넷은 상자들 오른쪽 열, 전력은 그 아래. */
export function inserterMeterBlueprint(input: InserterMeterInput): BlueprintWrapper {
  const { inserter } = input;
  const { pick, drop } = reachCells(inserter);
  const entities: BlueprintEntity[] = [];
  const add = (name: string, x: number, y: number, extra: Partial<BlueprintEntity> = {}): number => {
    const [w, h] = SIZE[name] ?? [1, 1];
    entities.push({ entity_number: entities.length + 1, name, position: { x: x + w / 2, y: y + h / 2 }, ...extra });
    return entities.length;
  };
  const arith = (x: number, cond: NonNullable<BlueprintEntity['control_behavior']>['arithmetic_conditions']) =>
    add('arithmetic-combinator', x, -1, { control_behavior: { arithmetic_conditions: cond } });

  add('infinity-chest', pick.x, pick.y, {
    infinity_settings: { remove_unfiltered_items: false, filters: [{ name: ITEM, count: 100, mode: 'at-least', index: 1 }] },
  });
  const stack = input.stackSize !== undefined ? Math.min(255, Math.max(1, Math.round(input.stackSize))) : undefined;
  const ins = add(inserter.name, 0, 0, {
    control_behavior: { circuit_read_hand_contents: true },
    ...(stack !== undefined ? { override_stack_size: stack } : {}),
  });
  add('infinity-chest', drop.x, drop.y, {
    infinity_settings: { remove_unfiltered_items: true, filters: [{ name: ITEM, count: 0, mode: 'at-most', index: 1 }] },
  });

  // 조합기는 상자 · 인서터가 쓰는 가장 오른쪽 열의 다음 열부터 — 모드 인서터의 옆 벡터와도 안 겹친다.
  const cx = Math.max(0, pick.x, drop.x) + 1;
  const count = arith(cx, { first_signal: virtual('signal-each'), second_constant: 1, operation: '*', output_signal: virtual('signal-I') });
  const tick = arith(cx + 1, { first_signal: virtual('signal-T'), second_constant: 1, operation: '+', output_signal: virtual('signal-T') });
  const mul = arith(cx + 2, { first_signal: virtual('signal-I'), second_constant: 6000, operation: '*', output_signal: virtual('signal-M') });
  const div = arith(cx + 3, { first_signal: virtual('signal-M'), second_signal: virtual('signal-T'), operation: '/', output_signal: virtual('signal-R') });
  add('substation', cx, 2);
  add('electric-energy-interface', cx + 2, 2);

  const wires: BlueprintWire[] = [
    [ins, CONN.red, count, CONN.inRed], //         빨강 — 집기 펄스
    [count, CONN.outGreen, count, CONN.inGreen], // 초록 — 나른 개수 고리
    [count, CONN.outGreen, mul, CONN.inGreen], //   초록 — 나른 개수 → 곱
    [tick, CONN.outRed, tick, CONN.inRed], //       빨강 — 틱 고리
    [tick, CONN.outRed, div, CONN.inRed], //        빨강 — 틱 → 결과
    [mul, CONN.outGreen, div, CONN.inGreen], //     초록 — 곱 → 결과
  ];

  return {
    blueprint: {
      item: 'blueprint',
      label: input.label ?? `inserter meter — ${inserter.name}`,
      ...(input.description ? { description: input.description } : {}),
      version: VERSION,
      // 아이콘은 늘 바닐라 인서터 — 모드 인서터의 아이템 이름이 엔티티 이름과 같다는 보장이 없다.
      icons: [{ index: 1, signal: { type: 'item', name: 'inserter' } }],
      entities,
      wires,
    },
  };
}

/** 측정기 블루프린트 문자열 — 게임에 붙여 넣는다 */
export function inserterMeterString(input: InserterMeterInput): string {
  return exportBlueprint(inserterMeterBlueprint(input));
}
