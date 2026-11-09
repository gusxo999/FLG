/**
 * 값 표의 글과 설명 — 값 표([ValueTable](./ValueTable.tsx))와 줄 표([LineTablePanel](./LineTablePanel.tsx))가 함께 쓴다.
 * 행의 이름(부모 · 자식 · 위 모듈 이름을 앞에) · 어디서 · 이 값을 읽는 행 · 단계 머리의 줄 수 조각 · 수마다의 설명(색과 마우스를 올렸을 때의 글).
 */
import type { StepView } from "../../../autoLayout/link/lineTable/steps";
import type { NumberInfo, Piece, ValueRow } from "../../../autoLayout/link/lineTable/types";
import { byStage, CONSTANTS, DERIVED, piecesText } from "../../../autoLayout/link/lineTable/values";
import { STAGE_NAME, clauseLabel, stopShort } from "./text";

export type Roles = { parentKey: string; childKey: string } | null;


/** 모듈 안의 값이면 어느 쪽 모듈인가 — 이 품목 줄의 부모 · 자식, 그 위의 모듈 */
function roleOf(r: ValueRow, roles: Roles): "부모" | "자식" | "위 모듈" | null {
  if (r.moduleKey === null || !roles) return null;
  return r.moduleKey === roles.parentKey ? "부모" : r.moduleKey === roles.childKey ? "자식" : "위 모듈";
}

/** 값 이름 앞의 모듈 — 부모 · 자식, 위 모듈이면 그 모듈의 이름 */
export function prefixOf(r: ValueRow, roles: Roles, moduleName: (key: string) => string): string | null {
  const role = roleOf(r, roles);
  return role === "위 모듈" ? moduleName(r.moduleKey!) : role;
}

export function rowName(r: ValueRow, roles: Roles, moduleName: (key: string) => string): string {
  const p = prefixOf(r, roles, moduleName);
  return p ? `${p} ${r.name}` : r.name;
}

/** 어디서 — 단계는 묶음 머리가 말하므로 출처의 종류만 */
export function sourceText(r: ValueRow): string {
  switch (r.source.kind) {
    case "wizard": return r.source.auto ? "위저드 · 후보가 하나라" : "위저드 · 정함";
    case "data": return `게임 데이터 — ${r.source.what}`;
    case "calc": return r.derived ? "줄 표가 셈함" : "셈";
  }
}

/** 이 값을 읽는 행 — 줄 표가 바로 쓰지 않는 값의 *줄 표에서* 칸 */
export function readersOf(rows: readonly ValueRow[], id: string, name: (r: ValueRow) => string): string[] {
  return rows.filter((r) => r.reads.includes(id)).map(name);
}

/** 단계 머리의 줄 표 — 그 단계까지 건 표의 줄 수 · 남는 후보(그 단계가 정한 수라 굵게) */
export function viewPieces(v: StepView, s: number, key: boolean): Piece[] {
  if (!v.decided) return ["아직"];
  if (v.stop) return v.stop.kind === "upper-bound" ? ["없다 — 줄 ", { ref: DERIVED.maxLines, text: String(v.stop.max) }, " 개까지"] : [stopShort(v.stop)];
  const kept = v.table ? `${v.table.keptCount}${v.table.keptTruncated ? "+" : ""}` : "?";
  const k = key ? { key: true as const } : {};
  return ["줄 ", { ref: `stage:${s}:lines`, text: String(v.lineCount), ...k }, " 개 · 남는 후보 ", { ref: `stage:${s}:kept`, text: kept, ...k }];
}

/**
 * 값 표와 줄 표가 함께 쓰는 수의 설명 — 행마다(이름 · 식 · 줄 표에서) · 레시피 안의 수 · 단계 머리의 줄 수 · 규칙 속 상수.
 * 차례는 값 표의 차례 — 색이 이 차례로 정해진다.
 */
export function valueInfos(rows: readonly ValueRow[], steps: readonly StepView[], name: (r: ValueRow) => string): NumberInfo[] {
  const out: NumberInfo[] = [];
  for (const r of byStage(rows)) {
    const readers = readersOf(rows, r.id, name);
    out.push({
      id: r.id,
      name: `${name(r)} ${r.decided ? piecesText(r.text) : "— 아직"}`,
      how: !r.decided
        ? `아직 — ${r.waiting ?? "앞 값이 정해지면"}`
        : `${r.formula ? piecesText(r.formula) : sourceText(r)}${r.rule ? ` — ${r.rule}` : ""}`,
      use: r.use ? piecesText(r.use) : readers.length > 0 ? `줄 표가 바로 쓰지 않는다 — 이 값을 읽는 것: ${readers.join(" · ")}` : "줄 표가 쓰지 않는다",
    });
    out.push(...r.parts);
  }
  for (const s of [1, 2, 4] as const) {
    const mine = steps.filter((x) => x.meta.wizardStep === s);
    const v = mine[mine.length - 1];
    if (!v || !v.decided || v.stop || v.lineCount === null) continue;
    const blocked = v.history.filter((h) => h.blockers.length > 0).map((h) => `줄 ${h.lineCount}: ${h.blockers.map((b) => clauseLabel(b)).join(" · ")}`);
    out.push({
      id: `stage:${s}:lines`, name: `${STAGE_NAME[s]}까지 건 줄 표의 줄 수 ${v.lineCount}`,
      how: `목표 줄 수가 적은 것 — 줄 1 부터 보아 남는 split belt 후보가 처음 나오는 줄 수${blocked.length > 0 ? ` — 막은 요구 ${blocked.join(" / ")}` : ""}`,
      use: "다음 단계 머리의 앞 · 줄 수의 내력",
    });
    out.push({
      id: `stage:${s}:kept`, name: `${STAGE_NAME[s]}까지 건 줄 표의 남는 split belt 후보 ${v.table?.keptCount ?? "?"}`,
      how: `줄 ${v.lineCount} 개에서 그때까지 켠 요구를 다 지난 split belt 후보의 수`,
      use: "다음 단계 머리의 앞 · 표",
    });
  }
  out.push(...Object.values(CONSTANTS));
  return out;
}

