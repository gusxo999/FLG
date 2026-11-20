/**
 * 값 표 — 줄 표가 읽는 값(부모 · 자식 대수 · 한 대의 양 · 줄 상한)과 그 값을 만든 값 · 줄 표가 그 값으로 셈한 값을 값마다 한 행으로,
 * **위저드 단계로 묶어** 보인다.
 *
 * 2026-11-07 에 값 표(모듈로 묶음)와 선택 표(위저드 단계마다 한 행)를 따로 지어 단추로 하나를 골라 보이다가, 2026-11-08 에 하나로 합쳤다(사용자).
 * 단추는 늘 한쪽을 가렸다 — *이 수는 왜 이 수인가* 와 *고르는 순간 무엇이 바뀌었나* 를 함께 보고 싶은데(사용자 — 둘 다), 선택 표에서는 값을
 * 거슬러 올라갈 수 없고 값 표에서는 어느 선택이 무엇을 바꿨나가 행마다 흩어졌다. 선택 표의 *그래서 정해진 값* 은 값 표의 행을 글로 한 번 더 적은 것이었다.
 * 같은 날 *줄 표에서* 칸과 줄 표가 셈한 행을 더하고, 수마다 제 색 · 마우스를 올리면 설명을 붙였다(사용자 — *수들이 줄 표에 어떻게 적용되는지 전부*).
 *
 *   단계 머리  그 단계에서 정한 것 · 그것이 줄 표에 무엇을 주나(자리 · 머신 칸 · 줄 상한). 줄 표가 읽지 않는 단계(투입기 · 지하파이프)도 머리만 남는다.
 *             옛 머리는 단계마다 줄 표가 앞뒤로 어떻게 바뀌었나(줄 수 · 남는 후보)를 적었다 — 줄 표는 셋이 다 정해져야 서므로(사용자 2026-11-11) 걷었다
 *   행        값 하나 — 수 · 식과 셈 안의 규칙 · 어디서 · 줄 표에서. 모듈은 값 이름 앞의 부모 · 자식 · 위 모듈 이름으로. 줄 표가 셈한 행은 초록 줄
 *
 * 행의 차례는 [byStage] — 어느 행이든 그 행이 읽는 행이 늘 위에 있어, 행을 누르면 표시되는 사슬이 위로만 올라간다. 지금 위저드 단계의 묶음에 주황 줄.
 * 선택 표는 지금 상태를 보였고 합친 표도 같다 — 뒤로 가서 바꾸면 그 단계의 머리와 행이 다시 쓰인다.
 *
 * 행은 `lineTable/gamedata/valueTable.ts` 와 `lineTable/values.ts` 가 내고, 줄 표가 읽는 수도 같은 행에서 꺼낸다 — 화면의 수와 줄 표가 읽는 수가 하나다.
 * 수의 색 · 설명 · 따라가기는 [NumberBook](./pieces.tsx) — 이 표와 줄 표의 표가 한 장부를 쓴다.
 */
import { useMemo, useState } from "react";
import { useShallow } from "zustand/shallow";
import { useWizardStore } from "../../store/wizardStore";
import { useGameDataStore } from "../../store/gameDataStore";
import { useWizardDecided, type WizardPick } from "../../store/wizardDecided";
import type { BaseState, LinkValues } from "../../../autoLayout/lineTable/base";
import { fmt } from "../../../autoLayout/lineTable/query";
import type { Piece, ValueRow } from "../../../autoLayout/lineTable/types";
import { byStage, DERIVED, stagesOf } from "../../../autoLayout/lineTable/values";
import { STAGE_NAME } from "./text";
import { FocusBar, Pieces } from "./pieces";
import { prefixOf, readersOf, rowName, sourceText, type Roles } from "./valueInfo";

const th = "border border-gray-700 bg-gray-800 text-gray-300 font-normal px-1 py-0.5 whitespace-nowrap text-left";
const td = "border border-gray-800 px-1 py-0.5 align-top";
/** 머리를 두는 위저드 단계 — 6. 검토 및 실행은 값을 정하지 않는다 */
const STAGES = [1, 2, 3, 4, 5] as const;

export default function ValueTable({ rows, values, base, stage, relation, roles, moduleName }: {
  rows: ValueRow[]; values: LinkValues; base: BaseState; stage: number; relation: boolean; roles: Roles; moduleName: (key: string) => string;
}) {
  const ordered = useMemo(() => byStage(rows), [rows]);
  const stageOf = useMemo(() => stagesOf(rows), [rows]);
  const byId = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);
  // 처음엔 부모 대수 — *부모는 모두 다 받는다*(앱의 목적)가 읽는 값
  const [sel, setSel] = useState<string | null>(roles ? `${roles.parentKey}:count` : null);
  const selRow = sel ? byId.get(sel) : undefined;
  const chain = useMemo(() => {
    const seen = new Set<string>();
    const visit = (id: string) => byId.get(id)?.reads.forEach((x) => { if (!seen.has(x)) { seen.add(x); visit(x); } });
    if (selRow) visit(selRow.id);
    return seen;
  }, [selRow, byId]);
  const nameOf = (r: ValueRow) => rowName(r, roles, moduleName);
  const head = useStageHeads(values, relation, roles !== null);

  return (
    <section className="space-y-1">
      <div className="text-[11px] text-gray-300">
        <span className="font-semibold text-gray-100">값 표</span>
        <span className="text-gray-400">
          {" "}— 줄 표가 읽는 값과 그 값을 만든 값 · 줄 표가 그 값으로 셈한 값(초록 줄)을 위저드 단계로 묶었다. 단계 머리에 그 단계에서 정한 것과 그것이 줄 표에 주는 것.
          행을 누르면 그 값이 읽는 행이 표시된다 — 읽는 행은 늘 위에 있다.
        </span>
        <span className="text-amber-200/80"> 주황은 지금 단계.</span>
      </div>
      <FocusBar />
      <div className="text-[10.5px] text-gray-300"><Pieces p={baseLine(base)} /></div>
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
            <tr>{["값", "수", "식 · 규칙", "어디서", "줄 표에서"].map((h) => <th key={h} className={`${th} ${h === "줄 표에서" ? "text-green-300" : ""}`}>{h}</th>)}</tr>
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
                        <span className="text-gray-500">줄 표 </span><span className="text-gray-200"><Pieces p={h.table} /></span>
                        {h.sub && <span className="text-gray-500"> · {h.sub}</span>}
                      </div>
                    </div>
                  </td>
                </tr>,
                ...ordered.filter((r) => stageOf.get(r.id) === s).map((r) => {
                  const tone = r.id === sel ? "bg-sky-900/50" : chain.has(r.id) ? "bg-sky-950/60" : "hover:bg-gray-800";
                  const prefix = prefixOf(r, roles, moduleName);
                  const readers = r.use ? [] : readersOf(rows, r.id, nameOf);
                  return (
                    <tr key={r.id} onClick={() => setSel(r.id === sel ? null : r.id)} className={`cursor-pointer ${tone}`}>
                      <td className={`${td} text-gray-200 ${now ? "border-l-2 border-l-amber-500" : ""} ${r.derived ? "shadow-[inset_3px_0_0_rgb(74,222,128)]" : ""}`}>
                        {prefix && <span className="text-gray-500">{prefix} </span>}{r.name}
                        {r.derived && <span className="ml-1 text-[9.5px] px-1 rounded border border-green-600 text-green-300 whitespace-nowrap">줄 표가 셈한 것</span>}
                      </td>
                      <td className={`${td} ${r.waiting === null ? "text-gray-100" : r.unknown ? "text-red-300" : "text-gray-500"}`}>
                        {r.waiting === null ? <Pieces p={r.text} /> : r.unknown ? "모름" : "아직"}
                      </td>
                      <td className={td}>
                        {r.formula && <div className="text-gray-200"><Pieces p={r.formula} /></div>}
                        {r.rule && <div className="text-[10px] text-gray-400">{r.rule}</div>}
                        {r.waiting !== null && <div className="text-[10px] text-gray-500">아직 — {r.waiting}</div>}
                      </td>
                      <td className={`${td} text-gray-400`}>{sourceText(r)}</td>
                      <td className={`${td} bg-green-950/20 ${r.use ? "text-gray-200" : "text-gray-500"}`}>
                        {r.use
                          ? <Pieces p={r.use} />
                          : readers.length > 0 ? `바로 쓰지 않는다 — 이 값을 읽는 것: ${readers.join(" · ")}` : "줄 표가 쓰지 않는다"}
                      </td>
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

/**
 * 단계 머리 — 그 단계에서 정한 것 · 그것이 줄 표에 무엇을 주나(자리 · 머신 칸 · 줄 상한).
 * `module` — 부모 모듈을 골랐나(안 골랐으면 머신 칸이 어느 모듈의 것인지 모른다)
 */
function useStageHeads(values: LinkValues, relation: boolean, module: boolean) {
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
  const { parent: P, child: C, lineCap: cap } = values;
  return (s: number): { chosen: string[]; table: Piece[]; sub: string | null } => {
    switch (s) {
      case 1:
        return { chosen: chosen[s], table: [relation ? "줄 표의 자리 — 이 품목의 줄" : "줄 표의 자리 — 아직"], sub: relation ? null : "어느 부모 모듈 · 자식 모듈 · 품목의 줄인지 아직 모른다" };
      case 2:
        return !P || !C
          ? { chosen: chosen[s], table: ["머신 칸 — 아직"], sub: module ? null : "부모 모듈을 고르면 그 모듈의 대수 · 한 대의 양이 든다" }
          : { chosen: chosen[s], table: [`머신 칸 — 부모 ${P.count} 대 × ${fmt(P.rate)} · 자식 ${C.count} 대 × ${fmt(C.rate)}`], sub: null };
      case 4:
        return { chosen: chosen[s], table: cap === null ? ["줄 상한 — 아직"] : ["줄 상한 ", { ref: "lineCap", text: fmt(cap) }], sub: null };
      default:
        return { chosen: chosen[s], table: ["읽지 않는다 — 이 단계에서 정해지는 값이 없다"], sub: null };
    }
  };
}

/** 값 표 머리 아래의 한 줄 — 줄 표가 섰나 */
export function baseLine(base: BaseState): Piece[] {
  switch (base.kind) {
    case "ready": return [{ strong: "줄 표가 섰다" }, " — 줄 수 ≥ ", { ref: DERIVED.minLines, text: String(base.minLines) }];
    case "children-short": return [{ strong: "줄 표가 서지 않는다" }, " — 자식이 모자란다"];
    case "waiting": return [{ strong: "줄 표 — 아직" }, " — 레시피 · 머신 · 벨트가 다 정해지면 선다"];
  }
}
