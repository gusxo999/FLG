/**
 * **시험 전용 잣대(2026-12-07)** — 앱은 이 셈을 부르지 않는다(경우의 수 식 초안 1 의 뼈대 `../make/build.ts` 로 바꿨다). 식의 값을 대조하는 시험과 배열 시험만 부른다 — [types.ts](./types.ts) 머리말.
 *
 * The State 의 양의 영역 — The Belt Line 마다의 양이 함께 될 수 있는 곳을 정확한 부등식으로 적는다(docs/auto-layout/lineTable/The-State.md §8).
 *
 * 축은 The Belt Line 마다 하나다(The child 쪽을 보는 동안은 실린 양, The parent 쪽을 보는 동안은 아직 집히지 않은 양). 머신 하나를 볼 때
 * 그 머신의 몫을 모르는 수로 넣었다가 지운다(Fourier–Motzkin) — 방향 목록을 미리 정하지 않는다. *The Small Share Rule 3* 이 The Belt Line 셋 이상을
 * 한 머신에서 묶으면 면의 방향이 {−1, 0, 1} 밖으로 나가기 때문이다(The-State.md §8 의 유도).
 * 부등식마다 열림(<) · 닫힘(≤)을 든다 — 들르는 머신은 0 보다 많이 주고받기 때문이다(The-State §1.2).
 * 같은 영역이 같은 부등식으로 적혀야 같은 The State 로 묶인다 — 군더더기를 지우고 크기를 맞춰 열쇠를 만든다. 영역이 모든 축으로 펼쳐지지 않으면
 * (늘 같음으로 지켜지는 부등식이 있으면) 군더더기 없는 적기가 하나로 정해지지 않아, 늘 같음을 한 꼴로 맞춘 뒤 적는다([canonical] · docs/auto-layout/lineTable/The-Region-Building.md §4).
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

/** lpOver 와 같다 — skip 째 부등식만 빼고, 부등식 목록을 복사하지 않는다(군더더기 확인이 부등식마다 부른다) */
function lpWithout(ineqs: readonly Ineq[], skip: number, obj: readonly number[], n: number, shrink: number): number {
  const A: number[][] = [], b: number[] = [];
  for (let i = 0; i < ineqs.length; i++) {
    if (i === skip) continue;
    const q = ineqs[i];
    A.push(q.a.length === n ? (q.a as number[]) : q.a.slice(0, n));
    b.push(q.b - (q.strict ? shrink : 0));
  }
  return lpMax(A, b, obj.length === n ? obj : obj.slice(0, n));
}

/** 열린 부등식까지 지키는 점이 있나 */
export const feasibleOpen = (ineqs: readonly Ineq[], n: number) => lpOver(ineqs, new Array(n).fill(0), n, SHRINK) > -Infinity;

/** 계수가 모두 0 인 부등식이 어기지 않나(0 ≤ b · 0 < b) */
export const constOk = (ineqs: readonly Ineq[]) =>
  ineqs.every((q) => q.a.some((x) => !isZero(x)) || (q.strict ? 0 < q.b - TOL : 0 <= q.b + TOL));

const popcount = (h: readonly number[]) => {
  let c = 0;
  for (let x of h) { x -= (x >>> 1) & 0x55555555; x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); c += (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; }
  return c;
};

/**
 * 모르는 수 여럿을 차례로 지운다(Fourier–Motzkin) — 부등식마다 처음 부등식 몇 개를 더해 나왔나를 들고 다니며, k 개를 지운 뒤 처음 부등식 k + 1 개보다
 * 많이를 더해 나올 부등식은 짓지 않는다(Chernikov 규칙). 모르는 수 k 개를 없애는 더하기는 식 k 개를 맞추는 일이라, 그보다 많이를 쓴 더하기는 더 적은
 * 수를 쓴 더하기들의 합으로 나뉘고 그것들은 다 지어진다 — 짓지 않은 것은 지어진 것들이 이미 지키게 한다. 열린 처음 부등식을 쓴 것을 짓지 않아도, 그 부등식에
 * 곱한 수가 0 보다 크니 나눈 더하기 가운데 그것을 쓰는 것이 있어 열림도 남는다(docs/auto-layout/lineTable/The-Region-Building.md §2).
 */
export function eliminateAll(ineqs: readonly Ineq[], vars: readonly number[]): Ineq[] {
  const W = Math.max(1, Math.ceil(ineqs.length / 32));
  let cur = ineqs.map((q, i) => { const h = new Array<number>(W).fill(0); h[i >> 5] |= 1 << (i & 31); return { q, h }; });
  let k = 0;
  for (const v of vars) {
    k++;
    const pos: typeof cur = [], neg: typeof cur = [], out: typeof cur = [];
    for (const e of cur) (e.q.a[v] > 1e-12 ? pos : e.q.a[v] < -1e-12 ? neg : out).push(e);
    for (const P of pos) for (const Q of neg) {
      const h = P.h.map((x, i) => x | Q.h[i]);
      if (popcount(h) > k + 1) continue;
      const fp = 1 / P.q.a[v], fq = -1 / Q.q.a[v];
      const a = P.q.a.map((x, i) => x * fp + Q.q.a[i] * fq);
      a[v] = 0;
      out.push({ q: { a, b: P.q.b * fp + Q.q.b * fq, strict: P.q.strict || Q.q.strict }, h });
    }
    cur = out;
  }
  return cur.map((e) => e.q);
}

/**
 * 군더더기를 지운다 — 앞 n 축 위에서. 크기는 가장 큰 계수의 크기를 1 로 맞추고, 방향이 같은 것은 끝이 가장 좁은 하나만 남긴다(끝이 같으면 열림이 이긴다 —
 * 좁은 것을 지키면 넓은 것은 늘 지켜진다). 그다음 닫힌 것은 남은 것들의 닫힌 셈이 그 끝을 넘지 못하면, 열린 것은 남은 것들(열린 것은 좁혀서)이 그 끝에
 * 닿지도 못하면 지운다.
 */
export function reduce(ineqs: readonly Ineq[], n: number): Ineq[] {
  const byDir = new Map<string, Ineq>();
  const fixed = ineqs.filter((q) => q.fixed);
  for (const q of ineqs) {
    if (q.fixed) continue;
    let s = 0;
    for (let i = 0; i < n; i++) s = Math.max(s, Math.abs(q.a[i]));
    if (s < 1e-12) continue;
    const a = q.a.slice(0, n).map((x) => x / s), b = q.b / s;
    const dir = a.map((x) => Math.round(x * 1e9)).join(",");
    const e = byDir.get(dir);
    if (!e) byDir.set(dir, { a, b, strict: q.strict });
    else if (b < e.b - 1e-9) { e.b = b; e.strict = q.strict; }
    else if (Math.abs(b - e.b) <= 1e-9) e.strict = e.strict || q.strict;
  }
  const list = [...byDir.values(), ...fixed];
  for (let i = 0; i < list.length; ) {
    const q = list[i];
    if (q.fixed) { i++; continue; }
    const m = lpWithout(list, i, q.a, n, q.strict ? SHRINK : 0);
    const drop = m === -Infinity ? false : q.strict ? m < q.b - 1e-9 : m <= q.b + TOL;
    if (drop) list.splice(i, 1); else i++;
  }
  return list;
}

/**
 * 같은 영역은 한 가지로 적는다 — 군더더기를 지운 뒤 늘 같음(영역 위에서 가장 작은 값이 끝과 같은 닫힌 부등식)을 찾아 한 꼴(기약 행 사다리꼴 — 같은
 * 평면이면 늘 같은 식)로 맞추고, 그 꼴의 축(각 행의 첫 축)을 나머지 부등식에서 지운다. 지운 축이 0 이상인 것도 부등식으로 옮긴다. 남은 축으로는 영역이
 * 모든 방향으로 펼쳐져 군더더기 없는 적기가 크기를 빼고 하나다(다면체의 알려진 사실 — 면마다 부등식 하나). 늘 같음은 `fixed` 쌍으로 든다.
 * 영역(점의 모음)은 바뀌지 않는다 — 부등식을 같은 평면 위에서 바꿔 적거나 군더더기를 지울 뿐이다. 열림 · 닫힘만 다른 두 영역은 다른 영역이라 묶지 않는다.
 */
export function canonical(ineqs: readonly Ineq[], n: number): Ineq[] {
  const list = reduce(ineqs, n);
  const eq: Ineq[] = [], rest: Ineq[] = [];
  for (const q of list) {
    if (q.strict) { rest.push(q); continue; }
    const lo = -lpOver(list, q.a.map((x) => -x), n);
    (lo >= q.b - TOL ? eq : rest).push(q);
  }
  if (!eq.length) return list;
  // 기약 행 사다리꼴 — 축 차례로 첫 축을 1 로 맞추고 다른 행에서 지운다
  const rows = eq.map((q) => [...q.a.slice(0, n), q.b]);
  const piv: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < rows.length; c++) {
    let best = r;
    for (let i = r + 1; i < rows.length; i++) if (Math.abs(rows[i][c]) > Math.abs(rows[best][c])) best = i;
    if (Math.abs(rows[best][c]) < 1e-9) continue;
    [rows[r], rows[best]] = [rows[best], rows[r]];
    const f = rows[r][c];
    rows[r] = rows[r].map((x) => x / f);
    for (let i = 0; i < rows.length; i++) {
      if (i === r || Math.abs(rows[i][c]) < 1e-15) continue;
      const g = rows[i][c];
      rows[i] = rows[i].map((x, j) => { const y = x - g * rows[r][j]; return Math.abs(y) < 1e-10 ? 0 : y; });
    }
    piv.push(c); r++;
  }
  const E = rows.slice(0, r);
  const sub = (a: readonly number[], b: number) => {
    const a2 = a.slice(0, n); let b2 = b;
    E.forEach((row, k) => {
      const c = a2[piv[k]];
      if (Math.abs(c) < 1e-15) return;
      for (let j = 0; j < n; j++) a2[j] -= c * row[j];
      b2 -= c * row[n];
    });
    for (const p of piv) a2[p] = 0;
    return { a: a2.map((x) => (Math.abs(x) < 1e-10 ? 0 : x)), b: b2 };
  };
  const others: Ineq[] = rest.map((q) => ({ ...sub(q.a, q.b), strict: q.strict }));
  for (const p of piv) { const a = new Array<number>(n).fill(0); a[p] = -1; others.push({ ...sub(a, 0), strict: false }); } // 지운 축 ≥ 0
  const live = others.filter((q) => q.a.some((x) => !isZero(x)));
  const fixed = E.flatMap((row): Ineq[] => [
    { a: row.slice(0, n), b: row[n], strict: false, fixed: true },
    { a: row.slice(0, n).map((x) => (x === 0 ? 0 : -x)), b: -row[n], strict: false, fixed: true },
  ]);
  return [...fixed, ...reduce(live, n)];
}

/** 열쇠 — 부등식마다 계수 · 끝을 반올림해 글로 쓰고 줄 세운다 */
export const keyOfIneqs = (ineqs: readonly Ineq[], n: number) =>
  ineqs.map((q) => q.a.slice(0, n).map((x) => Math.round(x * 1e6) / 1e6).join(",") + (q.strict ? "<" : "≤") + Math.round(q.b * 1e6) / 1e6).sort().join(";");
