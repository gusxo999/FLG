/**
 * 줄 표를 만든 표 — 줄 표 기본값이 어떻게 만들어지나를 표마다 보인다: 어디서 쓰나 · 행 하나가 무엇인가 · 칸 · 행(사용자 2026-11-09 — *모든 표를 화면에*).
 *
 * 2026-11-11 에 SQL 이 *FROM 줄 표* 로 바뀌어(줄 표 기본값이 FROM — [sqlOf](./sql.ts)) 이 표들은 쿼리가 부르는 표가 아니라 기본값을 만든 표다.
 * 행이 화면의 다른 자리에 있는 표(값 표 · split belt 후보 · 결과)는 같은 날 걷었다(사용자 — *너무 당연하다*). 남은 표를 지울지는 판단 대기다.
 *
 * **표는 저장하는 곳이 아니라 한 걸음이 끝났을 때 결과의 모양이다** — 저장된 것은 위저드의 선택과 게임 데이터뿐이고, 나머지는 다 셈한다.
 * 그래서 칸마다 *담는 값* (그 행을 정하는 값)과 *셈* (같은 행이나 다른 표에서 나오는 값)을 가른다.
 *
 * 행을 보이는 방법은 셋이다.
 *   rows       다 늘어놓는다 — 머신 표처럼 행이 셀 수 있게 적다
 *   rule       끝없이 많다 — 행을 늘어놓지 않고 칸마다의 범위와 묶는 식으로 적는다(자식마다 덜 낸 몫 · 줄 목록)
 *   grouped    끝없이 많다 — split belt 후보마다 묶어 범위로(할당 표). 같은 split belt 후보의 할당 표는 주고받는 양만 달라 그 칸만 범위가 된다.
 *              행은 부르는 쪽이 [allocationRows] 로 낸다 — 후보마다 부등식을 풀어 무겁다
 *
 * 이름 *자식마다 덜 낸 몫* 은 임시다(사용자 2026-11-09).
 */
import { fmt } from "./query";
import { rangeText } from "./record";
import type { CandidateAmounts, CandidateRow, LineTableResult, LinkSpec, MachineCell, Piece } from "./types";
import { DERIVED, type SeedIds } from "./values";

export type TableId = "parentMachines" | "childMachines" | "shortfall" | "lineList" | "allocation";

/** 칸 하나 — `stored` 담는 값(그 행을 정한다) · 아니면 셈. `text` — 담는 값이면 뜻, 셈이면 식 */
export interface TableField { name: string; stored: boolean; text: string }

/** 칸 하나의 글 — 수는 값 표 행의 색(`ref`) */
export type Cell = Piece[];

export type TableRows =
  | { kind: "rows"; columns: string[]; rows: Cell[][] }
  | { kind: "rule"; columns: string[]; rows: Cell[][] }
  | { kind: "grouped"; columns: string[] };

export interface TableCard {
  id: TableId;
  name: string;
  /** 이름이 임시다 */
  tentative?: true;
  /** 줄 표를 만들 때 어디서 쓰나 */
  sql: string;
  /** 행 하나가 무엇인가 */
  row: string;
  fields: TableField[];
  rows: TableRows;
  /** 행을 어떻게 보이나 */
  note: Piece[];
}

const stored = (name: string, text: string): TableField => ({ name, stored: true, text });
const calc = (name: string, text: string): TableField => ({ name, stored: false, text });

/** 줄 표 기본값을 만든 표 — 만드는 차례로. `ids` 가 없으면 값 표 행의 색을 쓰지 않는다 */
export function tablesOf(spec: LinkSpec, ids: SeedIds | null): TableCard[] {
  const { parentCount, parentRate, childCount, childRate } = spec;
  const s = Math.max(0, childCount * childRate - parentCount * parentRate);
  const r = (ref: string | null, text: string): Piece => (ref && ids ? { ref, text } : text);
  const cell = (...p: Piece[]): Cell => p;
  const cards: TableCard[] = [];

  cards.push({
    id: "parentMachines", name: "부모 머신", sql: "줄 목록에 붙인다 — 값 표의 대수 · 한 대가 받는 양으로 만든다", row: "부모 머신 한 대",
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
    id: "childMachines", name: "자식 머신", sql: "줄 목록에 붙인다 — 값 표의 대수 · 한 대가 낼 수 있는 양으로 만든다", row: "자식 머신 한 대",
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
      id: "shortfall", name: "자식마다 덜 낸 몫", tentative: true, sql: "줄 목록과 모든 짝을 짓는다 — 값 표의 남는 몫으로 만든다",
      row: "덜 내는 길 하나의 자식 하나",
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
    id: "lineList", name: "줄 목록", sql: "처음 늘어놓는 표 — 머신 표를 붙이기 전", row: "줄 목록 하나의 줄 하나",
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
    note: ["줄 수도 양도 끝이 없어 행을 늘어놓지 않는다. 머신 칸 · 받는 합 · 줄 상한을 지키는 줄 목록을 split belt 후보마다 묶은 부등식이 줄 표의 ",
      { strong: "Cumulative" }, " · ", { strong: "양" }, " 칸이다."],
  });

  cards.push({
    id: "allocation", name: "할당 표", sql: "붙인 결과 — 줄 목록 × 자식마다 덜 낸 몫에 머신 표 둘을 칸이 겹치는 것끼리 붙인 행 · 줄 표는 이것을 split belt 후보마다 묶은 것",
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
      "주고받는 양만 달라, 그 양을 범위로 적는다. 묶음의 이름은 줄 표의 split belt 후보 이름과 같다. 범위는 행마다 따로라, 행끼리 묶인 양",
      "(걸친 머신이 두 줄과 주고받는 합 · 자식 한 대가 낸 합)은 이 꼴로는 안 보인다 — 줄 표는 Cumulative 의 부등식과 묶임으로 보인다."],
  });

  return cards;
}

/**
 * 할당 표를 split belt 후보 하나로 묶은 행 — 줄마다 부모 쪽 · 자식 쪽 머신(번호 차례), 주고받는 양의 범위, 작은 몫인가.
 * `amounts` 는 [amountsOf](./query.ts) — 줄 표의 양 칸과 같은 부등식의 닫힌 범위다. 정확히 반을 주고받는 머신은 어느 줄로 읽었나를 적는다(U9).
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
