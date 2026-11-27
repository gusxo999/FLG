/** 시험셈 — src/autoLayout/lineTable/make/machine.ts(2026-11-27)의 사본. 바꾼 곳은 둘 — 몫을 지우는 eliminateAll(B3) · 마지막 Unit 앞의 해가 있나(C1). 머리 주석은 원본 그대로 */
/**
 * 보는 Unit 넓히기(The Viewed Unit Widening) — 머신 하나를 Unit 으로 본다(용어 사전 §3 · docs/auto-layout/lineTable/The-State.md).
 *
 * 경우(모든 The Belt Line 의 두 Visit Sequence)를 머신 Unit 들로 나눈다 — The child 1 … M, 그다음 The parent 1 … N(The child 먼저가 두 끝을
 * 번갈아 보는 것보다 늘 작았다). Unit 하나의 값은 The Belt Line 마다 그 머신에서의 표시다:
 *   0 들르지 않는다 · 1 이 머신 하나만 들른다 · 2 번호 차례로 처음 만나고 아래를 더 들른다(번호가 커지는 쪽) ·
 *   3 처음 만나고 아래를 더 들른다(번호가 작아지는 쪽 — 벨트로는 이 머신이 마지막) · 4 가운데 · 5 번호 차례로 마지막에 만난다.
 * Visit Sequence 는 들르는 머신의 모음과 들르는 쪽으로 정해져(The-State §1.3) 경우 하나는 Unit 값 한 줄과 하나씩 맞는다.
 *
 * 머신 하나를 들르는 The Belt Line 은 모두 그 머신 Unit 에서 정해진다 — 그래서 머신을 두고 읽는 The Rule 은 그 머신을 볼 때 판정이 끝난다:
 *   The Small Share Rule 1 · 2(그 머신을 마지막으로 들르지 않는 The Belt Line 이 많아야 하나) · 두 끝에서 같은 차례 · 한 머신을 나눠 갖는 … ·
 *   The parent 는 모두 다 받는다 · The child 한 대는 낼 수 있는 The Amount 까지 · The Small Share Rule 3(그 머신에서의 몫).
 * 그 머신이 뒤에 남기는 것은 The Belt Line 마다 얼마를 실었나(집었나)뿐이라, The State 는 The Belt Line 마다 두 끝의 상태와 양의 영역([region.ts](./region.ts))을 든다.
 * *The Belt Line 하나는 The Belt Line Cap 까지* 와 *The Belt Line 은 실은 만큼 내준다*(게임 사실)는 영역에 든다.
 * 남은 합 — 실린 양의 합은 끝에 The parent 가 받는 합과 같다(받은 값에서 나오고 끝까지 지키는 경우를 지우지 않는다).
 */
import type { LinkSpec } from "../../../src/autoLayout/lineTable/types";
import { OPT, constOk, eliminateAll, feasibleOpen, keyOfIneqs, lpOver, reduce, type Ineq } from "./region";

/** 켠 The Rule — Unit 을 볼 때 판정한다 */
export interface MachineRules {
  contiguous: boolean;
  lastChild: boolean;
  lastParent: boolean;
  sameOrder: boolean;
  adjacent: boolean;
  parentAll: boolean;
  childCap: boolean;
  lineCap: boolean;
  shares: boolean;
}

/** 머신 Unit 하나 — 끝 · 위에서부터 센 번호 · 그 끝의 마지막 머신인가 · 뒤에 남은 The child · The parent 수 */
export interface Unit { end: "c" | "p"; m: number; lastOfEnd: boolean; childLeft: number; parentLeft: number }

/** The State — 끝마다 상태(0 아직 들르지 않았다 · 1 들르는 중(커지는 쪽) · 2 들르는 중(작아지는 쪽) · 3 끝났다), 바로 앞 머신을 들른 The Belt Line(한 머신을 나눠 갖는 … 만), 양의 영역 */
export interface MState { st: number[]; prev: number; ineqs: Ineq[] | null }
interface Edge { codes: number[]; next: string }
/** Unit 하나를 본 뒤의 The State 들 — 열쇠마다 든 수 · The State · 다음 Unit 으로 가는 값들 */
export type MachineLevel = Map<string, { count: number; s: MState; edges: Edge[] }>;

export interface Widened {
  units: Unit[];
  /** `levels[t]` 는 Unit t 개를 본 뒤 */
  levels: MachineLevel[];
  /** 켠 The Rule 을 다 지키는 경우의 수 */
  total: number;
  /** The State 가 가장 많은 Unit 의 The State 수(처음과 끝은 뺀다) */
  peak: number;
}

/** 그 머신을 마지막으로 들르지 않나 — 커지는 쪽은 아래를 더 들를 때, 작아지는 쪽은 번호 차례로 처음 만난 머신이 아닐 때 */
const nonLast = (k: number, down: boolean) => k === 2 || k === 4 || (k === 5 && down);

function statusAfter(st: readonly number[], e: number, codes: readonly number[]): number[] {
  const s = [...st];
  codes.forEach((k, b) => {
    const i = 2 * b + e;
    if (k === 1 || k === 5) s[i] = 3; else if (k === 2) s[i] = 1; else if (k === 3) s[i] = 2; // 0 · 4 는 그대로
  });
  return s;
}

/**
 * The Belt Line 하나가 이 머신에서 가질 수 있는 표시. 답을 꺼낼 때 앞의 것부터 본다 — Visit Sequence 번호의 차례(들르는 머신이 적은 것 ·
 * 번호가 작은 머신 · 커지는 쪽 먼저)를 머신마다 따른다: 아직 들르지 않았으면 *이것 하나만 → 들르지 않는다 → 커지는 쪽으로 시작 → 작아지는 쪽으로 시작*,
 * 들르는 중이면 *여기서 끝 → 건너뛴다 → 가운데*.
 */
function choices(stat: number, unit: Unit, contiguous: boolean): number[] {
  if (stat === 3) return [0];
  if (stat === 0) return unit.lastOfEnd ? [1, 0] : [1, 0, 2, 3];
  if (unit.lastOfEnd) return [5];
  return contiguous ? [5, 4] : [5, 0, 4];
}

/** 품목 줄 하나 · The Belt Line 수 L · 켠 The Rule 의 셈 — Unit 차례 · 처음 The State · Unit 하나를 보는 셈 · 열쇠 · Unit 에 올 수 있는 값 */
export interface MachineCtx {
  units: Unit[];
  root: MState;
  /** Unit t 를 값 codes(The Belt Line 마다의 표시)로 본 The State — 켠 The Rule 을 어기면 null */
  view(S: MState, t: number, codes: number[]): MState | null;
  keyOf(S: MState): string;
  /** The State S 에서 Unit t 에 올 수 있는 값 — 답을 꺼낼 때 보는 차례로 */
  valuesAt(S: MState, t: number): number[][];
}

export function machineCtx(spec: LinkSpec, L: number, rules: MachineRules): MachineCtx {
  const { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap } = spec;
  const units: Unit[] = [
    ...Array.from({ length: M }, (_, i): Unit => ({ end: "c", m: i + 1, lastOfEnd: i === M - 1, childLeft: M - i - 1, parentLeft: N })),
    ...Array.from({ length: N }, (_, i): Unit => ({ end: "p", m: i + 1, lastOfEnd: i === N - 1, childLeft: 0, parentLeft: N - i - 1 })),
  ];
  const amount = rules.parentAll || rules.childCap || rules.lineCap || rules.shares;
  const adjacent = rules.adjacent && !rules.sameOrder; // 두 끝에서 같은 차례 를 켜면 더 지우는 것이 없다(The-State §6.2 곁 사실)
  const NV = 2 * L, zeros = () => new Array<number>(NV).fill(0), sv = (b: number) => L + b;

  /** Unit t 를 codes 로 본다 — 새 The State, 어기면 null */
  const view = (S: MState, t: number, codes: number[]): MState | null => {
    const u = units[t], e = u.end === "c" ? 0 : 1;
    const vis = codes.map((k, b) => (k ? b : -1)).filter((b) => b >= 0);
    const down = (b: number) => codes[b] === 3 || S.st[2 * b + e] === 2;
    const nl = vis.filter((b) => nonLast(codes[b], down(b)));
    // The Small Share Rule 1 · 2
    if (nl.length > 1 && (u.end === "c" ? rules.lastChild : rules.lastParent)) return null;
    // 두 끝에서 같은 차례 — The Belt Line b 가 이 머신에서 처음 들르면 b − 1 은 이미 끝났거나 이 머신에서 끝난다
    if (rules.sameOrder) for (let b = 1; b < L; b++) {
      if (!(S.st[2 * b + e] === 0 && codes[b] !== 0)) continue;
      const ps = S.st[2 * (b - 1) + e], pk = codes[b - 1];
      if (!(ps === 3 || pk === 1 || pk === 5)) return null;
    }
    // 한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다 — 이 머신을 들르는 The Belt Line 번호가 이어지고, 바로 앞 머신과 이 머신을 둘 다 들르는 것은 많아야 하나
    if (adjacent && vis.length) {
      if (vis[vis.length - 1] - vis[0] + 1 !== vis.length) return null;
      if (vis.filter((b) => S.prev & (1 << b)).length > 1) return null;
    }
    const st = statusAfter(S.st, e, codes);
    if (u.lastOfEnd && st.some((x, i) => i % 2 === e && x !== 3)) return null; // 끝마다 모든 The Belt Line 이 들렀고 끝났다
    const prev = adjacent && !u.lastOfEnd ? vis.reduce((m, b) => m | (1 << b), 0) : 0;
    if (!amount) return { st, prev, ineqs: null };
    if (u.end === "p" && !vis.length && rules.parentAll) return null; // 아무도 들르지 않은 The parent 는 다 받지 못한다
    if (rules.shares && nl.length > 1) return null;

    let ineqs: Ineq[] = [];
    // 옛 부등식을 새 축으로 — The child 쪽 x = x' − s, The parent 쪽 r = r' + s
    for (const q of S.ineqs!) {
      const a = zeros();
      for (let b = 0; b < L; b++) a[b] = q.a[b];
      for (const b of vis) a[sv(b)] = u.end === "c" ? -q.a[b] : q.a[b];
      ineqs.push({ a, b: q.b, strict: q.strict });
    }
    // 옛 축 값은 0 이상이었다
    for (const b of vis) { const a = zeros(); a[b] = -1; a[sv(b)] = u.end === "c" ? 1 : -1; ineqs.push({ a, b: 0, strict: false }); }
    // 이 머신의 몫 — 0 보다 많이
    for (const b of vis) { const a = zeros(); a[sv(b)] = -1; ineqs.push({ a, b: 0, strict: true }); }
    if (vis.length) {
      const a = zeros(); vis.forEach((b) => (a[sv(b)] = 1));
      if (u.end === "c") { if (rules.childCap) ineqs.push({ a, b: p, strict: false }); }
      else if (rules.parentAll) { ineqs.push({ a, b: d, strict: false }); ineqs.push({ a: a.map((x) => -x), b: -d, strict: false }); }
    }
    // The Small Share Rule 3 — 마지막으로 들르지 않는 The Belt Line 하나와 주고받는 몫은 다른 것 하나하나보다 작지 않다
    if (rules.shares && vis.length >= 2 && nl.length === 1) for (const w of vis) {
      if (w === nl[0]) continue;
      const a = zeros(); a[sv(w)] = 1; a[sv(nl[0])] = -1; ineqs.push({ a, b: 0, strict: false });
    }
    if (u.end === "c") {
      if (rules.lineCap) for (let b = 0; b < L; b++) { const a = zeros(); a[b] = 1; ineqs.push({ a, b: cap, strict: false }); }
      if (rules.parentAll) {
        const all = zeros(); for (let b = 0; b < L; b++) all[b] = 1;
        ineqs.push({ a: all, b: N * d, strict: false });
        // 남은 The child 가 다 내도 모자라지 않을 만큼 — The child 를 다 본 뒤에는 The parent 가 받는 합과 같다
        if (rules.childCap || u.childLeft === 0) ineqs.push({ a: all.map((x) => -x), b: -(N * d - p * u.childLeft), strict: false });
      }
    } else {
      for (const b of vis) {
        const a = zeros(); a[b] = -1;
        if (st[2 * b + 1] === 3) { ineqs.push({ a, b: 0, strict: false }); const a2 = zeros(); a2[b] = 1; ineqs.push({ a: a2, b: 0, strict: false }); } // 끝났다 — 남은 양 0
        else ineqs.push({ a, b: 0, strict: true }); // 들르는 중 — 남은 양 0 보다 많이
      }
    }
    // C-1 — 마지막 Unit 앞: 마지막 Unit 의 판정은 들르는 상태만 읽는다(The Small Share Rule 3 을 끈 때) — 해가 있나만 보고 영역은 남기지 않는다
    if (OPT.lastFeas && !rules.shares && t === units.length - 2) return lpOver(ineqs, zeros(), NV, 1e-6) > -Infinity ? { st, prev, ineqs: [] } : null;
    ineqs = eliminateAll(ineqs, vis.map(sv));
    if (!constOk(ineqs)) return null;
    // 쓰지 않는 축은 0 — The child 쪽에서 아직 들르지 않은 The Belt Line · The parent 쪽에서 끝난 The Belt Line. 다른 부등식의 그 축 계수도 0 으로 맞춘다
    for (let b = 0; b < L; b++) {
      if (!(u.end === "c" ? st[2 * b] === 0 : st[2 * b + 1] === 3)) continue;
      ineqs = ineqs.map((q) => { if (Math.abs(q.a[b]) < 1e-12) return q; const a = [...q.a]; a[b] = 0; return { ...q, a }; });
      if (!constOk(ineqs)) return null;
      const a = zeros(); a[b] = 1; ineqs.push({ a, b: 0, strict: false });
    }
    let live = ineqs.filter((q) => q.a.some((x) => Math.abs(x) > 1e-12));
    if (!feasibleOpen(live, L)) return null;
    // 남은 합이 정해진 평면 위(The child 를 다 본 뒤 · The parent 쪽)에서는 마지막 쓰는 축의 계수를 0 으로 맞춘다 — 같은 영역이 같은 부등식으로 적힌다
    if (rules.parentAll && (u.end === "p" || u.childLeft === 0)) {
      const T = u.end === "p" ? d * u.parentLeft : N * d;
      const act = [...Array(L).keys()].filter((b) => (u.end === "c" ? st[2 * b] !== 0 : st[2 * b + 1] !== 3));
      if (act.length) {
        const last = act[act.length - 1];
        const moved = live.map((q) => { const c = q.a[last]; if (Math.abs(c) < 1e-12) return q; const a = [...q.a]; for (const b of act) a[b] -= c; return { a, b: q.b - c * T, strict: q.strict }; });
        if (!constOk(moved)) return null;
        live = moved.filter((q) => q.a.some((x) => Math.abs(x) > 1e-12));
        const one = zeros(); act.forEach((b) => (one[b] = 1));
        live.push({ a: one, b: T, strict: false, fixed: true }, { a: one.map((x) => -x), b: -T, strict: false, fixed: true });
      }
    }
    return { st, prev, ineqs: reduce(live, L) };
  };

  const keyOf = (S: MState) => `${S.st.join("")}|${S.prev}|${S.ineqs ? keyOfIneqs(S.ineqs, L) : ""}`;
  // 처음에는 아무 The Belt Line 도 싣지 않았다 — 축이 모두 0
  const rootIneqs = amount ? [...Array(L).keys()].map((b): Ineq => { const a = zeros(); a[b] = 1; return { a, b: 0, strict: false }; }) : null;
  const root: MState = { st: new Array(2 * L).fill(0), prev: 0, ineqs: rootIneqs };
  const valuesAt = (S: MState, t: number) => {
    const unit = units[t], e = unit.end === "c" ? 0 : 1;
    let combos: number[][] = [[]];
    for (let b = 0; b < L; b++) { const o = choices(S.st[2 * b + e], unit, rules.contiguous); combos = combos.flatMap((c) => o.map((k) => [...c, k])); }
    return combos;
  };
  return { units, root, view, keyOf, valuesAt };
}

/** 시간 한도 — `until`(performance.now 의 값)을 넘으면 멈추고 던진다. `limitMs` 는 까닭에 적는 수 */
export interface TimeLimit { until: number; limitMs: number }

/**
 * 보는 Unit 넓히기 — 품목 줄 하나 · The Belt Line 수 L. 앞에서부터 센다.
 * `stateLimit` — Unit 하나를 본 뒤 The State 가 이보다 많으면 멈추고 던진다(까닭에 Unit · 수).
 * `time` — 개발용 시간 한도(build.ts 의 `DEV_TIME_LIMIT_MS`). The State 하나를 볼 때마다 견준다.
 */
export function widen(spec: LinkSpec, L: number, rules: MachineRules, stateLimit: number, time?: TimeLimit): Widened {
  const { units, root, view, keyOf, valuesAt } = machineCtx(spec, L, rules);
  const unitName = (u: Unit) => `${u.end === "c" ? "The child" : "The parent"} ${u.m}`;
  const levels: MachineLevel[] = [new Map([[keyOf(root), { count: 1, s: root, edges: [] }]])];
  let peak = 0;
  for (let t = 0; t < units.length; t++) {
    const unit = units[t];
    const next: MachineLevel = new Map();
    for (const node of levels[t].values()) {
      if (time && performance.now() >= time.until)
        throw new Error(`${t + 1} 째 Unit(${unitName(unit)})을 보던 중 시간 한도 ${time.limitMs / 1000} 초를 넘어 멈췄다 — 셈이 멈춰 버리지 않게 둔 개발용 한도다`);
      const S = node.s;
      for (const codes of valuesAt(S, t)) {
        const T = view(S, t, codes);
        if (!T) continue;
        const key = keyOf(T);
        node.edges.push({ codes, next: key });
        const ex = next.get(key);
        if (ex) ex.count += node.count; else next.set(key, { count: node.count, s: T, edges: [] });
      }
    }
    if (next.size > stateLimit) throw new Error(`${t + 1} 째 Unit(${unitName(unit)})을 본 뒤 The State 가 ${next.size.toLocaleString("en-US")} 가지 — State Count Limit(${stateLimit.toLocaleString("en-US")})을 넘어 멈췄다`);
    levels.push(next);
    if (t < units.length - 1) peak = Math.max(peak, next.size);
  }
  let total = 0;
  for (const { count } of levels[units.length].values()) total += count;
  return { units, levels, total, peak };
}

/** 뒤에서부터 — The State 마다 거기서 끝까지 가서 켠 The Rule 을 다 지키는 뒤 Unit 값의 가짓수 */
export function downCounts(w: Widened): Map<string, number>[] {
  const U = w.units.length;
  const down = Array.from({ length: U + 1 }, () => new Map<string, number>());
  for (const key of w.levels[U].keys()) down[U].set(key, 1);
  for (let t = U - 1; t >= 0; t--) for (const [key, node] of w.levels[t]) {
    let n = 0;
    for (const ed of node.edges) n += down[t + 1].get(ed.next) ?? 0;
    if (n) down[t].set(key, n);
  }
  return down;
}

/** Unit 값 한 줄 → The Belt Line 마다 두 끝의 Visit Sequence(벨트가 들르는 차례) */
export function linesOf(w: Widened, path: readonly number[][], L: number): { child: number[]; parent: number[] }[] {
  return Array.from({ length: L }, (_, b) => {
    const seqOf = (end: "c" | "p") => {
      const ms: number[] = []; let downward = false;
      w.units.forEach((u, t) => { if (u.end !== end || !path[t][b]) return; ms.push(u.m); if (path[t][b] === 3) downward = true; });
      return downward ? ms.reverse() : ms;
    };
    return { child: seqOf("c"), parent: seqOf("p") };
  });
}

/** 답 하나를 꺼낸다 — Unit 차례로, 끝까지 가는 값 가운데 앞의 것(The Belt Line 1 부터 · 표시는 [choices] 의 차례). 끝까지 가는 것이 없으면 null */
export function extractOne(w: Widened, down: readonly Map<string, number>[]): number[][] | null {
  let key = [...w.levels[0].keys()][0];
  if (!down[0].get(key)) return null;
  const path: number[][] = [];
  for (let t = 0; t < w.units.length; t++) {
    const ed = w.levels[t].get(key)!.edges.find((x) => (down[t + 1].get(x.next) ?? 0) > 0)!;
    path.push(ed.codes);
    key = ed.next;
  }
  return path;
}

/** 끝까지 가는 Unit 값 한 줄을 모두 — 시험 · 진단용(경우를 늘어놓는다) */
export function extractAll(w: Widened, down: readonly Map<string, number>[]): number[][][] {
  const out: number[][][] = [], path: number[][] = [];
  const walk = (t: number, key: string) => {
    if (t === w.units.length) { out.push([...path]); return; }
    for (const ed of w.levels[t].get(key)!.edges) {
      if (!down[t + 1].get(ed.next)) continue;
      path.push(ed.codes); walk(t + 1, ed.next); path.pop();
    }
  };
  const root = [...w.levels[0].keys()][0];
  if (down[0].get(root)) walk(0, root);
  return out;
}
