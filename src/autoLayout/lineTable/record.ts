/**
 * split belt 후보 하나를 **줄 기록**(YAML 꼴)으로 적는다 — 줄 표 창의 행과, 뒤에 CLI 가 같은 글을 내도록 한 곳에 둔다.
 *
 *   줄 1: { From: 1, To: 1 to 3, 양: 9 ~ 10 }
 *   줄 2: { From: 3 to 2, To: 3 to 6, 양: 14 ~ 15 }
 *
 * From · To 는 split belt 후보 목록의 칸이고, 양은 추가정보표 1 에서 온다 — 줄 기록 `{ From, To, 양 }` 은 두 표를 짝지은 글이다(사용자 2026-11-12).
 * 양 없이 적으면 split belt 후보 목록만의 글 `{ From, To }` 다.
 * From 은 싣는 쪽(자식) · To 는 받는 쪽(부모)의 머신이고, 위에서부터 센 번호를 **벨트가 지나는 차례대로** 적는다 — `2 to 1` 은 벨트가 머신 2 앞을 먼저,
 * 1 앞을 나중에 지난다는 뜻이고 마지막 머신이 그쪽의 하류 끝이다. 한 줄이 맡는 머신은 늘 번호가 이어져 처음과 끝만 적으면 사이의 머신까지 정해진다.
 * 자식 · 부모라는 말은 쓰지 않는다 — From 칸에 있으면 자식, To 칸에 있으면 부모다(사용자 2026-11-12).
 * 두 줄에 나오는 머신이 걸친 머신이고, 줄이 어디서 나뉘는지도 여기서 읽는다(정의 3판 §0.2 — 따로 이름을 두지 않는다).
 * 작은 몫은 적지 않는다 — 차례(하류 끝의 머신)와 양의 범위에서 셈으로 나온다([smallsOf](./query.ts) · 화면은 셈한 칸으로 보인다).
 * 양은 계획한 양의 범위다(게임에서 인서터가 실제로 나누는 양이 아니다 — 정의 3판 §3.2).
 */
import type { CandidateAmounts, CandidateRow, LineRow, Range, SmallShare } from "./types";
import { fmt, linesTouching } from "./query";

export const rangeText = ([lo, hi]: Range) => (Math.abs(hi - lo) < 1e-6 ? fmt(lo) : `${fmt(lo)} ~ ${fmt(hi)}`);

/** From · To 칸 — 벨트가 지나는 차례대로 처음과 끝(`2 to 1` · 한 대면 `2`) */
export function orderText(order: readonly number[]): string {
  if (order.length === 0) return "—";
  const a = order[0], b = order[order.length - 1];
  return a === b ? String(a) : `${a} to ${b}`;
}

/** 차례를 빼고 맡는 머신만 — 위에서부터 센 번호의 범위(`1 ~ 3` · 한 대면 `2`). From-To 묶음처럼 차례가 다른 split belt 후보를 함께 가리킬 때 */
export function machineSetText(order: readonly number[]): string {
  const n = [...order].sort((x, y) => x - y);
  if (n.length === 0) return "—";
  return n[0] === n[n.length - 1] ? String(n[0]) : `${n[0]} ~ ${n[n.length - 1]}`;
}

/**
 * 줄 표의 셈한 칸 *작은 몫* — 이 줄이 작은 몫을 주고받는 걸친 머신. 양에 따라 이웃한 줄로 넘어가면 `(양에 따라)` 를 붙인다.
 * 없으면 `없음`. 이 칸에는 From · To 의 구별이 없어 자식 · 부모를 적는다.
 */
export function smallsText(shares: readonly SmallShare[], line: number): string {
  const s = shares
    .filter((x) => (x.upper === line && x.onUpper) || (x.upper + 1 === line && x.onLower))
    .sort((a, b) => (a.end === b.end ? a.machine - b.machine : a.end === "parent" ? -1 : 1))
    .map((x) => `${x.end === "child" ? "자식" : "부모"} ${x.machine}${x.onUpper && x.onLower ? "(양에 따라)" : ""}`);
  return s.length === 0 ? "없음" : s.join(", ");
}

/** 줄 `line` 의 머신 가운데 줄 셋 이상과 주고받아 작은 몫이 정의되지 않는 머신(3판 §0.2 — 작은 몫은 두 줄 가운데 적은 쪽) */
export function undefinedSmalls(cand: CandidateRow, line: number): string[] {
  const ln = cand.lines[line - 1];
  const many = (end: "from" | "to") => [...ln[end]].sort((a, b) => a - b).filter((m) => linesTouching(cand, end, m).length > 2);
  return [...many("to").map((m) => `부모 ${m}`), ...many("from").map((m) => `자식 ${m}`)];
}

/**
 * 줄 기록 — 양은 [amountsOf](./query.ts) 의 닫힌 범위(끝을 넣나 빼나는 추가정보표 1 이 말한다). `amounts` 가 없으면 split belt 후보 목록만의 글 `{ From, To }`.
 */
export function lineRecord(lines: readonly LineRow[], amounts: CandidateAmounts | null): string {
  return lines.map((ln) => {
    const amount = amounts?.lines[ln.line - 1];
    return `줄 ${ln.line}: { From: ${orderText(ln.from)}, To: ${orderText(ln.to)}${amount ? `, 양: ${rangeText(amount)}` : ""} }`;
  }).join("\n");
}
