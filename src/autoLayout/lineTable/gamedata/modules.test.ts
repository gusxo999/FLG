/**
 * 줄 표의 입구 — 줄 표가 읽는 값을 값 표의 행에서 꺼내고(사용자 2026-11-07 — 값 표), 그 수가 위저드 미리보기의 머신 대수와 같다.
 * 값 표를 위저드 단계로 묶어 놓으면 어느 행이든 그 행이 읽는 행이 위에 있다(2026-11-08 — 선택 표를 합쳤다).
 * 줄 표가 셈한 행은 판정이 쓰는 그 식이고(minLineCount), 화면의 수는 모두 출처(값 표 행 · 레시피 안의 수 · 상수 · split belt 후보의 부등식의 끝)가 있다(2026-11-08).
 * 판은 U11 의 시험 레시피(부모 15/s · 자식 9/s)와 시험 키트, 그리고 세 층 트리(올림이 실제로 올리는 판).
 */
import { describe, expect, it } from "vitest";
import type { Entity, GameDataLookup, Recipe } from "../../../types/gameData";
import type { ContainerWizardInput } from "../../shared/types";
import { assignThroughputCounts, clusterLineRate, expandRecipeTree, perMachineItemsPerSec } from "../../tree/arith/recipe";
import type { RecipeTreeNode } from "../../tree/types/recipe";
import { makeMachineParamsLookup } from "../../run/gamedata/picker";
import { lineTableModulesOf } from "./modules";
import { boundInfos, boundPiece, byStage, CONSTANTS, DERIVED, boundNumbers, piecesText, stagesOf, type SeedIds } from "../values";
import { minLineCount } from "../query";
import { allCandidates } from "../ruler/build"; // 시험 전용 잣대(2026-12-07)
import { ruleTable } from "../ruler/rules";
import { rangesOf } from "../make/amount";
import type { NumberInfo, Piece, ValueRow } from "../types";
import kitRaw from "../../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json?raw";
import u11Raw from "../../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/U11-줄셋.json?raw";

const kit = (JSON.parse(kitRaw) as { entities: Entity[] }).entities;

function gameDataOf(recipes: Recipe[], extra: Entity[] = []): GameDataLookup {
  return {
    recipeMap: new Map(recipes.map((r) => [r.name, r])),
    entityMap: new Map([...kit, ...extra].map((e) => [e.name, e])),
    itemToRecipe: new Map(recipes.flatMap((r) => r.products.map((p) => [p.name, r.name] as [string, string]))),
  };
}

function inputOf(o: Partial<ContainerWizardInput>): ContainerWizardInput {
  return {
    targetRecipe: null, countMode: { perTarget: 1 }, internalIngredients: new Set(), recipeOverrides: {},
    selectedMachines: ["plant"], selectedInserters: [], selectedBelts: ["belt"], selectedUndergroundPipes: [], selectedUndergroundBelts: [],
    inserterOverrides: {}, externalPortsDefault: "top-left", ...o,
  } as ContainerWizardInput;
}

/** 값 표의 성질 — 단계로 묶은 차례에서 어느 행이든 그 행이 읽는 행(같은 값 표 안의 것)이 앞에 있다 */
function expectReadsAbove(rows: ValueRow[]) {
  const at = new Map(byStage(rows).map((r, i) => [r.id, i]));
  for (const r of rows) {
    for (const id of r.reads) if (at.has(id)) expect(at.get(id)!, `${r.id} 이 읽는 ${id}`).toBeLessThan(at.get(r.id)!);
  }
}

/** 화면의 수는 모두 출처가 있다 — 조각의 ref 가 값 표의 행 · 레시피 안의 수 · 규칙 속 상수 · 더 받은 설명 가운데 하나다 */
function expectRefsKnown(rows: ValueRow[], more: NumberInfo[] = [], pieces: (Piece[] | null)[] = []) {
  const known = new Set([...rows.map((r) => r.id), ...rows.flatMap((r) => r.parts.map((x) => x.id)), ...Object.keys(CONSTANTS), ...more.map((x) => x.id)]);
  const all = [...rows.flatMap((r) => [r.text, r.formula, r.use]), ...pieces];
  for (const p of all) for (const x of p ?? []) if (typeof x !== "string" && "ref" in x) expect(known.has(x.ref), `출처 없는 수 ${x.text} (${x.ref})`).toBe(true);
}
const text = (p: Piece[] | null) => piecesText(p);

const u11 = gameDataOf((JSON.parse(u11Raw) as { recipes: Recipe[] }).recipes);
const u11Input = (o: Partial<ContainerWizardInput> = {}) =>
  inputOf({ targetRecipe: "u11-부모", countMode: { perTarget: 3 }, internalIngredients: new Set(["u11-품목"]), ...o });

describe("U11 — 줄 표가 읽는 값은 값 표의 행에서 온다", () => {
  const r = lineTableModulesOf(u11Input(), u11, { machine: true, belt: true });
  const link = r.tables[0].links[0];
  const row = (id: string) => link.rows.find((x) => x.id === id)!;

  it("부모 3 대 × 15/s · 자식 5 대 × 9/s · 줄 하나 15/s", () => {
    expect(link.values).toEqual({ parent: { count: 3, rate: 15 }, child: { count: 5, rate: 9 }, lineCap: 15 });
    expect(r.modules.map((m) => m.machineCount)).toEqual([3, 5]);
  });

  it("값마다 식이 있고, 식의 수가 그 값을 낸다", () => {
    expect(text(row("0:out").formula)).toBe("산출 1 × 제작 속도 1 ÷ 제작 시간 1초");
    expect(text(row("0:count").formula)).toBe("올림(3/s ÷ 1/s)");
    expect(text(row("0:take:u11-품목").formula)).toBe("재료 15 × 제작 속도 1 ÷ 제작 시간 1초");
    expect(text(row("0:total:u11-품목").formula)).toBe("3대 × 15/s");
    expect(text(row("0.0:count").formula)).toBe("올림(45/s ÷ 9/s)");
    expect(text(row("lineCap").formula)).toBe("30/s ÷ 2");
    expect(text(row("belt").text)).toBe("belt · 운반량 30/s");
    expect(text(row("0:recipe").text)).toBe("1초에 u11-품목 15개 → u11-완 1개");
  });

  it("수마다 출처가 다르다 — 같은 15 라도 한 대가 받는 양 · 줄 상한은 다른 수 · 레시피 안의 수는 저마다", () => {
    const refs = (p: Piece[] | null) => (p ?? []).flatMap((x) => (typeof x !== "string" && "ref" in x ? [x.ref] : []));
    expect(refs(row("0:take:u11-품목").formula)).toEqual(["0:recipe:in:u11-품목", "0:machine", "0:recipe:time"]);
    expect(refs(row(DERIVED.minLines).formula)).toEqual(["0:total:u11-품목", "lineCap"]);
    expectRefsKnown(link.rows);
  });

  it("행은 줄 표가 읽는 것에서 읽는 값을 끝까지 따라간 것 — 트리를 걸은 차례 · 줄 표가 셈한 행이 뒤에", () => {
    expect(link.rows.map((x) => x.id)).toEqual([
      "mode", "target", "belt", "lineCap",
      "0:machine", "0:recipe", "0:out", "0:count", "0:take:u11-품목", "0:total:u11-품목",
      "0.0:machine", "0.0:recipe", "0.0:out", "0.0:count",
      ...Object.values(DERIVED),
    ]);
    expect(row("0:count").reads).toEqual(["mode", "target", "0:out"]);
    expect(row("0.0:count").reads).toEqual(["mode", "0:total:u11-품목", "0.0:out"]);
  });

  it("단계로 묶은 차례 — 1. 레시피 · 2. 조립기계 · 4. 벨트, 읽는 행은 늘 위에", () => {
    expect(byStage(link.rows).map((x) => x.id)).toEqual([
      "mode", "target", "0:recipe", "0.0:recipe",
      "0:machine", "0:out", "0:count", "0:take:u11-품목", "0:total:u11-품목", "0.0:machine", "0.0:out", "0.0:count",
      DERIVED.childTotal, DERIVED.slack, DERIVED.shift, DERIVED.parentCells, DERIVED.parentHalf, DERIVED.childCells, DERIVED.childHalf,
      "belt", "lineCap", DERIVED.minLines,
    ]);
    expectReadsAbove(link.rows);
    expectReadsAbove(lineTableModulesOf(u11Input({ selectedMachines: [] }), u11).tables[0].links[0].rows);
  });

  it("정해지는 단계 — 읽는 값 가운데 가장 늦은 것 · 줄 표가 바로 읽는 행에 *줄 표에서*", () => {
    const stage = stagesOf(link.rows);
    expect(["mode", "target", "0:recipe"].map((id) => stage.get(id))).toEqual([1, 1, 1]);
    expect(["0:machine", "0:out", "0:count", "0.0:count"].map((id) => stage.get(id))).toEqual([2, 2, 2, 2]);
    expect(stage.get("lineCap")).toBe(4);
    expect(text(row("lineCap").use)).toContain("줄 상한 — 줄마다 양 ≤ 15");
    expect(text(row("0:total:u11-품목").use)).toContain("받는 합 — 줄 양의 합 · 마지막 줄의 Cumulative");
    expect(row("0:out").use).toBeNull();
    expect(row("0:machine").source).toEqual({ kind: "wizard", stage: 2, auto: true });
  });

  it("줄 표가 셈한 것 — 판정이 쓰는 그 식(가장 적은 줄 수는 minLineCount · 위 끝은 없다)", () => {
    const v = (id: string) => text(row(id).text);
    expect([v(DERIVED.childTotal), v(DERIVED.slack), v(DERIVED.shift), v(DERIVED.parentHalf), v(DERIVED.childHalf)]).toEqual(["45/s", "0/s", "모두 0", "7.5/s", "4.5/s"]);
    // 행이 여럿인 값은 칸의 수 · 폭만 적는다(그 행을 늘어놓던 표는 2026-11-11 걷었다)
    expect(v(DERIVED.parentCells)).toBe("부모 3 칸 · 한 칸 15");
    expect(v(DERIVED.childCells)).toBe("자식 5 칸 · 한 칸 9");
    expect(row(DERIVED.minLines).num).toBe(minLineCount({ parentCount: 3, parentRate: 15, childCount: 5, childRate: 9, lineCap: 15 }));
    expect(row(DERIVED.minLines).num).toBe(3);
    expect(stagesOf(link.rows).get(DERIVED.minLines)).toBe(4);
    expect(text(row("0:count").use)).toContain("부모 머신 칸의 수");
    expect(row("0:out").use).toBeNull();
  });

  it("부등식의 끝 수 — 받는 합 · 줄 상한 · 0 은 값 표의 행, 나머지는 그 수의 설명이 있다(The Belt Line 넷의 남는 경우 74 개 — 셋에는 없다)", () => {
    const spec = { parentCount: 3, parentRate: 15, childCount: 5, childRate: 9, lineCap: 15 };
    const ids: SeedIds = {
      parentCount: "0:count", parentRate: "0:take:u11-품목", parentTotal: "0:total:u11-품목",
      childCount: "0.0:count", childRate: "0.0:out", lineCap: "lineCap",
    };
    const cands = allCandidates({ itemLink: "0.0", childModule: "0.0", parentModule: "0", spec }, 4, ruleTable({ shares: true })); // The Small Share Rule 3 까지 켠 수(앱의 기본은 2026-11-27 부터 끈다)
    expect(cands.length).toBe(74);
    const pieces: Piece[][] = [];
    const vs: number[] = [];
    for (const cand of cands) {
      const r = rangesOf(spec, cand.lines, true)!;
      for (const b of [...r.cumulative.filter((x) => x.first === 1), ...r.amount]) { vs.push(b.lo, b.hi); pieces.push([boundPiece(spec, b.lo, ids), boundPiece(spec, b.hi, ids)]); }
    }
    // 줄 1 까지 15 는 줄 상한의 행, 30 은 그 수의 설명(줄 2 개가 줄 상한까지)
    expect(pieces.flat()).toContainEqual({ ref: "lineCap", text: "15" });
    expect(pieces.flat()).toContainEqual({ ref: "lt:b:30", text: "30" });
    expect(boundInfos(spec, [30])[0].how).toContain("줄 2 개가 줄 상한까지(2 × 15)");
    // 미리 올린 수(boundNumbers)로 끝 수가 거의 다 덮인다 — 후보가 더하는 것까지 합치면 출처 없는 수가 없다
    expectRefsKnown(link.rows, [...boundInfos(spec, boundNumbers(spec)), ...boundInfos(spec, vs)], pieces);
    const info = boundInfos(spec, [7.5, 4.5]);
    expect(info.find((x) => x.id === "lt:b:7.5")!.how).toContain("부모 1 칸(0 ~ 15)의 가운데");
    expect(info.find((x) => x.id === "lt:b:4.5")!.how).toContain("자식 1 칸(0 ~ 9)의 가운데");
  });
});

describe("최소값 — 모든 모듈이 한 대이고, 1. 레시피에서 정해진다", () => {
  it("부모 1 대 × 15/s · 자식 1 대 × 9/s", () => {
    const link = lineTableModulesOf(u11Input({ countMode: "min" }), u11).tables[0].links[0];
    expect(link.values).toEqual({ parent: { count: 1, rate: 15 }, child: { count: 1, rate: 9 }, lineCap: 15 });
    const count = link.rows.find((x) => x.id === "0:count")!;
    expect([count.num, stagesOf(link.rows).get(count.id), count.reads]).toEqual([1, 1, ["mode"]]);
  });
});

describe("머신을 안 골랐으면 — 대수와 한 대의 양은 아직이다(한 대로 지어내지 않는다)", () => {
  it("처리량 기준 — 대수도 아직 · 무엇을 정하면 되나를 물려받는다", () => {
    const r = lineTableModulesOf(u11Input({ selectedMachines: [] }), u11);
    const link = r.tables[0].links[0];
    expect(link.values).toEqual({ parent: null, child: null, lineCap: 15 });
    expect(r.modules.map((m) => m.machineCount)).toEqual([null, null]);
    const count = link.rows.find((x) => x.id === "0:count")!;
    expect(count.waiting).not.toBeNull();
    expect(count.waiting).toContain("2. 조립기계");
  });
  it("최소값 — 대수는 한 대로 정해졌고 한 대의 양만 아직", () => {
    const r = lineTableModulesOf(u11Input({ selectedMachines: [], countMode: "min" }), u11);
    expect(r.modules.map((m) => m.machineCount)).toEqual([1, 1]);
    expect(r.tables[0].links[0].values.parent).toBeNull();
  });
  it("레시피를 안 골랐으면 모듈 밖의 행만", () => {
    const r = lineTableModulesOf(inputOf({}), u11);
    expect(r.globalRows.map((x) => x.id)).toEqual(["mode", "target", "inserter", "belt", "lineCap"]);
    expect(r.globalRows.find((x) => x.id === "inserter")!.waiting).toContain("3. 투입기");
    expectRefsKnown(r.globalRows);
  });
});

describe("투입기 — 팔 길이마다 가장 빠른 것의 운반량(작은 몫 규칙 1 의 어긋남이 읽는다 · 2026-12-03)", () => {
  // 키트의 inserter 는 회전 속도 0.014(한 번 오가는 70 틱), long-handed-inserter 는 0.02(50 틱)
  const fast: Entity = { id: 90, name: "fast-inserter", localised_name: "fast-inserter", type: "inserter", tile_width: 1, tile_height: 1,
    inserter_pickup_position: { x: 0, y: -1 }, inserter_drop_position: { x: 0, y: 1.2 }, inserter_rotation_speed: 0.04 } as Entity;
  const rowsOf = (o: Partial<ContainerWizardInput>, extra: Entity[] = []) => lineTableModulesOf(inputOf(o), gameDataOf([], extra)).globalRows;

  it("팔 길이 1 · 2 를 따로 — 운반량은 회전 속도로 어림한다", () => {
    const rows = rowsOf({ selectedInserters: ["inserter", "long-handed-inserter"] });
    expect(rows.map((x) => x.id)).toEqual(["mode", "target", "inserter:1", "inserter:2", "belt", "lineCap"]);
    const near = rows.find((x) => x.id === "inserter:1")!, far = rows.find((x) => x.id === "inserter:2")!;
    expect([near.num, far.num]).toEqual([60 / 70, 60 / 50]);
    expect(text(near.text)).toBe("inserter · 운반량 0.857/s");
    expect(text(near.formula)).toBe("손 크기 1개 × 60틱 ÷ 한 번 오가는 70틱");
    expect(near.source).toEqual({ kind: "wizard", stage: 3, auto: false });
    expectRefsKnown(rows);
  });

  it("같은 팔 길이면 가장 빠른 것 · 사용자가 정한 운반량은 그대로", () => {
    const rows = rowsOf({ selectedInserters: ["inserter", "fast-inserter"], inserterOverrides: { "fast-inserter": { throughput: 100 } } }, [fast]);
    const near = rows.find((x) => x.id === "inserter:1")!;
    expect([near.num, near.formula]).toEqual([100, null]);
    expect(text(near.text)).toBe("fast-inserter · 운반량 100/s");
    expect(near.rule).toContain("가장 빠른 것");
    expect(near.rule).toContain("보정값");
    expect(rows.some((x) => x.id === "inserter:2")).toBe(false);
  });
});

describe("세 층 트리 — 대수가 위저드 미리보기(assignThroughputCounts)와 같고, 줄 표가 읽는 값이 예전 셈과 같다", () => {
  const recipe = (name: string, energy: number, ingredients: [string, number][], product: [string, number]): Recipe => ({
    name, localised_name: name, category: "test", energy_required: energy, enabled: true,
    ingredients: ingredients.map(([n, amount]) => ({ name: n, amount, type: "item" })),
    products: [{ name: product[0], amount: product[1], type: "item" }],
  } as Recipe);
  const recipes = [
    recipe("r-a", 2, [["b", 3], ["plate", 1]], ["a", 1]),
    recipe("r-b", 0.5, [["c", 2]], ["b", 2]),
    recipe("r-c", 3.2, [["plate", 1]], ["c", 1]),
  ];
  // 느린 머신을 함께 고르면 가장 빠른 것(plant)을 쓴다
  const slow = { ...kit.find((e) => e.name === "plant")!, name: "slow-plant", localised_name: "slow-plant", crafting_speed: 0.5 } as Entity;
  const gd = gameDataOf(recipes, [slow]);
  const input = inputOf({
    targetRecipe: "r-a", countMode: { perTarget: 1.7 }, internalIngredients: new Set(["b", "c"]), selectedMachines: ["slow-plant", "plant"],
  });
  const r = lineTableModulesOf(input, gd);

  it("대수 4 · 2 · 26 — 미리보기의 트리와 같다", () => {
    const params = makeMachineParamsLookup(input.selectedMachines, undefined, gd);
    const tree = assignThroughputCounts(expandRecipeTree("r-a", gd.recipeMap, gd.itemToRecipe, new Set(["b", "c"])), 1.7, gd.recipeMap, params);
    const counts: number[] = [];
    const walk = (n: RecipeTreeNode) => { if (!n.external && n.recipeName) { counts.push(n.machineCount); n.children.forEach(walk); } };
    walk(tree);
    expect(r.modules.map((m) => m.machineCount)).toEqual(counts);
    expect(counts).toEqual([4, 2, 26]);
  });

  it("줄 표가 읽는 값이 예전 셈(트리의 대수 · clusterLineRate · perMachineItemsPerSec)과 같다", () => {
    const params = makeMachineParamsLookup(input.selectedMachines, undefined, gd);
    const [ab, bc] = r.tables.map((t) => t.links[0]);
    expect(ab.values.parent).toEqual({ count: 4, rate: clusterLineRate(gd.recipeMap.get("r-a")!, "input", "b", 1, params("r-a")!) });
    expect(ab.values.child).toEqual({ count: 2, rate: perMachineItemsPerSec(gd.recipeMap.get("r-b")!, "b", params("r-b")!) });
    expect(bc.values.parent).toEqual({ count: 2, rate: clusterLineRate(gd.recipeMap.get("r-b")!, "input", "c", 1, params("r-b")!) });
    expect(bc.values.child).toEqual({ count: 26, rate: perMachineItemsPerSec(gd.recipeMap.get("r-c")!, "c", params("r-c")!) });
  });

  it("단계로 묶은 차례에서 어느 행이든 읽는 행이 위에 있다 — 손자 모듈 줄까지", () => {
    for (const link of r.tables.flatMap((t) => t.links)) expectReadsAbove(link.rows);
    for (const mode of ["min", { perTarget: 1.7 }] as const) {
      for (const t of lineTableModulesOf({ ...input, countMode: mode }, gd).tables) expectReadsAbove(t.links[0].rows);
    }
  });

  it("손자 모듈의 대수는 위 모듈의 대수에서 내려온다 — 그 줄의 값 표가 맨 위까지 따라간다", () => {
    const bc = r.tables[1].links[0];
    const ids = bc.rows.map((x) => x.id);
    expect(ids).toContain("0:count");
    expect(ids).toContain("0:total:b");
    expect(text(bc.rows.find((x) => x.id === "0.0.0:count")!.formula)).toBe("올림(8/s ÷ 0.313/s)");
    expect(text(bc.rows.find((x) => x.id === "0:machine")!.text)).toBe("plant · 제작 속도 1");
    for (const link of r.tables.flatMap((t) => t.links)) expectRefsKnown(link.rows);
  });
});
