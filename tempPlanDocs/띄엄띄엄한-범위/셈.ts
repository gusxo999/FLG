/**
 * 자리 사이에 넘기는 것(이름 미정)으로 셈하는 스크래치 셈 — 앱의 기본(*이어진 번호* · *두 끝에서 같은 차례*)에서만.
 *
 * 자리 사이에 넘기는 것 = 이산값인 경계 + 이어진 값의 영역.
 *   이산값인 경계 — 끝마다 마지막 The Belt Line 이 끝나는 머신 번호(`cb` · `pb`)와, 그 머신을 이미 마지막이 아닌 채 들른 The Belt Line 이 있나(`nlC` · `nlP`)
 *   이어진 값의 영역 — (T, s) 가 될 수 있는 곳. T = 1 ~ k 자리 The Belt Line 의 The Amount 를 더한 값, s = 경계의 The child 를 1 ~ k 자리가 쓴 양.
 *                      여덟 방향(±T · ±s · ±(T + s) · ±(T − s))의 끝 값으로 적는다 — 영역이 이 꼴이 아니면 넉넉하게 적혀 판정이 틀린다(견줌이 잡는다).
 * 판정하는 The Rule — The Small Share Rule 1 · 2 와 두 The Interim Rule 은 경계에서, 세 The Rule(*The parent 는 모두 다 받는다* ·
 * *The child 한 대는 낼 수 있는 The Amount 까지* · *The Belt Line 하나는 The Belt Line Cap 까지*)은 영역에서. The Small Share Rule 3 은 꺼낸 하나에 선형 계획법으로(지금 셈과 같다).
 *
 * argv: N d M p cap L [all] [check]
 *   all   — 다 지키는 경우를 모두 꺼내 The Small Share Rule 3 까지 센다(작은 판만)
 *   check — 지금 셈(make/)과 견준다: 세 The Rule 까지 지키는 수 · 꺼낸 하나
 */
import { visitSequences } from "../../src/autoLayout/lineTable/make/visit";
import { lpMax } from "../../src/autoLayout/lineTable/lp";
import { sharesHold } from "../../src/autoLayout/lineTable/make/amount";
import { stateCtx } from "../../src/autoLayout/lineTable/make/state";

const args = process.argv.slice(2);
const [N, d, M, p, cap, L] = args.slice(0, 6).map(Number);
const ALL = args.includes("all"), CHECK = args.includes("check");
const EPS = 1e-6;
const CS = visitSequences(M).filter((s) => s.contiguous), PS = visitSequences(N).filter((s) => s.contiguous);
type Seq = (typeof CS)[number];
interface Opt { c: Seq; p: Seq; idx: number }
const options: Opt[] = [];
for (const c of CS) for (const q of PS) options.push({ c, p: q, idx: options.length });

interface St { cb: number; pb: number; nlC: boolean; nlP: boolean; oct: number[] }
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
const root: St = { cb: 0, pb: 0, nlC: false, nlP: false, oct: [0, 0, 0, 0, 0, 0, 0, 0] };
const r9 = (x: number) => Math.round(x * 1e9) / 1e9;
const keyOf = (s: St) => `${s.cb},${s.pb},${+s.nlC},${+s.nlP}|${s.oct.join(",")}`;
let lpCalls = 0;

// 변수: 0 T · 1 s · 2 T2 · 3 s2 · 4 yTop · 5 inter
function step(st: St, o: Opt): St | null {
  const ca = o.c.min, cbn = o.c.max, pa = o.p.min, pbn = o.p.max;
  if (ca < st.cb || pa < st.pb) return null; // 두 끝에서 같은 차례
  if (pa > st.pb + 1) return null; // 건너뛴 The parent 는 아무 데서도 받지 못한다
  const shC = st.cb > 0 && ca === st.cb, shP = st.pb > 0 && pa === st.pb;
  if (shC && st.nlC && o.c.last !== ca) return null; // The Small Share Rule 1 — 경계 머신을 마지막이 아닌 채 들르는 것이 둘
  if (shP && st.nlP && o.p.last !== pa) return null; // The Small Share Rule 2
  const nlC = cbn === ca && shC ? st.nlC : o.c.last !== cbn;
  const nlP = pbn === pa && shP ? st.nlP : o.p.last !== pbn;
  const A: number[][] = [], b: number[] = [];
  const row = (coef: [number, number][], rhs: number) => { const r = [0, 0, 0, 0, 0, 0]; for (const [j, x] of coef) r[j] += x; A.push(r); b.push(rhs); };
  const eq = (coef: [number, number][], rhs: number) => { row(coef, rhs); row(coef.map(([j, x]) => [j, -x]), -rhs); };
  DIRS.forEach(([a, c], i) => row([[0, a], [1, c]], st.oct[i]));
  // The parent 쪽 — 앞 자리의 경계 머신을 나눠 가지면 앞이 다 받지 않았다 · 아니면 다 받았다
  if (shP) row([[0, 1]], d * st.pb - EPS); else row([[0, -1]], -d * st.pb);
  row([[2, -1], [0, 1]], -EPS); row([[2, 1], [0, -1]], cap); // The Amount = T2 − T ∈ [ε, Cap]
  row([[2, -1]], -(d * (pbn - 1) + EPS)); row([[2, 1]], d * pbn); // 새 경계 The parent 를 0 보다 많이 · d 까지
  // The child 쪽
  if (ca === cbn) {
    if (shC) eq([[3, 1], [1, -1], [2, -1], [0, 1]], 0); else eq([[3, 1], [2, -1], [0, 1]], 0);
    row([[3, 1]], p); row([[4, 1]], 0); row([[5, 1]], 0);
  } else {
    const nInt = cbn - ca - 1;
    row([[4, -1]], -EPS);
    if (shC) row([[4, 1], [1, 1]], p); else row([[4, 1]], p);
    row([[5, -1]], -nInt * EPS); row([[5, 1]], nInt * p);
    row([[3, -1]], -EPS); row([[3, 1]], p);
    eq([[2, 1], [0, -1], [4, -1], [5, -1], [3, -1]], 0);
  }
  const oct: number[] = [];
  for (const [a, c] of DIRS) {
    lpCalls++;
    const v = lpMax(A, b, [0, 0, a, c, 0, 0]);
    if (v === -Infinity) return null;
    oct.push(r9(v));
  }
  return { cb: cbn, pb: pbn, nlC, nlP, oct };
}
const accepts = (s: St) => s.pb === N && s.oct[0] >= N * d - 1e-7;

// 경계에서 붙일 수 있는 것만 미리 고른다(번호가 작은 차례는 그대로)
const byStart = new Map<string, Opt[]>();
const optsFrom = (s: St) => {
  const key = `${s.cb},${s.pb}`;
  let list = byStart.get(key);
  if (!list) { list = options.filter((o) => o.c.min >= s.cb && o.p.min >= s.pb && o.p.min <= s.pb + 1); byStart.set(key, list); }
  return list;
};

const t0 = Date.now();
type Level = Map<string, { count: number; s: St }>;
const levels: Level[] = [new Map([[keyOf(root), { count: 1, s: root }]])];
const memo: Map<string, St | null>[] = [];
for (let k = 0; k < L; k++) {
  const next: Level = new Map();
  const m = new Map<string, St | null>();
  for (const [key, { count, s }] of levels[k]) {
    for (const o of optsFrom(s)) {
      const t = step(s, o);
      m.set(`${key}#${o.idx}`, t);
      if (!t) continue;
      const kt = keyOf(t), e = next.get(kt);
      if (e) e.count += count; else next.set(kt, { count, s: t });
    }
  }
  memo.push(m);
  levels.push(next);
}
// 뒤에서부터 — 끝까지 가서 세 The Rule 까지 지키는 경우의 수
const down: Map<string, number>[] = Array.from({ length: L + 1 }, () => new Map());
for (const [key, { s }] of levels[L]) if (accepts(s)) down[L].set(key, 1);
for (let k = L - 1; k >= 0; k--) {
  for (const [key, { s }] of levels[k]) {
    let n = 0;
    for (const o of optsFrom(s)) { const t = memo[k].get(`${key}#${o.idx}`); if (t) n += down[k + 1].get(keyOf(t)) ?? 0; }
    if (n) down[k].set(key, n);
  }
}
const passA = down[0].get(keyOf(root)) ?? 0;
const tCount = Date.now() - t0;

// 꺼낸다 — 끝까지 가는 것만 따라 번호가 작은 것부터, The Small Share Rule 3 은 꺼낸 하나에
const picked: Opt[] = [];
let first: Opt[] | null = null, tries = 0, passB = 0;
const walk = (k: number, s: St): boolean => {
  const key = keyOf(s);
  for (const o of optsFrom(s)) {
    const t = memo[k].get(`${key}#${o.idx}`);
    if (!t || !down[k + 1].get(keyOf(t))) continue;
    picked[k] = o;
    if (k === L - 1) {
      tries++;
      if (sharesHold({ parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap }, picked.map((x) => ({ child: x.c.seq, parent: x.p.seq })))) {
        passB++; if (!first) first = [...picked];
        if (!ALL) return true;
      }
    } else if (walk(k + 1, t)) return true;
  }
  return false;
};
if (passA) walk(0, root);
const tAll = Date.now() - t0;
const fmt = (ls: Opt[] | null) => (ls ? ls.map((x, i) => `L${i + 1} c[${x.c.seq}] p[${x.p.seq}]`).join(" · ") : "없음");
console.log(`spec parent ${N}x${d} child ${M}x${p} cap ${cap} L=${L} · options/position ${options.length}`);
console.log(`states per level ${levels.slice(1).map((m) => m.size).join(" / ")} · pass(three rules) ${passA} · ${ALL ? `pass(all) ${passB}` : `first after ${tries} tries`} · count ${tCount} ms · total ${tAll} ms · LP ${lpCalls} · rss ${Math.round(process.memoryUsage().rss / 1e6)}MB`);
console.log(`first: ${fmt(first)}`);

if (first) {
  // 꺼낸 하나를 지금 셈의 The Belt Line 사이 판정으로 다시 확인(세 The Rule 은 위 sharesHold 가 확인했다)
  const ctx = stateCtx({ parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap }, CS, PS, { lastChild: true, lastParent: true, sameOrder: true, adjacent: true, amount: false });
  let s: Parameters<typeof ctx.step>[0] | null = ctx.root;
  for (const o of first as Opt[]) { s = s && ctx.step(s, ctx.options.find((x) => x.c === o.c && x.p === o.p)!); }
  console.log(`first re-checked by The State's between-line rules: ${s ? "ok" : "VIOLATES"}`);
}
if (CHECK) {
  const { makeItemLink } = await import("../../src/autoLayout/lineTable/make/build");
  const r = makeItemLink({ itemLink: "x", childModule: "c", parentModule: "p", spec: { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap } }, undefined, undefined, { maxBeltLineCount: L });
  const ref = r.remaining.find((x) => x.beltLineCount === L && x.rule === "lineCap")?.confirmedCount;
  const refFirst = r.beltLineCount === L ? r.candidate!.lines.map((l, i) => `L${i + 1} c[${l.child}] p[${l.parent}]`).join(" · ") : `(지금 셈은 The Belt Line ${r.beltLineCount} 에서 꺼냄)`;
  console.log(`reference: pass(three rules) ${ref} · first ${refFirst} · same count ${ref === passA} · same first ${refFirst === fmt(first)}`);
}
