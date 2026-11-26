/**
 * 대안 조사 — 머신 차례(The child 먼저)로 자리를 채우는 셈을 실제로 돌린다(앞에서부터만 · 시험용 스크래치).
 *   `npx vite-node tempPlanDocs/The-State-고칠-것-셋/머신-차례-셈.ts <N> <d> <M> <p> <cap> <L> <interim 0|1> [check]`
 *
 * 자리 하나 = 머신 하나. 한 자리의 값 = The Belt Line 마다 그 머신에서의 표시(머신-차례-상태-견줌.ts 와 같다 — 0 안 들른다 · 1 하나만 ·
 * 2 번호 차례로 처음 만남(커지는 쪽) · 3 처음 만남(작아지는 쪽) · 4 가운데 · 5 마지막에 만남).
 * The State = The Belt Line 마다 끝마다의 상태 + 양의 영역(방향 {−1, 0, 1}^k 마다의 가장 큰 값과 열림 · 닫힘). 같은 The State 의 대표 하나만 들고 간다.
 * 그 머신을 채우는 순간 판정하는 것 — The Small Share Rule 1 · 2(그 머신을 마지막으로 들르지 않는 The Belt Line 이 많아야 하나) ·
 * The Small Share Rule 3 · The child 한 대는 낼 수 있는 The Amount 까지 · The parent 는 모두 다 받는다 · The Belt Line 하나는 The Belt Line Cap 까지
 * (모두 영역이 비나로 — 선형 계획법) · interim 이면 *이어진 번호*(들르는 중이면 건너뛰지 않는다) · *두 끝에서 같은 차례*.
 * check 면 끝까지 지키는 경우의 수를 지금 셈(The Belt Line 차례 + 경우마다 선형 계획법)과 견준다 — 같아야 The State 가 모자라지 않다.
 */
import { backward, forward, stateCtx } from "../../src/autoLayout/lineTable/make/state";
import { visitSequences, type VisitSequence } from "../../src/autoLayout/lineTable/make/visit";
import { sharesHold } from "../../src/autoLayout/lineTable/make/amount";
import { lpMax } from "../../src/autoLayout/lineTable/lp";

const a = process.argv.slice(2);
const [N, d, M, p, cap, L] = a.slice(0, 6).map(Number);
const interim = a[6] === "1";
const check = a.includes("check");
/** sum 이면 남은 합을 영역에 더한다(끝까지 지키는 경우를 하나도 지우지 않고, 뒤에서 어길 것을 일찍 지운다) */
const sumRule = a.includes("sum");
const t0 = Date.now();

type Unit = { end: "c" | "p"; m: number; lastOfEnd: boolean };
const units: Unit[] = [
  ...Array.from({ length: M }, (_, i) => ({ end: "c" as const, m: i + 1, lastOfEnd: i === M - 1 })),
  ...Array.from({ length: N }, (_, i) => ({ end: "p" as const, m: i + 1, lastOfEnd: i === N - 1 })),
];
const U = units.length;
const nonLast = (k: number, down: boolean) => k === 2 || k === 4 || (k === 5 && down);

/** 대표 하나 — 채운 자리마다 The Belt Line 마다의 표시 */
type Rep = number[][];
/** 끝마다 상태: 0 아직 · 1 들르는 중(커지는 쪽) · 2 들르는 중(작아지는 쪽) · 3 끝났다 */
function statuses(rep: Rep): number[] {
  const st = new Array(2 * L).fill(0), dir = new Array(2 * L).fill(0);
  rep.forEach((codes, t) => {
    const e = units[t].end === "c" ? 0 : 1;
    codes.forEach((k, b) => {
      const i = 2 * b + e;
      if (k === 0) return;
      if (k === 1 || k === 5) st[i] = 3; else if (k === 2) { st[i] = 1; dir[i] = 1; } else if (k === 3) { st[i] = 2; dir[i] = 2; } else st[i] = dir[i];
    });
  });
  return st;
}

/** 영역 — 비면 null, 아니면 열쇠 글자 */
function regionKey(rep: Rep, st: number[]): string | null {
  const t = rep.length;
  const vid = new Map<string, number>(); const vars: { t: number; b: number }[] = [];
  for (let u = 0; u < t; u++) for (let b = 0; b < L; b++) if (rep[u][b]) { vid.set(`${u}:${b}`, vars.length); vars.push({ t: u, b }); }
  const n = vars.length;
  const down = (b: number, end: "c" | "p") => rep.some((c, u) => units[u].end === end && c[b] === 3);
  const build = (eps: number) => {
    const A: number[][] = [], B: number[] = [];
    const row = (pairs: [number, number][], rhs: number) => { const r = new Array(n).fill(0); for (const [j, x] of pairs) r[j] += x; A.push(r); B.push(rhs); };
    for (let j = 0; j < n; j++) row([[j, -1]], -eps);
    for (let u = 0; u < t; u++) {
      const vis = [...Array(L).keys()].filter((b) => rep[u][b]);
      if (units[u].end === "p" && !vis.length) return null; // 아무도 들르지 않은 The parent — 다 받지 못한다
      if (!vis.length) continue;
      const pairs = vis.map((b): [number, number] => [vid.get(`${u}:${b}`)!, 1]);
      if (units[u].end === "c") row(pairs, p); else { row(pairs, d); row(pairs.map(([j, x]) => [j, -x]), -d); }
      const nl = vis.filter((b) => nonLast(rep[u][b], down(b, units[u].end)));
      if (vis.length >= 2 && nl.length === 1) for (const w of vis) if (w !== nl[0]) row([[vid.get(`${u}:${w}`)!, 1], [vid.get(`${u}:${nl[0]}`)!, -1]], 0);
    }
    // 남은 합(받은 값에서 나온다 — 줄 표 결정 기록 2026-11-15 초안 4) — 실린 양의 합은 끝에 The parent 가 받는 합과 같다.
    // The child 쪽을 채우는 동안은 그 합 이하이고, 남은 The child 가 다 내도 모자라지 않을 만큼 이상이다.
    if (sumRule) {
      const allLoad = vars.map((v, j) => (units[v.t].end === "c" ? j : -1)).filter((j) => j >= 0).map((j): [number, number] => [j, 1]);
      const childLeft = M - Math.min(M, t);
      if (allLoad.length) { row(allLoad, N * d); row(allLoad.map(([j, x]) => [j, -x]), -(N * d - p * childLeft)); }
    }
    for (let b = 0; b < L; b++) {
      const load: number[] = [], pick: number[] = [];
      vars.forEach((v, j) => { if (v.b === b) (units[v.t].end === "c" ? load : pick).push(j); });
      if (load.length) row(load.map((j): [number, number] => [j, 1]), cap);
      if (pick.length) {
        const diff: [number, number][] = [...pick.map((j): [number, number] => [j, 1]), ...load.map((j): [number, number] => [j, -1])];
        if (st[2 * b + 1] === 3) { row(diff, 0); row(diff.map(([j, x]) => [j, -x]), 0); } else row(diff, -eps);
      }
    }
    return { A, B };
  };
  const closed = build(0), open = build(1e-6);
  if (!closed || !open) return null;
  if (lpMax(open.A, open.B, new Array(n).fill(0)) === -Infinity) return null;
  const parentPhase = units[t - 1].end === "p";
  const axes: [number, number][][] = [];
  for (let b = 0; b < L; b++) {
    if (parentPhase && st[2 * b + 1] === 3) continue;
    const pairs: [number, number][] = [];
    vars.forEach((v, j) => { if (v.b === b) pairs.push([j, units[v.t].end === "c" ? 1 : -1]); });
    if (pairs.length) axes.push(pairs);
  }
  const vals: string[] = [];
  const dirs = (k: number): number[][] => (k === 0 ? [[]] : dirs(k - 1).flatMap((v) => [-1, 0, 1].map((x) => [...v, x])));
  for (const v of dirs(axes.length)) {
    if (v.every((x) => x === 0)) continue;
    const obj = new Array(n).fill(0);
    v.forEach((x, i) => { for (const [j, y] of axes[i]) obj[j] += x * y; });
    const hc = lpMax(closed.A, closed.B, obj), ho = lpMax(open.A, open.B, obj);
    vals.push(`${Math.round(hc * 1e5) / 1e5}${hc - ho < 1e-7 ? "]" : ")"}`);
  }
  return `${axes.length}|${vals.join(",")}`;
}

/** 한 The Belt Line 이 이 머신에서 가질 수 있는 표시 — 그 끝의 상태에 따라 */
function choices(stat: number, unit: Unit): number[] {
  if (stat === 3) return [0];
  if (stat === 0) return unit.lastOfEnd ? [0, 1] : [0, 1, 2, 3];
  const go = unit.lastOfEnd ? [5] : [4, 5];
  return interim ? go : [0, ...go];
}

// 앞에서부터 — 자리마다 The State(열쇠) → { 든 수, 대표 }
let level = new Map<string, { count: number; rep: Rep }>([["root", { count: 1, rep: [] }]]);
const sizes: number[] = [];
for (let t = 0; t < U; t++) {
  const unit = units[t], e = unit.end === "c" ? 0 : 1;
  const next = new Map<string, { count: number; rep: Rep }>();
  for (const { count, rep } of level.values()) {
    const st = statuses(rep);
    const opts = [...Array(L).keys()].map((b) => choices(st[2 * b + e], unit));
    const combos: number[][] = [[]];
    for (const o of opts) { const nx: number[][] = []; for (const c of combos) for (const k of o) nx.push([...c, k]); combos.splice(0, combos.length, ...nx); }
    for (const codes of combos) {
      // The Small Share Rule 1 · 2 — 그 머신을 마지막으로 들르지 않는 The Belt Line 이 많아야 하나
      const downOf = (b: number) => codes[b] === 3 || st[2 * b + e] === 2;
      if (codes.filter((k, b) => nonLast(k, downOf(b))).length > 1) continue;
      // 두 끝에서 같은 차례 — The Belt Line b 가 이 머신에서 처음 들르면 b − 1 은 이미 들렀고 이 머신 아래를 더 들르지 않는다
      if (interim) {
        let bad = false;
        for (let b = 1; b < L && !bad; b++) {
          const starts = st[2 * b + e] === 0 && codes[b] !== 0;
          if (!starts) continue;
          const prevSt = st[2 * (b - 1) + e], prevK = codes[b - 1];
          const prevDoneHere = prevSt === 3 || prevK === 1 || prevK === 5 || (prevSt === 0 && prevK === 1);
          if (!prevDoneHere) bad = true;
        }
        if (bad) continue;
      }
      const nrep = [...rep, codes];
      const nst = statuses(nrep);
      if (unit.lastOfEnd && [...Array(L).keys()].some((b) => nst[2 * b + e] !== 3)) continue; // 끝마다 모두 들렀고 끝났다
      const rk = regionKey(nrep, nst);
      if (rk === null) continue;
      const key = `${nst.join("")}|${rk}`;
      const ex = next.get(key);
      if (ex) ex.count += count; else next.set(key, { count, rep: nrep });
    }
  }
  level = next;
  sizes.push(level.size);
}
let total = 0; for (const { count } of level.values()) total += count;

let reference: number | string = "견주지 않음";
if (check) {
  const keep = (s: VisitSequence) => !interim || s.contiguous;
  const spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
  const ctx = stateCtx(spec, visitSequences(M).filter(keep), visitSequences(N).filter(keep), { lastChild: true, lastParent: true, sameOrder: interim, adjacent: false, amount: true });
  const levels = forward(ctx, L), downC = backward(ctx, levels);
  let n = 0; const picked: (typeof ctx.options)[number][] = [];
  const walk = (k: number, s: Parameters<typeof ctx.step>[0]) => {
    for (const o of ctx.options) {
      const t = ctx.step(s, o);
      if (!t || !downC[k + 1].get(ctx.keyOf(t))) continue;
      picked[k] = o;
      if (k === L - 1) { if (sharesHold(spec, picked.map((x) => ({ child: x.c.seq, parent: x.p.seq })))) n++; } else walk(k + 1, t);
    }
  };
  walk(0, ctx.root);
  reference = n;
}
console.log(JSON.stringify({
  board: `${N}×${d} / ${M}×${p} · cap ${cap} · L ${L} · interim ${interim ? "켬" : "끔"}`,
  order: units.map((u) => `${u.end}${u.m}`).join(" "), stateCounts: sizes.slice(0, -1), maxStates: Math.max(...sizes.slice(0, -1)),
  passing: total, reference, ms: Date.now() - t0, heapMB: Math.round(process.memoryUsage().heapUsed / 1e6),
}));
