/**
 * 위저드 설정에서 모듈과 부모 모듈마다의 줄 표(받는 품목 줄)를 뽑는 훅 — 줄 표 창이 읽는다(위저드 1 단계 재료 트리의 *줄 표* 단추가 그 모듈 키를 고른다).
 * 위저드의 미리보기 트리처럼 설정이 바뀌면 다시 셈한다. 배치(레이아웃 생성)는 필요 없다.
 *
 * 머신 · 인서터 · 벨트 · 지하파이프는 위저드가 **정한 값**을 읽는다 — 사람이 고른 것, 안 골랐고 후보가 하나면 그 하나([wizardDecided]).
 * 예전에는 저장소의 선택만 읽어, 후보가 하나라 건너뛴 단계의 값을 몰라 줄 표가 서지 않았다(2026-11-06).
 */
import { useMemo } from "react";
import { useShallow } from "zustand/shallow";
import { useWizardStore } from "../../store/wizardStore";
import { useGameDataStore } from "../../store/gameDataStore";
import { useWizardDecided, type WizardPick } from "../../store/wizardDecided";
import { gameDataLookupOf } from "../../../types/gameData";
import type { ContainerWizardInput } from "../../../autoLayout/shared/types";
import { lineTableModulesOf, type LineTableModules } from "../../../autoLayout/lineTable/gamedata/modules";

/** 정한 값이 어디서 왔나 — 줄 표의 *정해지는 곳* 칸이 밝힌다 */
export interface PickedHow {
  /** 후보가 하나라 정해졌다(사람이 안 골랐다) */
  auto: boolean;
  /** 정한 것의 이름 */
  names: string[];
}

const howOf = (p: WizardPick): PickedHow => ({ auto: p.auto, names: [...p.picked] });

export function useLineTableModules(): LineTableModules & { loaded: boolean; machineHow: PickedHow; beltHow: PickedHow } {
  const w = useWizardStore(useShallow((s) => ({
    targetRecipe: s.targetRecipe, countMode: s.countMode, perTarget: s.perTarget,
    internalIngredients: s.internalIngredients, recipeOverrides: s.recipeOverrides, inserterOverrides: s.inserterOverrides,
  })));
  const { picks } = useWizardDecided();
  const { loaded, recipeMap, entityMap, itemToRecipe } = useGameDataStore(useShallow((s) => ({
    loaded: s.loaded, recipeMap: s.recipeMap, entityMap: s.entityMap, itemToRecipe: s.itemToRecipe,
  })));
  return useMemo(() => {
    const machineHow = howOf(picks.machine), beltHow = howOf(picks.belt);
    const input: ContainerWizardInput = {
      targetRecipe: w.targetRecipe,
      countMode: w.countMode === "manual" ? { perTarget: w.perTarget } : "min",
      internalIngredients: new Set(w.internalIngredients),
      recipeOverrides: w.recipeOverrides,
      selectedMachines: [...picks.machine.picked],
      selectedInserters: [...picks.inserter.picked],
      selectedBelts: [...picks.belt.picked],
      selectedUndergroundPipes: [...picks.pipe.picked],
      selectedUndergroundBelts: [...picks.undergroundBelt.picked],
      inserterOverrides: w.inserterOverrides,
      externalPortsDefault: "top-left",
    };
    if (!loaded) return { modules: [], tables: [], globalRows: [], lineCap: 0, lineBelt: null, beltCount: 0, issue: "게임데이터를 먼저 불러온다", loaded, machineHow, beltHow };
    const auto = { machine: picks.machine.auto, belt: picks.belt.auto, inserter: picks.inserter.auto };
    return { ...lineTableModulesOf(input, gameDataLookupOf({ recipeMap, entityMap, itemToRecipe }), auto), loaded, machineHow, beltHow };
  }, [w, picks, loaded, recipeMap, entityMap, itemToRecipe]);
}
