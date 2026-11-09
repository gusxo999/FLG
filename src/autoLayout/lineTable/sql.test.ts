/**
 * 줄 표의 SQL — 켜진 요구마다 그 요구가 낸 줄이 있고, 줄은 요구가 켜진 차례가 아니라 SQL 의 절 차례로 놓인다(사용자 2026-11-08).
 * 판은 2026-11-08 의 물음에 쓴 것 — 부모 8 대 × 2.5/s · 자식 2 대 × 10/s · 줄 하나 15/s(고속 운송 벨트 30/s ÷ 2).
 */
import { describe, expect, it } from "vitest";
import { ALL_CLAUSES } from "./query";
import { sqlOf, SQL_CLAUSES, type SqlPart } from "./sql";
import type { LinkValues } from "./steps";
import { piecesText, type SeedIds } from "./values";

const values: LinkValues = { parent: { count: 8, rate: 2.5 }, child: { count: 2, rate: 10 }, lineCap: 15 };
const ids: SeedIds = {
  parentCount: "0:count", parentRate: "0:take:x", parentTotal: "0:total:x",
  childCount: "0.0:count", childRate: "0.0:out", lineCap: "lineCap",
};
const line = (p: SqlPart) => `${p.keyword} ${piecesText(p.text)}`;

describe("날 표 — 요구가 하나도 안 켜졌다", () => {
  const parts = sqlOf([], { parent: null, child: null, lineCap: null }, null);
  it("요구가 아닌 줄(칸 정의 · 날 표 · 담는 모양)과 목표 줄 수가 적은 것뿐이다", () => {
    expect(parts.map((p) => [p.clause, p.req ?? p.base])).toEqual([
      ["SELECT", "칸 정의"], ["FROM", "날 표"], ["GROUP BY", "담는 모양"], ["ORDER BY", "O1"],
    ]);
  });
  it("날 표는 모든 줄 수를 담는다 — 줄 1 부터 보는 것은 ORDER BY 다", () => {
    expect(line(parts[1])).toContain("줄 수는 1 부터 끝이 없고");
    // 날 표의 행은 줄 목록이다 — 머신 대수를 몰라 할당 표를 만들 수 없다(2026-11-09)
    expect(line(parts[1])).toMatch(/^FROM 줄 목록 — /);
    expect(line(parts[2])).toContain("할당 표가 없다");
    expect(line(parts[3])).toContain("FETCH FIRST 1 ROWS WITH TIES");
  });
});

describe("벨트만 골랐다 — 줄 하나는 줄 상한까지", () => {
  it("값 표의 줄 상한과 WHERE 하나", () => {
    const parts = sqlOf(["C2"], { parent: null, child: null, lineCap: 15 }, null);
    const mine = parts.filter((p) => p.req === "C2").map(line);
    expect(mine).toEqual(["WITH 줄상한 AS (벨트 30/s ÷ 2 = 15/s)", "WHERE 줄마다 양 ≤ 15"]);
  });
});

describe("요구를 다 켰다", () => {
  const parts = sqlOf(ALL_CLAUSES, values, ids);
  it("켜진 요구마다 줄이 있다 — 부모는 모두 다 받는다 · 자식 한 대는 낼 수 있는 양까지는 값 표 · 머신 칸(JOIN) · 거르기(WHERE) 셋", () => {
    const of = (req: string) => parts.filter((p) => p.req === req).map((p) => p.clause);
    expect(of("C1")).toEqual(["WITH", "JOIN", "WHERE"]);
    expect(of("U10")).toEqual(["WITH", "JOIN", "JOIN", "WHERE"]);
    expect(of("C4")).toEqual(["WHERE"]);
    expect(of("R18")).toEqual(["WHERE"]);
    expect(of("C2")).toEqual(["WITH", "WHERE"]);
    expect(of("O1")).toEqual(["ORDER BY"]);
  });
  it("할당 표 — 줄 목록 × 자식마다 덜 낸 몫(모든 짝)에 머신 표 둘을 칸이 겹치는 것끼리 붙인 행", () => {
    const joins = parts.filter((p) => p.clause === "JOIN");
    expect(joins.map((p) => [p.keyword, p.req])).toEqual([["JOIN", "C1"], ["CROSS JOIN", "U10"], ["JOIN", "U10"]]);
    expect(line(joins[1])).toBe("CROSS JOIN 자식마다 덜 낸 몫 — 덜 내는 길마다 자식마다 0 이상 · 합은 남는 몫 0 · 줄 목록과 모든 짝");
    expect(line(joins[2])).toContain("여기까지 붙인 행이 할당 표");
    expect(line(parts.find((p) => p.clause === "GROUP BY")!)).toContain("같은 할당 표를 하나로 센다");
  });
  it("줄은 SQL 의 절 차례 — 요구가 켜진 차례가 아니다", () => {
    const at = parts.map((p) => SQL_CLAUSES.indexOf(p.clause));
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
  it("같은 절의 둘째 줄부터 — WHERE 는 AND, WITH 는 쉼표", () => {
    expect(parts.filter((p) => p.clause === "WHERE").map((p) => p.keyword)).toEqual(["WHERE", "AND", "AND", "AND", "AND"]);
    expect(parts.filter((p) => p.clause === "WITH").map((p) => p.keyword)).toEqual(["WITH", ",", ","]);
  });
  it("수는 값 표 행의 것 — 받는 합 20 은 부모 받는 합의 행, 줄 수의 위 끝 4 는 줄 표가 셈한 행", () => {
    const refs = parts.flatMap((p) => p.text.filter((x) => typeof x !== "string" && "ref" in x)) as { ref: string; text: string }[];
    expect(refs).toContainEqual({ ref: "0:total:x", text: "20" });
    expect(refs).toContainEqual({ ref: "lt:maxLines", text: "4" });
    expect(line(parts.find((p) => p.clause === "WHERE")!)).toBe("WHERE 줄 양의 합 = 20");
  });
});

describe("끈 요구 · 아직인 요구는 줄을 내지 않는다", () => {
  it("줄마다 작은 몫은 하나까지를 끄면 그 줄이 없다", () => {
    const parts = sqlOf(["C1", "U10", "R18", "C2"], values, ids);
    expect(parts.some((p) => p.req === "C4")).toBe(false);
  });
  it("자식 머신을 안 골랐으면 — 부모 쪽만", () => {
    const parts = sqlOf(["C1", "C2"], { ...values, child: null }, ids);
    expect(parts.some((p) => p.req === "U10")).toBe(false);
    expect(parts.filter((p) => p.req === "C1").map((p) => p.clause)).toEqual(["WITH", "JOIN", "WHERE"]);
  });
});
