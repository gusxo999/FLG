/**
 * split belt 후보 하나를 **줄 기록**(YAML 꼴)으로 적는다 — 줄 표 창의 행과, 뒤에 CLI 가 같은 글을 내도록 한 곳에 둔다.
 *
 *   줄 1: { child: [1], parent: [1, 2, 3], 양: 9 ~ 10 }
 *   줄 2: { child: [3, 2], parent: [3, 4, 5, 6], 양: 14 ~ 15 }
 *
 * child · parent(attribute 이름 — 2026-11-14 From · To 에서 바꿨다 · 사용자)는 짓는 정보(`LineRow`)의 것이고, 양은 The range of Amount Table 에서 온다 — 줄 기록 `{ child, parent, 양 }` 은 두 표를 짝지은 글이다(사용자 2026-11-12).
 * 양 없이 적으면 split belt 후보 목록만의 글 `{ child, parent }` 다.
 * child 는 싣는 쪽(자식) · parent 는 받는 쪽(부모)의 머신이고, 위에서부터 센 번호(1 부터)를 **벨트가 들르는 차례대로** 대괄호 목록으로 다 적는다 — `[2, 1]` 은 벨트가 머신 2 앞을 먼저,
 * 1 앞을 나중에 지난다는 뜻이고 목록의 끝이 그쪽의 마지막 머신이다. 목록에 없는 머신은 들르지 않는다(`[1, 3]` 은 2 를 들르지 않는다). 적는 꼴은 용어 사전 §2 The Child Visit Sequence(2026-11-24 — 옛 `1 to 3` 은 이어진 번호를 처음과 끝으로 줄여 `[1, 2, 3]` 과 `[1, 3]` 이 같은 글이 됐다).
 * 자식 · 부모라는 말은 쓰지 않는다 — child attribute 에 있으면 자식, parent attribute 에 있으면 부모다(사용자 2026-11-12).
 * 두 줄에 나오는 머신이 걸친 머신이고, 줄이 어디서 나뉘는지도 여기서 읽는다(정의 3판 §0.2 — 따로 이름을 두지 않는다).
 * 양은 계획한 양의 범위다(게임에서 인서터가 실제로 나누는 양이 아니다 — 정의 3판 §3.2).
 */
import type { CandidateAmounts, LineRow, Range } from "./types";
import { fmt } from "./query";

export const rangeText = ([lo, hi]: Range) => (Math.abs(hi - lo) < 1e-6 ? fmt(lo) : `${fmt(lo)} ~ ${fmt(hi)}`);

/** child · parent — 벨트가 들르는 차례대로 다 적은 목록(`[2, 1]` · 한 대도 `[2]` · 건너뛰면 `[1, 3]`) */
export function orderText(order: readonly number[]): string {
  if (order.length === 0) return "—";
  return `[${order.join(", ")}]`;
}

/**
 * 줄 기록 — 양은 [rangesOf](./make/amount.ts) 의 닫힌 범위(끝을 넣나 빼나는 The range of Amount Table 이 말한다). `amounts` 가 없으면 split belt 후보 목록만의 글 `{ child, parent }`.
 */
export function lineRecord(lines: readonly LineRow[], amounts: CandidateAmounts | null): string {
  return lines.map((ln) => {
    const amount = amounts?.lines[ln.line - 1];
    return `줄 ${ln.line}: { child: ${orderText(ln.child)}, parent: ${orderText(ln.parent)}${amount ? `, 양: ${rangeText(amount)}` : ""} }`;
  }).join("\n");
}
