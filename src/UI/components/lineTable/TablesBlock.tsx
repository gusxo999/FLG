/**
 * 표들 — 줄 표의 쿼리(SQL)가 부르는 표 전부를 SQL 의 차례로(사용자 2026-11-09 — *모든 표를 화면에*). 표마다 SQL 의 어디 · 행 하나가 무엇인가 ·
 * 칸(담는 값 · 셈) · 행. 끝없이 많은 표는 행 대신 칸마다의 범위와 묶는 식으로, 할당 표는 split belt 후보마다 묶어 범위로 보인다.
 * 표의 내용은 [tablesOf] · [allocationRows] 가 낸다 — 여기는 그릴 뿐이다. 수는 값 표와 한 장부(같은 수는 같은 색).
 */
import { useMemo, useState } from "react";
import { amountsOf } from "../../../autoLayout/link/lineTable/query";
import { allocationRows, type Cell, type TableCard } from "../../../autoLayout/link/lineTable/tables";
import type { CandidateRow, LineTableResult } from "../../../autoLayout/link/lineTable/types";
import { Pieces } from "./pieces";
import { reqBg, reqEdge, reqFg, reqLabel } from "./text";

const th = "border border-gray-700 bg-gray-800 text-gray-300 font-normal px-1 py-0.5 whitespace-nowrap text-left";
const td = "border border-gray-800 px-1 py-0.5 align-top";
/** 처음 보이는 행 · 묶음 수 — 넘으면 *모두 보기* */
const SHOW_ROWS = 12;
const SHOW_GROUPS = 8;

export default function TablesBlock({ cards, res }: { cards: TableCard[]; res: LineTableResult | null }) {
  return (
    <section className="space-y-1">
      <div className="text-[11px] text-gray-300">
        <span className="font-semibold text-gray-100">표들</span>
        <span className="text-gray-400">
          {" "}— 위 SQL 이 부르는 표 전부를 SQL 의 차례로. 표는 저장하는 곳이 아니라 한 걸음이 끝났을 때 결과의 모양이다 — 저장된 것은 위저드의 선택과
          게임 데이터뿐이다. 칸마다 <b className="text-gray-200">담는 값</b>(그 행을 정한다)과 <b className="text-gray-200">셈</b>(다른 칸 · 다른 표에서 나온다)을 가른다.
          표 이름을 누르면 접고 편다.
        </span>
      </div>
      <div className="space-y-1.5">
        {cards.map((c) => <Card key={c.id} card={c} res={res} />)}
      </div>
    </section>
  );
}

function countText(card: TableCard, res: LineTableResult | null): string {
  switch (card.rows.kind) {
    case "rows": return `행 ${card.rows.rows.length}`;
    case "rule": return "끝없이 많다 — 칸마다의 범위와 묶는 식으로";
    case "grouped": return `끝없이 많다 — split belt 후보 ${res ? res.keptCount : "?"} 묶음`;
    case "elsewhere": return "행은 화면의 다른 자리에";
    case "notYet": return "이 표까지 켠 요구에는 아직 없다";
  }
}

function Card({ card, res }: { card: TableCard; res: LineTableResult | null }) {
  const [open, setOpen] = useState(true);
  const dim = card.rows.kind === "notYet";
  return (
    <div className={`rounded border ${dim ? "border-gray-800" : "border-gray-700"} bg-gray-900/40`}>
      <button onClick={() => setOpen((o) => !o)} className="w-full text-left px-1.5 py-1 flex items-baseline gap-1.5 flex-wrap">
        <span className="text-gray-500 w-2.5">{open ? "▾" : "▸"}</span>
        <span className={`font-semibold ${dim ? "text-gray-500" : "text-gray-100"}`}>{card.name}</span>
        {card.tentative && <span className="text-[9.5px] px-1 rounded border border-gray-600 text-gray-400">이름은 임시</span>}
        <span
          className="text-[10.5px] rounded-[3px] px-1 text-gray-200"
          style={card.req ? { background: reqBg(card.req), boxShadow: `inset 2px 0 0 ${reqEdge(card.req)}` } : undefined}
        >
          {card.sql}
        </span>
        {card.req && <span className="text-[10px]" style={{ color: reqFg(card.req) }}>-- {reqLabel(card.req)}</span>}
        <span className="text-[10.5px] text-gray-500">· {countText(card, res)}</span>
      </button>
      {open && (
        <div className="px-1.5 pb-1.5 space-y-1">
          <div className="text-[10.5px] text-gray-300">행 하나 — {card.row}</div>
          <FieldTable card={card} />
          {(card.rows.kind === "rows" || card.rows.kind === "rule") && (
            <RowsTable columns={card.rows.columns} rows={card.rows.rows} rule={card.rows.kind === "rule"} />
          )}
          {card.rows.kind === "grouped" && res && <AllocationGroups res={res} columns={card.rows.columns} />}
          <div className="text-[10.5px] text-gray-400 leading-snug"><Pieces p={card.note} /></div>
        </div>
      )}
    </div>
  );
}

function FieldTable({ card }: { card: TableCard }) {
  return (
    <table className="text-[10px] border-collapse">
      <thead>
        <tr>{["칸", "담는 값인가", "뜻 · 식"].map((h) => <th key={h} className={th}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {card.fields.map((f) => (
          <tr key={f.name}>
            <td className={`${td} text-gray-200 whitespace-nowrap`}>{f.name}</td>
            <td className={`${td} whitespace-nowrap ${f.stored ? "text-amber-200" : "text-green-300"}`}>{f.stored ? "담는다" : "셈"}</td>
            <td className={`${td} text-gray-400`}>{f.text}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RowsTable({ columns, rows, rule }: { columns: string[]; rows: Cell[][]; rule: boolean }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, SHOW_ROWS);
  return (
    <div className="overflow-x-auto">
      {rule && <div className="text-[10px] text-gray-500">행을 늘어놓지 않는다 — 아래는 칸마다 들 수 있는 값이다.</div>}
      <table className="text-[10.5px] border-collapse">
        <thead><tr>{columns.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>
          {shown.map((row, i) => (
            <tr key={i} className={rule ? "text-gray-300 italic" : "text-gray-200"}>
              {row.map((c, j) => <td key={j} className={`${td} whitespace-nowrap`}><Pieces p={c} /></td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > SHOW_ROWS && !all && (
        <button onClick={() => setAll(true)} className="text-[10px] text-gray-500 hover:text-gray-200">앞의 {SHOW_ROWS} 행만 보인다 — 모두 보기({rows.length})</button>
      )}
    </div>
  );
}

/** 할당 표 — split belt 후보마다 묶은 행. 번호는 아래 표와 같다(남는 것 · 빠진 것을 따로 1 부터) */
function AllocationGroups({ res, columns }: { res: LineTableResult; columns: string[] }) {
  const kept = useMemo(() => res.candidates.filter((c) => c.removed.length === 0), [res]);
  const near = useMemo(() => res.candidates.filter((c) => c.removed.length > 0), [res]);
  const [all, setAll] = useState(false);
  const [showNear, setShowNear] = useState(false);
  const groups: { cand: CandidateRow; no: number; removed: boolean }[] = [
    ...kept.map((cand, i) => ({ cand, no: i + 1, removed: false })),
    ...(showNear ? near.map((cand, i) => ({ cand, no: i + 1, removed: true })) : []),
  ];
  const shown = all ? groups : groups.slice(0, SHOW_GROUPS);
  return (
    <div className="space-y-0.5">
      <div className="overflow-x-auto">
        <table className="text-[10.5px] border-collapse">
          <thead><tr>{columns.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          {shown.map((g) => <AllocationGroup key={`${g.removed ? "n" : "k"}${g.cand.id}`} res={res} {...g} cols={columns.length} />)}
        </table>
      </div>
      <div className="flex gap-3">
        {groups.length > SHOW_GROUPS && !all && (
          <button onClick={() => setAll(true)} className="text-[10px] text-gray-500 hover:text-gray-200">앞의 {SHOW_GROUPS} 묶음만 보인다 — 모두 보기({groups.length})</button>
        )}
        {near.length > 0 && (
          <button onClick={() => setShowNear((v) => !v)} className="text-[10px] text-gray-500 hover:text-gray-200">
            {showNear ? "▾" : "▸"} 요구 하나에만 걸려 빠진 split belt 후보의 할당 표도({near.length})
          </button>
        )}
      </div>
    </div>
  );
}

function AllocationGroup({ res, cand, no, removed, cols }: { res: LineTableResult; cand: CandidateRow; no: number; removed: boolean; cols: number }) {
  const rows = useMemo(() => allocationRows(res, cand, amountsOf(res.spec, res.lineCount, cand.cuts, res.clauses)), [res, cand]);
  return (
    <tbody className="border-t-2 border-gray-600">
      <tr className={removed ? "bg-red-950/30 text-red-200" : "bg-gray-800/60 text-gray-100"}>
        <td className={td} colSpan={cols}>
          <b>{removed ? "빠진 " : ""}split belt 후보 {no}</b>
          <span className="text-gray-400"> · 걸친 머신 {cand.straddles}</span>
          {cand.removed.length > 0 && <span> · 빠진 까닭: {cand.removed.map((r) => r.text).join(" / ")}</span>}
        </td>
      </tr>
      {rows.map((row, i) => (
        <tr key={i} className="text-gray-200">
          {row.map((c, j) => (
            <td key={j} className={`${td} whitespace-nowrap ${j === 4 && piecesStart(c, "그렇다") ? "text-amber-200" : ""}`}><Pieces p={c} /></td>
          ))}
        </tr>
      ))}
    </tbody>
  );
}

const piecesStart = (c: Cell, head: string) => typeof c[0] === "string" && c[0].startsWith(head);
