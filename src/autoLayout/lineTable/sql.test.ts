/**
 * 날 표의 SQL — 날 표를 정하는 셋마다 그것이 낸 줄이 있고, 줄은 SQL 의 절 차례로 놓인다(사용자 2026-11-08 · 11-11).
 * 판은 2026-11-08 의 물음에 쓴 것 — 부모 8 대 × 2.5/s · 자식 2 대 × 10/s · 줄 하나 15/s(벨트 30/s ÷ 2).
 */
import { describe, expect, it } from "vitest";
import { sqlOf, SQL_CLAUSES, type SqlPart } from "./sql";
import type { LinkSpec } from "./types";
import { piecesText, type SeedIds } from "./values";

const spec: LinkSpec = { parentCount: 8, parentRate: 2.5, childCount: 2, childRate: 10, lineCap: 15 };
const ids: SeedIds = {
  parentCount: "0:count", parentRate: "0:take:x", parentTotal: "0:total:x",
  childCount: "0.0:count", childRate: "0.0:out", lineCap: "lineCap",
};
const line = (p: SqlPart) => `${p.keyword} ${piecesText(p.text)}`;

describe("날 표의 쿼리", () => {
  const parts = sqlOf(spec, ids, ["L", "ft"]);
  it("셋마다 줄이 있다 — 부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지는 값 표 · 머신 칸(JOIN) · 거르기(WHERE) 셋", () => {
    const of = (f: string) => parts.filter((p) => p.fact === f).map((p) => p.clause);
    expect(of("C1")).toEqual(["WITH", "JOIN", "WHERE"]);
    expect(of("U10")).toEqual(["WITH", "JOIN", "JOIN", "WHERE"]);
    expect(of("C2")).toEqual(["WITH", "WHERE"]);
  });
  it("보류한 요구는 없다 — 거르는 줄은 셋뿐이고 차례를 매기는 ORDER BY 도 없다", () => {
    expect(parts.filter((p) => p.clause === "WHERE").map(line)).toEqual(["WHERE 줄 양의 합 = 20", "AND 자식마다 실은 양 ≤ 10", "AND 줄마다 양 ≤ 15"]);
    expect(SQL_CLAUSES).not.toContain("ORDER BY");
  });
  it("할당 표 — 줄 목록 × 자식마다 덜 낸 몫(모든 짝)에 머신 표 둘을 칸이 겹치는 것끼리 붙인 행", () => {
    const joins = parts.filter((p) => p.clause === "JOIN");
    expect(joins.map((p) => [p.keyword, p.fact])).toEqual([["JOIN", "C1"], ["CROSS JOIN", "U10"], ["JOIN", "U10"]]);
    expect(line(joins[1])).toBe("CROSS JOIN 자식마다 덜 낸 몫 — 덜 내는 길마다 자식마다 0 이상 · 합은 남는 몫 0 · 줄 목록과 모든 짝");
    expect(line(joins[2])).toContain("여기까지 붙인 행이 할당 표");
  });
  it("GROUP BY 는 고른 겹과 split belt 후보 — From-To 아래의 겹은 뺀다", () => {
    const group = (g: Parameters<typeof sqlOf>[2]) => line(sqlOf(spec, ids, g).find((p) => p.clause === "GROUP BY")!);
    expect(group(["L", "ft"])).toMatch(/^GROUP BY 줄 수, From-To, split belt 후보, 줄 — /);
    expect(group(["ft", "L"])).toMatch(/^GROUP BY From-To, split belt 후보, 줄 — /);
    expect(group([])).toMatch(/^GROUP BY split belt 후보, 줄 — /);
  });
  it("줄은 SQL 의 절 차례 · 같은 절의 둘째 줄부터 WHERE 는 AND, WITH 는 쉼표", () => {
    const at = parts.map((p) => SQL_CLAUSES.indexOf(p.clause));
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(parts.filter((p) => p.clause === "WITH").map((p) => p.keyword)).toEqual(["WITH", ",", ","]);
  });
  it("수는 값 표 행의 것 — 받는 합 20 은 부모 받는 합의 행", () => {
    const refs = parts.flatMap((p) => p.text.filter((x) => typeof x !== "string" && "ref" in x)) as { ref: string; text: string }[];
    expect(refs).toContainEqual({ ref: "0:total:x", text: "20" });
    expect(refs).toContainEqual({ ref: "lineCap", text: "15/s" });
  });
});
