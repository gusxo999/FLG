/**
 * 줄 표의 입구 — 위저드 입력에서 **모듈과 그 사이의 품목 줄** 을 뽑는다. 배치는 하지 않는다.
 *
 * 모듈 하나 = 레시피 트리의 노드 하나(같은 레시피 머신의 기둥). 줄은 두 모듈 사이에 있다 — 자식 모듈이 품목 하나를
 * 싣고 부모 모듈이 받는다. 그 품목마다 [LinkSpec] 을 짓고, 셈은 [queryLineTable](../../link/lineTable/query.ts) 이 한다.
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
import type { LinkSpec } from "../../link/lineTable/types";
import { specIssue } from "../../link/lineTable/query";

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
  /** 셈할 수 있으면 입력, 아니면 null 과 까닭 */
  spec: LinkSpec | null;
  issue: string | null;
}

export interface LineTableModules {
  modules: LineModule[];
  links: LineLink[];
  /** 줄 상한 — 고른 벨트 가운데 가장 빠른 것의 레인 하나(C2). 고른 벨트가 없으면 0 */
  lineCap: number;
  /** 트리를 못 펼쳤으면 까닭 */
  issue: string | null;
}

export function lineTableModulesOf(input: ContainerWizardInput, gameData: GameDataLookup): LineTableModules {
  const { recipeMap, itemToRecipe, entityMap } = gameData;
  const lineCap = Math.max(0, ...input.selectedBelts.map((name) => laneThroughput(entityMap.get(name))));
  if (!input.targetRecipe) return { modules: [], links: [], lineCap, issue: "위저드에서 레시피를 고르지 않았다" };
  const expanded = expandRecipeTree(
    input.targetRecipe, recipeMap, itemToRecipe, input.internalIngredients,
    new Map(Object.entries(input.recipeOverrides ?? {})),
  );
  if (!expanded.recipeName) return { modules: [], links: [], lineCap, issue: `레시피를 찾을 수 없다: ${input.targetRecipe}` };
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
    const base = { key: `${childKey}>${parentKey}`, item, childKey, parentKey };
    const parentRecipe = recipeMap.get(parent.recipeName!), childRecipe = recipeMap.get(child.recipeName!);
    const fluid = parentRecipe?.ingredients.find((i) => i.name === item)?.type === "fluid";
    if (fluid) return { ...base, fluid, spec: null, issue: "유체 — 줄이 아니라 파이프로 나른다(줄 표 밖)" };
    const pp = params(parent.recipeName!), cp = params(child.recipeName!);
    if (!parentRecipe || !childRecipe || !pp || !cp) return { ...base, fluid, spec: null, issue: "머신을 고르지 않아 양을 모른다" };
    const d = clusterLineRate(parentRecipe, "input", item, 1, pp);
    const p = perMachineItemsPerSec(childRecipe, item, cp);
    if (d === undefined || p === undefined) return { ...base, fluid, spec: null, issue: "게임데이터에 수량이 없어 양을 모른다" };
    const spec: LinkSpec = {
      parentCount: Math.max(1, parent.machineCount), parentRate: d,
      childCount: Math.max(1, child.machineCount), childRate: p, lineCap,
    };
    return { ...base, fluid, spec, issue: specIssue(spec) };
  };

  walk(tree, "0", 0, null);
  return { modules, links, lineCap, issue: null };
}
