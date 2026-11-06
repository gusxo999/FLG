/**
 * 위저드가 정한 값 — 후보가 하나라 정해진 것도 정한 값이고, 처리량 기준의 머신 대수가 그 머신으로 셈해진다(계획 `tempPlanDocs/줄-표/위저드.md` §3.1).
 * 판은 U11 의 시험 레시피(부모 15/s · 자식 9/s)와 시험 키트 — 머신 · 벨트는 하나뿐이고 인서터는 셋이다.
 */
import { describe, expect, it } from 'vitest';
import type { Entity, Recipe } from '../../types/gameData';
import { wizardDecidedOf, type WizardChoices, type WizardGameData } from './wizardDecided';
import kitRaw from '../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json?raw';
import u11Raw from '../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/U11-줄셋.json?raw';

const kit = JSON.parse(kitRaw) as { entities: Entity[] };
const recipes = (JSON.parse(u11Raw) as { recipes: Recipe[] }).recipes;
const gd: WizardGameData = {
  recipeMap: new Map(recipes.map((r) => [r.name, r])),
  entityMap: new Map(kit.entities.map((e) => [e.name, e])),
  itemToRecipe: new Map(recipes.flatMap((r) => r.products.map((p) => [p.name, r.name] as [string, string]))),
  getMachinesForCategory: (cat) => kit.entities.filter((e) => e.crafting_categories?.includes(cat)),
};
const choices = (o: Partial<WizardChoices> = {}): WizardChoices => ({
  targetRecipe: 'u11-부모', countMode: 'manual', perTarget: 3, internalIngredients: ['u11-품목'], recipeOverrides: {},
  selectedMachines: [], selectedInserters: [], selectedBelts: [], selectedPipes: [], selectedUndergroundBelts: [], ...o,
});

describe('후보가 하나인 단계는 그 하나가 정한 값이다', () => {
  it('머신 · 벨트는 후보가 하나라 정해지고, 인서터는 셋이라 안 정해진다', () => {
    const { picks } = wizardDecidedOf(choices(), gd);
    expect([...picks.machine.picked]).toEqual(['plant']);
    expect(picks.machine.auto).toBe(true);
    expect([...picks.belt.picked]).toEqual(['belt']);
    expect(picks.belt.auto).toBe(true);
    expect(picks.inserter.candidates).toHaveLength(3);
    expect(picks.inserter.picked.size).toBe(0);
    expect(picks.inserter.auto).toBe(false);
  });
  it('사람이 고르면 그것이고 자동이 아니다', () => {
    const { picks } = wizardDecidedOf(choices({ selectedInserters: ['fast-inserter'] }), gd);
    expect([...picks.inserter.picked]).toEqual(['fast-inserter']);
    expect(picks.inserter.auto).toBe(false);
  });
  it('만들 레시피를 안 골랐으면 트리도 머신 후보도 없다', () => {
    const d = wizardDecidedOf(choices({ targetRecipe: '' }), gd);
    expect(d.tree).toBeNull();
    expect(d.picks.machine.candidates).toHaveLength(0);
  });
});

describe('처리량 기준의 머신 대수는 정한 머신으로 셈한다', () => {
  it('완성품 3/s — 부모 3 대(15/s 씩) · 자식 5 대(9/s 씩)', () => {
    const { tree } = wizardDecidedOf(choices(), gd);
    expect(tree!.machineCount).toBe(3);
    expect(tree!.children.find((c) => c.recipeName === 'u11-자식')!.machineCount).toBe(5);
  });
});
