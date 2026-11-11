/**
 * 날 표의 쿼리([sqlOf](./sql.ts))가 부르는 표 전부 — 표마다 SQL 의 어디인가 · 행 하나가 무엇인가 · 칸 · 행(사용자 2026-11-09 — *모든 표를 화면에*).
 *
 * 화면에는 값 표와 결과의 나무만 있고, 그 사이의 표(머신 표 · 줄 목록 · 할당 표)는 SQL 의 글이나 값 표의 한 칸에 접혀 있다. 사람이 줄 표의
 * 수를 그 수가 나온 행까지 따라가려면 쿼리가 부르는 표가 다 보여야 한다(위저드.md — *이 수는 왜 이 수인가*).
 *
 * **표는 저장하는 곳이 아니라 한 걸음이 끝났을 때 결과의 모양이다** — 저장된 것은 위저드의 선택과 게임 데이터뿐이고, 나머지는 다 셈한다.
 * 그래서 칸마다 *담는 값* (그 행을 정하는 값)과 *셈* (같은 행이나 다른 표에서 나오는 값)을 가른다.
 *
 * 행을 보이는 방법은 넷이다.
 *   rows       다 늘어놓는다 — 머신 표처럼 행이 셀 수 있게 적다
 *   rule       끝없이 많다 — 행을 늘어놓지 않고 칸마다의 범위와 묶는 식으로 적는다(자식마다 덜 낸 몫 · 줄 목록)
 *   grouped    끝없이 많다 — split belt 후보마다 묶어 범위로(할당 표). 같은 split belt 후보의 할당 표는 주고받는 양만 달라 그 칸만 범위가 된다.
 *              행은 부르는 쪽이 [allocationRows] 로 낸다 — 후보마다 부등식을 풀어 무겁다
 *   elsewhere  행이 화면의 다른 자리에 이미 있다 — 다시 늘어놓지 않고 어디인가를 적는다(값 표 · split belt 후보 · 결과의 나무)
 *
 * 날 표는 레시피 · 머신 · 벨트가 다 정해져야 서므로([baseOf](./base.ts)) 표도 그때만 부른다 — 아직 없는 표는 없다.
 * 이름 *자식마다 덜 낸 몫* 은 임시다(사용자 2026-11-09).
 */
import { fmt } from "./query";
import { rangeText } from "./record";
import type { CandidateAmounts, CandidateRow, FactId, LineTableResult, LinkSpec, MachineCell, Piece } from "./types";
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
  | { kind: "elsewhere" };

export interface TableCard {
  id: TableId;
  name: string;
  /** 이름이 임시다 */
  tentative?: true;
  /** SQL 의 어디 — 그 줄의 글과 같다 */
  sql: string;
  /** 이 표를 쿼리에 들이는 사실 · 목적 — SQL 의 그 줄과 같은 색. null 이면 쿼리의 뼈대다 */
  fact: FactId | null;
  /** 행 하나가 무엇인가 */
  row: string;
  fields: TableField[];
  rows: TableRows;
  /** 행을 어떻게 보이나 · 행이 어디 있나 */
  note: Piece[];
}

const stored = (name: string, text: string): TableField => ({ name, stored: true, text });
const calc = (name: string, text: string): TableField => ({ name, stored: false, text });

/** 날 표의 쿼리가 부르는 표 — SQL 의 차례로. `ids` 가 없으면 값 표 행의 색을 쓰지 않는다 */
export function tablesOf(spec: LinkSpec, ids: SeedIds | null): TableCard[] {
  const { parentCount, parentRate, childCount, childRate } = spec;
  const s = Math.max(0, childCount * childRate - parentCount * parentRate);
  const r = (ref: string | null, text: string): Piece => (ref && ids ? { ref, text } : text);
  const cell = (...p: Piece[]): Cell => p;
  const cards: TableCard[] = [];

  cards.push({
    id: "values", name: "값 표", sql: "WITH", fact: null,
    row: "값 하나 — 행 하나가 WITH 하나다",
    fields: [
      stored("값", "WITH 의 이름"), calc("수", "식으로 셈하거나 위저드 · 게임 데이터에서 온다"), stored("식 · 규칙", "WITH 의 AS ( ) 안"),
      stored("어디서", "위저드 · 게임 데이터 · 셈"), stored("읽는 행", "식이 부르는 다른 WITH"),
    ],
    rows: { kind: "elsewhere" },
    note: ["행은 위의 ", { strong: "값 표" }, ". 행이 여럿인 값(부모 · 자식 머신 칸 · 자식마다 덜 낸 몫)은 값 표에 식만 두고 행은 아래의 그 표가 든다."],
  });

  cards.push({
    id: "parentMachines", name: "부모 머신", sql: "JOIN — 값 표의 대수 · 한 대가 받는 양으로 만든다", fact: "C1", row: "부모 머신 한 대",
    fields: [stored("머신", "위에서부터 1 ~ 대수"), calc("칸 시작", "(i − 1) × 한 대가 받는 양"), calc("칸 끝", "i × 한 대가 받는 양")],
    rows: {
      kind: "rows", columns: ["머신", "칸 시작", "칸 끝"],
      rows: Array.from({ length: parentCount }, (_, i) => [
        cell(`부모 ${i + 1}`), cell(r(DERIVED.parentCells, fmt(i * parentRate))), cell(r(DERIVED.parentCells, fmt((i + 1) * parentRate))),
      ]),
    },
    note: ["부모 ", r(ids?.parentCount ?? null, String(parentCount)), " 대 × 한 대 ", r(ids?.parentRate ?? null, fmt(parentRate)),
      " — 칸이 품목 누적 양의 축을 위에서부터 빈틈없이 덮는다. 줄의 누적 양 구간과 칸이 겹치는 부모가 그 줄의 To 다."],
  });

  cards.push({
    id: "childMachines", name: "자식 머신", sql: "JOIN — 값 표의 대수 · 한 대가 낼 수 있는 양으로 만든다", fact: "U10", row: "자식 머신 한 대",
    fields: [
      stored("머신", "위에서부터 1 ~ 대수"),
      calc("낼 수 있는 양", "값 표의 자식 한 대가 낼 수 있는 양"),
      calc("칸 시작", "(c − 1) × 낼 수 있는 양 — 덜 낸 몫이 0 일 때"),
      calc("칸 끝", "c × 낼 수 있는 양 — 덜 낸 몫이 0 일 때"),
    ],
    rows: {
      kind: "rows", columns: ["머신", "낼 수 있는 양", "칸 시작", "칸 끝"],
      rows: Array.from({ length: childCount }, (_, i) => [
        cell(`자식 ${i + 1}`), cell(r(ids?.childRate ?? null, fmt(childRate))),
        cell(r(DERIVED.childCells, fmt(i * childRate))), cell(r(DERIVED.childCells, fmt((i + 1) * childRate))),
      ]),
    },
    note: ["칸은 덜 낸 몫이 0 일 때다. 할당 표를 만들 때 자식 c 의 칸을 앞 자식들이 덜 낸 몫만큼 당긴다(자식마다 덜 낸 몫과 덜 내는 길이 같은 행끼리)."],
  });

  // 자식마다 덜 낸 몫(임시 이름) — 남는 몫을 자식들이 나눠 덜 낸다. 이어진 값이라 덜 내는 길이 끝없이 많다
  {
    const slack = r(DERIVED.slack, fmt(s));
    const zero = s <= 1e-9;
    cards.push({
      id: "shortfall", name: "자식마다 덜 낸 몫", tentative: true, sql: "CROSS JOIN — 값 표의 남는 몫으로 만든다 · 줄 목록과 모든 짝",
      fact: "U10", row: "덜 내는 길 하나의 자식 하나",
      fields: [stored("번호", "덜 내는 길 하나"), stored("자식", "자식 1 ~ 대수"), stored("덜 낸 몫", "0 이상 · 번호마다 합이 남는 몫")],
      rows: zero
        ? {
          kind: "rows", columns: ["번호", "자식", "덜 낸 몫"],
          rows: Array.from({ length: childCount }, (_, i) => [cell("1"), cell(`자식 ${i + 1}`), cell(r(DERIVED.shift, "0"))]),
        }
        : {
          kind: "rule", columns: ["번호", "자식", "덜 낸 몫"],
          rows: Array.from({ length: childCount }, (_, i) => [cell("모든 번호"), cell(`자식 ${i + 1}`), cell(r(DERIVED.shift, `0 ~ ${fmt(s)}`))]),
        },
      note: zero
        ? ["남는 몫이 ", slack, " 이라 덜 내는 길이 하나뿐이다 — 모두 0. 그래서 자식 칸이 움직이지 않는다."]
        : ["덜 낸 몫은 이어진 값이라 덜 내는 길이 끝없이 많다 — 행을 늘어놓지 않고 자식마다의 범위와 묶는 식 하나(번호마다 합 = 남는 몫 ", slack,
          ")로 적는다. split belt 후보마다 어느 자식이 덜 내나는 할당 표의 자식 행(주고받는 양의 범위)에 나온다."],
    });
  }

  cards.push({
    id: "lineList", name: "줄 목록", sql: "FROM — 날 표", fact: null, row: "줄 목록 하나의 줄 하나",
    fields: [
      stored("번호", "줄 목록 하나"),
      stored("줄 수", "가장 적은 줄 수부터 끝이 없다"),
      stored("줄", "1 ~ 줄 수 — 위에서부터"),
      stored("줄의 양", "0 보다 큰 이어진 값"),
      calc("Cumulative", "줄 1 부터 이 줄까지의 양의 합"),
    ],
    rows: {
      kind: "rule", columns: ["번호", "줄 수", "줄", "줄의 양", "Cumulative"],
      rows: [[cell("모든 번호"), cell("가장 적은 줄 수, 그다음, …"), cell("1 ~ 줄 수"), cell({ ref: "c-zero", text: "0" }, " < 양"), cell("줄 1 ~ 이 줄의 양의 합")]],
    },
    note: ["줄 수도 양도 끝이 없어 행을 늘어놓지 않는다. 날 표를 정하는 셋을 지나 남은 줄 목록을 split belt 후보마다 묶은 범위가 아래 나무의 ",
      { strong: "Cumulative" }, " · ", { strong: "양" }, " 칸이다."],
  });

  cards.push({
    id: "allocation", name: "할당 표", sql: "JOIN 의 결과 — 줄 목록 × 자식마다 덜 낸 몫에 머신 표 둘을 칸이 겹치는 것끼리 붙인 행", fact: null,
    row: "할당 표 하나의 (줄 · 쪽 · 머신) 하나 — 머신마다 줄마다 주고받는 양",
    fields: [
      stored("줄 목록 번호 · 덜 내는 길 번호 · 반 읽기", "이 셋이 할당 표 하나를 정한다(정의 3판 — 할당 표 하나가 후보 하나)"),
      stored("줄", "줄 목록에서"),
      stored("쪽", "부모 · 자식"),
      stored("머신", "머신 표에서 — 줄의 누적 양 구간과 칸이 겹친 머신"),
      calc("주고받는 양", "겹친 길이"),
      calc("작은 몫인가", "같은 머신이 다른 줄과 주고받는 양보다 적다 — 정확히 반이면 반 읽기가 정한다 · 줄 셋 이상과 주고받으면 정의 없음"),
    ],
    rows: { kind: "grouped", columns: ["줄", "쪽", "머신", "주고받는 양", "작은 몫인가"] },
    note: ["끝없이 많다(줄 목록 × 자식마다 덜 낸 몫) — split belt 후보마다 묶는다. 같은 split belt 후보의 할당 표는 줄 · 쪽 · 머신 · 작은 몫인가가 같고 ",
      "주고받는 양만 달라, 그 양을 범위로 적는다. 묶음의 이름은 아래 나무의 split belt 후보 이름과 같다. 범위는 행마다 따로라, 행끼리 묶인 양",
      "(걸친 머신이 두 줄과 주고받는 합 · 자식 한 대가 낸 합)은 이 꼴로는 안 보인다 — 나무의 잎은 Cumulative 의 부등식과 묶임으로 보인다."],
  });

  cards.push({
    id: "candidates", name: "split belt 후보", sql: "GROUP BY 의 묶음", fact: null,
    row: "split belt 후보 하나 — 할당 표에서 주고받는 양을 뺀 모양(줄 · 쪽 · 머신 · 작은 몫인가)이 같은 할당 표들",
    fields: [
      stored("이름", "줄 수 L - n — n 은 줄 수 안에서 늘어놓은 차례(날 표에서 한 번 매긴다)"),
      calc("줄 수", "줄 목록에서"),
      calc("From-To", "줄마다 맡는 머신"),
      calc("걸친 머신 수", "두 줄 이상에 나오는 머신을 센다"),
    ],
    rows: { kind: "elsewhere" },
    note: ["행은 아래 나무의 잎이다 — 줄 수마다 펼칠 때 그 줄 수를 셈한다."],
  });

  cards.push({
    id: "result", name: "나무 — 결과", sql: "SELECT … GROUP BY 의 결과", fact: null, row: "split belt 후보 하나의 줄 하나",
    fields: [
      stored("줄", "묶는 열쇠"),
      calc("Cumulative", "줄 1 부터 이 줄까지의 양 — 묶음 안의 부등식(끝이 들어가나 · 안 들어가나)"),
      calc("From", "할당 표의 자식 쪽 머신을 모아 적는다"),
      calc("To", "할당 표의 부모 쪽 머신을 모아 적는다"),
      calc("작은 몫", "할당 표에서 작은 몫인가가 그렇다인 머신"),
      calc("양", "이 줄의 Cumulative − 앞 줄의 Cumulative — 묶음 안의 부등식"),
    ],
    rows: { kind: "elsewhere" },
    note: ["행은 아래 ", { strong: "나무" }, " 의 잎. 줄끼리 묶인 양(Cumulative 둘이 함께 움직여 상자만큼 다 못 가는 짝)은 묶임 줄로 적는다."],
  });

  return cards;
}

/**
 * 할당 표를 split belt 후보 하나로 묶은 행 — 줄마다 부모 쪽 · 자식 쪽 머신(번호 차례), 주고받는 양의 범위, 작은 몫인가.
 * `amounts` 는 [amountsOf](./query.ts) — 잎의 양 칸과 같은 부등식이다. 정확히 반을 주고받는 머신은 어느 줄로 읽었나를 적는다(U9).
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
        const exactHalf = !!range && Math.abs(range[0] - half) < 1e-6 && Math.abs(range[1] - half) < 1e-6 && c.lines.length === 2;
        const small = c.lines.length > 2 ? "정의 없음 — 줄 셋 이상과 주고받는다"
          : c.small
            ? (exactHalf ? "그렇다 — 정확히 반, 이 줄로 읽었다" : "그렇다")
            : (exactHalf ? "아니다 — 정확히 반, 다른 줄로 읽었다" : "아니다");
        out.push([[String(ln.line)], [end === "parent" ? "부모" : "자식"], [`${end === "parent" ? "부모" : "자식"} ${c.machine}`],
          [range ? rangeText(range) : "—"], [small]]);
      }
    }
  }
  return out;
}
