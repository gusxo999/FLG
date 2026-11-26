/**
 * Step 1 — The State 의 양의 영역을 무엇으로 적어야 같은 The State 를 정확히 가리나.
 *   `npx vite-node tempPlanDocs/머신-차례-셈/영역-견줌.ts <N> <d> <M> <p> <cap> <L> <interim 0|1> [check]`
 *
 * 머신 차례(The child 먼저)로 Unit 을 하나씩 본다 — 보는 Unit 넓히기. Unit 하나의 값은 The Belt Line 마다 그 머신에서의 표시
 * (0 안 들른다 · 1 하나만 · 2 번호 차례로 처음 만남(커지는 쪽) · 3 처음 만남(작아지는 쪽) · 4 가운데 · 5 마지막에 만남 — ../The-State-고칠-것-셋/머신-차례-셈.ts 와 같다).
 *
 * 영역을 *정확히* 적는다 — 방향 목록을 미리 정하지 않고, 머신 하나를 볼 때마다 그 머신의 몫을 모르는 수로 넣었다 지운다(Fourier–Motzkin).
 *   The child 쪽: 실린 양 x(The Belt Line 마다). The parent 쪽: 아직 집히지 않은 양 r. 부등식마다 열림(<) · 닫힘(≤)을 들고 다닌다.
 *   군더더기 부등식은 선형 계획법으로 지운다. 열쇠 = 상태 + 남은 부등식(크기를 맞추고 반올림해 줄 세운 것).
 *   남은 합: 실린 양의 합은 끝에 The parent 가 받는 합과 같다(받은 값에서 나온다 — 끝까지 지키는 경우를 지우지 않는다).
 *
 * 함께 잰다 — 방향 {−1, 0, 1}^k 의 열쇠(지금 시험 셈)가 다른 영역을 묶나: 정확한 The State 들을 {−1, 0, 1} 열쇠로 다시 묶어
 *   묶음 수를 세고(`d1`), 같은 묶음 안의 영역이 다른 방향(면 방향의 무리 — 아래 RICH)에서 끝 값이 갈리는 묶음 수를 센다(`d1merged`).
 *   d1merged > 0 이면 {−1, 0, 1} 열쇠는 실제로 다른 영역을 같은 The State 로 묶는다.
 * check: 끝까지 지키는 경우의 수를 지금 셈(The Belt Line 차례 + 경우마다 선형 계획법)과 견준다.
 */
import { backward, forward, stateCtx } from "../../src/autoLayout/lineTable/make/state";
import { visitSequences, type VisitSequence } from "../../src/autoLayout/lineTable/make/visit";
import { sharesHold } from "../../src/autoLayout/lineTable/make/amount";
import { lpMax } from "../../src/autoLayout/lineTable/lp";

const a = process.argv.slice(2);
const [N, d, M, p, cap, L] = a.slice(0, 6).map(Number);
const interim = a[6] === "1";
const check = a.includes("check");
/** compare 면 {−1, 0, 1} 열쇠로 다시 묶어 보고, 같은 묶음 안의 영역이 면 방향의 무리에서 갈리나를 센다(느리다) */
const compare = a.includes("compare");
const t0 = Date.now();
const TOL = 1e-7;

type Unit = { end: "c" | "p"; m: number; lastOfEnd: boolean; childLeft: number; parentLeft: number };
const units: Unit[] = [
  ...Array.from({ length: M }, (_, i) => ({ end: "c" as const, m: i + 1, lastOfEnd: i === M - 1, childLeft: M - i - 1, parentLeft: N })),
  ...Array.from({ length: N }, (_, i) => ({ end: "p" as const, m: i + 1, lastOfEnd: i === N - 1, childLeft: 0, parentLeft: N - i - 1 })),
];
const U = units.length;
const nonLast = (k: number, down: boolean) => k === 2 || k === 4 || (k === 5 && down);

/** 부등식 Σ a_i v_i ≤ b (strict 면 <). 변수는 축 L 개(The Belt Line 마다) + 몫 L 개(그 머신에서) */
interface Ineq { a: number[]; b: number; strict: boolean; fixed?: boolean }
const NV = 2 * L;
const zeros = () => new Array(NV).fill(0);

/** The State — 끝마다 상태(0 아직 · 1 들르는 중 커지는 쪽 · 2 작아지는 쪽 · 3 끝났다)와 축 위의 부등식 */
interface St { st: number[]; ineqs: Ineq[] }

const lpOver = (ineqs: Ineq[], obj: number[], shrink: number): number => {
  // 축 L 개만 쓰는 부등식 위에서 obj 의 가장 큰 값(변수 ≥ 0). shrink > 0 이면 열린 부등식을 그만큼 좁힌다
  const A = ineqs.map((q) => q.a.slice(0, L)), B = ineqs.map((q) => q.b - (q.strict ? shrink : 0));
  return lpMax(A, B, obj.slice(0, L));
};
const feasibleOpen = (ineqs: Ineq[]): boolean => lpOver(ineqs, zeros(), 1e-6) > -Infinity;

/** 군더더기 부등식을 지운다 — 닫힌 셈으로 남은 것들이 이미 그 끝을 넘지 못하게 하면 지운다(열린 것은 넘지 못할 뿐 아니라 닿지도 못할 때만) */
function reduce(ineqs: Ineq[]): Ineq[] {
  // 같은 꼴은 하나로(열림이 이긴다)
  const norm = new Map<string, Ineq>();
  const fixedOnes = ineqs.filter((q) => q.fixed);
  for (const q of ineqs) {
    if (q.fixed) continue;
    const s = Math.max(...q.a.slice(0, L).map(Math.abs));
    if (s < 1e-12) { continue; } // 상수 부등식은 앞에서 따졌다
    const a2 = q.a.map((x) => x / s), b2 = q.b / s;
    const key = a2.slice(0, L).map((x) => x.toFixed(9)).join(",") + "|" + b2.toFixed(9);
    const e = norm.get(key);
    if (!e) norm.set(key, { a: a2, b: b2, strict: q.strict }); else e.strict = e.strict || q.strict;
  }
  let list = [...norm.values(), ...fixedOnes];
  for (let i = 0; i < list.length; ) {
    if (list[i].fixed) { i++; continue; }
    const rest = list.filter((_, j) => j !== i);
    const q = list[i];
    // 닫힌 것은 남은 것들의 닫힌 셈이 그 끝을 넘지 못하면, 열린 것은 남은 것들(열린 것은 좁혀서)이 그 끝에 닿지도 못하면 지운다
    const m = lpOver(rest, q.a, q.strict ? 1e-6 : 0);
    const drop = m === -Infinity ? false : q.strict ? m < q.b - 1e-9 : m <= q.b + TOL;
    if (drop) list = rest; else i++;
  }
  return list;
}

/** 몫 변수 v 를 지운다(Fourier–Motzkin) — 열림은 둘 가운데 하나라도 열리면 열린다 */
function eliminate(ineqs: Ineq[], v: number): Ineq[] {
  const pos: Ineq[] = [], neg: Ineq[] = [], out: Ineq[] = [];
  for (const q of ineqs) (q.a[v] > 1e-12 ? pos : q.a[v] < -1e-12 ? neg : out).push(q);
  for (const P of pos) for (const Q of neg) {
    const fp = 1 / P.a[v], fq = -1 / Q.a[v];
    const a2 = P.a.map((x, i) => x * fp + Q.a[i] * fq); a2[v] = 0;
    out.push({ a: a2, b: P.b * fp + Q.b * fq, strict: P.strict || Q.strict });
  }
  return out;
}

/** 상수 부등식(축 · 몫이 모두 0)이 어기면 false */
const constOk = (ineqs: Ineq[]) => ineqs.every((q) => q.a.some((x) => Math.abs(x) > 1e-12) || (q.strict ? 0 < q.b - TOL : 0 <= q.b + TOL));

function statusAfter(st: number[], e: number, codes: number[]): number[] {
  const s = [...st];
  codes.forEach((k, b) => {
    const i = 2 * b + e;
    if (k === 0) return;
    if (k === 1 || k === 5) s[i] = 3; else if (k === 2) s[i] = 1; else if (k === 3) s[i] = 2; // 4(가운데)는 그대로
  });
  return s;
}

/** Unit(머신) 하나를 본다 — 새 The State, 어기면 null */
function view(S: St, t: number, codes: number[]): St | null {
  const u = units[t], e = u.end === "c" ? 0 : 1;
  const vis = codes.map((k, b) => (k ? b : -1)).filter((b) => b >= 0);
  if (u.end === "p" && !vis.length) return null; // 아무도 들르지 않은 The parent
  const down = (b: number) => codes[b] === 3 || S.st[2 * b + e] === 2;
  const st = statusAfter(S.st, e, codes);
  const sv = (b: number) => L + b; // 몫 변수
  let ineqs: Ineq[] = [];
  // 옛 부등식 — 축 값을 새 축으로: The child 쪽 x = x' − s, The parent 쪽 r = r' + s
  for (const q of S.ineqs) {
    const a2 = zeros(); for (let b = 0; b < L; b++) a2[b] = q.a[b];
    for (const b of vis) a2[sv(b)] = u.end === "c" ? -q.a[b] : q.a[b];
    ineqs.push({ a: a2, b: q.b, strict: q.strict });
  }
  // 옛 축 값은 0 이상이었다 — 새 축으로 옮기면 드러내 적어야 한다(x = x' − s ≥ 0 · r = r' + s ≥ 0)
  for (const b of vis) { const a2 = zeros(); a2[b] = -1; a2[sv(b)] = u.end === "c" ? 1 : -1; ineqs.push({ a: a2, b: 0, strict: false }); }
  // 이 머신의 몫
  for (const b of vis) { const a2 = zeros(); a2[sv(b)] = -1; ineqs.push({ a: a2, b: 0, strict: true }); } // 0 보다 많이
  { const a2 = zeros(); vis.forEach((b) => (a2[sv(b)] = 1));
    if (u.end === "c") ineqs.push({ a: a2, b: p, strict: false });
    else { ineqs.push({ a: a2, b: d, strict: false }); ineqs.push({ a: a2.map((x) => -x), b: -d, strict: false }); } }
  const nl = vis.filter((b) => nonLast(codes[b], down(b)));
  if (nl.length > 1) return null; // The Small Share Rule 1 · 2
  if (vis.length >= 2 && nl.length === 1) for (const w of vis) if (w !== nl[0]) { const a2 = zeros(); a2[sv(w)] = 1; a2[sv(nl[0])] = -1; ineqs.push({ a: a2, b: 0, strict: false }); } // The Small Share Rule 3
  if (u.end === "c") {
    // 처음 들르는 The Belt Line 은 옛 축이 0 — 옛 부등식에 그 축이 없으니 그대로 x' = s 가 된다(옛 부등식의 그 계수는 0)
    for (let b = 0; b < L; b++) { const a2 = zeros(); a2[b] = 1; ineqs.push({ a: a2, b: cap, strict: false }); } // The Belt Line Cap
    const all = zeros(); for (let b = 0; b < L; b++) all[b] = 1;
    ineqs.push({ a: all, b: N * d, strict: false });
    ineqs.push({ a: all.map((x) => -x), b: -(N * d - p * u.childLeft), strict: false }); // 남은 합
  } else {
    for (const b of vis) {
      const a2 = zeros(); a2[b] = -1;
      if (st[2 * b + 1] === 3) { ineqs.push({ a: a2, b: 0, strict: false }); const a3 = zeros(); a3[b] = 1; ineqs.push({ a: a3, b: 0, strict: false }); } // 끝났다 — 남은 양 0
      else ineqs.push({ a: a2, b: 0, strict: true }); // 들르는 중 — 남은 양 0 보다 많이
    }
  }
  for (const b of vis) ineqs = eliminate(ineqs, sv(b));
  if (!constOk(ineqs)) return null;
  // 쓰지 않는 축은 0 으로 묶는다 — The child 쪽에서 아직 들르지 않은 The Belt Line(실린 양 0) · The parent 쪽에서 끝난 The Belt Line(남은 양 0)
  // 그 축이 0 이니 다른 부등식의 그 축 계수는 아무 뜻이 없다 — 0 으로 맞춰 같은 영역이 같은 부등식으로 적히게 한다
  for (let b = 0; b < L; b++) {
    const idle = u.end === "c" ? st[2 * b] === 0 : st[2 * b + 1] === 3;
    if (!idle) continue;
    ineqs = ineqs.map((q) => { if (Math.abs(q.a[b]) < 1e-12) return q; const a2 = [...q.a]; a2[b] = 0; return { ...q, a: a2 }; });
    if (!constOk(ineqs)) return null;
    const a2 = zeros(); a2[b] = 1; ineqs.push({ a: a2, b: 0, strict: false });
  }
  let live = ineqs.filter((q) => q.a.some((x) => Math.abs(x) > 1e-12));
  if (!feasibleOpen(live)) return null;
  // 남은 합이 정해진 때(The child 쪽 마지막 머신 뒤 · The parent 쪽) — 영역이 평면 Σ(쓰는 축) = T 위에 있다.
  // 부등식마다 그 평면을 더하고 빼서 마지막 쓰는 축의 계수를 0 으로 맞춘다 — 같은 영역이 같은 부등식으로 적힌다.
  const onPlane = u.end === "p" || u.childLeft === 0;
  if (onPlane) {
    const T = u.end === "p" ? d * u.parentLeft : N * d;
    const act = [...Array(L).keys()].filter((b) => (u.end === "c" ? st[2 * b] !== 0 : st[2 * b + 1] !== 3));
    if (act.length) {
      const last = act[act.length - 1];
      const moved = live.map((q) => { const c = q.a[last]; if (Math.abs(c) < 1e-12) return q; const a2 = [...q.a]; for (const b of act) a2[b] -= c; return { a: a2, b: q.b - c * T, strict: q.strict }; });
      if (!constOk(moved)) return null;
      live = moved.filter((q) => q.a.some((x) => Math.abs(x) > 1e-12));
      const one = zeros(); act.forEach((b) => (one[b] = 1));
      live.push({ a: one, b: T, strict: false, fixed: true }, { a: one.map((x) => -x), b: -T, strict: false, fixed: true });
    }
  }
  return { st, ineqs: reduce(live) };
}

const keyOf = (S: St) => S.st.join("") + "|" + S.ineqs.map((q) => q.a.slice(0, L).map((x) => (Math.round(x * 1e6) / 1e6).toString()).join(",") + (q.strict ? "<" : "≤") + Math.round(q.b * 1e6) / 1e6).sort().join(";");

// 방향 열쇠 — {−1, 0, 1}^k(지금 시험 셈)와, 면 방향의 무리(The Small Share Rule 3 이 만드는 방향까지)
const gcd = (x: number, y: number): number => (y === 0 ? Math.abs(x) : gcd(y, x % y));
const prim = (v: number[]) => { const g = v.reduce((x, y) => gcd(x, y), 0) || 1; return v.map((x) => x / g); };
const D1: number[][] = []; { const rec = (v: number[]) => { if (v.length === L) { if (v.some((x) => x)) D1.push(v); return; } for (const x of [-1, 0, 1]) rec([...v, x]); }; rec([]); }
const RICH: number[][] = []; { const seen = new Set<string>(); const rec = (v: number[]) => { if (v.length === L) { if (!v.some((x) => x)) return; const w = prim(v); const k = w.join(","); if (!seen.has(k)) { seen.add(k); RICH.push(w); } return; } for (let x = -3; x <= 3; x++) rec([...v, x]); }; rec([]); }
const supportKey = (S: St, dirs: number[][]) => {
  const active = S.ineqs; // 끝난 축은 계수가 0 — 그 방향의 값도 0 으로 같다
  return S.st.join("") + "|" + dirs.map((v) => { const obj = [...v, ...new Array(L).fill(0)]; const hc = lpOver(active, obj, 0), ho = lpOver(active, obj, 1e-6); return `${Math.round(hc * 1e5) / 1e5}${hc - ho < 1e-7 ? "]" : ")"}`; }).join(",");
};

function choices(stat: number, unit: Unit): number[] {
  if (stat === 3) return [0];
  if (stat === 0) return unit.lastOfEnd ? [0, 1] : [0, 1, 2, 3];
  const go = unit.lastOfEnd ? [5] : [4, 5];
  return interim ? go : [0, ...go];
}

// 처음에는 아무 The Belt Line 도 싣지 않았다 — 축이 모두 0
const rootIneqs: Ineq[] = [...Array(L).keys()].map((b) => { const a2 = zeros(); a2[b] = 1; return { a: a2, b: 0, strict: false }; });
let level = new Map<string, { count: number; S: St }>([["root", { count: 1, S: { st: new Array(2 * L).fill(0), ineqs: rootIneqs } }]]);
const sizes: number[] = [], d1Sizes: number[] = [], d1Merged: number[] = [];
for (let t = 0; t < U; t++) {
  const unit = units[t], e = unit.end === "c" ? 0 : 1;
  const next = new Map<string, { count: number; S: St }>();
  for (const { count, S } of level.values()) {
    const opts = [...Array(L).keys()].map((b) => choices(S.st[2 * b + e], unit));
    let combos: number[][] = [[]];
    for (const o of opts) combos = combos.flatMap((c) => o.map((k) => [...c, k]));
    for (const codes of combos) {
      if (interim) { // 두 끝에서 같은 차례
        let bad = false;
        for (let b = 1; b < L && !bad; b++) {
          if (!(S.st[2 * b + e] === 0 && codes[b] !== 0)) continue;
          const ps = S.st[2 * (b - 1) + e], pk = codes[b - 1];
          if (!(ps === 3 || pk === 1 || pk === 5)) bad = true;
        }
        if (bad) continue;
      }
      const nst = statusAfter(S.st, e, codes);
      if (unit.lastOfEnd && [...Array(L).keys()].some((b) => nst[2 * b + e] !== 3)) continue;
      const T = view(S, t, codes);
      if (!T) continue;
      const key = keyOf(T);
      const ex = next.get(key);
      if (ex) ex.count += count; else next.set(key, { count, S: T });
    }
  }
  level = next;
  sizes.push(level.size);
  // {−1, 0, 1} 열쇠로 다시 묶는다 — 마지막 Unit 뒤는 점 하나라 건너뛴다
  if (compare && t < U - 1) {
    const groups = new Map<string, Set<string>>();
    const byD1 = new Map<string, string[]>();
    for (const [ek, { S }] of level.entries()) { const k1 = supportKey(S, D1); let g = byD1.get(k1); if (!g) byD1.set(k1, (g = [])); g.push(ek); }
    if (a.includes("debug")) { let shown = 0; for (const g of byD1.values()) if (g.length > 1 && shown++ < 2) console.log(`Unit ${t + 1}:\n  ` + g.join("\n  ")); }
    for (const { S } of level.values()) {
      const k1 = supportKey(S, D1);
      let g = groups.get(k1); if (!g) groups.set(k1, (g = new Set()));
      g.add(supportKey(S, RICH));
    }
    d1Sizes.push(groups.size);
    d1Merged.push([...groups.values()].filter((g) => g.size > 1).length);
  }
}
let total = 0; for (const { count } of level.values()) total += count;

let reference: number | string = "견주지 않음";
if (check) {
  const keep = (s: VisitSequence) => !interim || s.contiguous;
  const spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
  const ctx = stateCtx(spec, visitSequences(M).filter(keep), visitSequences(N).filter(keep), { lastChild: true, lastParent: true, sameOrder: interim, adjacent: false, amount: true });
  const lv = forward(ctx, L), dn = backward(ctx, lv);
  let n = 0; const picked: (typeof ctx.options)[number][] = [];
  const walk = (k: number, s: Parameters<typeof ctx.step>[0]) => {
    for (const o of ctx.options) {
      const t2 = ctx.step(s, o);
      if (!t2 || !dn[k + 1].get(ctx.keyOf(t2))) continue;
      picked[k] = o;
      if (k === L - 1) { if (sharesHold(spec, picked.map((x) => ({ child: x.c.seq, parent: x.p.seq })))) n++; } else walk(k + 1, t2);
    }
  };
  walk(0, ctx.root);
  reference = n;
}
console.log(JSON.stringify({
  board: `${N}×${d} / ${M}×${p} · cap ${cap} · L ${L} · interim ${interim ? "켬" : "끔"}`,
  exactStates: sizes.slice(0, -1), maxExact: Math.max(...sizes.slice(0, -1)),
  ...(compare ? { d1States: d1Sizes, maxD1: Math.max(...d1Sizes), d1Merged } : {}), passing: total, reference, ms: Date.now() - t0,
}));
