/**
 * split belt 후보 하나를 **줄 기록**(YAML 꼴)으로 적는다 — 줄 표 창의 행과, 뒤에 CLI 가 같은 글을 내도록 한 곳에 둔다.
 *
 *   줄 1: { From: 자식 1, To: 부모 1 ~ 3, 작은 몫: 부모 3, 양: 9 ~ 10 }
 *   줄 2: { From: 자식 2 ~ 3, To: 부모 3 ~ 6, 작은 몫: 없음, 양: 14 ~ 15 }
 *
 * 한 꼴이다(사용자 2026-11-04 — 옛 꼴은 머신마다의 양 · 벨트가 지나는 차례 · 흐름 · 걸침 꼬리표를 함께 적어 같은 사실을 여러 번 말했다).
 * From 은 싣는 쪽(자식) · To 는 받는 쪽(부모) — 옛 *싣는 머신* · *받는 머신*(사용자 2026-11-07). 값에 쪽 이름이 들어 있어 `From: 자식 1 ~ 2` 로 읽힌다.
 * 머신은 위에서부터 센 번호의 범위다 — 두 줄에 나오는 머신이 걸친 머신이고, 줄이 어디서 나뉘는지도 여기서 읽는다(정의 3판 §0.2 — 따로 이름을 두지 않는다).
 * 흐름은 적지 않는다 — 작은 몫의 머신이 그 줄의 그쪽 끝이 되는 쪽이고(C3), 작은 몫이 없는 끝은 자유다.
 * 양은 계획한 양의 범위다(게임에서 인서터가 실제로 나누는 양이 아니다 — 정의 3판 §3.2).
 */
import type { CandidateAmounts, LineRow, MachineCell, Range } from "./types";
import { fmt } from "./query";

export const rangeText = ([lo, hi]: Range) => (Math.abs(hi - lo) < 1e-6 ? fmt(lo) : `${fmt(lo)} ~ ${fmt(hi)}`);

/** 한 끝의 머신 — 위에서부터 센 번호의 범위(`자식 1 ~ 3` · 한 대면 `자식 1`). 번호가 이어지지 않으면 범위로 줄이지 않고 다 적는다 */
export function machinesText(end: "child" | "parent", cells: readonly MachineCell[]): string {
  const who = end === "child" ? "자식" : "부모";
  const n = [...new Set(cells.map((m) => m.machine))].sort((a, b) => a - b);
  if (n.length === 1) return `${who} ${n[0]}`;
  if (n[n.length - 1] - n[0] + 1 === n.length) return `${who} ${n[0]} ~ ${n[n.length - 1]}`;
  return n.map((i) => `${who} ${i}`).join(", ");
}

/** 줄이 받는 작은 몫만 — 없으면 `없음`, 둘 이상이면 목록 */
export function smallsOnly(ln: LineRow): string {
  const s = ln.smalls.map((x) => `${x.end === "child" ? "자식" : "부모"} ${x.machine}`);
  return s.length === 0 ? "없음" : s.length === 1 ? s[0] : `[${s.join(", ")}]`;
}

/** 줄이 받는 작은 몫 — 줄 셋 이상과 주고받는 머신은 작은 몫이 정의되지 않아 따로 적는다 */
export function smallsText(ln: LineRow): string {
  const base = smallsOnly(ln);
  const u = undefinedSmalls(ln);
  return u.length > 0 ? `${base} · 정의 없음: ${u.join(", ")}` : base;
}

/** 이 줄과 주고받는 머신 가운데 줄 셋 이상과 주고받아 작은 몫이 정의되지 않는 머신(3판 §0.2 — 작은 몫은 두 줄 가운데 적은 쪽) */
export function undefinedSmalls(ln: LineRow): string[] {
  return [
    ...ln.parent.filter((c) => c.lines.length > 2).map((c) => `부모 ${c.machine}`),
    ...ln.child.filter((c) => c.lines.length > 2).map((c) => `자식 ${c.machine}`),
  ];
}

/**
 * 줄 기록 — 양은 [amountsOf](./query.ts) 의 닫힌 범위(끝을 넣나 빼나는 줄 표의 부등식 칸이 말한다). `amounts` 가 없으면 줄의 양을 `lineAmount` 로 적는다.
 */
export function lineRecord(lines: readonly LineRow[], amounts: CandidateAmounts | null, lineAmount = "—"): string {
  return lines.map((ln) => {
    const amount = amounts?.lines[ln.line - 1];
    return `줄 ${ln.line}: { From: ${machinesText("child", ln.child)}, To: ${machinesText("parent", ln.parent)}, `
      + `작은 몫: ${smallsText(ln)}, 양: ${amount ? rangeText(amount) : lineAmount} }`;
  }).join("\n");
}
