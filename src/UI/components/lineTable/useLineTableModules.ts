/**
 * 위저드 설정에서 모듈과 부모 모듈마다의 줄 표(받는 품목 줄)를 뽑는 훅 — 줄 표 창이 읽는다(위저드 1 단계 재료 트리의 *줄 표* 단추가 그 모듈 키를 고른다).
 * 위저드의 미리보기 트리처럼 설정이 바뀌면 다시 셈한다. 배치(레이아웃 생성)는 필요 없다.
 */
import { useMemo } from "react";
import { useShallow } from "zustand/shallow";
import { useWizardStore } from "../../store/wizardStore";
import { useGameDataStore } from "../../store/gameDataStore";
import { gameDataLookupOf } from "../../../types/gameData";
import type { ContainerWizardInput } from "../../../autoLayout/shared/types";
import { lineTableModulesOf, type LineTableModules } from "../../../autoLayout/run/build/lineTable";

export function useLineTableModules(): LineTableModules & { loaded: boolean } {
  const w = useWizardStore(useShallow((s) => ({
    targetRecipe: s.targetRecipe, countMode: s.countMode, perTarget: s.perTarget,
    internalIngredients: s.internalIngredients, recipeOverrides: s.recipeOverrides,
    selectedMachines: s.selectedMachines, selectedInserters: s.selectedInserters, selectedBelts: s.selectedBelts,
    selectedUndergroundBelts: s.selectedUndergroundBelts, selectedPipes: s.selectedPipes, inserterOverrides: s.inserterOverrides,
  })));
  const { loaded, recipeMap, entityMap, itemToRecipe } = useGameDataStore(useShallow((s) => ({
    loaded: s.loaded, recipeMap: s.recipeMap, entityMap: s.entityMap, itemToRecipe: s.itemToRecipe,
  })));
  return useMemo(() => {
    const input: ContainerWizardInput = {
      targetRecipe: w.targetRecipe,
      countMode: w.countMode === "manual" ? { perTarget: w.perTarget } : "min",
      internalIngredients: new Set(w.internalIngredients),
      recipeOverrides: w.recipeOverrides,
      selectedMachines: w.selectedMachines,
      selectedInserters: w.selectedInserters,
      selectedBelts: w.selectedBelts,
      selectedUndergroundPipes: w.selectedPipes,
      selectedUndergroundBelts: w.selectedUndergroundBelts,
      inserterOverrides: w.inserterOverrides,
      externalPortsDefault: "top-left",
    };
    if (!loaded) return { modules: [], tables: [], lineCap: 0, lineBelt: null, beltCount: 0, issue: "게임데이터를 먼저 불러온다", loaded };
    return { ...lineTableModulesOf(input, gameDataLookupOf({ recipeMap, entityMap, itemToRecipe })), loaded };
  }, [w, loaded, recipeMap, entityMap, itemToRecipe]);
}
