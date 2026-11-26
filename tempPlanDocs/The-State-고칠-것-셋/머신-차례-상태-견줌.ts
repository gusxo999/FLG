/**
 * 대안 조사 — 머신 차례(The child 먼저)로 채울 때 *실제로 지을 The State* 가 가장 작은 기억에 얼마나 가까운가.
 *   `npx vite-node tempPlanDocs/The-State-고칠-것-셋/머신-차례-상태-견줌.ts <N> <d> <M> <p> <cap> <L> <interim 0|1> [dfs]`
 *
 * 지을 The State(계획서 §1.2 의 방향) = The Belt Line 마다 끝마다의 상태(아직 들르지 않았다 · 들르는 중 — 커지는 쪽 · 작아지는 쪽 · 끝났다)
 *   + 양의 영역 — The child 쪽을 채우는 동안은 The Belt Line 마다 실린 양, The parent 쪽을 채우는 동안은 아직 집히지 않은 양이 함께 될 수 있는 곳.
 * 영역은 방향 {−1, 0, 1}^(The Belt Line 수) 마다 가장 큰 값(닫힌 셈)과 그 끝에 0 보다 많이로 닿나(열린 셈)로 적는다 — 선형 계획법(`lp.ts`).
 *   이 방향들로 영역이 다 적히는지는 증명하지 않았다. 그래서 *모자라지 않나* 를 잰다 — 같은 The State 에 든 앞 자리들의 뒤 판정이 모두 같아야 한다(`sufficient`).
 * 함께 잰다: 같은 차례의 가장 작은 기억(뒤 판정이 같은 것끼리 묶은 수 — 가장-작은-기억-견줌.ts 와 같은 셈).
 * 경우는 끝까지 지키는 것만 쓴다 — The Small Share Rule 3 까지(경우마다 선형 계획법). 수는 끝까지 지키는 뒤가 하나라도 있는 앞 자리만 센다.
 */
import { backward, forward, stateCtx } from "../../src/autoLayout/lineTable/make/state";
import { visitSequences, type VisitSequence } from "../../src/autoLayout/lineTable/make/visit";
import { sharesHold } from "../../src/autoLayout/lineTable/make/amount";
import { lpMax } from "../../src/autoLayout/lineTable/lp";

const a = process.argv.slice(2);
const [N, d, M, p, cap, L] = a.slice(0, 6).map(Number);
const interim = a[6] === "1";
const spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
const keep = (s: VisitSequence) => !interim || s.contiguous;
const ctx = stateCtx(spec, visitSequences(M).filter(keep), visitSequences(N).filter(keep), { lastChild: true, lastParent: true, sameOrder: interim, adjacent: false, amount: true });
const t0 = Date.now();

// 1. 끝까지 지키는 경우 — 가장-작은-기억-견줌.ts 와 같다
type Opt = (typeof ctx.options)[number];
const dfs = a[7] === "dfs";
const levels = dfs ? null : forward(ctx, L);
const down = levels ? backward(ctx, levels) : null;
const passing: Opt[][] = [];
const picked: Opt[] = [];
const walk = (k: number, s: Parameters<typeof ctx.step>[0]) => {
  for (const o of ctx.options) {
    const t = ctx.step(s, o);
    if (!t || (down && !down[k + 1].get(ctx.keyOf(t)))) continue;
    picked[k] = o;
    if (k === L - 1) {
      if (!down && ctx.judge(t) !== 3) continue;
      if (!sharesHold(spec, picked.map((x) => ({ child: x.c.seq, parent: x.p.seq })))) continue;
      passing.push([...picked]);
    } else walk(k + 1, t);
  }
};
walk(0, ctx.root);

// 2. 머신 자리의 표시 — 0 안 들른다 · 1 하나만 · 2 번호 차례로 처음 만남(커지는 쪽) · 3 처음 만남(작아지는 쪽) · 4 가운데 · 5 마지막에 만남
const mark = (v: VisitSequence, m: number): number => {
  if (!(v.mask & (1 << (m - 1)))) return 0;
  if (v.seq.length === 1) return 1;
  const up = v.seq[0] < v.seq[v.seq.length - 1];
  if (m === v.min) return up ? 2 : 3;
  if (m === v.max) return 5;
  return 4;
};
type Unit = { end: "c" | "p"; m: number };
const units: Unit[] = [...Array.from({ length: M }, (_, i) => ({ end: "c" as const, m: i + 1 })), ...Array.from({ length: N }, (_, i) => ({ end: "p" as const, m: i + 1 }))];
const U = units.length;
const codesOf = (c: Opt[]) => units.map((u) => c.map((o) => mark(u.end === "c" ? o.c : o.p, u.m)));

/** The Belt Line 하나의 한 끝 상태 — 0 아직 · 1 들르는 중(커지는 쪽) · 2 들르는 중(작아지는 쪽) · 3 끝났다 */
function statusOf(codes: number[][], end: "c" | "p", b: number, upto: number): number {
  let st = 0, dir = 0;
  for (let t = 0; t < upto; t++) {
    if (units[t].end !== end) continue;
    const k = codes[t][b];
    if (k === 0) continue;
    if (k === 1 || k === 5) st = 3;
    else if (k === 2) { st = 1; dir = 1; }
    else if (k === 3) { st = 2; dir = 2; }
    else st = dir; // 가운데 — 들르는 쪽 그대로
  }
  return st;
}
/** 그 머신을 마지막으로 들르지 않나 */
const nonLast = (k: number, dirDown: boolean) => k === 2 || k === 4 || (k === 5 && dirDown);

/** 앞 t 자리를 채운 것의 The State — 상태 + 영역 */
function stateKey(codes: number[][], t: number): string {
  const statuses: number[] = [];
  for (let b = 0; b < L; b++) statuses.push(statusOf(codes, "c", b, t), statusOf(codes, "p", b, t));
  // 모르는 수: 채운 머신마다, 들르는 The Belt Line 마다 그 머신이 그 The Belt Line 과 주고받는 양
  const vars: { t: number; b: number }[] = [];
  const vid = new Map<string, number>();
  for (let u = 0; u < t; u++) for (let b = 0; b < L; b++) if (codes[u][b]) { vid.set(`${u}:${b}`, vars.length); vars.push({ t: u, b }); }
  const n = vars.length;
  const dirDown = (b: number, end: "c" | "p") => { for (let u = 0; u < t; u++) if (units[u].end === end && codes[u][b] === 3) return true; return false; };
  const build = (eps: number) => {
    const A: number[][] = [], B: number[] = [];
    const row = (pairs: [number, number][], rhs: number) => { const r = new Array(n).fill(0); for (const [j, x] of pairs) r[j] += x; A.push(r); B.push(rhs); };
    for (let j = 0; j < n; j++) row([[j, -1]], -eps);
    for (let u = 0; u < t; u++) {
      const vis = [...Array(L).keys()].filter((b) => codes[u][b]);
      if (!vis.length) continue;
      const pairs = vis.map((b): [number, number] => [vid.get(`${u}:${b}`)!, 1]);
      if (units[u].end === "c") row(pairs, p); else { row(pairs, d); row(pairs.map(([j, x]) => [j, -x]), -d); }
      const nl = vis.filter((b) => nonLast(codes[u][b], dirDown(b, units[u].end)));
      if (vis.length >= 2 && nl.length === 1) for (const w of vis) if (w !== nl[0]) row([[vid.get(`${u}:${w}`)!, 1], [vid.get(`${u}:${nl[0]}`)!, -1]], 0);
    }
    for (let b = 0; b < L; b++) {
      const load = vars.map((v, j) => (v.b === b && units[v.t].end === "c" ? j : -1)).filter((j) => j >= 0);
      const pick = vars.map((v, j) => (v.b === b && units[v.t].end === "p" ? j : -1)).filter((j) => j >= 0);
      if (load.length) row(load.map((j): [number, number] => [j, 1]), cap);
      if (pick.length) {
        const diff: [number, number][] = [...pick.map((j): [number, number] => [j, 1]), ...load.map((j): [number, number] => [j, -1])];
        if (statuses[2 * b + 1] === 3) { row(diff, 0); row(diff.map(([j, x]) => [j, -x]), 0); } // 끝났다 — 실린 양을 다 집혔다
        else row(diff, -eps); // 들르는 중 — 남는 양이 0 보다 많다
      }
    }
    return { A, B };
  };
  // 영역의 축 — The child 쪽을 채우는 동안 실린 양, The parent 쪽을 채우는 동안 아직 집히지 않은 양(끝나지 않은 The Belt Line 만)
  const parentPhase = units[t - 1].end === "p";
  const axes: [number, number][][] = [];
  for (let b = 0; b < L; b++) {
    if (parentPhase && statuses[2 * b + 1] === 3) continue;
    const pairs: [number, number][] = [];
    vars.forEach((v, j) => { if (v.b !== b) return; if (units[v.t].end === "c") pairs.push([j, 1]); else pairs.push([j, -1]); });
    if (pairs.length) axes.push(pairs);
  }
  const closed = build(0), open = build(1e-6);
  const vals: string[] = [];
  const dirs = (k: number): number[][] => (k === 0 ? [[]] : dirs(k - 1).flatMap((v) => [-1, 0, 1].map((x) => [...v, x])));
  for (const v of dirs(axes.length)) {
    if (v.every((x) => x === 0)) continue;
    const obj = new Array(n).fill(0);
    v.forEach((x, i) => { for (const [j, y] of axes[i]) obj[j] += x * y; });
    const hc = lpMax(closed.A, closed.B, obj), ho = lpMax(open.A, open.B, obj);
    vals.push(`${Math.round(hc * 1e5) / 1e5}${hc - ho < 1e-7 ? "]" : ")"}`);
  }
  return `${statuses.join("")}|${axes.length}|${vals.join(",")}`;
}

// 3. 자리마다 — 가장 작은 기억 · 지을 The State 의 수 · 모자라지 않나
const all = passing.map(codesOf);
const minimal: number[] = [], built: number[] = [];
let sufficient = true;
for (let t = 1; t < U; t++) {
  const bySuffix = new Map<string, { codes: number[][]; sufs: string[] }>();
  for (const c of all) {
    const pre = c.slice(0, t).map((x) => x.join("")).join("|"), suf = c.slice(t).map((x) => x.join("")).join("|");
    let e = bySuffix.get(pre);
    if (!e) bySuffix.set(pre, (e = { codes: c, sufs: [] }));
    e.sufs.push(suf);
  }
  const classes = new Set<string>();
  const byState = new Map<string, string>();
  for (const e of bySuffix.values()) {
    const cls = e.sufs.sort().join("/");
    classes.add(cls);
    const key = stateKey(e.codes, t);
    const prev = byState.get(key);
    if (prev === undefined) byState.set(key, cls); else if (prev !== cls) sufficient = false;
  }
  minimal.push(classes.size);
  built.push(byState.size);
}
console.log(JSON.stringify({
  board: `${N}×${d} / ${M}×${p} · cap ${cap} · L ${L} · interim ${interim ? "켬" : "끔"}`,
  passing: passing.length, order: units.map((u) => `${u.end}${u.m}`).join(" "),
  minimal, built, sufficient, maxMinimal: Math.max(...minimal), maxBuilt: Math.max(...built), ms: Date.now() - t0,
}));
