import type { Entity } from '../../../types/gameData';

/**
 * 투입기 처리량 모델 — items/sec. **게임에서 잰 값에 맞춘 식이다**(2026-11-19).
 *
 *   반 바퀴의 틱 수     = ⌊0.5 ÷ rotation_speed⌋          (아래 정수로 내린다 · 적어도 1틱)
 *   한 번 오가는 틱 수  = 2 × 반 바퀴의 틱 수
 *   throughput          = 묶음 × 60 ÷ 한 번 오가는 틱 수
 *
 * `inserter_rotation_speed` 는 **틱당 회전수**(turns/tick)다. 한 번 나르려면 집으러 갔다가
 * 놓으러 오는 반 바퀴 둘이 들고, 게임은 초당 60틱이다. 반 바퀴의 틱 수를 정수로 내리는 것은
 * 잰 값이 그렇게 나왔기 때문이다 — 게임 안에서 왜 그렇게 셈하는지는 모른다.
 *
 * ## 잰 값 — 인서터 운반량 측정기(`src/blueprint/inserterMeter.ts`)
 *
 * 2.0.77 · 에디터 모드 · 무한 상자에서 무한 상자로 · 묶음은 그 세이브의 연구가 준 크기.
 * 측정기의 결과는 100 분의 1 개/초다(사용자가 2026-11-19 에 읽었다).
 *
 *   인서터       회전 속도   묶음   잰 결과    이 식                  옛 식(60 × 회전 속도 × 묶음)
 *   inserter      0.014      3     ≈ 257     2.571/s (70틱)         2.52
 *   long-handed   0.02       3     ≈ 361     3.600/s (50틱)         3.60
 *   fast          0.04       3     ≈ 750     7.500/s (24틱)         7.20
 *   bulk          0.04      12     ≈ 3000    30.00/s (24틱)         28.8
 *
 * 회전 속도는 게임 데이터 `data/base/prototypes/entity/entities.lua` 의 값이고, 게임 안 설명창은
 * 이것을 도/초로 보인다(× 360 × 60 — 0.014 → 302°/s · 0.02 → 432°/s · 0.04 → 864°/s — 사용자가 설명창에서 확인). 결과는 들어온 집기를
 * 지난 틱으로 나눈 것이라 읽는 순간에 따라 한 손 분량만큼 흔들린다(긴팔의 361 은 360 근처).
 * 옛 식은 연속인 회전 속도를 그대로 써서 넷 가운데 셋이 틀렸다. 위키 *Inserters* 도 *"한 바퀴의
 * 틱 수를 아래 짝수로 내린다"* 고 적는데 이 식과 같은 말이다 — 다만 위키 표의 긴팔 48틱은 그
 * 규칙과도, 잰 값(50틱)과도 맞지 않는다.
 *
 * ## 세지 않는 것
 *
 * - 팔을 뻗고 접는 시간(`extension_speed`) — 상자에서 상자로 잰 값에 이미 들어 있다. 집는 칸과
 *   놓는 칸은 프로토타입이 정하므로 상자든 머신이든 같다.
 * - 벨트에서 물건을 쫓아 집는 시간 — 앱의 운반량은 인서터가 낼 수 있는 상한 하나다.
 * - 품질. 그리고 반 바퀴가 1틱보다 짧은 인서터는 없다고 둔다(잰 적 없다 — 모드 값이 0 이 되지 않게).
 *
 * 사용자 입력 우선순위 (높을수록 우선):
 *   1) overrideThroughput  — 사용자가 items/s 값을 직접 입력. stackSize 는 무시.
 *   2) overrideStackSize   — 사용자가 묶음(한 번에 집는 개수)만 조정. 처리량은 위 식으로 셈한다.
 *   3) 묶음 1 — 기본 추정.
 * 게임에서 사용자가 고를 수 있는 것은 묶음(연구 · 손 크기 제한)뿐이다(사용자 2026-11-19). 직접
 * 입력은 남긴다 — 모드 인서터처럼 식이 안 맞는 판을 측정기로 잰 값으로 넣는 길이다.
 *
 * UI 측에서 두 입력 필드 중 하나만 활성화되도록 강제 (둘 다 채우면 throughput 우선).
 */

/** 초당 틱 수. */
const TICKS_PER_SECOND = 60;
const DEFAULT_STACK = 1;
/**
 * 반 바퀴가 정수 틱으로 딱 떨어지는 회전 속도(긴팔 0.02 → 25틱)가 소수 표현 때문에 하나 아래로
 * 내려가지 않게 더하는 몫. 잰 긴팔 50틱이 이 경우다.
 */
const EPS = 1e-9;

/**
 * 한 투입기에 대한 사용자 override.
 * - throughput 이 정의되어 있으면 그 값을 그대로 반환 (stackSize 무시).
 * - throughput 이 undefined 이고 stackSize 가 정의되어 있으면 stackSize 로 자동 계산.
 * - 둘 다 undefined 이면 기본 추정.
 */
export interface InserterOverride {
  /** 사용자가 입력한 처리량 (items/sec). 입력 시 stackSize 는 무시. */
  throughput?: number;
  /** 사용자가 입력한 한 번에 집을 수 있는 묶음 갯수. throughput 이 비어 있을 때만 적용. */
  stackSize?: number;
}

/**
 * 한 번 집으러 갔다가 놓으러 오는 데 드는 틱 수 — `2 × ⌊0.5 ÷ rotation_speed⌋`(적어도 2).
 * 회전 속도가 없거나 0 이하면 0 (= 처리 불가).
 */
export function inserterCycleTicks(entity: Entity | undefined): number {
  const rot = entity?.inserter_rotation_speed;
  if (!rot || rot <= 0) return 0;
  return 2 * Math.max(1, Math.floor(0.5 / rot + EPS));
}

/**
 * 한 투입기의 effective items/sec.
 * entity 의 inserter_rotation_speed 가 없으면 0 반환 (= 처리 불가).
 */
export function inserterThroughput(
  entity: Entity | undefined,
  override?: InserterOverride,
): number {
  if (override?.throughput !== undefined && override.throughput > 0) {
    return override.throughput;
  }
  const ticks = inserterCycleTicks(entity);
  if (ticks === 0) return 0;
  const stack = override?.stackSize ?? DEFAULT_STACK;
  return (Math.max(1, stack) * TICKS_PER_SECOND) / ticks;
}

/**
 * 사용자가 보정값을 만진 적 없는 시점의 *기본 추정* — UI 의 placeholder 표시용.
 * stackSize 1 가정.
 */
export function defaultInserterThroughput(entity: Entity | undefined): number {
  return inserterThroughput(entity, { stackSize: DEFAULT_STACK });
}

/**
 * 인서터 prototype 의 집기 거리(reach, 셀 수). `inserter_pickup_position` 의 최대
 * 절대성분을 반올림(일반 ≈ 1, 긴팔 ≈ 2). 데이터 없으면 1. 이름 무관·데이터 기반 —
 * 형태 탭 용량 산정(layeredWizard)과 라우팅 거리 파라미터(routeFallback) 공용.
 */
export function inserterReach(entity: Entity | undefined): number {
  const p = entity?.inserter_pickup_position;
  if (!p) return 1;
  return Math.max(1, Math.round(Math.max(Math.abs(p.x), Math.abs(p.y))));
}
