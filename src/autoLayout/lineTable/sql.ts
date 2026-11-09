/**
 * 줄 표의 요구와, 보이는 표 하나를 낸 쿼리를 SQL 의 꼴로 적은 것(사용자 2026-11-08 — *요구사항들* 과 *SQL* 을 나눠, 켜진 요구마다 그 요구가 낸
 * SQL 구문을 · 어느 요구에서 왔나를 글자 배경색으로).
 *
 * **요구와 SQL 의 절은 하나씩 맞지 않는다.** 요구 하나가 절 둘에 걸치고 — *부모는 모두 다 받는다* 는 머신 칸을 정하는 JOIN 과 거르는 WHERE —
 * 요구가 아닌 줄도 있다(FROM 날 표 · SELECT 칸 정의 · GROUP BY 담는 모양). 그래서 조각마다 *어느 요구에서 왔나*(`req`)를 들고,
 * 요구가 켜진 차례가 아니라 **SQL 의 절 차례**([SQL_CLAUSES])로 놓는다 — 요구 차례로 덧붙이면 맨 끝의 ORDER BY(줄 수가 적은 것)의 효과가
 * 마지막에 켠 요구의 몫으로 보인다(WHERE 는 행을 지울 뿐인데 줄 수가 오른 것이 그 요구가 행을 만든 것처럼).
 *
 * **날 표는 모든 줄 수를 담는다** — 줄 1 부터 보는 것은 날 표의 꼴이 아니라 목표 *줄 수가 적은 것*(ORDER BY · 첫 무리만)이다(사용자 2026-11-08 ·
 * 2026-11-02 의 *날 표의 줄 수는 1 부터* 를 고쳐 적었다 — 뜻은 같다). 셈([lineTableSteps](./steps.ts))은 줄 수를 1 부터 올려 처음 서는 줄 수에서
 * 멈추는데, 같은 답을 내는 짓는 길이다(정의 3판 — 답이 무엇인가와 짓는 길은 따로).
 *
 * 글은 SQL 을 흉내 낸 사람의 말이다 — 돌리는 쿼리가 아니다. 수는 값 표 행의 ref 를 들어 화면이 그 값의 색으로 칠한다(`ids` 가 없으면 — 날 표 —
 * 줄 상한 · 벨트 · 규칙 속 상수만).
 */
import { fmt, lineCountUpper } from "./query";
import type { LinkValues } from "./steps";
import type { ClauseId, Piece } from "./types";
import { DERIVED, type SeedIds } from "./values";

/** 요구 — 지킬 것은 줄 표의 절(ClauseId)이고, 목표는 *줄 수가 적은 것*(`O1` — 정의 3판 요구 표의 목표 첫째) 하나다 */
export type RequirementId = ClauseId | "O1";

/** `keep` 지킬 것 — 어기는 할당 표를 지운다 · `goal` 목표 — 남은 것에 차례를 매긴다 */
export type RequirementKind = "keep" | "goal";

/** 요구 — 화면의 차례(지킬 것은 값이 정해지는 차례, 목표는 끝 — SQL 에서 ORDER BY 가 맨 끝이다) */
export const REQUIREMENTS: readonly { id: RequirementId; kind: RequirementKind }[] = [
  { id: "C1", kind: "keep" },
  { id: "U10", kind: "keep" },
  { id: "C4", kind: "keep" },
  { id: "R18", kind: "keep" },
  { id: "C2", kind: "keep" },
  { id: "O1", kind: "goal" },
];

/** SQL 의 절 — 이 차례로 적는다 */
export const SQL_CLAUSES = ["WITH", "SELECT", "FROM", "JOIN", "WHERE", "GROUP BY", "ORDER BY"] as const;
export type SqlClause = (typeof SQL_CLAUSES)[number];

/** 요구가 아닌 줄의 이름 */
export type SqlBase = "날 표" | "칸 정의" | "담는 모양";

/** SQL 의 줄 하나 */
export interface SqlPart {
  clause: SqlClause;
  /** 줄 머리의 낱말 — 같은 절의 둘째 줄부터는 WITH → `,` · WHERE → `AND` */
  keyword: string;
  /** 이 줄을 낸 요구. null 이면 요구가 아니다(`base`) */
  req: RequirementId | null;
  base: SqlBase | null;
  text: Piece[];
}

/**
 * 보이는 표를 낸 쿼리 — `applied` 는 그 표까지 켠 요구(절)다. 목표 *줄 수가 적은 것* 은 늘 켜져 있다(날 표에서도 표는 줄 수가 가장 적은 무리다).
 * 값이 안 정해져 켜지지 않은 요구 · 사람이 끈 요구는 `applied` 에 없어 줄을 내지 않는다.
 */
export function sqlOf(applied: readonly ClauseId[], v: LinkValues, ids: SeedIds | null): SqlPart[] {
  const on = (c: ClauseId) => applied.includes(c);
  /** 값 표 행의 수 — 행이 없으면(날 표) 글로 */
  const r = (ref: string | null | undefined, text: string): Piece => (ref ? { ref, text } : text);
  const P = on("C1") ? v.parent : null;
  const C = on("U10") ? v.child : null;
  const cap = on("C2") ? v.lineCap : null;
  const T = P ? P.count * P.rate : null;
  const s = P && C ? C.count * C.rate - P.count * P.rate : null;
  const d = P ? r(ids?.parentRate, fmt(P.rate)) : "";
  const p = C ? r(ids?.childRate, fmt(C.rate)) : "";
  const total = T !== null ? r(ids?.parentTotal, fmt(T)) : "";

  const parts: (Omit<SqlPart, "keyword"> & { kw?: string })[] = [];
  /** `kw` — 줄 머리의 낱말을 절 이름 대신(CROSS JOIN) */
  const add = (clause: SqlClause, req: RequirementId | null, text: Piece[], base: SqlBase | null = null, kw?: string) =>
    parts.push({ clause, req, base, text, kw });

  // WITH — 값 표. 요구가 읽는 값을 그 요구의 색으로
  if (P) {
    add("WITH", "C1", [
      "받는합 AS (부모 ", r(ids?.parentCount, String(P.count)), " 대 × ", r(ids?.parentRate, `${fmt(P.rate)}/s`),
      " = ", r(ids?.parentTotal, `${fmt(T!)}/s`), ")",
    ]);
  }
  if (C) {
    add("WITH", "U10", [
      "자식 AS (", r(ids?.childCount, String(C.count)), " 대 × ", r(ids?.childRate, `${fmt(C.rate)}/s`),
      " = ", r(ids ? DERIVED.childTotal : null, `${fmt(C.count * C.rate)}/s`),
      ...(s !== null ? [" · 남는 몫 ", r(ids ? DERIVED.slack : null, `${fmt(s)}/s`)] : []), ")",
    ]);
  }
  if (cap !== null) {
    add("WITH", "C2", [
      "줄상한 AS (벨트 ", r("belt", `${fmt(cap * 2)}/s`), " ÷ ", r("c-lanes", "2"), " = ", r("lineCap", `${fmt(cap)}/s`), ")",
    ]);
  }

  // SELECT — 칸 정의. 줄의 양은 줄 k 까지의 누적 양의 차이고, 남은 할당 표의 범위로 보인다
  add("SELECT", null, [
    "줄, From, To, 작은 몫, 범위(줄 k 까지의 누적 양 − 줄 k − 1 까지의 누적 양) AS 양",
    ...(!P && !C ? [" — From · To 는 머신 칸을 몰라 모듈 전부(자식 * · 부모 *)"] : []),
  ], "칸 정의");

  // FROM — 날 표 = 줄 목록(정의 3판 §1.2). 모든 줄 수 · 이어진 양이라 행이 끝없이 많다. 할당 표(머신마다 줄마다 주고받는 양)는 머신 표가
  // JOIN 으로 들어와야 생긴다 — 날 표 단계에는 머신 대수를 몰라 할당 표를 만들 수 없다(2026-11-09 고침 — 옛 글 *할당 — 할당 표 하나의 줄 하나*)
  add("FROM", null, [
    "줄 목록 — 줄 목록 하나의 줄 하나가 한 행. 줄 수는 1 부터 끝이 없고, 양은 ", r("c-zero", "0"), " 보다 큰 이어진 값이라 행이 끝없이 많다",
  ], "날 표");

  // JOIN — 머신 표. To · From 이 머신 번호가 된다. 두 쪽이 다 붙으면 그 행이 할당 표다
  if (P) {
    add("JOIN", "C1", [
      "부모머신 ", r(ids?.parentCount, String(P.count)), " 대 ON 칸이 겹친다 — 부모 i 의 칸 [(i − 1) × ", d, ", i × ", d,
      "] · To 는 줄의 누적 양 구간과 겹치는 부모",
    ]);
  }
  if (C) {
    // 자식마다 덜 낸 몫(임시 이름 — 사용자 2026-11-09) — 덜 내는 길마다 행이 있다. 줄 목록과 모든 짝을 짓는다
    add("JOIN", "U10", [
      "자식마다 덜 낸 몫 — 덜 내는 길마다 자식마다 ", r("c-zero", "0"), " 이상 · 합은 남는 몫",
      ...(s !== null ? [" ", r(ids ? DERIVED.slack : null, fmt(Math.max(0, s)))] : []),
      " · 줄 목록과 모든 짝",
    ], null, "CROSS JOIN");
    add("JOIN", "U10", [
      "자식머신 ", r(ids?.childCount, String(C.count)), " 대 ON 덜 내는 길이 같고 칸이 겹친다 — 자식 c 의 칸 [(c − 1) × ", p, ", c × ", p,
      "] 을 앞 자식들이 덜 낸 몫만큼 당긴다 · From 은 겹치는 자식",
      ...(P ? [" · 여기까지 붙인 행이 할당 표(머신마다 줄마다 주고받는 양)"] : []),
    ]);
  }

  // WHERE — 지킬 것. 어기는 할당 표를 지운다
  if (P) add("WHERE", "C1", ["줄 양의 합 = ", total]);
  if (C) add("WHERE", "U10", ["자식마다 실은 양 ≤ ", p]);
  if (on("C4")) {
    add("WHERE", "C4", [
      "줄마다 작은 몫의 수 ≤ 1 — 작은 몫: 걸친 머신이 그 줄과 주고받는 양이 한 대의 양의 반보다 적다",
      ...(ids && v.parent && v.child
        ? ["(부모 ", r(DERIVED.parentHalf, fmt(v.parent.rate / 2)), " · 자식 ", r(DERIVED.childHalf, fmt(v.child.rate / 2)), ")"]
        : []),
    ]);
  }
  if (on("R18")) {
    add("WHERE", "R18", [
      "머신마다 주고받는 줄의 수 ≤ ", r("c-two", "2"),
      ...(v.parent && v.child
        ? [" — 그래서 줄 수는 ", r(ids ? DERIVED.maxLines : null, String(lineCountUpper(v.parent.count, v.child.count))), " 까지"]
        : []),
    ]);
  }
  if (cap !== null) add("WHERE", "C2", ["줄마다 양 ≤ ", r("lineCap", fmt(cap))]);

  // GROUP BY — 담는 모양. 화면이 묶는 단위(중첩해 담기가 정하면 여기에 더해진다). 머신 표가 다 붙기 전에는 할당 표가 없어 줄 목록을 묶는다
  add("GROUP BY", null, P && C
    ? ["split belt 후보, 줄 — 맡는 머신 · 걸친 머신 · 작은 몫이 같은 할당 표를 하나로 센다 · 양은 남은 할당 표의 범위"]
    : ["줄 — 머신 표가 아직 다 붙지 않아 할당 표가 없다 · 줄 목록을 줄마다 묶고 양은 남은 줄 목록의 범위"], "담는 모양");

  // ORDER BY — 목표. 날 표에서도 늘 걸려 있다
  add("ORDER BY", "O1", ["줄 수 FETCH FIRST 1 ROWS WITH TIES — 남은 것 가운데 줄 수가 가장 적은 무리만 보인다"]);

  const order = (c: SqlClause) => SQL_CLAUSES.indexOf(c);
  const sorted = parts.map((x, i) => [x, i] as const).sort((a, b) => order(a[0].clause) - order(b[0].clause) || a[1] - b[1]).map(([x]) => x);
  return sorted.map((x, i) => {
    const first = i === 0 || sorted[i - 1].clause !== x.clause;
    const keyword = x.kw ?? (first ? x.clause : x.clause === "WHERE" ? "AND" : x.clause === "WITH" ? "," : x.clause);
    const { kw: _kw, ...rest } = x;
    return { ...rest, keyword };
  });
}
