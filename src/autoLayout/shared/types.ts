/**
 * 위저드 입력 — 줄 표(`lineTable/gamedata/`)가 위저드에서 받는 값.
 *
 * 배치 실행(흐름 1)의 컨테이너 모델 타입(`CandidateLeaf` · `Routing` · `Area` 등)은 흐름 1 과 함께 걷었다(2026-12-07).
 * 그때 이 타입의 이름을 `ContainerWizardInput` 에서 바꾸고, 배치만 읽던 필드(`primaryBelt` · `externalPortsDefault`)를 뺐다.
 */
export interface WizardInput {
  targetRecipe: string;
  countMode: 'min' | { perTarget: number };
  /**
   * 트리에서 **자체 생산으로 펼친** 품목. 여기 없는 재료는 외부 공급(무한상자/무한파이프)이다 —
   * 펼침이 명시적 선택이라 빈 집합이면 루트 레시피 한 겹만 짓는다. → `expandRecipeTree`
   */
  internalIngredients: ReadonlySet<string>;
  /** item.name → 사용자가 고른 대체 제작법 이름. 비어 있으면 기본 제작법(itemToRecipe). */
  recipeOverrides?: Readonly<Record<string, string>>;
  selectedMachines: ReadonlyArray<string>;
  selectedInserters: ReadonlyArray<string>;
  selectedBelts: ReadonlyArray<string>;
  selectedUndergroundPipes: ReadonlyArray<string>;
  selectedUndergroundBelts: ReadonlyArray<string>;
  inserterOverrides?: Record<string, { throughput?: number; stackSize?: number }>;
}
