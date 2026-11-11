/**
 * 날 표의 쿼리가 부르는 표 전부(사용자 2026-11-09). 판은 2026-11-08 의 물음에 쓴 것 — 부모 8 대 × 2.5/s · 자식 2 대 × 10/s · 줄 하나 15/s.
 */
import { describe, expect, it } from "vitest";
import { amountsOf, queryLineTable } from "./query";
import { allocationRows, tablesOf, type Cell } from "./tables";
import type { Cut, LinkSpec } from "./types";
import { piecesText, type SeedIds } from "./values";

const ids: SeedIds = {
  parentCount: "0:count", parentRate: "0:take:x", parentTotal: "0:total:x",
  childCount: "0.0:count", childRate: "0.0:out", lineCap: "lineCap",
};
const spec: LinkSpec = { parentCount: 8, parentRate: 2.5, childCount: 2, childRate: 10, lineCap: 15 };
const text = (rows: readonly (readonly Cell[])[]) => rows.map((row) => row.map((c) => piecesText(c)));
const side = (c: Cut["parent"]) => (c.kind === "boundary" ? `B${c.i}` : `S${c.i}${c.small[0]}`);
const keyOf = (cuts: Cut[]) => cuts.map((c) => `${side(c.parent)}|${side(c.child)}`).join(" ");

describe("표는 SQL 의 차례로 — 값 표 · 머신 표 · 덜 낸 몫 · 줄 목록 · 할당 표 · split belt 후보 · 결과", () => {
  const cards = tablesOf(spec, ids);
  const card = (id: string) => cards.find((c) => c.id === id)!;

  it("차례와 행을 보이는 법", () => {
    expect(cards.map((c) => c.id)).toEqual(["values", "parentMachines", "childMachines", "shortfall", "lineList", "allocation", "candidates", "result"]);
    expect(cards.map((c) => c.rows.kind)).toEqual(["elsewhere", "rows", "rows", "rows", "rule", "grouped", "elsewhere", "elsewhere"]);
    expect(card("shortfall").tentative).toBe(true);
    expect(cards.map((c) => c.fact)).toEqual([null, "C1", "U10", "U10", null, null, null, null]);
  });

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
    const c = tablesOf({ ...spec, childRate: 12 }, ids).find((x) => x.id === "shortfall")!;
    if (c.rows.kind !== "rule") throw new Error(c.rows.kind);
    expect(text(c.rows.rows)).toEqual([["모든 번호", "자식 1", "0 ~ 4"], ["모든 번호", "자식 2", "0 ~ 4"]]);
    expect(piecesText(c.note)).toContain("합 = 남는 몫 4");
  });
});

describe("할당 표 — split belt 후보 하나로 묶은 행", () => {
  it("줄 1 까지 5(부모 2 · 3 사이) · 자식 1 의 반을 줄 1 로 읽은 후보", () => {
    const res = queryLineTable(spec, 2);
    const cand = res.candidates.find((c) => keyOf(c.cuts) === "B2|S0u")!;
    const rows = text(allocationRows(res, cand, amountsOf(spec, 2, cand.cuts)));
    expect(rows).toEqual([
      ["1", "부모", "부모 1", "2.5", "아니다"],
      ["1", "부모", "부모 2", "2.5", "아니다"],
      ["1", "자식", "자식 1", "5", "그렇다 — 정확히 반, 이 줄로 읽었다"],
      ...[3, 4, 5, 6, 7, 8].map((m) => ["2", "부모", `부모 ${m}`, "2.5", "아니다"]),
      ["2", "자식", "자식 1", "5", "아니다 — 정확히 반, 다른 줄로 읽었다"],
      ["2", "자식", "자식 2", "10", "아니다"],
    ]);
  });
  it("줄 셋과 주고받는 머신은 작은 몫이 정의되지 않는다", () => {
    const res = queryLineTable(spec, 3);
    const rows = res.candidates.flatMap((c) => text(allocationRows(res, c, amountsOf(spec, 3, c.cuts))));
    expect(rows.some((r) => r[4] === "정의 없음 — 줄 셋 이상과 주고받는다")).toBe(true);
  });
});
