/**
 * 줄 표의 쿼리([sqlOf](./sql.ts))가 부르는 표 전부 — 표마다 SQL 의 어디인가 · 행 하나가 무엇인가 · 칸 · 행(사용자 2026-11-09 — *모든 표를 화면에*).
 *
 * 화면에는 값 표와 결과의 표만 있었고, 그 사이의 표(머신 표 · 줄 목록 · 할당 표)는 SQL 의 글이나 값 표의 한 칸에 접혀 있었다. 사람이 줄 표의
 * 수를 그 수가 나온 행까지 따라가려면 쿼리가 부르는 표가 다 보여야 한다(위저드.md — *이 수는 왜 이 수인가*).
 *
 * **표는 저장하는 곳이 아니라 한 걸음이 끝났을 때 결과의 모양이다** — 저장된 것은 위저드의 선택과 게임 데이터뿐이고, 나머지는 다 셈한다.
 * 그래서 칸마다 *담는 값* (그 행을 정하는 값)과 *셈* (같은 행이나 다른 표에서 나오는 값)을 가른다(「중첩해 담기?」 — 셈한 값은 표준 칸이 아니다).
 *
 * 행을 보이는 방법은 넷이다.
 *   rows       다 늘어놓는다 — 머신 표처럼 행이 셀 수 있게 적다
 *   rule       끝없이 많다 — 행을 늘어놓지 않고 칸마다의 범위와 묶는 식으로 적는다(자식마다 덜 낸 몫 · 줄 목록)
 *   grouped    끝없이 많다 — split belt 후보마다 묶어 범위로(할당 표). 같은 split belt 후보의 할당 표는 주고받는 양만 달라 그 칸만 범위가 된다.
 *              행은 부르는 쪽이 [allocationRows] 로 낸다 — 후보마다 부등식을 풀어 무겁다
 *   elsewhere  행이 화면의 다른 자리에 이미 있다 — 다시 늘어놓지 않고 어디인가를 적는다(값 표 · split belt 후보 · 결과의 표)
 * 이 표까지 켠 요구에 아직 없는 표는 `notYet` — 언제 들어오나를 적는다.
 *
 * 이름 *자식마다 덜 낸 몫* 은 임시다(사용자 2026-11-09).
 */
import { fmt } from "./query";
import { rangeText } from "./record";
import type { RequirementId } from "./sql";
import type { LinkValues } from "./steps";
import type { CandidateAmounts, CandidateRow, ClauseId, LineTableResult, MachineCell, Piece } from "./types";
import { DERIVED, type SeedIds } from "./values";

export type TableId = "values" | "parentMachines" | "childMachines" | "shortfall" | "lineList" | "allocation" | "candidates" | "result";

/** 칸 하나 — `stored` 담는 값(그 행을 정한다) · 아니면 셈. `text` — 담는 값이면 뜻, 셈이면 식 */
export interface TableField { name: string; stored: boolean; text: string }

/** 칸 하나의 글 — 수는 값 표 행의 색(`ref`) */
export type Cell = Piece[];

export type TableRows =
  | { kind: "rows"; columns: string[]; rows: Cell[][] }
  | { kind: "rule"; columns: string[]; rows: Cell[][] }
  | { kind: "grouped"; columns: string[] }
  | { kind: "elsewhere" }
  | { kind: "notYet" };

export interface TableCard {
  id: TableId;
  name: string;
  /** 이름이 임시다 */
  tentative?: true;
  /** SQL 의 어디 — 그 줄의 글과 같다 */
  sql: string;
  /** 이 표를 쿼리에 들이는 요구 — SQL 의 그 줄과 같은 색. null 이면 요구가 아니다 */
  req: RequirementId | null;
  /** 행 하나가 무엇인가 */
  row: string;
  fields: TableField[];
  rows: TableRows;
  /** 행을 어떻게 보이나 · 왜 아직 없나 · 행이 어디 있나 */
  note: Piece[];
}

const stored = (name: string, text: string): TableField => ({ name, stored: true, text });
const calc = (name: string, text: string): TableField => ({ name, stored: false, text });

/**
 * 보이는 표 하나(`applied` 까지 켠 표 · 그 결과 `res`)를 낸 쿼리가 부르는 표 — SQL 의 차례로. `ids` 가 없으면(날 표) 값 표 행의 색을 쓰지 않는다.
 * 머신 표는 그 요구가 켜져야 쿼리에 들어온다 — [sqlOf](./sql.ts) 의 JOIN 과 같은 조건이다.
 */
export function tablesOf(values: LinkValues, applied: readonly ClauseId[], res: LineTableResult | null, ids: SeedIds | null): TableCard[] {
  const on = (c: ClauseId) => applied.includes(c);
  const P = on("C1") ? values.parent : null;
  const C = on("U10") ? values.child : null;
  const s = P && C ? Math.max(0, C.count * C.rate - P.count * P.rate) : null;
  const r = (ref: string | null, text: string): Piece => (ref && ids ? { ref, text } : text);
  /** 칸 — 수 하나면 그 수, 아니면 조각들 */
  const cell = (...p: Piece[]): Cell => p;

  /** 머신 표가 아직 없는 까닭 — 값이 안 정해졌나, 정해졌는데 이 표까지 켠 요구에 그 요구가 없나 */
  const machineWait = (decided: boolean, req: string): Piece[] => decided
    ? [`이 표까지 켠 요구에는 아직 없다 — 「${req}」 를 켠 표부터 JOIN 으로 들어온다.`]
    : ["머신 대수와 한 대의 양이 정해지면 생긴다 — 위저드 2. 조립기계에서 머신을 고르고, 1. 레시피의 재료 트리에서 *줄 표* 단추로 부모 모듈을 고른다."];

  const cards: TableCard[] = [];

  cards.push({
    id: "values", name: "값 표", sql: "WITH", req: null,
    row: "값 하나 — 행 하나가 WITH 하나다",
    fields: [
      stored("값", "WITH 의 이름"), calc("수", "식으로 셈하거나 위저드 · 게임 데이터에서 온다"), stored("식 · 규칙", "WITH 의 AS ( ) 안"),
      stored("어디서", "위저드 · 게임 데이터 · 셈"), stored("읽는 행", "식이 부르는 다른 WITH"),
    ],
    rows: { kind: "elsewhere" },
    note: ["행은 위의 ", { strong: "값 표" }, ". 행이 여럿인 값(부모 · 자식 머신 칸 · 자식마다 덜 낸 몫)은 값 표에 식만 두고 행은 아래의 그 표가 든다."],
  });

  // 부모 머신 — 값 표의 수 둘로 만든다
  {
    const fields = [
      stored("머신", "위에서부터 1 ~ 대수"),
      calc("칸 시작", "(i − 1) × 한 대가 받는 양"),
      calc("칸 끝", "i × 한 대가 받는 양"),
    ];
    const card: Omit<TableCard, "rows" | "note"> = {
      id: "parentMachines", name: "부모 머신", sql: "JOIN — 값 표의 대수 · 한 대가 받는 양으로 만든다", req: "C1", row: "부모 머신 한 대", fields,
    };
    if (P) {
      const ref = DERIVED.parentCells;
      cards.push({
        ...card,
        rows: {
          kind: "rows", columns: ["머신", "칸 시작", "칸 끝"],
          rows: Array.from({ length: P.count }, (_, i) => [cell(`부모 ${i + 1}`), cell(r(ref, fmt(i * P.rate))), cell(r(ref, fmt((i + 1) * P.rate)))]),
        },
        note: ["부모 ", r(ids?.parentCount ?? null, String(P.count)), " 대 × 한 대 ", r(ids?.parentRate ?? null, fmt(P.rate)),
          " — 칸이 품목 누적 양의 축을 위에서부터 빈틈없이 덮는다. 줄의 누적 양 구간과 칸이 겹치는 부모가 그 줄의 To 다."],
      });
    } else {
      cards.push({ ...card, rows: { kind: "notYet" }, note: machineWait(values.parent !== null, "부모는 모두 다 받는다") });
    }
  }

  // 자식 머신
  {
    const fields = [
      stored("머신", "위에서부터 1 ~ 대수"),
      calc("낼 수 있는 양", "값 표의 자식 한 대가 낼 수 있는 양"),
      calc("칸 시작", "(c − 1) × 낼 수 있는 양 — 덜 낸 몫이 0 일 때"),
      calc("칸 끝", "c × 낼 수 있는 양 — 덜 낸 몫이 0 일 때"),
    ];
    const card: Omit<TableCard, "rows" | "note"> = {
      id: "childMachines", name: "자식 머신", sql: "JOIN — 값 표의 대수 · 한 대가 낼 수 있는 양으로 만든다", req: "U10", row: "자식 머신 한 대", fields,
    };
    if (C) {
      const ref = DERIVED.childCells;
      cards.push({
        ...card,
        rows: {
          kind: "rows", columns: ["머신", "낼 수 있는 양", "칸 시작", "칸 끝"],
          rows: Array.from({ length: C.count }, (_, i) => [
            cell(`자식 ${i + 1}`), cell(r(ids?.childRate ?? null, fmt(C.rate))), cell(r(ref, fmt(i * C.rate))), cell(r(ref, fmt((i + 1) * C.rate))),
          ]),
        },
        note: ["칸은 덜 낸 몫이 0 일 때다. 할당 표를 만들 때 자식 c 의 칸을 앞 자식들이 덜 낸 몫만큼 당긴다(자식마다 덜 낸 몫과 덜 내는 길이 같은 행끼리)."],
      });
    } else {
      cards.push({ ...card, rows: { kind: "notYet" }, note: machineWait(values.child !== null, "자식 한 대는 낼 수 있는 양까지") });
    }
  }

  // 자식마다 덜 낸 몫(임시 이름) — 남는 몫을 자식들이 나눠 덜 낸다. 이어진 값이라 덜 내는 길이 끝없이 많다
  {
    const fields = [
      stored("번호", "덜 내는 길 하나"),
      stored("자식", "자식 1 ~ 대수"),
      stored("덜 낸 몫", "0 이상 · 번호마다 합이 남는 몫"),
    ];
    const card: Omit<TableCard, "rows" | "note"> = {
      id: "shortfall", name: "자식마다 덜 낸 몫", tentative: true, sql: "CROSS JOIN — 값 표의 남는 몫으로 만든다 · 줄 목록과 모든 짝",
      req: "U10", row: "덜 내는 길 하나의 자식 하나", fields,
    };
    if (C && s !== null) {
      const slack = r(DERIVED.slack, fmt(s));
      const zero = s <= 1e-9;
      cards.push({
        ...card,
        rows: zero
          ? {
            kind: "rows", columns: ["번호", "자식", "덜 낸 몫"],
            rows: Array.from({ length: C.count }, (_, i) => [cell("1"), cell(`자식 ${i + 1}`), cell(r(DERIVED.shift, "0"))]),
          }
          : {
            kind: "rule", columns: ["번호", "자식", "덜 낸 몫"],
            rows: Array.from({ length: C.count }, (_, i) => [cell("모든 번호"), cell(`자식 ${i + 1}`), cell(r(DERIVED.shift, `0 ~ ${fmt(s)}`))]),
          },
        note: zero
          ? ["남는 몫이 ", slack, " 이라 덜 내는 길이 하나뿐이다 — 모두 0. 그래서 자식 칸이 움직이지 않는다."]
          : ["덜 낸 몫은 이어진 값이라 덜 내는 길이 끝없이 많다 — 행을 늘어놓지 않고 자식마다의 범위와 묶는 식 하나(번호마다 합 = 남는 몫 ", slack,
            ")로 적는다. split belt 후보마다 어느 자식이 덜 내나는 할당 표의 자식 행(주고받는 양의 범위)에 나온다."],
      });
    } else if (C) {
      cards.push({ ...card, rows: { kind: "notYet" }, note: ["남는 몫을 셈하려면 부모 받는 합이 있어야 한다 — 「부모는 모두 다 받는다」 를 켠 표부터."] });
    } else {
      cards.push({ ...card, rows: { kind: "notYet" }, note: machineWait(values.child !== null, "자식 한 대는 낼 수 있는 양까지") });
    }
  }

  cards.push({
    id: "lineList", name: "줄 목록", sql: "FROM — 날 표", req: null, row: "줄 목록 하나의 줄 하나",
    fields: [
      stored("번호", "줄 목록 하나"),
      stored("줄 수", "1 부터 끝이 없다"),
      stored("줄", "1 ~ 줄 수 — 위에서부터"),
      stored("줄의 양", "0 보다 큰 이어진 값"),
      calc("시작 누적", "앞 줄들의 양의 합 — 줄 k − 1 까지의 누적 양"),
      calc("끝 누적", "줄 1 ~ k 의 양의 합 — 줄 k 까지의 누적 양"),
    ],
    rows: {
      kind: "rule", columns: ["번호", "줄 수", "줄", "줄의 양", "시작 누적", "끝 누적"],
      rows: [[cell("모든 번호"), cell("1, 2, 3, …"), cell("1 ~ 줄 수"), cell({ ref: "c-zero", text: "0" }, " < 양"), cell("앞 줄들의 양의 합"), cell("줄 1 ~ k 의 양의 합")]],
    },
    note: ["줄 수도 양도 끝이 없어 행을 늘어놓지 않는다. 요구를 지나 남은 줄 목록을 split belt 후보마다 묶은 범위가 아래 표의 ",
      { strong: "줄 k 까지의 누적 양" }, " · ", { strong: "양" }, " 칸이다."],
  });

  // 할당 표 — 두 머신 표가 다 붙어야 생긴다
  {
    const fields = [
      stored("줄 목록 번호 · 덜 내는 길 번호 · 반 읽기", "이 셋이 할당 표 하나를 정한다(정의 3판 — 할당 표 하나가 후보 하나)"),
      stored("줄", "줄 목록에서"),
      stored("쪽", "부모 · 자식"),
      stored("머신", "머신 표에서 — 줄의 누적 양 구간과 칸이 겹친 머신"),
      calc("주고받는 양", "겹친 길이"),
      calc("작은 몫인가", "같은 머신이 다른 줄과 주고받는 양보다 적다 — 정확히 반이면 반 읽기가 정한다"),
    ];
    const card: Omit<TableCard, "rows" | "note"> = {
      id: "allocation", name: "할당 표", sql: "JOIN 의 결과 — 줄 목록 × 자식마다 덜 낸 몫에 머신 표 둘을 칸이 겹치는 것끼리 붙인 행", req: null,
      row: "할당 표 하나의 (줄 · 쪽 · 머신) 하나 — 머신마다 줄마다 주고받는 양", fields,
    };
    if (P && C && res) {
      cards.push({
        ...card,
        rows: { kind: "grouped", columns: ["줄", "쪽", "머신", "주고받는 양", "작은 몫인가"] },
        note: ["끝없이 많다(줄 목록 × 자식마다 덜 낸 몫) — split belt 후보마다 묶는다. 같은 split belt 후보의 할당 표는 줄 · 쪽 · 머신 · 작은 몫인가가 같고 ",
          "주고받는 양만 달라, 그 양을 범위로 적는다. 묶음의 번호는 아래 표의 split belt 후보 번호와 같다. 요구 셋(자식 한 대는 낼 수 있는 양까지 · ",
          "줄마다 작은 몫은 하나까지 · 머신마다 주고받는 줄은 둘까지)이 읽는 값이 이 표에서 모아 센 값이다. 범위는 행마다 따로라, 행끼리 묶인 양",
          "(걸친 머신이 두 줄과 주고받는 합 · 자식 한 대가 낸 합)은 이 꼴로는 안 보인다 — 결과의 표와 같은 문제라 중첩해 담기를 정할 때 함께 고친다."],
      });
    } else if (P && C) {
      cards.push({ ...card, rows: { kind: "notYet" }, note: ["이 표에서는 셈이 멈췄다 — 위의 멈춘 까닭. 할당 표를 늘어놓지 않았다."] });
    } else {
      cards.push({
        ...card, rows: { kind: "notYet" },
        note: ["머신 표 둘이 다 JOIN 으로 들어와야 생긴다 — 「부모는 모두 다 받는다」 · 「자식 한 대는 낼 수 있는 양까지」 를 켠 표부터. 그 앞의 표는 줄 목록을 줄마다 묶은 것이다."],
      });
    }
  }

  cards.push({
    id: "candidates", name: "split belt 후보", sql: "GROUP BY 의 묶음", req: null,
    row: "split belt 후보 하나 — 할당 표에서 주고받는 양을 뺀 모양(줄 · 쪽 · 머신 · 작은 몫인가)이 같은 할당 표들",
    fields: [
      stored("번호", "split belt 후보 하나"),
      calc("줄 수", "줄 목록에서"),
      calc("걸친 머신 수", "두 줄에 나오는 머신을 센다"),
      calc("빠진 까닭", "WHERE 의 판정 — 남으면 없음"),
    ],
    rows: { kind: "elsewhere" },
    note: res && P && C
      ? ["행은 아래 표의 굵은 머리 줄이다 — 남는 것 ", String(res.keptCount), res.keptTruncated ? "+" : "", "."]
      : ["할당 표가 아직 없어 묶음도 없다."],
  });

  cards.push({
    id: "result", name: "표 — 결과", sql: "SELECT … GROUP BY 의 결과", req: null, row: "split belt 후보 하나의 줄 하나",
    fields: [
      stored("줄", "묶는 열쇠"),
      calc("줄 k 까지의 누적 양", "줄 목록의 끝 누적을 묶음 안에서 최소 ~ 최대"),
      calc("From", "할당 표의 자식 쪽 머신을 모아 적는다"),
      calc("To", "할당 표의 부모 쪽 머신을 모아 적는다"),
      calc("작은 몫", "할당 표에서 작은 몫인가가 그렇다인 머신"),
      calc("양", "줄 목록의 줄의 양을 묶음 안에서 최소 ~ 최대"),
    ],
    rows: { kind: "elsewhere" },
    note: ["행은 아래 ", { strong: "표" }, ". 칸이 따로따로 최소 ~ 최대라, 줄끼리 묶인 양(줄 양의 합이 늘 같다)은 이 꼴로는 안 보인다 — 중첩해 담기를 정할 때 함께 고친다."],
  });

  return cards;
}

/**
 * 할당 표를 split belt 후보 하나로 묶은 행 — 줄마다 부모 쪽 · 자식 쪽 머신(번호 차례), 주고받는 양의 범위, 작은 몫인가.
 * `amounts` 는 [amountsOf](./query.ts) — 줄 표의 양 칸과 같은 부등식이다. 정확히 반을 주고받는 머신은 어느 줄로 읽었나를 적는다(U9).
 */
export function allocationRows(res: LineTableResult, cand: CandidateRow, amounts: CandidateAmounts): Cell[][] {
  const out: Cell[][] = [];
  const width = (end: "parent" | "child") => (end === "parent" ? res.spec.parentRate : res.spec.childRate);
  for (const ln of res.lines.filter((l) => l.candidate === cand.id)) {
    for (const end of ["parent", "child"] as const) {
      const cells: MachineCell[] = [...(end === "parent" ? ln.parent : ln.child)].sort((a, b) => a.machine - b.machine);
      for (const c of cells) {
        const range = amounts.machines.get(`${ln.line}:${end}:${c.machine}`);
        const half = width(end) / 2;
        const exactHalf = !!range && Math.abs(range[0] - half) < 1e-6 && Math.abs(range[1] - half) < 1e-6 && c.lines.length > 1;
        const small = c.small
          ? (exactHalf ? "그렇다 — 정확히 반, 이 줄로 읽었다" : "그렇다")
          : (exactHalf ? "아니다 — 정확히 반, 다른 줄로 읽었다" : "아니다");
        out.push([[String(ln.line)], [end === "parent" ? "부모" : "자식"], [`${end === "parent" ? "부모" : "자식"} ${c.machine}`],
          [range ? rangeText(range) : "—"], [small]]);
      }
    }
  }
  return out;
}
