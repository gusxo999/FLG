import type { Entity, GameDataLookup, Recipe } from "../../../types/gameData";
import type { WizardInput } from "../../shared/types";
import type { MachineParamsLookup } from "../arith/recipe";

// ─── 머신 픽커 ───────────────────────────────────────────────────────────────

/**
 * 레시피 하나를 돌릴 머신 — 고른 머신 중 그 레시피의 분류를 처리하는 것 가운데 **제작 속도가 가장 빠른 것**.
 * 같으면 목록에서 먼저 적힌 것(2026-10-18 사용자 — *"가장 빠른 머신만 사용하는 게 방향"*, 속도는 제작 속도로 본다).
 *
 * 예전엔 목록에서 분류가 맞는 **첫** 머신이었다 — 위저드에서 클릭한 순서가 결과를 정하는 숨은 조건이었다.
 * 세는 쪽([makeMachineParamsLookup])과 고르는 쪽([makeMachinePicker])이 이 함수 하나를 함께 부른다 —
 * 둘이 다른 머신을 고르면 센 대수와 고른 머신이 어긋난다.
 *
 * 배치 실행(흐름 1)이 쓰던 굶주림 보상(인서터 팔을 다 앉힐 자리가 없으면 머신을 더 놓는다 · `machineSpeedFraction`)은
 * 흐름 1 과 함께 걷었다(2026-12-07) — 남은 호출자는 모두 그것을 끈 채로 불렀다.
 */
function machineForRecipe(
  recipe: Recipe,
  selectedMachines: ReadonlyArray<string>,
  entityMap: GameDataLookup["entityMap"],
): { name: string; entity: Entity } | undefined {
  let best: { name: string; entity: Entity } | undefined;
  for (const name of selectedMachines) {
    const entity = entityMap.get(name);
    if (!entity?.crafting_categories?.includes(recipe.category)) continue;
    if (!best || (entity.crafting_speed ?? 1) > (best.entity.crafting_speed ?? 1)) best = { name, entity };
  }
  return best;
}

export function makeMachinePicker(
  input: Pick<WizardInput, "selectedMachines">,
  gameData: GameDataLookup,
): (recipeName: string) => { name: string } | undefined {
  return (recipeName: string) => {
    const recipe = gameData.recipeMap.get(recipeName);
    if (!recipe) return undefined;
    const m = machineForRecipe(recipe, input.selectedMachines, gameData.entityMap);
    return m ? { name: m.name } : undefined;
  };
}

/**
 * 처리량 카운트용 머신 파라미터 lookup. `makeMachinePicker` 와 같은 머신([machineForRecipe] — 가장 빠른 것)을
 * 고르고, 그 머신의 base crafting_speed 를 반환한다. 모듈은 v1 미반영(productivityMultiplier=1).
 *
 * `gameData` 는 부르는 쪽이 [gameDataLookupOf] 로 떼어 넘긴다 — 줄 표와, 레시피 단계 트리가 머신 대수를
 * 미리 세는 화면(`AutoLayoutModal`)이다.
 */
export function makeMachineParamsLookup(
  selectedMachines: ReadonlyArray<string>,
  gameData: GameDataLookup,
): MachineParamsLookup {
  return (recipeName: string) => {
    const recipe = gameData.recipeMap.get(recipeName);
    if (!recipe) return undefined;
    const m = machineForRecipe(recipe, selectedMachines, gameData.entityMap);
    if (!m) return undefined;
    return { craftingSpeed: m.entity.crafting_speed ?? 1, productivityMultiplier: 1 };
  };
}
