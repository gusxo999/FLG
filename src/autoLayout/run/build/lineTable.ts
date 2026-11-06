/**
 * 줄 표의 입구 — 위저드 입력에서 **모듈과 그 사이의 품목 줄** 을 뽑는다. 배치는 하지 않는다.
 *
 * 모듈 하나 = 레시피 트리의 노드 하나(같은 레시피 머신의 기둥). 줄은 두 모듈 사이에 있다 — 자식 모듈이 품목 하나를
 * 싣고 부모 모듈이 받는다. 그 품목마다 위저드에서 지금까지 정해진 값([LinkValues])을 모으고, 셈은 [lineTableSteps](../../link/lineTable/steps.ts) 가 한다 —
 * 값이 안 정해졌으면 null 로 두고, 그 값을 읽는 절이 아직 안 걸린다(날 표에서 절을 하나씩 — 사용자 2026-11-02).
 * 줄 표는 **부모 모듈마다** 하나다 — 자식 모듈이 하나라도 있는 부모 모듈이 그 자식들에게서 받는 품목 줄을 함께 든다
 * (사용자 2026-11-02 — 같은 부모 면을 쓰는 품목들을 함께 봐야 거르기까지 간다. 옛 *관계마다 하나* 를 고쳤다).
 *
 * 트리와 머신 수는 위저드의 미리보기와 같은 길로 낸다(`expandRecipeTree` → 처리량 · 최소 대수). 머신이 덜 도는 비율
 * (`speedFraction` — 지금 배치 코드가 팔을 앉혀 보고 정하는 값)은 넣지 않는다 — 줄 표는 부모가 100% 돈다(C1)는 데서 출발한다.
 * 스토어를 읽지 않는다 — 부르는 쪽이 입력과 게임데이터를 넘긴다.
 */
import type { GameDataLookup } from "../../../types/gameData";
import type { ContainerWizardInput } from "../../shared/types";
import type { RecipeTreeNode } from "../../tree/types/recipe";
import {
  assignMinimumCounts, assignThroughputCounts, clusterLineRate, expandRecipeTree, perMachineItemsPerSec,
} from "../../tree/arith/recipe";
import { makeMachineParamsLookup, makeMachinePicker } from "../gamedata/picker";
import { laneThroughput } from "../../shared/arith/belt";
import type { LinkValues } from "../../link/lineTable/steps";

export interface LineModule {
  /** 트리 안의 자리 — 루트 `0`, 그 자식 `0.1` … (위저드 설정이 같으면 같다) */
  key: string;
  recipeName: string;
  /** 이 모듈이 내는 품목 */
  itemName: string;
  /** 고른 머신 — 없으면 null(위저드 2단계에서 안 골랐다) */
  machineName: string | null;
  machineCount: number;
  depth: number;
  parentKey: string | null;
}

export interface LineLink {
  key: string;
  item: string;
  childKey: string;
  parentKey: string;
  /** 줄로 나르는가 — 유체는 파이프라 줄 표 밖이다 */
  fluid: boolean;
  /** 위저드에서 지금까지 정해진 값 — 머신을 안 골랐으면 그쪽이 null, 벨트를 안 골랐으면 줄 상한이 null */
  values: LinkValues;
  /** 셈할 수 없는 까닭 — 유체 · 게임데이터에 수량이 없다. 값이 아직 안 정해진 것은 까닭이 아니다(그 값을 읽는 절이 안 걸릴 뿐이다) */
  issue: string | null;
}

/** 줄 표 하나 — 부모 모듈 하나와, 그 모듈이 자식 모듈마다 받는 품목 줄 */
export interface LineTableUnit {
  parentKey: string;
  /** 자식 모듈마다 하나 — 레시피 트리 차례. 하나 이상이다 */
  links: LineLink[];
}

export interface LineTableModules {
  modules: LineModule[];
  /** 부모 모듈마다 줄 표 하나 — 레시피 트리 차례(부모가 자식보다 먼저) */
  tables: LineTableUnit[];
  /** 줄 상한 — 고른 벨트 가운데 가장 빠른 것의 레인 하나(C2). 고른 벨트가 없으면 0 */
  lineCap: number;
  /** 줄 상한을 정한 벨트(고른 벨트 가운데 가장 빠른 것) — 화면이 그 수가 어디서 왔나를 밝힌다. 고른 벨트가 없으면 null */
  lineBelt: string | null;
  /** 위저드에서 고른 벨트 수 */
  beltCount: number;
  /** 트리를 못 펼쳤으면 까닭 */
  issue: string | null;
}

export function lineTableModulesOf(input: ContainerWizardInput, gameData: GameDataLookup): LineTableModules {
  const { recipeMap, itemToRecipe, entityMap } = gameData;
  let lineCap = 0, lineBelt: string | null = null;
  for (const name of input.selectedBelts) {
    const cap = laneThroughput(entityMap.get(name));
    if (cap > lineCap) { lineCap = cap; lineBelt = name; }
  }
  const belt = { lineCap, lineBelt, beltCount: input.selectedBelts.length };
  if (!input.targetRecipe) return { modules: [], tables: [], ...belt, issue: "위저드에서 레시피를 고르지 않았다" };
  const expanded = expandRecipeTree(
    input.targetRecipe, recipeMap, itemToRecipe, input.internalIngredients,
    new Map(Object.entries(input.recipeOverrides ?? {})),
  );
  if (!expanded.recipeName) return { modules: [], tables: [], ...belt, issue: `레시피를 찾을 수 없다: ${input.targetRecipe}` };
  const params = makeMachineParamsLookup(input.selectedMachines, undefined, gameData);
  const tree = input.countMode === "min"
    ? assignMinimumCounts(expanded)
    : assignThroughputCounts(expanded, input.countMode.perTarget, recipeMap, params);
  const pick = makeMachinePicker(input, gameData);

  const modules: LineModule[] = [], links: LineLink[] = [];
  const walk = (node: RecipeTreeNode, key: string, depth: number, parent: { node: RecipeTreeNode; key: string } | null) => {
    if (node.external || !node.recipeName) return;
    modules.push({
      key, recipeName: node.recipeName, itemName: node.itemName,
      machineName: pick(node.recipeName)?.name ?? null,
      machineCount: Math.max(1, node.machineCount), depth, parentKey: parent?.key ?? null,
    });
    if (parent) links.push(linkOf(node, key, parent.node, parent.key));
    node.children.forEach((c, i) => walk(c, `${key}.${i}`, depth + 1, { node, key }));
  };

  const linkOf = (child: RecipeTreeNode, childKey: string, parent: RecipeTreeNode, parentKey: string): LineLink => {
    const item = child.itemName;
    const parentRecipe = recipeMap.get(parent.recipeName!), childRecipe = recipeMap.get(child.recipeName!);
    const fluid = parentRecipe?.ingredients.find((i) => i.name === item)?.type === "fluid";
    const base = { key: `${childKey}>${parentKey}`, item, childKey, parentKey, fluid };
    const none: LinkValues = { parent: null, child: null, lineCap: null };
    if (fluid) return { ...base, values: none, issue: "유체 — 줄이 아니라 파이프로 나른다(줄 표 밖)" };
    if (!parentRecipe || !childRecipe) return { ...base, values: none, issue: "게임데이터에 레시피가 없다" };
    // 머신을 골라야 한 대의 양이 정해진다(처리량 기준이면 대수도) — 안 골랐으면 그쪽 값은 아직 없다
    const pp = params(parent.recipeName!), cp = params(child.recipeName!);
    const d = pp ? clusterLineRate(parentRecipe, "input", item, 1, pp) : null;
    const p = cp ? perMachineItemsPerSec(childRecipe, item, cp) : null;
    if (d === undefined || p === undefined) return { ...base, values: none, issue: "게임데이터에 수량이 없어 양을 모른다" };
    const values: LinkValues = {
      parent: d === null ? null : { count: Math.max(1, parent.machineCount), rate: d },
      child: p === null ? null : { count: Math.max(1, child.machineCount), rate: p },
      lineCap: lineCap > 0 ? lineCap : null,
    };
    return { ...base, values, issue: null };
  };

  walk(tree, "0", 0, null);
  // 부모 모듈마다 묶는다 — 모듈 차례(트리를 위에서부터 걸은 차례)를 따르고, 자식 모듈이 없는 모듈은 줄 표가 없다
  const tables = modules
    .map((m) => ({ parentKey: m.key, links: links.filter((l) => l.parentKey === m.key) }))
    .filter((t) => t.links.length > 0);
  return { modules, tables, ...belt, issue: null };
}
