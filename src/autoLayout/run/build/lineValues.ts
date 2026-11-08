/**
 * 값 표의 행 — 줄 표의 절이 읽는 값(부모 · 자식 대수 · 한 대의 양 · 줄 상한)과, 그 값을 만드는 값을 행 하나에 하나씩 낸다
 * (사용자 2026-11-07 — 값 표. 계획 `tempPlanDocs/줄-표/줄-표.md` 어긋난 곳 17. 2026-11-08 선택 표를 합쳐 위저드 단계로 묶는다 — [byStage]).
 *
 * 절이 읽는 값은 예전에 다 만들어진 수로 들어와, 어느 선택이 그 수를 어떻게 만들었나가 줄 표에 안 보였다. 여기서는 값마다
 * 수 · 식 · 셈 안의 규칙 · 정한 곳(위저드 단계 · 게임 데이터 · 셈) · 읽는 값을 함께 낸다. **줄 표가 읽는 값도 이 행에서 꺼낸다**
 * ([lineTableModulesOf](./lineTable.ts)) — 화면의 수와 절이 읽는 수가 하나다.
 *
 * 셈은 위저드 미리보기의 머신 대수와 같은 함수다 — 한 대가 내는 양 `perMachineItemsPerSec` · 먹는 양 `clusterLineRate` ·
 * 머신 고르기 `makeMachinePicker` · `makeMachineParamsLookup`. 대수의 올림과 제작 시간의 1 초 폴백만 여기서 다시 적는다
 * (`tree/arith/recipe.ts` 의 `countForDemand` · `craftTime` 은 내보내지 않는다) — 같은 수인지는 시험이 묶는다(`lineTable.test.ts`).
 * 다른 것은 하나다 — 머신을 안 골랐거나 수량을 모르면 미리보기는 한 대로 놓고 이어 세지만, 여기서는 *아직* 으로 둔다.
 * 지어낸 한 대에서 내려온 수를 절이 읽지 않게.
 *
 * 행은 트리를 위에서부터 걸은 차례로 낸다. 품목 줄 하나의 값 표는 그 줄의 절이 읽는 행에서 *읽는 값* 을 끝까지 따라간 행들이다([linkRows]).
 */
import { productYield, type GameDataLookup, type Recipe } from "../../../types/gameData";
import type { ContainerWizardInput } from "../../shared/types";
import type { RecipeTreeNode } from "../../tree/types/recipe";
import { clusterLineRate, perMachineItemsPerSec } from "../../tree/arith/recipe";
import { makeMachineParamsLookup, makeMachinePicker } from "../gamedata/picker";
import { laneThroughput } from "../../shared/arith/belt";
import { fmt } from "../../link/lineTable/query";
import type { ClauseId } from "../../link/lineTable/types";

/** 값이 정해지는 위저드 단계 — 1 레시피 · 2 조립기계 · 4 벨트(줄 표가 읽는 값을 정하는 단계만) */
export type ValueStage = 1 | 2 | 4;

/** 값이 어디서 왔나 */
export type ValueSource =
  /** 위저드에서 정했다 — 사람이 골랐거나, 후보가 하나라 정해졌다(`auto`) */
  | { kind: "wizard"; stage: ValueStage; auto: boolean }
  /** 게임 데이터(레시피) */
  | { kind: "data"; what: string }
  /** 다른 행을 읽어 식으로 셈했다 */
  | { kind: "calc" };

/** 값 표의 행 하나 */
export interface ValueRow {
  id: string;
  /** 어느 모듈의 값인가 — 레시피 트리 안의 자리(`LineModule.key`). 모듈 밖의 값(머신 수 정하는 법 · 목표 처리량 · 줄 상한)이면 null */
  moduleKey: string | null;
  /** 사람이 읽는 이름 — 모듈 안의 값이면 모듈을 빼고(`대수` · `한 대가 받는 양 — 철판`) */
  name: string;
  /** 정해졌나 */
  decided: boolean;
  /** 수로 쓰는 값 — 줄 표가 읽는 수가 이것이다. 수가 아닌 값(머신 수 정하는 법 · 레시피)이면 null */
  num: number | null;
  /** 화면의 값 — 아직이면 null */
  text: string | null;
  /** 식 — 읽는 값의 수를 넣어. 위저드 · 게임 데이터에서 바로 온 값이면 null */
  formula: string | null;
  /** 셈 안의 규칙 — 사람의 말로 */
  rule: string | null;
  source: ValueSource;
  /** 이 값을 셈하려고 읽는 행 */
  reads: string[];
  /** 이 값이 정해지는 위저드 단계 — 제 출처와 읽는 행 가운데 가장 늦은 것(아직이어도 정해질 단계) */
  stage: ValueStage;
  /** 아직일 때 — 무엇을 정하면 정해지나 */
  waiting: string | null;
  /** 게임 데이터에 수량이 없어 셈할 수 없다 — 줄 표는 이 줄을 셈하지 않는다 */
  unknown: boolean;
  /** 이 값을 바로 읽는 절 — 품목 줄 하나의 값 표에서만 채운다([linkRows]) */
  clauses: ClauseId[];
}

/** 후보가 하나라 정해졌나 — 위저드가 건너뛴 단계(`UI/store/wizardDecided.ts`) */
export interface PickedAuto { machine: boolean; belt: boolean }

/** 줄 상한을 정한 벨트 — 고른 벨트 가운데 가장 빠른 것의 레인 하나(C2) */
export interface LineCapSource { cap: number; belt: string | null; beltCount: number }

export function lineCapOf(input: ContainerWizardInput, gameData: GameDataLookup): LineCapSource {
  let cap = 0, belt: string | null = null;
  for (const name of input.selectedBelts) {
    const c = laneThroughput(gameData.entityMap.get(name));
    if (c > cap) { cap = c; belt = name; }
  }
  return { cap, belt, beltCount: input.selectedBelts.length };
}

/** 제작 시간 — 0 · 누락이면 1 초(`tree/arith/recipe.ts` 의 `craftTime` 과 같은 규칙) */
const craftSeconds = (r: Recipe) => (r.energy_required > 0 ? r.energy_required : 1);

/**
 * 모든 행 — 트리를 위에서부터 걸은 차례(삽입 차례가 화면의 차례다). `tree` 는 펼친 레시피 트리(대수는 읽지 않는다 — 여기서 센다).
 * 만들 레시피를 안 골랐으면 `tree` 가 null 이고 모듈 밖의 행만 낸다.
 */
export function valueRowsOf(
  input: ContainerWizardInput, gameData: GameDataLookup, tree: RecipeTreeNode | null, auto: PickedAuto,
): Map<string, ValueRow> {
  const { recipeMap, entityMap } = gameData;
  const rows = new Map<string, ValueRow>();
  const entityLabel = (name: string) => entityMap.get(name)?.localised_name || name;
  const params = makeMachineParamsLookup(input.selectedMachines, undefined, gameData);
  const pick = makeMachinePicker(input, gameData);
  const throughput = input.countMode !== "min";

  type Draft = Omit<ValueRow, "stage" | "clauses" | "unknown" | "waiting"> & { waiting?: string | null; unknown?: boolean };
  const add = (r: Draft): ValueRow => {
    const stage: ValueStage = r.source.kind === "wizard" ? r.source.stage
      : r.source.kind === "data" ? 1
        : (Math.max(1, ...r.reads.map((id) => rows.get(id)?.stage ?? 1)) as ValueStage);
    const row: ValueRow = { waiting: null, unknown: false, ...r, stage, clauses: [] };
    rows.set(row.id, row);
    return row;
  };
  /** 셈한 행 — 읽는 행이 다 정해졌을 때만 `f` 를 부른다. 아니면 첫 *아직* 의 까닭을 물려받는다 */
  const calc = (
    base: Pick<ValueRow, "id" | "moduleKey" | "name" | "reads"> & { rule?: string | null },
    f: () => { num: number; text: string; formula: string } | { waiting: string; unknown?: boolean },
  ): ValueRow => {
    const pending = base.reads.map((id) => rows.get(id)).find((r) => !r || !r.decided);
    const common = { ...base, rule: base.rule ?? null, source: { kind: "calc" } as const };
    if (pending) {
      return add({ ...common, decided: false, num: null, text: null, formula: null, waiting: pending.waiting ?? "앞 값이 정해지면", unknown: pending.unknown });
    }
    const v = f();
    return "waiting" in v
      ? add({ ...common, decided: false, num: null, text: null, formula: null, waiting: v.waiting, unknown: v.unknown ?? false })
      : add({ ...common, decided: true, ...v });
  };

  add({
    id: "mode", moduleKey: null, name: "머신 수 정하는 법", decided: true, num: null,
    text: throughput ? "처리량 기준" : "최소값", formula: null,
    rule: throughput ? "완성품이 목표 처리량만큼 나오게, 위 모듈부터 아래로 대수를 정한다" : "모든 모듈을 한 대로 놓는다",
    source: { kind: "wizard", stage: 1, auto: false }, reads: [],
  });
  if (input.countMode !== "min") {
    const perTarget = input.countMode.perTarget;
    add({
      id: "target", moduleKey: null, name: "목표 처리량", decided: true, num: perTarget,
      text: `${fmt(perTarget)}/s${tree ? ` — ${tree.itemName}` : ""}`, formula: null, rule: null,
      source: { kind: "wizard", stage: 1, auto: false }, reads: [],
    });
  }
  const capSrc = lineCapOf(input, gameData);
  add(capSrc.cap > 0
    ? {
      id: "lineCap", moduleKey: null, name: "줄 상한(줄 하나가 나르는 양)", decided: true, num: capSrc.cap,
      text: `${fmt(capSrc.cap)}/s`, formula: `${entityLabel(capSrc.belt!)} 운반량 ${fmt(capSrc.cap * 2)}/s ÷ 2`,
      rule: capSrc.beltCount > 1
        ? "줄 하나는 레인 하나만 쓴다(레인 하나는 벨트 운반량의 절반) · 고른 벨트 가운데 가장 빠른 것"
        : "줄 하나는 레인 하나만 쓴다(레인 하나는 벨트 운반량의 절반)",
      source: { kind: "wizard", stage: 4, auto: auto.belt }, reads: [],
    }
    : {
      id: "lineCap", moduleKey: null, name: "줄 상한(줄 하나가 나르는 양)", decided: false, num: null, text: null, formula: null,
      rule: null, source: { kind: "wizard", stage: 4, auto: false }, reads: [], waiting: "4. 벨트에서 벨트를 고르면",
    });
  if (!tree || tree.external || !tree.recipeName) return rows;

  const walk = (node: RecipeTreeNode, key: string, parentKey: string | null) => {
    if (node.external || !node.recipeName) return;
    const recipe = recipeMap.get(node.recipeName);
    const machineId = `${key}:machine`, recipeId = `${key}:recipe`, outId = `${key}:out`, countId = `${key}:count`;
    const mp = params(node.recipeName);
    const machine = pick(node.recipeName);
    add(mp && machine
      ? {
        id: machineId, moduleKey: key, name: "머신", decided: true, num: mp.craftingSpeed,
        text: `${entityLabel(machine.name)} · 제작 속도 ${fmt(mp.craftingSpeed)}`, formula: null,
        rule: "고른 머신 가운데 이 레시피를 만들 수 있는 것 중 가장 빠른 것 · 모듈은 아직 넣지 않는다 — 제작 속도는 머신의 기본값",
        source: { kind: "wizard", stage: 2, auto: auto.machine }, reads: [],
      }
      : {
        id: machineId, moduleKey: key, name: "머신", decided: false, num: null, text: null, formula: null, rule: null,
        source: { kind: "wizard", stage: 2, auto: false }, reads: [],
        waiting: `2. 조립기계에서 이 레시피(분류 ${recipe?.category ?? "?"})를 만들 수 있는 머신을 고르면`,
      });
    const product = recipe?.products.find((p) => p.name === node.itemName) ?? recipe?.products[0];
    const yieldPerCraft = product ? productYield(product) : undefined;
    add(recipe
      ? {
        id: recipeId, moduleKey: key, name: "레시피", decided: true, num: null,
        text: `${fmt(craftSeconds(recipe))}초에 ${recipe.ingredients.map((i) => `${i.name} ${fmt(i.amount)}개`).join(" · ") || "재료 없음"}`
          + ` → ${node.itemName} ${yieldPerCraft === undefined ? "수량 모름" : `${fmt(yieldPerCraft)}개`}`,
        formula: null, rule: null, source: { kind: "data", what: `레시피 ${recipe.localised_name || recipe.name}` }, reads: [],
      }
      : {
        id: recipeId, moduleKey: key, name: "레시피", decided: false, num: null, text: null, formula: null, rule: null,
        source: { kind: "data", what: `레시피 ${node.recipeName}` }, reads: [], waiting: "게임 데이터에 이 레시피가 없다", unknown: true,
      });
    calc({ id: outId, moduleKey: key, name: `한 대가 내는 양 — ${node.itemName}`, reads: [recipeId, machineId] }, () => {
      const per = perMachineItemsPerSec(recipe!, node.itemName, mp!);
      if (per === undefined || yieldPerCraft === undefined) return { waiting: "게임 데이터에 산출 수량이 없다", unknown: true };
      return {
        num: per, text: `${fmt(per)}/s`,
        formula: `산출 ${fmt(yieldPerCraft)}개 × 제작 속도 ${fmt(mp!.craftingSpeed)} ÷ 제작 시간 ${fmt(craftSeconds(recipe!))}초`,
      };
    });
    if (input.countMode === "min") {
      add({
        id: countId, moduleKey: key, name: "대수", decided: true, num: 1, text: "1 대", formula: null,
        rule: "머신 수 정하는 법이 최소값이라 모든 모듈이 한 대", source: { kind: "calc" }, reads: ["mode"],
      });
    } else {
      const demandId = parentKey === null ? "target" : `${parentKey}:total:${node.itemName}`;
      calc({
        id: countId, moduleKey: key, name: "대수", reads: ["mode", demandId, outId],
        rule: "머신은 한 대 단위라 모자라지 않게 올린다",
      }, () => {
        const demand = rows.get(demandId)!.num!, per = rows.get(outId)!.num!;
        // `countForDemand` 와 같은 식 — 한 대가 내는 양이 0 이면 한 대(그 레시피가 이 품목을 안 낸다)
        const n = per > 0 ? Math.max(1, Math.ceil(demand / per)) : 1;
        return { num: n, text: `${n} 대`, formula: per > 0 ? `올림(${fmt(demand)}/s ÷ ${fmt(per)}/s)` : "한 대가 내는 양이 0 이라 한 대" };
      });
    }
    // 자식 모듈마다 — 이 모듈이 그 품목을 먹는 양. 자식의 대수(처리량 기준)와 줄 표의 *부모는 모두 다 받는다* 가 읽는다
    for (const child of node.children) {
      if (child.external || !child.recipeName) continue;
      const item = child.itemName;
      const takeId = `${key}:take:${item}`, totalId = `${key}:total:${item}`;
      const amount = recipe?.ingredients.find((i) => i.name === item)?.amount ?? 0;
      calc({ id: takeId, moduleKey: key, name: `한 대가 받는 양 — ${item}`, reads: [recipeId, machineId] }, () => {
        const d = clusterLineRate(recipe!, "input", item, 1, mp!)!;
        return {
          num: d, text: `${fmt(d)}/s`,
          formula: `재료 ${fmt(amount)}개 × 제작 속도 ${fmt(mp!.craftingSpeed)} ÷ 제작 시간 ${fmt(craftSeconds(recipe!))}초`,
        };
      });
      calc({
        id: totalId, moduleKey: key, name: `받는 합 — ${item}`, reads: [countId, takeId],
        rule: "머신은 다 돈다고 놓는다(덜 도는 비율은 넣지 않는다)",
      }, () => {
        const n = rows.get(countId)!.num!;
        // 미리보기가 자식에게 내려보내는 수요와 같은 식(`buildThroughput` — 대수 × 제작 속도 ÷ 제작 시간 × 재료 수량)
        const t = clusterLineRate(recipe!, "input", item, n, mp!)!;
        return { num: t, text: `${fmt(t)}/s`, formula: `${n}대 × ${fmt(rows.get(takeId)!.num!)}/s` };
      });
    }
    node.children.forEach((c, i) => walk(c, `${key}.${i}`, key));
  };
  walk(tree, "0", null);
  return rows;
}

/** 품목 줄 하나의 절이 바로 읽는 행 — 그 행에서 *읽는 값* 을 끝까지 따라간 것이 그 줄의 값 표다 */
function clauseSeeds(parentKey: string, childKey: string, item: string): [string, ClauseId[]][] {
  return [
    [`${parentKey}:count`, ["C1"]],
    [`${parentKey}:take:${item}`, ["C1"]],
    [`${childKey}:count`, ["U10"]],
    [`${childKey}:out`, ["U10"]],
    ["lineCap", ["C2"]],
  ];
}

/** 품목 줄 하나의 값 표 — 절이 읽는 행과, 그 행이 읽는 행을 끝까지. 차례는 트리를 걸은 차례 */
export function linkRows(all: Map<string, ValueRow>, parentKey: string, childKey: string, item: string): ValueRow[] {
  const seeds = clauseSeeds(parentKey, childKey, item);
  const clausesOf = new Map(seeds);
  const keep = new Set<string>();
  const visit = (id: string) => {
    const r = all.get(id);
    if (!r || keep.has(id)) return;
    keep.add(id);
    r.reads.forEach(visit);
  };
  // 머신 수 정하는 법은 늘 보인다 — 대수가 어느 식으로 셈해졌나를 정한다. 자식이 내야 할 양(처리량 기준)은 부모가 받는 합이라
  // 그 행도 자식 대수가 읽어 들어온다
  visit("mode");
  seeds.forEach(([id]) => visit(id));
  return [...all.values()].filter((r) => keep.has(r.id)).map((r) => ({ ...r, clauses: clausesOf.get(r.id) ?? [] }));
}

/**
 * 값 표의 차례 — 위저드 단계로, 같은 단계 안에서는 만든 차례(트리를 걸은 차례). **어느 행이든 그 행이 읽는 행이 늘 그 행보다 앞에 온다** —
 * 단계는 읽는 행 가운데 가장 늦은 단계이고([valueRowsOf] 의 `add`), 같은 단계 안에서는 읽히는 행이 먼저 만들어지기 때문이다(`calc`).
 * 그래서 화면은 단계로 묶어 놓기만 해도 *이 수는 왜 이 수인가* 를 위로 올라가며 읽는다(사용자 2026-11-08 — 값 표 · 선택 표를 합쳤다).
 */
export function byStage(rows: readonly ValueRow[]): ValueRow[] {
  return rows.map((r, i) => [r, i] as const).sort((a, b) => a[0].stage - b[0].stage || a[1] - b[1]).map(([r]) => r);
}

/** 모듈을 안 골랐을 때의 값 표 — 모듈 밖의 행(머신 수 정하는 법 · 목표 처리량 · 줄 상한) */
export function globalRows(all: Map<string, ValueRow>): ValueRow[] {
  return [...all.values()].filter((r) => r.moduleKey === null).map((r) => ({ ...r, clauses: r.id === "lineCap" ? ["C2"] : [] }));
}
