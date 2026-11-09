/**
 * 줄 표의 쿼리가 부르는 표 전부(사용자 2026-11-09). 판은 2026-11-08 의 물음에 쓴 것 — 부모 8 대 × 2.5/s · 자식 2 대 × 10/s · 줄 하나 15/s.
 */
import { describe, expect, it } from "vitest";
import { ALL_CLAUSES, amountsOf, queryLineTable } from "./query";
import type { LinkValues } from "./steps";
import { allocationRows, tablesOf, type Cell } from "./tables";
import { piecesText, type SeedIds } from "./values";

const values: LinkValues = { parent: { count: 8, rate: 2.5 }, child: { count: 2, rate: 10 }, lineCap: 15 };
const ids: SeedIds = {
  parentCount: "0:count", parentRate: "0:take:x", parentTotal: "0:total:x",
  childCount: "0.0:count", childRate: "0.0:out", lineCap: "lineCap",
};
const spec = { parentCount: 8, parentRate: 2.5, childCount: 2, childRate: 10, lineCap: 15 };
const text = (rows: readonly (readonly Cell[])[]) => rows.map((row) => row.map((c) => piecesText(c)));

describe("표는 SQL 의 차례로 — 값 표 · 머신 표 · 덜 낸 몫 · 줄 목록 · 할당 표 · split belt 후보 · 결과", () => {
  it("날 표 — 머신 표 · 할당 표는 아직 없고, 줄 목록은 끝없이 많아 식으로 적는다", () => {
    const cards = tablesOf({ parent: null, child: null, lineCap: null }, [], null, null);
    expect(cards.map((c) => c.id)).toEqual(["values", "parentMachines", "childMachines", "shortfall", "lineList", "allocation", "candidates", "result"]);
    const kind = (id: string) => cards.find((c) => c.id === id)!.rows.kind;
    expect([kind("parentMachines"), kind("childMachines"), kind("shortfall"), kind("allocation")]).toEqual(["notYet", "notYet", "notYet", "notYet"]);
    expect(kind("lineList")).toBe("rule");
    expect(cards.find((c) => c.id === "shortfall")!.tentative).toBe(true);
  });

  it("값은 정해졌는데 날 표를 보면 — 머신 표는 그 요구를 켠 표부터 들어온다", () => {
    const cards = tablesOf(values, [], null, ids);
    expect(piecesText(cards.find((c) => c.id === "parentMachines")!.note)).toContain("「부모는 모두 다 받는다」 를 켠 표부터");
  });
});

describe("요구를 다 켰다", () => {
  const res = queryLineTable(spec, 2, { clauses: ALL_CLAUSES });
  const cards = tablesOf(values, ALL_CLAUSES, res, ids);
  const card = (id: string) => cards.find((c) => c.id === id)!;

  it("부모 머신 — 값 표의 수 둘(8 대 · 2.5)로 행 8, 칸이 축을 빈틈없이 덮는다", () => {
    const rows = card("parentMachines").rows;
    if (rows.kind !== "rows") throw new Error(rows.kind);
    expect(rows.rows).toHaveLength(8);
    expect(text(rows.rows)[2]).toEqual(["부모 3", "5", "7.5"]);
    expect(rows.rows[2][1]).toEqual([{ ref: "lt:parentCells", text: "5" }]);
  });

  it("자식마다 덜 낸 몫 — 남는 몫이 0 이면 덜 내는 길이 하나(모두 0)라 다 늘어놓는다", () => {
    const rows = card("shortfall").rows;
    if (rows.kind !== "rows") throw new Error(rows.kind);
    expect(text(rows.rows)).toEqual([["1", "자식 1", "0"], ["1", "자식 2", "0"]]);
  });

  it("자식마다 덜 낸 몫 — 남는 몫이 있으면 끝없이 많아 자식마다의 범위와 묶는 식으로", () => {
    const v12: LinkValues = { ...values, child: { count: 2, rate: 12 } };
    const c = tablesOf(v12, ALL_CLAUSES, queryLineTable({ ...spec, childRate: 12 }, 2, { clauses: ALL_CLAUSES }), ids).find((x) => x.id === "shortfall")!;
    if (c.rows.kind !== "rule") throw new Error(c.rows.kind);
    expect(text(c.rows.rows)).toEqual([["모든 번호", "자식 1", "0 ~ 4"], ["모든 번호", "자식 2", "0 ~ 4"]]);
    expect(piecesText(c.note)).toContain("합 = 남는 몫 4");
  });

  it("할당 표 — split belt 후보 1 은 줄 목록 (5, 15) 에 자식 1 의 반을 줄 1 로 읽은 것", () => {
    expect(card("allocation").rows.kind).toBe("grouped");
    const cand = res.candidates.filter((c) => c.removed.length === 0)[0];
    const rows = text(allocationRows(res, cand, amountsOf(spec, 2, cand.cuts, ALL_CLAUSES)));
    expect(rows).toEqual([
      ["1", "부모", "부모 1", "2.5", "아니다"],
      ["1", "부모", "부모 2", "2.5", "아니다"],
      ["1", "자식", "자식 1", "5", "그렇다 — 정확히 반, 이 줄로 읽었다"],
      ...[3, 4, 5, 6, 7, 8].map((m) => ["2", "부모", `부모 ${m}`, "2.5", "아니다"]),
      ["2", "자식", "자식 1", "5", "아니다 — 정확히 반, 다른 줄로 읽었다"],
      ["2", "자식", "자식 2", "10", "아니다"],
    ]);
    // 요구가 읽는 값이 이 표에서 모아 센 값이다 — 머신마다 줄의 수 ≤ 2 · 자식마다 실은 양 ≤ 10 · 줄마다 작은 몫 ≤ 1
    const linesOf = (m: string) => rows.filter((r) => r[2] === m).length;
    expect(linesOf("자식 1")).toBe(2);
    expect(rows.filter((r) => r[2] === "자식 1").reduce((a, r) => a + Number(r[3]), 0)).toBe(10);
    expect(rows.filter((r) => r[0] === "1" && r[4].startsWith("그렇다"))).toHaveLength(1);
  });
});
