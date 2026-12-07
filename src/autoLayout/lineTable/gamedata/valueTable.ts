/**
 * 값 표의 행 — 줄 표의 절이 읽는 값(부모 · 자식 대수 · 한 대의 양 · 줄 상한)과, 그 값을 만드는 값을 행 하나에 하나씩 낸다
 * (사용자 2026-11-07 — 값 표. 계획 `tempPlanDocs/줄-표/줄-표.md` 어긋난 곳 17. 2026-11-08 선택 표를 합쳐 위저드 단계로 묶는다 — [byStage]).
 *
 * 절이 읽는 값은 예전에 다 만들어진 수로 들어와, 어느 선택이 그 수를 어떻게 만들었나가 줄 표에 안 보였다. 여기서는 값마다
 * 수 · 식 · 셈 안의 규칙 · 정한 곳(위저드 단계 · 게임 데이터 · 셈) · 읽는 값을 함께 낸다. **줄 표가 읽는 값도 이 행에서 꺼낸다**
 * ([lineTableModulesOf](./modules.ts)) — 화면의 수와 절이 읽는 수가 하나다. 줄 표가 이 수로 셈하는 값과 *줄 표에서* 는
 * 줄 표 쪽([lineTableRows](../values.ts))이 더한다.
 *
 * 글은 조각(`Piece`)으로 낸다 — 수마다 어느 값의 수인가를 들어 화면이 그 값의 색으로 칠하고 설명을 띄운다(사용자 2026-11-08 — 수 전부).
 * 레시피의 제작 시간 · 재료 수량 · 산출은 레시피 행 하나 안의 수라 저마다의 id(`<모듈>:recipe:time` · `:in:<품목>` · `:out`)와 설명(`parts`)을 가진다.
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
import { makeMachineParamsLookup, makeMachinePicker } from "../../run/gamedata/picker";
import { beltThroughput, laneThroughput } from "../../shared/arith/belt";
import { inserterCycleTicks, inserterReach, inserterThroughput } from "../../shared/arith/inserter";
import { fmt } from "../query";
import { type SeedIds } from "../values";
import type { NumberInfo, Piece, ValueRow } from "../types";

/** 후보가 하나라 정해졌나 — 위저드가 건너뛴 단계(화면 쪽 스토어의 `wizardDecided.ts`) */
export interface PickedAuto { machine: boolean; belt: boolean; inserter?: boolean }

/** 팔 길이 하나의 투입기 — 고른 투입기 가운데 그 팔 길이에서 가장 빠른 것(배치 경로의 `shared/gamedata/spec.ts` 와 같은 규칙) */
export interface ArmSource { reach: number; inserter: string; throughput: number; picked: number }

/**
 * 고른 투입기를 팔 길이마다 가장 빠른 것 하나로 — 팔 길이 차례.
 * 운반량은 사용자가 정한 값(보정값)이 있으면 그 값 그대로, 없으면 회전 속도로 어림한다(`inserterThroughput`).
 * 줄 표에 넣은 까닭은 작은 몫 규칙 1 의 어긋남이다(2026-12-03) — 두 줄에 싣는 머신이 한 줄에 싣는 몫은
 * [max(0, 한 대의 양 − 다른 팔의 운반량), min(한 대의 양, 그 팔의 운반량)] 안에서만 움직이고(막힌 팔의 몫은 다른 팔로 간다 — 게임 사실),
 * 넘친 몫을 다른 줄로 돌릴 수 있나도 다른 팔의 운반량이 정한다. 아직 어느 The Rule 도 이 행을 읽지 않는다.
 * 어느 줄이 어느 팔 길이를 쓰나는 배열이 정하므로 여기서는 팔 길이마다 낸다.
 */
export function armSourcesOf(input: ContainerWizardInput, gameData: GameDataLookup): ArmSource[] {
  const byReach = new Map<number, ArmSource>();
  const picked = new Map<number, number>();
  for (const name of input.selectedInserters) {
    const entity = gameData.entityMap.get(name);
    const reach = inserterReach(entity);
    const throughput = inserterThroughput(entity, input.inserterOverrides?.[name]);
    if (!entity || throughput <= 0) continue;
    picked.set(reach, (picked.get(reach) ?? 0) + 1);
    const cur = byReach.get(reach);
    if (!cur || throughput > cur.throughput) byReach.set(reach, { reach, inserter: name, throughput, picked: 0 });
  }
  return [...byReach.values()].map((a) => ({ ...a, picked: picked.get(a.reach)! })).sort((a, b) => a.reach - b.reach);
}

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

/** 레시피 행 안의 수 — 제작 시간 · 재료 수량 · 산출 */
const recipeTimeId = (key: string) => `${key}:recipe:time`;
const recipeInId = (key: string, item: string) => `${key}:recipe:in:${item}`;
const recipeOutId = (key: string) => `${key}:recipe:out`;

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
  /** 이 행 자신의 수 — 수 attribute 의 굵은 글 */
  const own = (id: string, text: string): Piece => ({ ref: id, text, key: true });
  /** 다른 행의 수 */
  const ref = (id: string, text: string): Piece => ({ ref: id, text });

  type Draft = Omit<ValueRow, "unknown" | "waiting" | "use" | "parts" | "derived">
    & { waiting?: string | null; unknown?: boolean; parts?: NumberInfo[] };
  const add = (r: Draft): ValueRow => {
    const row: ValueRow = { waiting: null, unknown: false, parts: [], ...r, use: null, derived: false };
    rows.set(row.id, row);
    return row;
  };
  /** 셈한 행 — 읽는 행이 다 정해졌을 때만 `f` 를 부른다. 아니면 첫 *아직* 의 까닭을 물려받는다 */
  const calc = (
    base: Pick<ValueRow, "id" | "moduleKey" | "name" | "reads"> & { rule?: string | null },
    f: () => { num: number; text: string; formula: Piece[] } | { waiting: string; unknown?: boolean },
  ): ValueRow => {
    const pending = base.reads.map((id) => rows.get(id)).find((r) => !r || r.waiting !== null);
    const common = { ...base, rule: base.rule ?? null, source: { kind: "calc" } as const };
    if (pending) {
      return add({ ...common, num: null, text: null, formula: null, waiting: pending.waiting ?? "앞 값이 정해지면", unknown: pending.unknown });
    }
    const v = f();
    return "waiting" in v
      ? add({ ...common, num: null, text: null, formula: null, waiting: v.waiting, unknown: v.unknown ?? false })
      : add({ ...common, num: v.num, text: [own(base.id, v.text)], formula: v.formula });
  };

  add({
    id: "mode", moduleKey: null, name: "머신 수 정하는 법", num: null,
    text: [throughput ? "처리량 기준" : "최소값"], formula: null,
    rule: throughput ? "완성품이 목표 처리량만큼 나오게, 위 모듈부터 아래로 대수를 정한다" : "모든 모듈을 한 대로 놓는다",
    source: { kind: "wizard", stage: 1, auto: false }, reads: [],
  });
  if (input.countMode !== "min") {
    const perTarget = input.countMode.perTarget;
    add({
      id: "target", moduleKey: null, name: "목표 처리량", num: perTarget,
      text: [own("target", `${fmt(perTarget)}/s`), ...(tree ? [` — ${tree.itemName}`] : [])], formula: null,
      rule: "만들 레시피의 완성품이 1 초에 이만큼 나와야 한다",
      source: { kind: "wizard", stage: 1, auto: false }, reads: [],
    });
  }
  const arms = armSourcesOf(input, gameData);
  for (const a of arms) {
    const id = `inserter:${a.reach}`;
    const entity = entityMap.get(a.inserter);
    const ov = input.inserterOverrides?.[a.inserter];
    const userSet = ov?.throughput !== undefined && ov.throughput > 0;
    const stack = Math.max(1, ov?.stackSize ?? 1);
    add({
      id, moduleKey: null, name: `투입기 — 팔 길이 ${a.reach}`, num: a.throughput,
      text: [`${entityLabel(a.inserter)} · 운반량 `, own(id, `${fmt(a.throughput)}/s`)],
      formula: userSet ? null : [`손 크기 ${stack}개 × 60틱 ÷ 한 번 오가는 ${inserterCycleTicks(entity)}틱`],
      rule: [
        a.picked > 1 ? "고른 투입기 가운데 팔 길이가 같은 것 중 가장 빠른 것" : null,
        userSet ? "운반량은 사용자가 정한 값(보정값)" : "한 번 오가는 틱 = 2 × ⌊0.5 ÷ 회전 속도⌋ — 회전 속도만 셈한 어림이다(벨트에서 틈을 기다리는 시간은 안 넣었다)",
      ].filter((x) => x !== null).join(" · "),
      source: { kind: "wizard", stage: 3, auto: auto.inserter ?? false }, reads: [],
    });
  }
  if (arms.length === 0) {
    add({
      id: "inserter", moduleKey: null, name: "투입기", num: null, text: null, formula: null,
      rule: null, source: { kind: "wizard", stage: 3, auto: false }, reads: [], waiting: "3. 투입기에서 투입기를 고르면",
    });
  }
  const capSrc = lineCapOf(input, gameData);
  if (capSrc.cap > 0) {
    const throughputOf = beltThroughput(entityMap.get(capSrc.belt!));
    add({
      id: "belt", moduleKey: null, name: "벨트", num: throughputOf,
      text: [`${entityLabel(capSrc.belt!)} · 운반량 `, own("belt", `${fmt(throughputOf)}/s`)], formula: null,
      rule: capSrc.beltCount > 1 ? "고른 벨트 가운데 가장 빠른 것" : null,
      source: { kind: "wizard", stage: 4, auto: auto.belt }, reads: [],
    });
    add({
      id: "lineCap", moduleKey: null, name: "줄 상한(줄 하나가 나르는 양)", num: capSrc.cap,
      text: [own("lineCap", `${fmt(capSrc.cap)}/s`)], formula: [ref("belt", `${fmt(throughputOf)}/s`), " ÷ ", ref("c-lanes", "2")],
      rule: "줄 하나는 레인 하나만 쓴다(레인 하나는 벨트 운반량의 절반)",
      source: { kind: "calc" }, reads: ["belt"],
    });
  } else {
    add({
      id: "lineCap", moduleKey: null, name: "줄 상한(줄 하나가 나르는 양)", num: null, text: null, formula: null,
      rule: null, source: { kind: "wizard", stage: 4, auto: false }, reads: [], waiting: "4. 벨트에서 벨트를 고르면",
    });
  }
  if (!tree || tree.external || !tree.recipeName) return rows;

  const walk = (node: RecipeTreeNode, key: string, parentKey: string | null) => {
    if (node.external || !node.recipeName) return;
    const recipe = recipeMap.get(node.recipeName);
    const machineId = `${key}:machine`, recipeId = `${key}:recipe`, outId = `${key}:out`, countId = `${key}:count`;
    const mp = params(node.recipeName);
    const machine = pick(node.recipeName);
    const recipeLabel = recipe?.localised_name || node.recipeName;
    add(mp && machine
      ? {
        id: machineId, moduleKey: key, name: "머신", num: mp.craftingSpeed,
        text: [`${entityLabel(machine.name)} · 제작 속도 `, own(machineId, fmt(mp.craftingSpeed))], formula: null,
        rule: "고른 머신 가운데 이 레시피를 만들 수 있는 것 중 가장 빠른 것 · 모듈은 아직 넣지 않는다 — 제작 속도는 머신의 기본값",
        source: { kind: "wizard", stage: 2, auto: auto.machine }, reads: [],
      }
      : {
        id: machineId, moduleKey: key, name: "머신", num: null, text: null, formula: null, rule: null,
        source: { kind: "wizard", stage: 2, auto: false }, reads: [],
        waiting: `2. 조립기계에서 이 레시피(분류 ${recipe?.category ?? "?"})를 만들 수 있는 머신을 고르면`,
      });
    const product = recipe?.products.find((p) => p.name === node.itemName) ?? recipe?.products[0];
    const yieldPerCraft = product ? productYield(product) : undefined;
    const seconds = recipe ? craftSeconds(recipe) : 1;
    add(recipe
      ? {
        id: recipeId, moduleKey: key, name: "레시피", num: null,
        text: [
          own(recipeTimeId(key), `${fmt(seconds)}초`), "에 ",
          ...(recipe.ingredients.length === 0 ? ["재료 없음"] : recipe.ingredients.flatMap((i, n): Piece[] => [
            ...(n > 0 ? [" · "] : []), `${i.name} `, own(recipeInId(key, i.name), `${fmt(i.amount)}개`),
          ])),
          ` → ${node.itemName} `, yieldPerCraft === undefined ? "수량 모름" : own(recipeOutId(key), `${fmt(yieldPerCraft)}개`),
        ],
        formula: null, rule: null, source: { kind: "data", what: `레시피 ${recipeLabel}` }, reads: [],
        parts: [
          { id: recipeTimeId(key), name: `레시피 ${recipeLabel} 의 제작 시간 ${fmt(seconds)}초`, how: `게임 데이터${recipe.energy_required > 0 ? "" : " — 없어서 1 초로 놓았다"}`, use: "한 대가 내는 양 · 받는 양" },
          ...recipe.ingredients.map((i): NumberInfo => ({
            id: recipeInId(key, i.name), name: `레시피 ${recipeLabel} 의 재료 ${i.name} ${fmt(i.amount)}개`,
            how: "게임 데이터 — 한 번 만들 때 먹는 양", use: "한 대가 받는 양(자식 모듈이 대는 재료면 줄 표가 읽는다)",
          })),
          ...(yieldPerCraft === undefined ? [] : [{
            id: recipeOutId(key), name: `레시피 ${recipeLabel} 의 산출 ${node.itemName} ${fmt(yieldPerCraft)}개`,
            how: "게임 데이터 — 한 번 만들 때 나오는 양(확률 · 범위면 기댓값)", use: "한 대가 내는 양",
          }]),
        ],
      }
      : {
        id: recipeId, moduleKey: key, name: "레시피", num: null, text: null, formula: null, rule: null,
        source: { kind: "data", what: `레시피 ${node.recipeName}` }, reads: [], waiting: "게임 데이터에 이 레시피가 없다", unknown: true,
      });
    calc({ id: outId, moduleKey: key, name: `한 대가 내는 양 — ${node.itemName}`, reads: [recipeId, machineId] }, () => {
      const per = perMachineItemsPerSec(recipe!, node.itemName, mp!);
      if (per === undefined || yieldPerCraft === undefined) return { waiting: "게임 데이터에 산출 수량이 없다", unknown: true };
      return {
        num: per, text: `${fmt(per)}/s`,
        formula: ["산출 ", ref(recipeOutId(key), fmt(yieldPerCraft)), " × 제작 속도 ", ref(machineId, fmt(mp!.craftingSpeed)),
          " ÷ 제작 시간 ", ref(recipeTimeId(key), `${fmt(seconds)}초`)],
      };
    });
    if (input.countMode === "min") {
      add({
        id: countId, moduleKey: key, name: "대수", num: 1, text: [own(countId, "1 대")], formula: null,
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
        return {
          num: n, text: `${n} 대`,
          formula: per > 0 ? ["올림(", ref(demandId, `${fmt(demand)}/s`), " ÷ ", ref(outId, `${fmt(per)}/s`), ")"] : ["한 대가 내는 양이 0 이라 한 대"],
        };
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
          formula: ["재료 ", ref(recipeInId(key, item), fmt(amount)), " × 제작 속도 ", ref(machineId, fmt(mp!.craftingSpeed)),
            " ÷ 제작 시간 ", ref(recipeTimeId(key), `${fmt(seconds)}초`)],
        };
      });
      calc({
        id: totalId, moduleKey: key, name: `받는 합 — ${item}`, reads: [countId, takeId],
        rule: "머신은 다 돈다고 놓는다(덜 도는 비율은 넣지 않는다)",
      }, () => {
        const n = rows.get(countId)!.num!;
        // 미리보기가 자식에게 내려보내는 수요와 같은 식(`buildThroughput` — 대수 × 제작 속도 ÷ 제작 시간 × 재료 수량)
        const t = clusterLineRate(recipe!, "input", item, n, mp!)!;
        return { num: t, text: `${fmt(t)}/s`, formula: [ref(countId, String(n)), "대 × ", ref(takeId, `${fmt(rows.get(takeId)!.num!)}/s`)] };
      });
    }
    node.children.forEach((c, i) => walk(c, `${key}.${i}`, key));
  };
  walk(tree, "0", null);
  return rows;
}

/** 품목 줄 하나에서 줄 표가 바로 읽는 행의 id */
export function seedIds(parentKey: string, childKey: string, item: string): SeedIds {
  return {
    parentCount: `${parentKey}:count`, parentRate: `${parentKey}:take:${item}`, parentTotal: `${parentKey}:total:${item}`,
    childCount: `${childKey}:count`, childRate: `${childKey}:out`, lineCap: "lineCap",
  };
}

/** 품목 줄 하나의 값 표 — 줄 표가 읽는 행과, 그 행이 읽는 행을 끝까지. 차례는 트리를 걸은 차례 */
export function linkRows(all: Map<string, ValueRow>, parentKey: string, childKey: string, item: string): ValueRow[] {
  const keep = new Set<string>();
  const visit = (id: string) => {
    const r = all.get(id);
    if (!r || keep.has(id)) return;
    keep.add(id);
    r.reads.forEach(visit);
  };
  // 머신 수 정하는 법은 늘 보인다 — 대수가 어느 식으로 셈해졌나를 정한다. 부모 받는 합은 *부모는 모두 다 받는다* 의 합이라 최소값에서도 든다
  visit("mode");
  Object.values(seedIds(parentKey, childKey, item)).forEach(visit);
  return [...all.values()].filter((r) => keep.has(r.id));
}

/** 모듈을 안 골랐을 때의 값 표 — 모듈 밖의 행(머신 수 정하는 법 · 목표 처리량 · 벨트 · 줄 상한) */
export function globalRows(all: Map<string, ValueRow>): ValueRow[] {
  return [...all.values()].filter((r) => r.moduleKey === null);
}
