/**
 * 줄 표의 묶음 — 보는 사람이 고른 값(줄 수 · From-To · 걸친 머신 수)을 고른 차례대로 묶어 split belt 후보를 담는다
 * (사용자 2026-11-10 *중첩해 담기를 어느 필드로 정할지는 정할 수 없다 — 사용자가 직접 고르게* · 2026-11-11 초안 4).
 *
 * 먼저 고른 값이 바깥 묶음, 나중 값이 그 안의 묶음이다. 맨 안쪽은 늘 split belt 후보 하나(split belt 후보 목록의 행 하나와 짝인 추가정보표 1 의 행 하나)이고,
 * 이름 *줄 수 L - n* 은 묶음과 상관없이 그대로다(n 은 줄 수 안에서 늘어놓은 차례 — 한 번 매긴다). From-To 도 같은 꼴로 이름을 한 번 매긴다 —
 * *From-To 후보 n*(줄 수 안에서 처음 나온 차례 · 사용자 2026-11-11). From-To 는 줄마다 맡는 머신이라 차례만 다른 split belt 후보는 한 From-To 후보에
 * 든다(사용자 2026-11-12 — 같은 머신을 지나면 같은 From-To).
 * 묶음은 화면의 담는 모양일 뿐 답을 바꾸지 않는다 — 하나로 세지 않아 3판 §4.3 의 조건(뒤에 앉은 요구가 그 차이를 안 읽을 때만)에 걸리지 않는다.
 * 옛 이름 *고른 겹의 나무* 는 거뒀다 — 이 표는 그냥 줄 표다(사용자 2026-11-11).
 *
 * 세 값은 나란하지 않다 — From-To(줄마다 맡는 머신)가 같으면 줄 수와 걸친 머신 수도 같다(둘 다 From-To 에서 셈으로 나온다).
 * 그래서 From-To 안에서는 둘이 더 가르지 못한다([effectiveKeys]).
 */
import { straddlesOf } from "./query";
import { machineSetText } from "./record";
import type { CandidateList, CandidateRow, LineRow } from "./types";

export type GroupKey = "L" | "ft" | "st";
export const GROUP_KEYS: readonly GroupKey[] = ["L", "ft", "st"];
export const GROUP_NAME: Record<GroupKey, string> = { L: "줄 수", ft: "From-To", st: "걸친 머신 수" };
/** 아무것도 고르지 않았을 때 — 정해지는 차례(줄 수를 알아야 끊는 곳을, 맡는 머신을 알아야 양을 안다) */
export const DEFAULT_GROUPS: readonly GroupKey[] = ["L", "ft"];

/** split belt 후보의 이름 — 줄 수 안에서 늘어놓은 차례(사용자 2026-11-11) */
export const candidateName = (L: number, id: number) => `줄 수 ${L} - ${id + 1}`;

/** 줄 표에 담는 것 하나 — split belt 후보와 그 줄들 */
export interface CandidateItem {
  name: string;
  L: number;
  cand: CandidateRow;
  lines: LineRow[];
  /** 줄마다 맡는 머신(차례는 빼고) — 묶는 열쇠 */
  ft: string;
  /** From-To 의 번호 — 줄 수 안에서 처음 나온 차례(1 부터) */
  ftNo: number;
  /** From-To 의 사람 글 — 묶음 머리에 마우스를 올리면 */
  ftLabel: string;
  /** 걸친 머신 수 — 셈한 칸([straddlesOf]) */
  straddles: number;
  res: CandidateList;
}

export function itemsOf(res: CandidateList): CandidateItem[] {
  const ftNo = new Map<string, number>();
  return res.candidates.map((cand) => {
    const lines = cand.lines;
    const sorted = (order: readonly number[]) => [...order].sort((a, b) => a - b).join(",");
    const ft = lines.map((ln) => `${ln.line}|${sorted(ln.from)}|${sorted(ln.to)}`).join("/");
    if (!ftNo.has(ft)) ftNo.set(ft, ftNo.size + 1);
    return {
      name: candidateName(res.lineCount, cand.id), L: res.lineCount, cand, lines, ft, ftNo: ftNo.get(ft)!,
      ftLabel: `${lines.map((ln) => `줄 ${ln.line}: From ${machineSetText(ln.from)} · To ${machineSetText(ln.to)}`).join(" / ")}`
        + " — 맡는 머신만(벨트가 지나는 차례는 안의 split belt 후보마다)",
      straddles: straddlesOf(cand), res,
    };
  });
}

/** 실제로 가르는 값 — From-To 안의 줄 수 · 걸친 머신 수는 더 가르지 못해 뺀다 */
export function effectiveKeys(keys: readonly GroupKey[]): GroupKey[] {
  const out: GroupKey[] = [];
  for (const k of keys) {
    if (out.includes(k)) continue;
    if (out.includes("ft") && k !== "ft") continue;
    out.push(k);
  }
  return out;
}

export type GroupNode =
  | { kind: "group"; key: GroupKey; label: string; title?: string; path: string; count: number; children: GroupNode[] }
  | { kind: "candidate"; item: CandidateItem; path: string };

const valueOf = (it: CandidateItem, k: GroupKey): string | number => (k === "L" ? it.L : k === "st" ? it.straddles : `${it.L}#${it.ft}`);
/** 묶음 머리 — From-To 는 번호만. 바깥에 줄 수 묶음이 없으면 번호가 줄 수마다 겹치므로 줄 수를 앞에 */
const labelOf = (it: CandidateItem, k: GroupKey, above: readonly GroupKey[]) =>
  k === "L" ? `줄 수 ${it.L}` : k === "st" ? `걸친 머신 ${it.straddles}` : `${above.includes("L") ? "" : `줄 수 ${it.L} · `}From-To 후보 ${it.ftNo}`;

/** 고른 값으로 묶는다 — 묶음의 차례는 줄 수 · 걸친 머신 수는 작은 것부터, From-To 는 처음 나온 차례(위에서부터) */
export function groupItems(items: readonly CandidateItem[], keys: readonly GroupKey[], path = "r", above: readonly GroupKey[] = []): GroupNode[] {
  const ks = effectiveKeys(keys);
  if (ks.length === 0) return items.map((item) => ({ kind: "candidate", item, path: `${path}/${item.name}` }));
  const [k, ...rest] = ks;
  const groups = new Map<string | number, CandidateItem[]>();
  for (const it of items) {
    const v = valueOf(it, k);
    groups.set(v, [...(groups.get(v) ?? []), it]);
  }
  const ordered = [...groups.entries()];
  if (k !== "ft") ordered.sort((a, b) => (a[0] as number) - (b[0] as number));
  return ordered.map(([, its], j) => {
    const p = `${path}/${k}${j}`;
    return {
      kind: "group", key: k, label: labelOf(its[0], k, above), ...(k === "ft" ? { title: its[0].ftLabel } : {}),
      path: p, count: its.length, children: groupItems(its, rest, p, [...above, k]),
    };
  });
}
