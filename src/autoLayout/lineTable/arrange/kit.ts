/**
 * 시험 키트의 프로토타입 가운데 배열이 놓는 넷 — 3×3 머신 · 인서터 · 벨트 · 무한 상자(split belt 정리 폴더 `놓기/kit.json` 과 같은 값 — 시험이 견준다).
 *
 * 앱에서 배열을 보일 때(줄 표의 *배열 보기*) 링크 · 시간 셈이 이 프로토타입을 쓴다 — 브라우저의 게임데이터와 상관없이 같은 모양 · 같은 가동률이다.
 * 벨트의 빠르기만 줄 상한에 맞춘다: 레인 하나가 줄 상한이 되게(벨트 한 줄 = 레인 둘 — docs/factorio/belt-lane-semantics.md §1 · 초당 개수 = belt_speed × 480).
 * 머신 크기는 실제 레시피의 머신과 상관없이 3×3 이다 — 지금 범위(계획서 Step 1).
 */
import type { Entity } from "../../../types/gameData";
import type { LinkSpec } from "../types";

export const KIT_ENTITIES: Entity[] = [
  { id: 1, name: "plant", localised_name: "plant", type: "assembling-machine", tile_width: 3, tile_height: 3, crafting_speed: 1, crafting_categories: ["test"] },
  {
    id: 2, name: "inserter", localised_name: "inserter", type: "inserter", tile_width: 1, tile_height: 1,
    inserter_pickup_position: { x: 0, y: -1 }, inserter_drop_position: { x: 0, y: 1.2 }, inserter_rotation_speed: 0.014,
  },
  { id: 5, name: "belt", localised_name: "belt", type: "transport-belt", tile_width: 1, tile_height: 1, belt_speed: 0.0625 },
  { id: 9, name: "infinity-chest", localised_name: "infinity-chest", type: "infinity-container", tile_width: 1, tile_height: 1 },
] as Entity[];

/** 이 판의 키트 — 벨트의 레인 하나가 줄 상한이 되게 */
export function kitFor(spec: LinkSpec): Entity[] {
  return KIT_ENTITIES.map((e) => (e.name === "belt" ? ({ ...e, belt_speed: spec.lineCap / 240 } as Entity) : e));
}
