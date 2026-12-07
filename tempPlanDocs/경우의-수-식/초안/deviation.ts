/**
 * The Share Deviation Rule 1 · 2 의 판정 — 초안용(앱 코드가 아니다). 규칙도 판정 절차도 사용자 확인 전이다.
 *   **옛 꼴이다** — 좁은 범위(남는 몫 0 · 두 줄 · 받는 쪽 한 줄)에서 경우마다 판정한다. 2026-12-04 에 일반 규칙으로 다시 세웠고,
 *   계획 tempPlanDocs/The-Share-Deviation-Rule/ 의 Step 4 에서 바꾼다.
 *   Rule 1(옛 이름 출구가 있다) — tempPlanDocs/The-Share-Deviation-Rule/조건.md §14 판단 3 · 용어 사전 The Share Deviation Rule.
 *   Rule 2 — 같은 파일 §16(두 줄이면 줄마다 *위 머신들이 가장 많이 실어도 꼭 실어야 하는 몫의 자리가 남는다*).
 * 경우 하나를 받아, 판정하려고 보는 것과 걸음마다 나온 값을 그대로 적어 낸다 — 초안이 그 걸음을 보인다.
 * 줄 번호 · 머신 번호는 1 부터.
 */
import type { LinkSpec } from "../../../src/autoLayout/lineTable/types";

/** 팔 길이마다 운반량 — 줄 표의 값 표 `armSourcesOf` 와 같은 꼴(고른 투입기 가운데 그 팔 길이에서 가장 빠른 것) */
export interface Arm { reach: number; rate: number }
export interface CaseLine { child: number[]; parent: number[] }

/** The Small Share Rule 1 을 어긴 The child — 지나가는(마지막이 아닌) 줄이 둘 이상 */
export interface Violator { m: number; passLines: number[] }
export function violators(lines: readonly CaseLine[], n: number): Violator[] {
  const out: Violator[] = [];
  for (let m = 1; m <= n; m++) {
    const passLines = lines.flatMap((l, i) => (l.child.includes(m) && l.child[l.child.length - 1] !== m ? [i + 1] : []));
    if (passLines.length >= 2) out.push({ m, passLines });
  }
  return out;
}

const linesOf = (lines: readonly CaseLine[], end: "child" | "parent", m: number) => lines.flatMap((l, i) => (l[end].includes(m) ? [i + 1] : []));

// ── The Share Deviation Rule 1 ─────────────────────────────────────────────

/** 출구를 찾는 줄 하나 — 어긴 The child 가 마지막으로 들르지 않는 줄 */
export interface ExitCheck {
  line: number;
  /** 이 줄을 지나가는 어긴 The child */
  by: number[];
  /** 이 줄이 마지막으로 들르는 The child 와 그 머신이 싣는 다른 줄 */
  last: number; lastOther: number[];
  /** 이 줄이 들르는 The parent 마다 다른 줄 */
  receivers: { p: number; other: number[] }[];
  exit: "last" | "receiver" | null;
}
export interface Rule1Trace { violators: Violator[]; checks: ExitCheck[]; ok: boolean }

export function rule1(lines: readonly CaseLine[], n: number): Rule1Trace {
  const vs = violators(lines, n);
  const byLine = new Map<number, number[]>();
  for (const v of vs) for (const l of v.passLines) byLine.set(l, [...(byLine.get(l) ?? []), v.m]);
  const checks: ExitCheck[] = [...byLine.keys()].sort((a, b) => a - b).map((line) => {
    const L = lines[line - 1], last = L.child[L.child.length - 1];
    const lastOther = linesOf(lines, "child", last).filter((x) => x !== line);
    const receivers = L.parent.map((p) => ({ p, other: linesOf(lines, "parent", p).filter((x) => x !== line) }));
    const exit = lastOther.length ? "last" : receivers.some((r) => r.other.length) ? "receiver" : null;
    return { line, by: byLine.get(line)!, last, lastOther, receivers, exit };
  });
  return { violators: vs, checks, ok: checks.every((c) => c.exit !== null) };
}

// ── The Share Deviation Rule 2 ─────────────────────────────────────────────

/** 줄 하나에 싣는 머신 하나 — 위에서부터 */
export interface Loader {
  m: number;
  /** 이 머신이 싣는 줄 */
  lines: number[];
  /** 이 줄에 가장 많이 실을 수 있는 양 = min(r, 가장 빠른 팔 길이의 운반량) */
  hi: number;
  /** 다른 줄의 팔들이 가장 느리게 나를 때의 합 = (다른 줄 수) × 가장 느린 팔 길이의 운반량 */
  otherSlow: number;
  /** 100% 로 돌려면 이 줄에 꼭 실어야 하는 양 = max(0, r − otherSlow) */
  lo: number;
  /** 위 머신들의 hi 를 더한 것 · 그것에 lo 를 더한 것 · A 이하인가 — lo 가 0 이면 묻지 않는다(null) */
  sumAbove: number; need: number | null; ok: boolean | null;
}
export interface Rule2Line { line: number; parents: number[]; A: number; loaders: Loader[]; ok: boolean }
export type Rule2Scope = "leftover" | "threeLines" | "twoLineReceiver";
export interface Rule2Trace {
  /** 판정하지 못하는 까닭 — 유도가 가정한 것 밖(조건.md §16.2 · §16.7) */
  outside: { why: Rule2Scope; machines: number[] } | null;
  tFast: number; tSlow: number;
  lines: Rule2Line[];
  ok: boolean | null;
}

const EPS = 1e-9;

export function rule2(lines: readonly CaseLine[], spec: LinkSpec, arms: readonly Arm[]): Rule2Trace {
  const tFast = Math.max(...arms.map((a) => a.rate)), tSlow = Math.min(...arms.map((a) => a.rate)), r = spec.childRate;
  const base = { tFast, tSlow, lines: [] as Rule2Line[] };
  const leftover = spec.childCount * spec.childRate - spec.parentCount * spec.parentRate;
  if (Math.abs(leftover) > EPS) return { ...base, outside: { why: "leftover", machines: [] }, ok: null };
  const three = Array.from({ length: spec.childCount }, (_, j) => j + 1).filter((m) => linesOf(lines, "child", m).length >= 3);
  if (three.length) return { ...base, outside: { why: "threeLines", machines: three }, ok: null };
  const twoRecv = Array.from({ length: spec.parentCount }, (_, j) => j + 1).filter((p) => linesOf(lines, "parent", p).length >= 2);
  if (twoRecv.length) return { ...base, outside: { why: "twoLineReceiver", machines: twoRecv }, ok: null };
  const out: Rule2Line[] = lines.map((L, i) => {
    const line = i + 1, A = L.parent.length * spec.parentRate;
    let sum = 0;
    const loaders: Loader[] = L.child.map((m) => {
      const ls = linesOf(lines, "child", m), otherSlow = (ls.length - 1) * tSlow;
      const hi = Math.min(r, tFast), lo = Math.max(0, r - otherSlow);
      const need = lo > EPS ? sum + lo : null;
      const row: Loader = { m, lines: ls, hi, otherSlow, lo, sumAbove: sum, need, ok: need === null ? null : need <= A + EPS };
      sum += hi;
      return row;
    });
    return { line, parents: L.parent, A, loaders, ok: loaders.every((x) => x.ok !== false) };
  });
  return { ...base, outside: null, lines: out, ok: out.every((l) => l.ok) };
}

/** 경우 하나를 두 규칙으로 — 제안한 짜임(조건.md §14 끝)대로 Rule 1 이 먼저 지우고, 남은 것을 Rule 2 가 본다 */
export type Verdict = "rule1" | "outside" | "rule2" | "kept";
export function judge(lines: readonly CaseLine[], spec: LinkSpec, arms: readonly Arm[]) {
  const r1 = rule1(lines, spec.childCount);
  const r2 = r1.ok ? rule2(lines, spec, arms) : null;
  const verdict: Verdict = !r1.ok ? "rule1" : r2!.outside ? "outside" : r2!.ok ? "kept" : "rule2";
  return { r1, r2, verdict };
}
