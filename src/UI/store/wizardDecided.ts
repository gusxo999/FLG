/**
 * 위저드가 정한 값 — 사람이 고른 것과, 후보가 하나라 정해진 것을 **한 곳에서** 셈한다(계획 `tempPlanDocs/줄-표/위저드.md` §3.1).
 *
 * 후보가 하나뿐인 단계(조립기계 · 투입기 · 벨트 · 지하파이프)는 위저드가 건너뛰고 그 하나를 고른 것으로 친다. 예전에는 그 *고른 것으로 침* 이
 * 위저드 창 안에서만 셈되어(저장소의 선택은 비어 있다) 줄 표 · 콘솔이 *머신 미선택* 으로 읽었다 — 줄 표가 날 표에서 멈췄다(2026-11-06).
 * 그래서 위저드 창 · 줄 표 · 콘솔이 다 이것을 읽는다. 저장소에는 사람이 고른 것만 남는다 — 후보가 바뀌면 자동으로 정해진 값도 따라 바뀐다.
 *
 * 처리량 기준의 머신 대수도 정한 머신으로 셈한다 — 예전 미리보기 트리는 저장소의 선택만 읽어, 머신이 자동으로 정해졌으면 한 대 폴백으로 셈했다.
 * 머신 후보는 트리의 모양(어느 재료가 자체 생산인가)만 읽고 대수는 안 읽으므로, 모양 → 후보 → 정한 머신 → 대수의 차례로 셈하면 돌고 돌지 않는다.
 */

import { useMemo } from 'react';
import { useShallow } from 'zustand/shallow';
import {
  assignMinimumCounts,
  assignThroughputCounts,
  collectInternalRecipes,
  expandRecipeTree,
} from '../../autoLayout/tree/arith/recipe';
import { makeMachineParamsLookup } from '../../autoLayout/run/gamedata/picker';
import type { RecipeTreeNode } from '../../autoLayout/tree/types/recipe';
import { gameDataLookupOf, type Entity, type Recipe } from '../../types/gameData';
import { useGameDataStore } from './gameDataStore';
import { useWizardStore } from './wizardStore';

/** 후보 중에서 고르는 위저드 단계 */
export type PickStep = 'machine' | 'inserter' | 'belt' | 'pipe' | 'undergroundBelt';

export interface WizardPick {
  candidates: Entity[];
  /** 정한 값 — 사람이 고른 것. 안 골랐고 후보가 하나면 그 하나 */
  picked: Set<string>;
  /** 후보가 하나라 정해졌다(사람이 안 골랐다) */
  auto: boolean;
}

export interface WizardDecided {
  /** 미리보기 트리 — 머신 대수까지(정한 머신으로). 만들 레시피를 안 골랐으면 null */
  tree: RecipeTreeNode | null;
  picks: Record<PickStep, WizardPick>;
}

/** 저장소에서 읽는 위저드의 선택 — 사람이 정한 것만 */
export interface WizardChoices {
  targetRecipe: string | null;
  countMode: 'min' | 'manual';
  perTarget: number;
  internalIngredients: readonly string[];
  recipeOverrides: Record<string, string>;
  selectedMachines: readonly string[];
  selectedInserters: readonly string[];
  selectedBelts: readonly string[];
  selectedPipes: readonly string[];
  selectedUndergroundBelts: readonly string[];
}

export interface WizardGameData {
  recipeMap: Map<string, Recipe>;
  entityMap: Map<string, Entity>;
  itemToRecipe: Map<string, string>;
  getMachinesForCategory: (category: string) => Entity[];
}

function pickOf(candidates: Entity[], selected: readonly string[]): WizardPick {
  return selected.length === 0 && candidates.length === 1
    ? { candidates, picked: new Set([candidates[0].name]), auto: true }
    : { candidates, picked: new Set(selected), auto: false };
}

/** 위저드가 정한 값 — 순수 함수(콘솔 · 시험이 부른다). 화면은 [useWizardDecided] */
export function wizardDecidedOf(w: WizardChoices, gd: WizardGameData): WizardDecided {
  const shape = w.targetRecipe
    ? expandRecipeTree(w.targetRecipe, gd.recipeMap, gd.itemToRecipe, new Set(w.internalIngredients), new Map(Object.entries(w.recipeOverrides)))
    : null;

  // 조립기계 후보 — 트리 안 자체 생산 레시피들의 카테고리를 처리할 수 있는 머신
  const machines: Entity[] = [];
  if (shape) {
    const seen = new Set<string>();
    const categories = new Set<string>();
    for (const name of collectInternalRecipes(shape)) {
      const r = gd.recipeMap.get(name);
      if (r) categories.add(r.category);
    }
    for (const cat of categories) {
      for (const m of gd.getMachinesForCategory(cat)) {
        if (seen.has(m.name)) continue;
        seen.add(m.name);
        machines.push(m);
      }
    }
  }
  const ofType = (type: string) => Array.from(gd.entityMap.values()).filter((e) => e.type === type);
  const machine = pickOf(machines, w.selectedMachines);

  const tree = !shape ? null
    : w.countMode === 'manual'
      ? assignThroughputCounts(shape, w.perTarget, gd.recipeMap, makeMachineParamsLookup(Array.from(machine.picked), undefined, gameDataLookupOf(gd)))
      : assignMinimumCounts(shape);

  return {
    tree,
    picks: {
      machine,
      inserter: pickOf(ofType('inserter'), w.selectedInserters),
      belt: pickOf(ofType('transport-belt'), w.selectedBelts),
      pipe: pickOf(ofType('pipe-to-ground'), w.selectedPipes),
      undergroundBelt: pickOf(ofType('underground-belt'), w.selectedUndergroundBelts),
    },
  };
}

/** 지금 저장소로 셈한 값 — 콘솔처럼 React 밖에서 */
export function currentWizardDecided(): WizardDecided {
  return wizardDecidedOf(useWizardStore.getState(), useGameDataStore.getState());
}

/** React 에서 쓰는 판 — 선택 · 게임데이터가 바뀔 때만 다시 셈한다 */
export function useWizardDecided(): WizardDecided {
  const w = useWizardStore(useShallow((s): WizardChoices => ({
    targetRecipe: s.targetRecipe, countMode: s.countMode, perTarget: s.perTarget,
    internalIngredients: s.internalIngredients, recipeOverrides: s.recipeOverrides,
    selectedMachines: s.selectedMachines, selectedInserters: s.selectedInserters, selectedBelts: s.selectedBelts,
    selectedPipes: s.selectedPipes, selectedUndergroundBelts: s.selectedUndergroundBelts,
  })));
  const gd = useGameDataStore(useShallow((s): WizardGameData => ({
    recipeMap: s.recipeMap, entityMap: s.entityMap, itemToRecipe: s.itemToRecipe, getMachinesForCategory: s.getMachinesForCategory,
  })));
  return useMemo(() => wizardDecidedOf(w, gd), [w, gd]);
}
