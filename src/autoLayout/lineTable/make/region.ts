/**
 * The State 의 양의 영역 — The Belt Line 마다의 양이 함께 될 수 있는 곳을 정확한 부등식으로 적는다(docs/auto-layout/lineTable/The-State.md §8).
 *
 * 축은 The Belt Line 마다 하나다(The child 쪽을 보는 동안은 실린 양, The parent 쪽을 보는 동안은 아직 집히지 않은 양). 머신 하나를 볼 때
 * 그 머신의 몫을 모르는 수로 넣었다가 지운다(Fourier–Motzkin) — 방향 목록을 미리 정하지 않는다. *The Small Share Rule 3* 이 The Belt Line 셋 이상을
 * 한 머신에서 묶으면 면의 방향이 {−1, 0, 1} 밖으로 나가기 때문이다(The-State.md §8 의 유도).
 * 부등식마다 열림(<) · 닫힘(≤)을 든다 — 들르는 머신은 0 보다 많이 주고받기 때문이다(The-State §1.2).
 * 같은 영역이 같은 부등식으로 적혀야 같은 The State 로 묶인다 — 군더더기를 지우고 크기를 맞춰 열쇠를 만든다.
 * 수는 부동소수점이다 — 받은 값(한 대의 양 · The Belt Line Cap)이 레시피에서 나와 정수 배율로 다 맞출 수 없다([lpMax] 도 부동소수점이다).
 */
import { lpMax } from "../lp";

/** 부등식 Σ a_i v_i ≤ b — strict 면 <. `fixed` 는 군더더기로 지우지 않는다(합이 정해진 평면) */
export interface Ineq { a: number[]; b: number; strict: boolean; fixed?: boolean }

const TOL = 1e-7;
/** 열린 부등식을 좁히는 폭 — 끝에 0 보다 많이로 닿나를 볼 때 */
const SHRINK = 1e-6;
const isZero = (x: number) => Math.abs(x) < 1e-12;

/** 앞 n 축만 쓰는 부등식들 위에서 obj 의 가장 큰 값(축 ≥ 0). shrink > 0 이면 열린 부등식을 그만큼 좁힌다. 해가 없으면 −∞ · 끝없으면 +∞ */
export function lpOver(ineqs: readonly Ineq[], obj: readonly number[], n: number, shrink = 0): number {
  return lpMax(ineqs.map((q) => q.a.slice(0, n)), ineqs.map((q) => q.b - (q.strict ? shrink : 0)), obj.slice(0, n));
}

/** 열린 부등식까지 지키는 점이 있나 */
export const feasibleOpen = (ineqs: readonly Ineq[], n: number) => lpOver(ineqs, new Array(n).fill(0), n, SHRINK) > -Infinity;

/** 계수가 모두 0 인 부등식이 어기지 않나(0 ≤ b · 0 < b) */
export const constOk = (ineqs: readonly Ineq[]) =>
  ineqs.every((q) => q.a.some((x) => !isZero(x)) || (q.strict ? 0 < q.b - TOL : 0 <= q.b + TOL));

/** 모르는 수 v 를 지운다(Fourier–Motzkin) — 둘을 더해 v 를 없앤 부등식은 둘 가운데 하나라도 열리면 열린다 */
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

/**
 * 군더더기를 지운다 — 앞 n 축 위에서. 같은 꼴은 하나로(열림이 이긴다). 닫힌 것은 남은 것들의 닫힌 셈이 그 끝을 넘지 못하면,
 * 열린 것은 남은 것들(열린 것은 좁혀서)이 그 끝에 닿지도 못하면 지운다. 크기는 가장 큰 계수의 크기를 1 로 맞춘다.
 */
export function reduce(ineqs: readonly Ineq[], n: number): Ineq[] {
  const norm = new Map<string, Ineq>();
  const fixed = ineqs.filter((q) => q.fixed);
  for (const q of ineqs) {
    if (q.fixed) continue;
    const s = Math.max(...q.a.slice(0, n).map(Math.abs));
    if (s < 1e-12) continue;
    const a = q.a.map((x) => x / s), b = q.b / s;
    const key = a.slice(0, n).map((x) => x.toFixed(9)).join(",") + "|" + b.toFixed(9);
    const e = norm.get(key);
    if (!e) norm.set(key, { a, b, strict: q.strict }); else e.strict = e.strict || q.strict;
  }
  let list = [...norm.values(), ...fixed];
  for (let i = 0; i < list.length; ) {
    const q = list[i];
    if (q.fixed) { i++; continue; }
    const rest = list.filter((_, j) => j !== i);
    const m = lpOver(rest, q.a, n, q.strict ? SHRINK : 0);
    const drop = m === -Infinity ? false : q.strict ? m < q.b - 1e-9 : m <= q.b + TOL;
    if (drop) list = rest; else i++;
  }
  return list;
}

/** 열쇠 — 부등식마다 계수 · 끝을 반올림해 글로 쓰고 줄 세운다 */
export const keyOfIneqs = (ineqs: readonly Ineq[], n: number) =>
  ineqs.map((q) => q.a.slice(0, n).map((x) => Math.round(x * 1e6) / 1e6).join(",") + (q.strict ? "<" : "≤") + Math.round(q.b * 1e6) / 1e6).sort().join(";");
