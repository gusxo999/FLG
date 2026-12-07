import type { Entity } from '../../../types/gameData';

/**
 * 벨트 처리량 모델 — items/sec.
 *
 * 게임 데이터의 `belt_speed` 는 tiles/tick 단위다. 벨트 한 줄(2 레인)이 나르는
 * 초당 아이템 수는:
 *
 *   itemsPerSec = belt_speed × 480
 *   (= belt_speed × 2 레인 × 4 아이템/타일 × 60 틱/초)
 *
 * vanilla anchor: transport 0.03125→15, fast 0.0625→30, express 0.09375→45.
 *
 * `override` (items/sec) 가 양수면 그 값을 그대로 쓴다(사용자 보정용). entity 나
 * belt_speed 가 없으면 0 (= 처리 불가).
 */
const ITEMS_PER_SEC_PER_BELT_SPEED = 480;

export function beltThroughput(entity: Entity | undefined, override?: number): number {
  if (override !== undefined && override > 0) return override;
  if (!entity || !entity.belt_speed || entity.belt_speed <= 0) return 0;
  return entity.belt_speed * ITEMS_PER_SEC_PER_BELT_SPEED;
}

/**
 * **레인 하나가 나르는 양** — 줄 전체의 **정확히 절반**이다(45/s 줄이면 22.5/s).
 *
 * `× 480` 이 이미 `2 레인 × 4 아이템/타일 × 60 틱` 이므로 새로 잴 것이 없다. 게임 규칙과
 * 그 근거는 [belt-lane-semantics](../../docs/factorio/belt-lane-semantics.md) §1.
 *
 * 인서터는 먼 레인 하나에만 떨구므로 인서터가 싣는 줄은 벨트의 절반만 쓴다. 물리 처리량([beltThroughput])은
 * **블루프린트와 그리드 분석의 진실**로 남는다(거기선 레인이 둘 다 찰 수 있다).
 */
export function laneThroughput(entity: Entity | undefined, override?: number): number {
  return beltThroughput(entity, override) / 2;
}
