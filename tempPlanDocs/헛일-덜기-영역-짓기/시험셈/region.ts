/** 시험셈 — src/autoLayout/lineTable/make/region.ts(2026-11-27)에 헛일 덜기의 스위치를 단 사본. 스위치를 다 끄면 원래 셈과 같다 */
import { lpMax } from "../../../src/autoLayout/lineTable/lp";
export interface Ineq { a: number[]; b: number; strict: boolean; fixed?: boolean; h?: number[] }
/** num: 같은 꼴 찾기를 수로 · dir: 같은 방향이면 좁은 끝만 · cher: 몇 개에서 나왔나로 군더더기를 미리 · nocopy: reduce 에서 배열을 복사하지 않는다 · lastFeas: 마지막 Unit 앞에서는 해가 있나만 */
export const OPT = { num: false, dir: false, cher: false, nocopy: false, lastFeas: false };
export const C = { lp: 0, fmOut: 0 };
const TOL = 1e-7;
const SHRINK = 1e-6;
const isZero = (x: number) => Math.abs(x) < 1e-12;
export function lpOver(ineqs: readonly Ineq[], obj: readonly number[], n: number, shrink = 0): number {
  C.lp++;
  return lpMax(ineqs.map((q) => q.a.slice(0, n)), ineqs.map((q) => q.b - (q.strict ? shrink : 0)), obj.slice(0, n));
}
function lpSkip(ineqs: readonly Ineq[], skip: number, obj: readonly number[], n: number, shrink: number): number {
  C.lp++;
  const A: number[][] = [], b: number[] = [];
  for (let i = 0; i < ineqs.length; i++) if (i !== skip) { const q = ineqs[i]; A.push(q.a.length === n ? q.a : q.a.slice(0, n)); b.push(q.b - (q.strict ? shrink : 0)); }
  return lpMax(A, b, obj.length === n ? obj : obj.slice(0, n));
}
export const feasibleOpen = (ineqs: readonly Ineq[], n: number) => lpOver(ineqs, new Array(n).fill(0), n, SHRINK) > -Infinity;
export const constOk = (ineqs: readonly Ineq[]) =>
  ineqs.every((q) => q.a.some((x) => !isZero(x)) || (q.strict ? 0 < q.b - TOL : 0 <= q.b + TOL));
export function eliminate(ineqs: readonly Ineq[], v: number): Ineq[] {
  const pos: Ineq[] = [], neg: Ineq[] = [], out: Ineq[] = [];
  for (const q of ineqs) (q.a[v] > 1e-12 ? pos : q.a[v] < -1e-12 ? neg : out).push(q);
  for (const P of pos) for (const Q of neg) {
    const fp = 1 / P.a[v], fq = -1 / Q.a[v];
    const a = P.a.map((x, i) => x * fp + Q.a[i] * fq);
    a[v] = 0;
    out.push({ a, b: P.b * fp + Q.b * fq, strict: P.strict || Q.strict });
  }
  return out;
}
const pop = (h: number[]) => { let c = 0; for (let x of h) { x = x - ((x >>> 1) & 0x55555555); x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); c += (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; } return c; };
/** 모르는 수 여럿을 차례로 지운다 — cher 면 Chernikov: k 개를 지운 뒤 처음 부등식 k + 1 개보다 많이에서 나온 것은 군더더기라 짓지 않는다 */
export function eliminateAll(ineqs: readonly Ineq[], vars: readonly number[]): Ineq[] {
  let cur: Ineq[] = [...ineqs];
  if (!OPT.cher) { for (const v of vars) cur = eliminate(cur, v); C.fmOut += cur.length; return cur; }
  const W = Math.max(1, Math.ceil(cur.length / 32));
  cur = cur.map((q, i) => { const h = new Array<number>(W).fill(0); h[i >> 5] |= 1 << (i & 31); return { ...q, h }; });
  let k = 0;
  for (const v of vars) {
    k++;
    const pos: Ineq[] = [], neg: Ineq[] = [], out: Ineq[] = [];
    for (const q of cur) (q.a[v] > 1e-12 ? pos : q.a[v] < -1e-12 ? neg : out).push(q);
    for (const P of pos) for (const Q of neg) {
      const h = P.h!.map((x, i) => x | Q.h![i]);
      if (pop(h) > k + 1) continue;
      const fp = 1 / P.a[v], fq = -1 / Q.a[v];
      const a = P.a.map((x, i) => x * fp + Q.a[i] * fq);
      a[v] = 0;
      out.push({ a, b: P.b * fp + Q.b * fq, strict: P.strict || Q.strict, h });
    }
    cur = out;
  }
  C.fmOut += cur.length;
  return cur.map(({ h, ...q }) => q);
}
export function reduce(ineqs: readonly Ineq[], n: number): Ineq[] {
  const norm = new Map<string, Ineq>();
  const fixed = ineqs.filter((q) => q.fixed);
  for (const q of ineqs) {
    if (q.fixed) continue;
    let s = 0; for (let i = 0; i < n; i++) s = Math.max(s, Math.abs(q.a[i]));
    if (s < 1e-12) continue;
    const a = q.a.slice(0, n).map((x) => x / s), b = q.b / s;
    const dirKey = OPT.num ? a.map((x) => Math.round(x * 1e9)).join(",") : a.map((x) => x.toFixed(9)).join(",");
    const key = OPT.dir ? dirKey : dirKey + "|" + (OPT.num ? Math.round(b * 1e9) : b.toFixed(9));
    const e = norm.get(key);
    if (!e) { norm.set(key, { a, b, strict: q.strict }); continue; }
    if (!OPT.dir) { e.strict = e.strict || q.strict; continue; }
    if (b < e.b - 1e-9) { e.b = b; e.strict = q.strict; } else if (Math.abs(b - e.b) <= 1e-9) e.strict = e.strict || q.strict;
  }
  let list = [...norm.values(), ...fixed];
  for (let i = 0; i < list.length; ) {
    const q = list[i];
    if (q.fixed) { i++; continue; }
    const m = OPT.nocopy ? lpSkip(list, i, q.a, n, q.strict ? SHRINK : 0) : lpOver(list.filter((_, j) => j !== i), q.a, n, q.strict ? SHRINK : 0);
    const drop = m === -Infinity ? false : q.strict ? m < q.b - 1e-9 : m <= q.b + TOL;
    if (drop) list.splice(i, 1); else i++;
  }
  return list;
}
export const keyOfIneqs = (ineqs: readonly Ineq[], n: number) =>
  ineqs.map((q) => q.a.slice(0, n).map((x) => Math.round(x * 1e6) / 1e6).join(",") + (q.strict ? "<" : "≤") + Math.round(q.b * 1e6) / 1e6).sort().join(";");
