/**
 * 줄 표를 낸 쿼리를 SQL 의 꼴로 적은 것(사용자 2026-11-08 — 어느 줄이 어디서 왔나를 보인다).
 *
 * **줄 표 기본값이 FROM 이다**(사용자 2026-11-11 — *현재 정해진 줄표 형식이 기본값 · SQL 문은 이 표를 기준으로 다시 · 다른 요구들은 이 표 기준으로
 * SQL 구문을 추가*). 기본값은 레시피 · 머신 · 벨트를 고른 데서 서고, 머신 칸 · 받는 합 · 줄 상한을 지키는 split belt 후보를 다 담는다 —
 * 그것은 표가 무엇인가라 거르는 줄(WHERE)로 적지 않는다(옛 꼴은 WITH 값 표 · JOIN 머신 표 · WHERE 셋을 적었다).
 * 요구를 넣으면 이 FROM 위에 줄이 붙는다 — 지킬 것은 WHERE(줄 표의 칸을 읽어 split belt 후보를 지우거나, 양을 읽어 부등식을 좁힌다),
 * 목표는 ORDER BY. 지금 넣은 요구가 없다 — 보류한 요구(줄마다 작은 몫 · 머신마다 줄 둘 · 줄 수가 적은 것 …)는 `tempPlanDocs/줄-표/줄-표.md` §2.3 에만 있다.
 *
 * 보는 사람이 고른 묶는 값([groupItems](./group.ts))은 화면의 담는 모양일 뿐 행을 지우지도 차례를 매기지도 않아 SQL 의 절이 아니다 —
 * 주석 줄로 적는다(GROUP BY 는 행을 하나로 접는 절이라 맞지 않는다).
 *
 * 글은 SQL 을 흉내 낸 사람의 말이다 — 돌리는 쿼리가 아니다.
 */
import { effectiveKeys, GROUP_NAME, type GroupKey } from "./group";
import type { Piece } from "./types";

/** SQL 의 절 — 이 차례로 적는다. 요구를 넣으면 WHERE · ORDER BY 가 더해진다 */
export const SQL_CLAUSES = ["SELECT", "FROM", "보이기"] as const;
export type SqlClause = (typeof SQL_CLAUSES)[number];

/** SQL 의 줄 하나 */
export interface SqlPart {
  clause: SqlClause;
  /** 줄 머리의 낱말 */
  keyword: string;
  text: Piece[];
}

/** 줄 표를 낸 쿼리 — `groups` 는 보는 사람이 고른 묶는 값(From-To 안은 더 가르지 못해 뺀다) */
export function sqlOf(groups: readonly GroupKey[]): SqlPart[] {
  const keys = effectiveKeys(groups);
  return [
    { clause: "SELECT", keyword: "SELECT", text: ["줄 수, split belt 후보, 줄, From, To, 작은 몫, Cumulative, 양"] },
    {
      clause: "FROM", keyword: "FROM",
      text: ["줄 표 — 기본값. 레시피 · 머신 · 벨트를 고른 데서 선다 · 행 하나가 split belt 후보 하나의 줄 하나 · Cumulative 와 양은 부등식"],
    },
    {
      clause: "보이기", keyword: "--",
      text: [keys.length > 0
        ? `묶어 보이기: ${keys.map((k) => GROUP_NAME[k]).join(" → ")} — 화면의 담는 모양일 뿐 행을 지우지도 차례를 매기지도 않는다`
        : "묶어 보이기: 없음 — split belt 후보가 차례대로 늘어선다"],
    },
  ];
}
