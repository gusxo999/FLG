/**
 * 값 표 — 줄 표의 절이 읽는 값(부모 · 자식 대수 · 한 대의 양 · 줄 상한)과 그 값을 만든 값을 값마다 한 행으로, **위저드 단계로 묶어** 보인다.
 *
 * 2026-11-07 에 값 표(모듈로 묶음)와 선택 표(위저드 단계마다 한 행)를 따로 지어 단추로 하나를 골라 보이다가, 2026-11-08 에 하나로 합쳤다(사용자).
 * 단추는 늘 한쪽을 가렸다 — *이 수는 왜 이 수인가* 와 *고르는 순간 무엇이 바뀌었나* 를 함께 보고 싶은데(사용자 — 둘 다), 선택 표에서는 값을
 * 거슬러 올라갈 수 없고 값 표에서는 어느 선택이 무엇을 바꿨나가 행마다 흩어졌다. 선택 표의 *그래서 정해진 값* 은 값 표의 행을 글로 한 번 더 적은 것이었다.
 *
 *   단계 머리  그 단계에서 정한 것 · 줄 표가 그 단계 앞과 뒤에서 어떻게 바뀌었나(옛 선택 표). 줄 표가 읽지 않는 단계(투입기 · 지하파이프)도 머리만 남는다
 *   행        값 하나 — 수 · 식과 셈 안의 규칙 · 어디서(위저드 · 게임 데이터 · 셈) · 읽는 절(옛 값 표). 모듈은 값 이름 앞의 부모 · 자식 · 위 모듈 이름으로
 *
 * 행의 차례는 [byStage] — 어느 행이든 그 행이 읽는 행이 늘 위에 있어, 행을 누르면 표시되는 사슬이 위로만 올라간다. 지금 위저드 단계의 묶음에 주황 줄.
 * 선택 표는 지금 상태를 보였고 합친 표도 같다 — 뒤로 가서 바꾸면 그 단계의 머리와 행이 다시 쓰인다(절이 위저드 단계가 아니라 *값이 정해졌나* 로 켜지는 것과 같다).
 *
 * 행은 [valueRowsOf](../../../autoLayout/run/gamedata/lineValues.ts) 가 내고, 줄 표가 읽는 수도 같은 행에서 꺼낸다 — 화면의 수와 절이 읽는 수가 하나다.
 */
import { useMemo, useState } from "react";
import { useShallow } from "zustand/shallow";
import { useWizardStore } from "../../store/wizardStore";
import { useGameDataStore } from "../../store/gameDataStore";
import { useWizardDecided, type WizardPick } from "../../store/wizardDecided";
import type { StepView } from "../../../autoLayout/link/lineTable/steps";
import { byStage, type ValueRow } from "../../../autoLayout/run/gamedata/lineValues";
import { STAGE_NAME, clauseLabel, viewShort } from "./text";

type Roles = { parentKey: string; childKey: string } | null;

const th = "border border-gray-700 bg-gray-800 text-gray-300 font-normal px-1 py-0.5 whitespace-nowrap text-left";
const td = "border border-gray-800 px-1 py-0.5 align-top";
/** 머리를 두는 위저드 단계 — 6. 검토 및 실행은 값을 정하지 않는다 */
const STAGES = [1, 2, 3, 4, 5] as const;

export default function ValueTable({ rows, steps, stage, relation, roles, moduleName }: {
  rows: ValueRow[]; steps: StepView[]; stage: number; relation: boolean; roles: Roles; moduleName: (key: string) => string;
}) {
  const ordered = useMemo(() => byStage(rows), [rows]);
  const byId = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);
  // 처음엔 부모 대수 — 줄 표의 첫 절 *부모는 모두 다 받는다* 가 읽는 값
  const [sel, setSel] = useState<string | null>(roles ? `${roles.parentKey}:count` : null);
  const selRow = sel ? byId.get(sel) : undefined;
  const chain = useMemo(() => {
    const seen = new Set<string>();
    const visit = (id: string) => byId.get(id)?.reads.forEach((x) => { if (!seen.has(x)) { seen.add(x); visit(x); } });
    if (selRow) visit(selRow.id);
    return seen;
  }, [selRow, byId]);
  const prefixOf = (r: ValueRow) => {
    const role = roleOf(r, roles);
    return role === "위 모듈" ? moduleName(r.moduleKey!) : role;
  };
  const nameOf = (r: ValueRow) => {
    const p = prefixOf(r);
    return p ? `${p} ${r.name}` : r.name;
  };
  const head = useStageHeads(steps, relation);

  return (
    <section className="space-y-1">
      <div className="text-[11px] text-gray-300">
        <span className="font-semibold text-gray-100">값 표</span>
        <span className="text-gray-400">
          {" "}— 절이 읽는 값과 그 값을 만든 값을 위저드 단계로 묶었다. 단계 머리에 그 단계에서 정한 것과 줄 표가 그 단계 앞뒤로 어떻게 바뀌었나.
          행을 누르면 그 값이 읽는 행이 표시된다 — 읽는 행은 늘 위에 있다.
        </span>
        <span className="text-amber-200/80"> 주황은 지금 단계.</span>
      </div>
      {!relation && (
        <div className="text-[10.5px] text-gray-500">
          어느 모듈의 값인지 아직 모른다 — 모듈 밖의 값만 보인다. 1. 레시피의 재료 트리에서 *줄 표* 단추로 부모 모듈을 고르면 대수 · 한 대의 양이 든다.
        </div>
      )}
      {selRow && (
        <div className="text-[10.5px] text-sky-300 font-mono">
          {selRow.reads.length > 0
            ? `${nameOf(selRow)} ← ${selRow.reads.map((id) => byId.get(id)).filter(Boolean).map((r) => nameOf(r!)).join(" · ")}`
              + (chain.size > selRow.reads.length ? `  (읽는 행 ${chain.size} 개 표시)` : "")
            : `${nameOf(selRow)} — 위저드 · 게임 데이터에서 온 값이라 읽는 행이 없다`}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="text-[10.5px] border-collapse w-full">
          <thead>
            <tr>{["값", "수", "식 · 규칙", "어디서", "읽는 절"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {STAGES.map((s) => {
              const now = s === stage;
              const h = head(s);
              return [
                <tr key={`stage:${s}`} className={now ? "bg-amber-950/30" : "bg-gray-900"}>
                  <td colSpan={5} className={`${td} ${now ? "border-l-2 border-l-amber-500" : ""}`}>
                    <div className="font-semibold text-gray-100">
                      {STAGE_NAME[s]}
                      {now && <span className="ml-1.5 text-[10px] px-1 rounded border border-amber-500 text-amber-300 font-normal">지금</span>}
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                      <div className="min-w-0"><span className="text-gray-500">정한 것 </span><span className="text-gray-200">{h.chosen.join(" · ")}</span></div>
                      <div className="min-w-0">
                        <span className="text-gray-500">줄 표 </span><span className="text-gray-200">{h.table}</span>
                        {h.sub && <span className="text-gray-500"> · {h.sub}</span>}
                      </div>
                    </div>
                  </td>
                </tr>,
                ...ordered.filter((r) => r.stage === s).map((r) => {
                  const tone = r.id === sel ? "bg-sky-900/50" : chain.has(r.id) ? "bg-sky-950/60" : "hover:bg-gray-800";
                  const prefix = prefixOf(r);
                  return (
                    <tr key={r.id} onClick={() => setSel(r.id === sel ? null : r.id)} className={`cursor-pointer ${tone}`}>
                      <td className={`${td} text-gray-200 ${now ? "border-l-2 border-l-amber-500" : ""}`}>
                        {prefix && <span className="text-gray-500">{prefix} </span>}{r.name}
                      </td>
                      <td className={`${td} font-mono whitespace-nowrap ${r.decided ? "text-gray-100" : r.unknown ? "text-red-300" : "text-gray-500"}`}>
                        {r.decided ? r.text : r.unknown ? "모름" : "아직"}
                      </td>
                      <td className={td}>
                        {r.formula && <div className="font-mono text-gray-200">{r.formula}</div>}
                        {r.rule && <div className="text-[10px] text-gray-400">{r.rule}</div>}
                        {!r.decided && r.waiting && <div className="text-[10px] text-gray-500">아직 — {r.waiting}</div>}
                      </td>
                      <td className={`${td} text-gray-400`}>{sourceText(r)}</td>
                      <td className={`${td} text-gray-300`}>{r.clauses.map((c) => clauseLabel(c)).join(" · ")}</td>
                    </tr>
                  );
                }),
              ];
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** 모듈 안의 값이면 어느 쪽 모듈인가 — 이 품목 줄의 부모 · 자식, 그 위의 모듈 */
function roleOf(r: ValueRow, roles: Roles): "부모" | "자식" | "위 모듈" | null {
  if (r.moduleKey === null || !roles) return null;
  return r.moduleKey === roles.parentKey ? "부모" : r.moduleKey === roles.childKey ? "자식" : "위 모듈";
}

/** 어디서 — 단계는 묶음 머리가 말하므로 출처의 종류만 */
function sourceText(r: ValueRow): string {
  switch (r.source.kind) {
    case "wizard": return r.source.auto ? "위저드 · 후보가 하나라" : "위저드 · 정함";
    case "data": return `게임 데이터 — ${r.source.what}`;
    case "calc": return "셈";
  }
}

/** 단계 머리 — 그 단계에서 정한 것 · 줄 표가 그 단계 앞과 뒤에서 어떻게 바뀌었나 */
function useStageHeads(steps: StepView[], relation: boolean) {
  const w = useWizardStore(useShallow((s) => ({
    targetRecipe: s.targetRecipe, internalIngredients: s.internalIngredients, recipeOverrides: s.recipeOverrides,
    countMode: s.countMode, perTarget: s.perTarget,
  })));
  const { picks } = useWizardDecided();
  const recipeMap = useGameDataStore((s) => s.recipeMap);
  const entityMap = useGameDataStore((s) => s.entityMap);
  const pickText = (p: WizardPick) => p.picked.size > 0
    ? `${[...p.picked].map((n) => entityMap.get(n)?.localised_name || n).join(", ")}${p.auto ? " — 후보가 하나라 정해짐" : ""}`
    : p.candidates.length > 0 ? "아직" : "후보 없음";
  const chosen: Record<number, string[]> = {
    1: [
      `만들 레시피 ${w.targetRecipe ? recipeMap.get(w.targetRecipe)?.localised_name || w.targetRecipe : "아직"}`,
      `자체 생산 재료 ${w.internalIngredients.length > 0 ? w.internalIngredients.join(", ") : "없음"}`,
      ...(Object.keys(w.recipeOverrides).length > 0 ? [`레시피 대체 ${Object.keys(w.recipeOverrides).length} 개`] : []),
      `머신 수 정하는 법 ${w.countMode === "min" ? "최소값" : `처리량 기준(목표 ${w.perTarget}/s)`}`,
    ],
    2: [`머신 ${pickText(picks.machine)}`],
    3: [`인서터 ${pickText(picks.inserter)}`],
    4: [`벨트 ${pickText(picks.belt)}`],
    5: [`지하파이프 ${pickText(picks.pipe)}`, `지하벨트 ${pickText(picks.undergroundBelt)}`],
  };
  return (s: number): { chosen: string[]; table: string; sub: string | null } => {
    const mine = steps.filter((x) => x.meta.wizardStep === s);
    if (mine.length === 0) return { chosen: chosen[s], table: "읽지 않는다 — 이 단계에서 정해지는 값이 없다", sub: null };
    if (s === 1) return { chosen: chosen[s], table: `날 표 — ${viewShort(mine[0])}`, sub: relation ? "이 품목의 줄" : "어느 모듈 · 품목의 줄인지 아직 모른다" };
    const labels = mine.map((x) => `${x.meta.id === "FROM" ? "날 표" : clauseLabel(x.meta.id)}${x.off ? "(꺼 둠)" : ""}`).join(" · ");
    if (!mine.every((x) => x.decided)) return { chosen: chosen[s], table: "아직", sub: `이 단계의 값이 정해지면 켜지는 절 — ${labels}` };
    const before = [...steps].reverse().find((x) => x.meta.wizardStep < s);
    return { chosen: chosen[s], table: `앞 ${before ? viewShort(before) : "없음"} → 뒤 ${viewShort(mine[mine.length - 1])}`, sub: `켜진 절 — ${labels}` };
  };
}
