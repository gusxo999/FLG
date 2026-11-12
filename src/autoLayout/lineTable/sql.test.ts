/**
 * 줄 표의 SQL — FROM 은 split belt 후보 목록, JOIN 은 추가정보표 1 이다(사용자 2026-11-12 — 표 둘 · 이름 · 2026-11-11 *SQL 문은 이 표를 기준으로 다시 · 다른 요구들은 이 표 기준으로 SQL 구문을 추가*).
 */
import { describe, expect, it } from "vitest";
import { sqlOf, type SqlPart } from "./sql";
import { piecesText } from "./values";

const line = (p: SqlPart) => `${p.keyword} ${piecesText(p.text)}`;

describe("줄 표를 낸 쿼리", () => {
  it("요구가 없으면 SELECT · FROM split belt 후보 목록 · JOIN 추가정보표 1 뿐 — 목록을 만드는 것(머신 칸 · 받는 합 · 줄 상한 · 작은 몫의 머신은 하류 끝)은 거르는 줄로 적지 않는다", () => {
    const parts = sqlOf(["L", "ft"]);
    expect(parts.map((p) => p.clause)).toEqual(["SELECT", "FROM", "JOIN", "보이기"]);
    expect(line(parts[1])).toBe("FROM split belt 후보 목록");
    expect(line(parts[2])).toMatch(/^JOIN 추가정보표 1 — /);
    expect(parts.some((p) => ["WHERE", "WITH", "ORDER BY", "GROUP BY"].includes(p.keyword))).toBe(false);
  });
  it("묶는 값은 절이 아니라 주석 — From-To 안의 값은 뺀다", () => {
    expect(line(sqlOf(["L", "ft"])[3])).toMatch(/^-- 묶어 보이기: 줄 수 → From-To — /);
    expect(line(sqlOf(["ft", "L"])[3])).toMatch(/^-- 묶어 보이기: From-To — /);
    expect(line(sqlOf([])[3])).toBe("-- 묶어 보이기: 없음 — split belt 후보가 차례대로 늘어선다");
  });
});
