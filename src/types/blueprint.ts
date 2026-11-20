/**
 * TypeScript types matching the Factorio Blueprint JSON format.
 * Reference: https://wiki.factorio.com/Blueprint_string_format
 */

export interface BlueprintPosition {
  x: number;
  y: number;
}

export interface BlueprintColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface ItemFilter {
  name: string;
  index: number;
}

export interface InfinityFilter {
  name: string;
  count: number;
  mode: 'at-least' | 'at-most' | 'exactly';
  index: number;
}

export interface InfinitySettings {
  remove_unfiltered_items: boolean;
  filters?: InfinityFilter[];
}

/**
 * infinity-pipe 의 `infinity_settings` — 무한상자(infinity-container)와는 다른 모양이다.
 * 단일 유체 1종의 채움 수준을 지정한다 (필터 리스트가 아님).
 *  - `name`        : 유체 이름. 미지정이면 빈 파이프.
 *  - `percentage`  : 0..1 채움 비율.
 *  - `temperature` : 유체 온도(°C). 미지정이면 유체 기본 온도.
 *  - `mode`        : 채움 모드. 상자와 달리 `add`/`remove` 도 존재.
 */
export interface InfinityPipeSettings {
  name?: string;
  percentage?: number;
  temperature?: number;
  mode?: 'at-least' | 'at-most' | 'exactly' | 'add' | 'remove';
}

export interface ArithmeticCondition {
  first_signal?: SignalID;
  second_signal?: SignalID;
  /** 1.x 꼴(가져오기 보존용). 2.0 은 `first_constant` · `second_constant` 다. */
  constant?: number;
  /** 2.0 — `first_signal` 이 없을 때 첫 값. */
  first_constant?: number;
  second_constant?: number;
  /** 2.0 — 어느 망(빨강 · 초록)에서 읽나. 없으면 둘 다. */
  first_signal_networks?: { red?: boolean; green?: boolean };
  second_signal_networks?: { red?: boolean; green?: boolean };
  operation: '+' | '-' | '*' | '/' | '%' | '^' | '<<' | '>>' | 'AND' | 'OR' | 'XOR';
  output_signal?: SignalID;
}

export interface DeciderCondition {
  first_signal?: SignalID;
  second_signal?: SignalID;
  constant?: number;
  comparator: '<' | '>' | '=' | '>=' | '<=' | '!=';
  output_signal?: SignalID;
  copy_count_from_input?: boolean;
}

export interface ControlBehavior {
  arithmetic_conditions?: ArithmeticCondition;
  decider_conditions?: DeciderCondition;
  circuit_close_gate?: boolean;
  circuit_read_sensor?: boolean;
  output_signal?: SignalID;
  circuit_contents_read_mode?: number;
  input_signal?: SignalID;
  circuit_mode?: number;
  circuit_read_hand_contents?: boolean;
  /** 2.0 인서터 — 손 내용을 읽는 방식. 없으면 펄스(집는 순간 한 틱). 숫자 값은 문서에 없어 적지 않는다. */
  circuit_hand_read_mode?: number;
  circuit_open_gate?: boolean;
  circuit_enable_disable?: boolean;
  logistic_condition?: DeciderCondition;
  connect_to_logistic_network?: boolean;
  circuit_condition?: DeciderCondition;
}

export interface SignalID {
  name: string;
  type: 'item' | 'fluid' | 'virtual';
}

export interface ConnectionPoint {
  red?: ConnectionData[];
  green?: ConnectionData[];
}

export interface ConnectionData {
  entity_id: number;
  circuit_id?: number;
}

export interface EntityConnections {
  '1'?: ConnectionPoint;
  '2'?: ConnectionPoint;
}

export interface SpeakerParameter {
  playback_volume: number;
  playback_globally: boolean;
  allow_polyphony: boolean;
}

export interface SpeakerAlertParameter {
  show_alert: boolean;
  show_on_map: boolean;
  icon_signal_id?: SignalID;
  alert_message: string;
}

/**
 * Factorio 2.0 BlueprintInsertPlan — modules / fuel / 인벤토리 아이템 표현.
 * (Factorio 1.x의 `items: Record<string, number>` 와는 다른 새 포맷)
 */
export interface BlueprintInsertPlan {
  id: { name: string; quality?: string };
  items: {
    in_inventory?: Array<{
      inventory: number;     // defines.inventory.* 정수
      stack: number;         // 0-based slot index
      count?: number;
    }>;
    grid_count?: number;
  };
}

export interface BlueprintEntity {
  entity_number: number;
  name: string;
  position: BlueprintPosition;
  /**
   * Factorio 2.0 16-방향 인코딩. 0=N, 4=E, 8=S, 12=W (cardinal).
   * 사이값(1,2,3,5,...) 은 22.5° / 45° 단위 sub-cardinal — 주로 곡선 레일.
   * 1.x 블루프린트(0..7)는 import 시 ×2 로 업그레이드.
   */
  direction?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
  connections?: EntityConnections;
  control_behavior?: ControlBehavior;
  /** Factorio 2.0 형식 (modules / fuel / 인벤토리 아이템) */
  items?: BlueprintInsertPlan[];
  /** Space Age 엔티티 quality */
  quality?: string;
  /** 좌우 거울 (일부 비대칭 엔티티) */
  mirror?: boolean;
  /** 임의 사용자 메타 (passthrough) */
  tags?: Record<string, unknown>;
  recipe?: string;
  bar?: number;
  inventory?: {
    filters?: ItemFilter[];
    bar?: number;
  };
  /** infinity-container 는 `InfinitySettings`, infinity-pipe 는 `InfinityPipeSettings`. */
  infinity_settings?: InfinitySettings | InfinityPipeSettings;
  type?: 'input' | 'output' | 'input-output';
  input_priority?: 'right' | 'left';
  output_priority?: 'right' | 'left';
  filter?: string;
  filters?: ItemFilter[];
  filter_mode?: 'whitelist' | 'blacklist';
  override_stack_size?: number;
  drop_position?: BlueprintPosition;
  pickup_position?: BlueprintPosition;
  request_filters?: ItemFilter[];
  request_from_buffers?: boolean;
  parameters?: SpeakerParameter;
  alert_parameters?: SpeakerAlertParameter;
  auto_launch?: boolean;
  variation?: number;
  color?: BlueprintColor;
  station?: string;
  manual_trains_limit?: number;
  switch_state?: boolean;
}

export interface BlueprintTile {
  name: string;
  position: BlueprintPosition;
}

export interface BlueprintIcon {
  index: 1 | 2 | 3 | 4;
  signal: SignalID;
}

/**
 * 2.0 회로 전선 하나 — (보내는 엔티티 번호, 보내는 쪽 연결점, 받는 엔티티 번호, 받는 쪽 연결점).
 * 블루프린트 **맨 위**의 `wires` 에 있다(엔티티 안이 아니다 — 로컬 API 문서와 다르다).
 * 연결점 번호는 게임에서 확인했다(2026-11-19 · 인서터 운반량 측정기): 조합기가 아닌 엔티티는
 * 빨강 1 · 초록 2, 조합기는 입력 빨강 1 · 입력 초록 2 · 출력 빨강 3 · 출력 초록 4. 구리선은 5.
 */
export type BlueprintWire = [number, number, number, number];

export interface Blueprint {
  item: 'blueprint';
  label?: string;
  label_color?: BlueprintColor;
  entities?: BlueprintEntity[];
  /** 2.0 회로 · 구리 전선 — {@link BlueprintWire} */
  wires?: BlueprintWire[];
  tiles?: BlueprintTile[];
  icons?: BlueprintIcon[];
  schedules?: unknown[];
  description?: string;
  /** Factorio version as a 64-bit integer encoded as number */
  version: number;
  'snap-to-grid'?: BlueprintPosition;
  'absolute-snapping'?: boolean;
  'position-relative-to-grid'?: BlueprintPosition;
}

export interface BlueprintBookEntry {
  blueprint: Blueprint;
  index: number;
}

export interface BlueprintBook {
  item: 'blueprint-book';
  label?: string;
  label_color?: BlueprintColor;
  blueprints: BlueprintBookEntry[];
  active_index: number;
  description?: string;
  version: number;
}

/**
 * The outer wrapper that gets serialized. The key is always '0'.
 */
export interface BlueprintWrapper {
  blueprint?: Blueprint;
  'blueprint-book'?: BlueprintBook;
}
