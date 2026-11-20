/**
 * 값 표의 글과 설명 — 값 표([ValueTable](./ValueTable.tsx))와 줄 표([LineTablePanel](./LineTablePanel.tsx))가 함께 쓴다.
 * 행의 이름(부모 · 자식 · 위 모듈 이름을 앞에) · 어디서 · 이 값을 읽는 행 · 수마다의 설명(색과 마우스를 올렸을 때의 글).
 */
import type { NumberInfo, ValueRow } from "../../../autoLayout/lineTable/types";
import { byStage, CONSTANTS, piecesText } from "../../../autoLayout/lineTable/values";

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

/**
 * 값 표와 줄 표가 함께 쓰는 수의 설명 — 행마다(이름 · 식 · 줄 표에서) · 레시피 안의 수 · 규칙 속 상수.
 * 차례는 값 표의 차례 — 색이 이 차례로 정해진다.
 */
export function valueInfos(rows: readonly ValueRow[], name: (r: ValueRow) => string): NumberInfo[] {
  const out: NumberInfo[] = [];
  for (const r of byStage(rows)) {
    const readers = readersOf(rows, r.id, name);
    out.push({
      id: r.id,
      name: `${name(r)} ${r.waiting === null ? piecesText(r.text) : "— 아직"}`,
      how: r.waiting !== null
        ? `아직 — ${r.waiting ?? "앞 값이 정해지면"}`
        : `${r.formula ? piecesText(r.formula) : sourceText(r)}${r.rule ? ` — ${r.rule}` : ""}`,
      use: r.use ? piecesText(r.use) : readers.length > 0 ? `줄 표가 바로 쓰지 않는다 — 이 값을 읽는 것: ${readers.join(" · ")}` : "줄 표가 쓰지 않는다",
    });
    out.push(...r.parts);
  }
  out.push(...Object.values(CONSTANTS));
  return out;
}
