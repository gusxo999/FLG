/**
 * split belt 후보 하나를 **줄 기록**(YAML 꼴)으로 적는다 — 줄 표 창과, 뒤에 CLI 가 같은 글을 내도록 한 곳에 둔다.
 *
 *   줄 1:
 *     싣는 머신: [자식 1: 3 ~ 4.5 (걸침 · 작은 몫)]
 *     받는 머신: [부모 1: 3 ~ 4.5 (걸침 · 작은 몫)]
 *     양: 3 ~ 4.5
 *     흐름: { 자식 쪽: —, 부모 쪽: — }
 *
 * 머신은 벨트가 지나는 차례대로 — 마지막이 그쪽 끝이다. 흐름이 *자유* 면 위에서부터 적는다.
 * 양은 계획한 양의 범위다(게임에서 인서터가 실제로 나누는 양이 아니다 — 정의 3판 §3.2).
 */
import type { CandidateAmounts, LineRow, MachineRow, Range } from "./types";
import { fmt } from "./query";

export const rangeText = ([lo, hi]: Range) => (Math.abs(hi - lo) < 1e-6 ? fmt(lo) : `${fmt(lo)} ~ ${fmt(hi)}`);

export function lineRecord(
  lines: readonly LineRow[], machines: readonly MachineRow[], amounts: CandidateAmounts | null,
): string {
  const out: string[] = [];
  for (const ln of lines) {
    const on = (end: "child" | "parent") =>
      machines.filter((m) => m.line === ln.line && m.end === end).sort((a, b) => a.order - b.order).map((m) => {
        const a = amounts?.machines.get(`${m.line}:${end}:${m.machine}`);
        const tags = [m.spans ? "걸침" : null, m.small ? "작은 몫" : null].filter(Boolean);
        return `${end === "child" ? "자식" : "부모"} ${m.machine}${a ? `: ${rangeText(a)}` : ""}${tags.length ? ` (${tags.join(" · ")})` : ""}`;
      }).join(", ");
    const amount = amounts?.lines[ln.line - 1];
    out.push(
      `줄 ${ln.line}:`,
      `  싣는 머신: [${on("child")}]`,
      `  받는 머신: [${on("parent")}]`,
      `  양: ${amount ? rangeText(amount) : "—"}`,
      `  흐름: { 자식 쪽: ${ln.childFlow}, 부모 쪽: ${ln.parentFlow} }`,
    );
  }
  return out.join("\n");
}
