/**
 * 날 표를 낸 쿼리를 SQL 의 꼴로 적은 것(사용자 2026-11-08 — 어느 줄이 어디서 왔나를 글자 배경색으로).
 *
 * 날 표는 레시피 · 머신 · 벨트가 다 정해져야 선다([baseOf](./base.ts)). 그래서 이 쿼리는 늘 한 꼴이다 — 값이 정해질 때마다 요구를 하나씩 켜던 옛 꼴은
 * 걷었다(사용자 2026-11-11). 거르는 줄(WHERE)은 날 표를 정하는 셋뿐이고 셋 다 요구가 아니다 — 줄 상한 · 자식 한 대의 양은 게임 사실,
 * 부모는 모두 다 받는다는 앱의 목적이다. 그래서 조각은 *어느 요구에서 왔나* 가 아니라 *어느 사실에서 왔나*(`fact`)를 든다.
 * 보류한 요구(줄마다 작은 몫은 하나까지 · 머신마다 줄 둘까지 · 줄 수가 적은 것)는 코드에 없다 — 문서에서만 기억한다(`tempPlanDocs/줄-표/`).
 * 그래서 ORDER BY 도 없다 — 줄 수가 적은 것을 앞에 세우던 목표가 보류한 요구다.
 *
 * GROUP BY 는 보는 사람이 고른 겹(고른 겹의 나무 — [buildTree](./tree.ts))과 split belt 후보다. 묶음은 담는 모양일 뿐 행을 지우지 않는다.
 *
 * 글은 SQL 을 흉내 낸 사람의 말이다 — 돌리는 쿼리가 아니다. 수는 값 표 행의 ref 를 들어 화면이 그 값의 색으로 칠한다.
 */
import { fmt } from "./query";
import { effectiveKeys, GROUP_NAME, type GroupKey } from "./tree";
import type { FactId, LinkSpec, Piece } from "./types";
import { DERIVED, type SeedIds } from "./values";

/** SQL 의 절 — 이 차례로 적는다 */
export const SQL_CLAUSES = ["WITH", "SELECT", "FROM", "JOIN", "WHERE", "GROUP BY"] as const;
export type SqlClause = (typeof SQL_CLAUSES)[number];

/** 사실에서 오지 않은 줄의 이름 */
export type SqlBase = "날 표" | "칸 정의" | "담는 모양";

/** SQL 의 줄 하나 */
export interface SqlPart {
  clause: SqlClause;
  /** 줄 머리의 낱말 — 같은 절의 둘째 줄부터는 WITH → `,` · WHERE → `AND` */
  keyword: string;
  /** 이 줄을 낸 사실 · 목적. null 이면 쿼리의 뼈대다(`base`) */
  fact: FactId | null;
  base: SqlBase | null;
  text: Piece[];
}

/** 날 표를 낸 쿼리 — `groups` 는 보는 사람이 고른 겹(From-To 아래는 더 가르지 못해 뺀다) */
export function sqlOf(spec: LinkSpec, ids: SeedIds | null, groups: readonly GroupKey[]): SqlPart[] {
  /** 값 표 행의 수 — 행이 없으면 글로 */
  const r = (ref: string | null | undefined, text: string): Piece => (ref ? { ref, text } : text);
  const { parentCount, parentRate, childCount, childRate, lineCap: cap } = spec;
  const T = parentCount * parentRate;
  const s = childCount * childRate - T;
  const d = r(ids?.parentRate, fmt(parentRate));
  const p = r(ids?.childRate, fmt(childRate));
  const capRef = ids?.lineCap ?? "lineCap";

  const parts: (Omit<SqlPart, "keyword"> & { kw?: string })[] = [];
  /** `kw` — 줄 머리의 낱말을 절 이름 대신(CROSS JOIN) */
  const add = (clause: SqlClause, fact: FactId | null, text: Piece[], base: SqlBase | null = null, kw?: string) =>
    parts.push({ clause, fact, base, text, kw });

  // WITH — 값 표. 사실이 읽는 값을 그 사실의 색으로
  add("WITH", "C1", [
    "받는합 AS (부모 ", r(ids?.parentCount, String(parentCount)), " 대 × ", r(ids?.parentRate, `${fmt(parentRate)}/s`),
    " = ", r(ids?.parentTotal, `${fmt(T)}/s`), ")",
  ]);
  add("WITH", "U10", [
    "자식 AS (", r(ids?.childCount, String(childCount)), " 대 × ", r(ids?.childRate, `${fmt(childRate)}/s`),
    " = ", r(ids ? DERIVED.childTotal : null, `${fmt(childCount * childRate)}/s`),
    " · 남는 몫 ", r(ids ? DERIVED.slack : null, `${fmt(s)}/s`), ")",
  ]);
  add("WITH", "C2", ["줄상한 AS (벨트 ", r("belt", `${fmt(cap * 2)}/s`), " ÷ ", r("c-lanes", "2"), " = ", r(capRef, `${fmt(cap)}/s`), ")"]);

  // SELECT — 칸 정의. 줄의 양은 누적 양의 차이고, 남은 할당 표의 범위로 보인다
  add("SELECT", null, [
    "줄, From, To, 작은 몫, Cumulative(줄 1 부터 이 줄까지의 양), 범위(이 줄의 Cumulative − 앞 줄의 Cumulative) AS 양",
  ], "칸 정의");

  // FROM — 줄 목록(정의 3판 §1.2). 줄 수는 가장 적은 줄 수부터 끝이 없고 양은 이어진 값이라 행이 끝없이 많다
  add("FROM", null, [
    "줄 목록 — 줄 목록 하나의 줄 하나가 한 행. 줄 수는 끝이 없고, 양은 ", r("c-zero", "0"), " 보다 큰 이어진 값이라 행이 끝없이 많다",
  ], "날 표");

  // JOIN — 머신 표. To · From 이 머신 번호가 된다. 두 쪽이 다 붙은 행이 할당 표다
  add("JOIN", "C1", [
    "부모머신 ", r(ids?.parentCount, String(parentCount)), " 대 ON 칸이 겹친다 — 부모 i 의 칸 [(i − 1) × ", d, ", i × ", d,
    "] · To 는 줄의 누적 양 구간과 겹치는 부모",
  ]);
  add("JOIN", "U10", [
    "자식마다 덜 낸 몫 — 덜 내는 길마다 자식마다 ", r("c-zero", "0"), " 이상 · 합은 남는 몫 ", r(ids ? DERIVED.slack : null, fmt(Math.max(0, s))),
    " · 줄 목록과 모든 짝",
  ], null, "CROSS JOIN");
  add("JOIN", "U10", [
    "자식머신 ", r(ids?.childCount, String(childCount)), " 대 ON 덜 내는 길이 같고 칸이 겹친다 — 자식 c 의 칸 [(c − 1) × ", p, ", c × ", p,
    "] 을 앞 자식들이 덜 낸 몫만큼 당긴다 · From 은 겹치는 자식 · 여기까지 붙인 행이 할당 표(머신마다 줄마다 주고받는 양)",
  ]);

  // WHERE — 날 표를 정하는 셋. 어기는 할당 표를 지운다
  add("WHERE", "C1", ["줄 양의 합 = ", r(ids?.parentTotal, fmt(T))]);
  add("WHERE", "U10", ["자식마다 실은 양 ≤ ", p]);
  add("WHERE", "C2", ["줄마다 양 ≤ ", r(capRef, fmt(cap))]);

  // GROUP BY — 담는 모양. 고른 겹 다음에 split belt 후보 — 맡는 머신 · 작은 몫이 같은 할당 표를 하나로 담는다
  const keys = effectiveKeys(groups);
  add("GROUP BY", null, [
    ...keys.map((k) => `${GROUP_NAME[k]}, `),
    "split belt 후보, 줄 — 맡는 머신 · 걸친 머신 · 작은 몫이 같은 할당 표를 하나로 담는다 · Cumulative 와 양은 남은 할당 표의 범위(부등식)",
  ], "담는 모양");

  const order = (c: SqlClause) => SQL_CLAUSES.indexOf(c);
  const sorted = parts.map((x, i) => [x, i] as const).sort((a, b) => order(a[0].clause) - order(b[0].clause) || a[1] - b[1]).map(([x]) => x);
  return sorted.map((x, i) => {
    const first = i === 0 || sorted[i - 1].clause !== x.clause;
    const keyword = x.kw ?? (first ? x.clause : x.clause === "WHERE" ? "AND" : x.clause === "WITH" ? "," : x.clause);
    const { kw: _kw, ...rest } = x;
    return { ...rest, keyword };
  });
}
