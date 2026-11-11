/**
 * 고른 겹의 나무 — 보는 사람이 고른 값(줄 수 · From-To · 걸친 머신 수)을 고른 차례대로 겹으로 삼아 split belt 후보를 담는다
 * (사용자 2026-11-10 *중첩해 담기를 어느 필드로 정할지는 정할 수 없다 — 사용자가 직접 고르게* · 2026-11-11 초안 4).
 *
 * 먼저 고른 값이 부모 마디, 나중 값이 그 아래 자식 마디다. 맨 아래 잎은 늘 split belt 후보 하나(작은 몫까지 같은 할당 표들 — 부등식)이고,
 * 이름 *줄 수 L - n* 은 묶음과 상관없이 그대로다(n 은 줄 수 안에서 늘어놓은 차례 — 날 표에서 한 번 매긴다).
 * 묶음은 화면의 담는 모양일 뿐 답을 바꾸지 않는다 — 하나로 세지 않아 3판 §4.3 의 조건(뒤에 앉은 요구가 그 차이를 안 읽을 때만)에 걸리지 않는다.
 *
 * 세 값은 나란하지 않다 — From-To(줄마다 맡는 머신)가 같으면 줄 수와 걸친 머신 수도 같다(둘 다 From-To 에서 셈으로 나온다).
 * 그래서 From-To 아래에서는 둘이 더 가르지 못한다([effectiveKeys]).
 */
import { machinesText } from "./record";
import type { CandidateRow, LineRow, LineTableResult } from "./types";

export type GroupKey = "L" | "ft" | "st";
export const GROUP_KEYS: readonly GroupKey[] = ["L", "ft", "st"];
export const GROUP_NAME: Record<GroupKey, string> = { L: "줄 수", ft: "From-To", st: "걸친 머신 수" };
/** 아무것도 고르지 않았을 때 — 정해지는 차례(줄 수를 알아야 끊는 곳을, 맡는 머신을 알아야 양을 안다) */
export const DEFAULT_GROUPS: readonly GroupKey[] = ["L", "ft"];

/** split belt 후보의 이름 — 줄 수 안에서 늘어놓은 차례(사용자 2026-11-11) */
export const candidateName = (L: number, id: number) => `줄 수 ${L} - ${id + 1}`;

/** 나무에 담는 것 하나 — split belt 후보와 그 줄들 */
export interface TreeItem {
  name: string;
  L: number;
  cand: CandidateRow;
  lines: LineRow[];
  /** 줄마다 맡는 머신 — 묶는 열쇠 */
  ft: string;
  /** From-To 의 사람 글 */
  ftLabel: string;
  straddles: number;
  res: LineTableResult;
}

export function itemsOf(res: LineTableResult): TreeItem[] {
  return res.candidates.map((cand) => {
    const lines = res.lines.filter((l) => l.candidate === cand.id);
    const sorted = (cells: LineRow["child"]) => cells.map((c) => c.machine).sort((a, b) => a - b).join(",");
    return {
      name: candidateName(res.lineCount, cand.id), L: res.lineCount, cand, lines,
      ft: lines.map((ln) => `${ln.line}|${sorted(ln.child)}|${sorted(ln.parent)}`).join("/"),
      ftLabel: lines.map((ln) => `줄 ${ln.line}: ${machinesText("child", ln.child)} → ${machinesText("parent", ln.parent)}`).join(" · "),
      straddles: cand.straddles, res,
    };
  });
}

/** 실제로 가르는 겹 — From-To 아래의 줄 수 · 걸친 머신 수는 더 가르지 못해 뺀다 */
export function effectiveKeys(keys: readonly GroupKey[]): GroupKey[] {
  const out: GroupKey[] = [];
  for (const k of keys) {
    if (out.includes(k)) continue;
    if (out.includes("ft") && k !== "ft") continue;
    out.push(k);
  }
  return out;
}

export type TreeNode =
  | { kind: "group"; key: GroupKey; label: string; path: string; count: number; children: TreeNode[] }
  | { kind: "leaf"; item: TreeItem; path: string };

const valueOf = (it: TreeItem, k: GroupKey): string | number => (k === "L" ? it.L : k === "st" ? it.straddles : it.ft);
const labelOf = (it: TreeItem, k: GroupKey) => (k === "L" ? `줄 수 ${it.L}` : k === "st" ? `걸친 머신 ${it.straddles}` : `From-To — ${it.ftLabel}`);

/** 고른 겹으로 나무를 짓는다 — 마디의 차례는 줄 수 · 걸친 머신 수는 작은 것부터, From-To 는 처음 나온 차례(위에서부터) */
export function buildTree(items: readonly TreeItem[], keys: readonly GroupKey[], path = "r"): TreeNode[] {
  const ks = effectiveKeys(keys);
  if (ks.length === 0) return items.map((item) => ({ kind: "leaf", item, path: `${path}/${item.name}` }));
  const [k, ...rest] = ks;
  const groups = new Map<string | number, TreeItem[]>();
  for (const it of items) {
    const v = valueOf(it, k);
    groups.set(v, [...(groups.get(v) ?? []), it]);
  }
  const ordered = [...groups.entries()];
  if (k !== "ft") ordered.sort((a, b) => (a[0] as number) - (b[0] as number));
  return ordered.map(([, its], j) => {
    const p = `${path}/${k}${j}`;
    return { kind: "group", key: k, label: labelOf(its[0], k), path: p, count: its.length, children: buildTree(its, rest, p) };
  });
}
