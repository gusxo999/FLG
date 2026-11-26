/**
 * 가설 시험 — k 자리까지 채운 것의 가장 작은 묶음(판정 A: The Belt Line 사이 The Rule + The Amount 의 세 The Rule)이
 * *자리 사이에 넘기는 것* = 이산값인 경계(마지막 The Belt Line 이 끝나는 머신 번호 · 그 머신을 이미 마지막이 아닌 채 들른 것이 있나)
 *   + 이어진 값의 범위(1 ~ k 자리의 Cumulative 가 될 수 있는 범위 — 경계 머신을 뒤 자리와 나눠 갖나에 따라 넷)
 * 만으로 정해지나. 정해지면 이 둘이 자리 사이에 넘기는 것의 표현이 된다.
 *
 * 잰다: (1) 채운 것 전부(뒤에 막힐 것까지)에서 이 표현이 몇 가지인가 — 앞에서부터 셈할 때 들고 갈 수
 *       (2) 같은 표현에 든 채운 것들의 가장 작은 묶음이 하나인가(막힘도 묶음 하나로) — 아니면 표현이 모자란다
 */
import { stateCtx } from "../../src/autoLayout/lineTable/make/state";
import { visitSequences } from "../../src/autoLayout/lineTable/make/visit";
import { lpMax } from "../../src/autoLayout/lineTable/lp";
import { sharesHold } from "../../src/autoLayout/lineTable/make/amount";

const [N, d, M, p, cap, L, KT] = process.argv.slice(2).map(Number);
const WITH_S = process.argv.includes("s");
/** B — 판정에 The Small Share Rule 3 까지 넣는다(꺼낸 하나에 확인하던 것) · 경계 머신을 들른 앞 자리 수를 함께 적는다 */
const B = process.argv.includes("B");
const spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
const CS = visitSequences(M).filter((s) => s.contiguous), PS = visitSequences(N).filter((s) => s.contiguous);
const ctx = stateCtx(spec, CS, PS, { lastChild: true, lastParent: true, sameOrder: true, adjacent: false, amount: true });
const DEAD = -1, EPS = 1e-6;
type S = Parameters<typeof ctx.step>[0];
const picked: { c: number[]; p: number[] }[] = [];
const internA = Array.from({ length: L }, () => new Map<string, number>());

/** 1 ~ k 자리의 Cumulative 가 될 수 있는 범위 — 경계의 The parent · The child 를 뒤 자리와 나눠 갖나(sp · sc)에 따라. 해가 없으면 "x" */
function cumRange(lines: { c: number[]; p: number[] }[], sp: boolean, sc: boolean): string {
  const bp = Math.max(...lines[lines.length - 1].p), bc = Math.max(...lines[lines.length - 1].c);
  const vars: [number, "c" | "p", number][] = [];
  lines.forEach((l, k) => { for (const i of l.c) vars.push([k, "c", i]); for (const j of l.p) vars.push([k, "p", j]); });
  const n = vars.length, A: number[][] = [], b: number[] = [];
  const row = (coef: (v: [number, "c" | "p", number]) => number, rhs: number) => { A.push(vars.map(coef)); b.push(rhs); };
  vars.forEach((_, j) => { const r = new Array(n).fill(0); r[j] = -1; A.push(r); b.push(-EPS); });
  lines.forEach((_, k) => {
    row((v) => (v[0] === k ? (v[1] === "c" ? 1 : -1) : 0), 0); row((v) => (v[0] === k ? (v[1] === "c" ? -1 : 1) : 0), 0);
    row((v) => (v[0] === k && v[1] === "p" ? 1 : 0), cap);
  });
  for (let j = 1; j <= bp; j++) {
    const has = vars.some((v) => v[1] === "p" && v[2] === j);
    if (!has) return "x";
    const f = (v: [number, "c" | "p", number]) => (v[1] === "p" && v[2] === j ? 1 : 0);
    if (j === bp && sp) row(f, d - EPS);
    else { row(f, d); row((v) => -f(v), -d); }
  }
  for (let i = 1; i <= bc; i++) {
    const f = (v: [number, "c" | "p", number]) => (v[1] === "c" && v[2] === i ? 1 : 0);
    if (!vars.some((v) => f(v))) continue;
    row(f, i === bc && sc ? p - EPS : p);
  }
  // B — The Small Share Rule 3 가운데 앞 자리들 안에서 정해지는 것: 한 머신을 들르는 앞 자리들에 마지막이 아닌 것이 하나면 그 몫 ≥ 나머지 몫
  const runOf = (end: "c" | "p", m: number) => lines.map((l, k) => (l[end].includes(m) ? k : -1)).filter((k) => k >= 0);
  const nonLastOf = (end: "c" | "p", m: number) => runOf(end, m).filter((k) => lines[k][end][lines[k][end].length - 1] !== m);
  const share = (k: number, end: "c" | "p", m: number) => (v: [number, "c" | "p", number]) => (v[0] === k && v[1] === end && v[2] === m ? 1 : 0);
  if (B) for (const end of ["c", "p"] as const) {
    for (let m = 1; m <= (end === "c" ? M : N); m++) {
      const ks = runOf(end, m), non = nonLastOf(end, m);
      if (ks.length < 2 || non.length !== 1) continue;
      for (const w of ks) if (w !== non[0]) row((v) => share(w, end, m)(v) - share(non[0], end, m)(v), 0);
    }
  }
  const obj = vars.map((v) => (v[1] === "p" ? 1 : 0));
  const hi = lpMax(A, b, obj);
  if (hi === -Infinity) return "x";
  const lo = -lpMax(A, b, obj.map((x) => -x));
  const r = (x: number) => (Math.round(x * 1e8) / 1e8).toString();
  if (!(sc || (B && sp)) || !WITH_S) return `${r(lo)}~${r(hi)}`;
  // Cumulative 아홉 점마다 c · x 의 가장 큰 값 — extra 는 더 둘 변수(w ≥ 몫들)의 행
  const at = (c: number[], extra: number[][] = [], extraB: number[] = []) => {
    const width = c.length, pad = (r0: number[]) => [...r0, ...new Array(width - r0.length).fill(0)];
    const pts: string[] = [];
    for (let j = 0; j <= 8; j++) {
      const t = lo + ((hi - lo) * j) / 8;
      const A2 = [...A.map(pad), pad(obj), pad(obj.map((x) => -x)), ...extra], b2 = [...b, t + 1e-9, -t + 1e-9, ...extraB];
      const m = lpMax(A2, b2, c);
      pts.push(m === -Infinity ? "x" : r(m));
    }
    return pts.join(",");
  };
  const parts: string[] = [];
  if (sc) {
    const sMin = vars.map((v) => (v[1] === "c" && v[2] === bc ? -1 : 0));
    parts.push(`s- ${at(sMin)}`);
    if (B) parts.push(`s+ ${at(sMin.map((x) => -x))}`);
  }
  if (B) for (const [end, on, bm] of [["p", sp, bp], ["c", sc, bc]] as const) {
    if (!on) continue;
    const ks = runOf(end, bm);
    if (ks.length < 2) continue;
    const non = nonLastOf(end, bm);
    if (non.length === 1) parts.push(`${end}u+ ${at(vars.map(share(non[0], end, bm)))}`);
    else { // 몫들의 가장 큰 값 w 의 가장 작은 값
      const c = [...new Array(n).fill(0), -1];
      const extra = ks.map((k) => [...vars.map(share(k, end, bm)), -1]);
      parts.push(`${end}w- ${at(c, extra, ks.map(() => 0))}`);
    }
  }
  return `${r(lo)}~${r(hi)}[${parts.join(" ")}]`;
}

const sigOf = (s: S) => {
  const st = s as unknown as { nlC: number; nlP: number; cMax: number; pMax: number };
  const lines = picked.slice(0, KT);
  const bd = `c${st.cMax}${(st.nlC >> (st.cMax - 1)) & 1 ? "*" : ""}|p${st.pMax}${(st.nlP >> (st.pMax - 1)) & 1 ? "*" : ""}`;
  const ranges = [[false, false], [true, false], [false, true], [true, true]].map(([sp, sc]) => cumRange(lines, sp, sc)).join(" ");
  const runC = lines.filter((l) => l.c.includes(st.cMax)).length, runP = lines.filter((l) => l.p.includes(st.pMax)).length;
  const run = B ? ` run c${runC} p${runP}` : "";
  return { bd, sig: `${bd}${run} ${ranges}` };
};

const sigClasses = new Map<string, Set<number>>();
const boundaries = new Set<string>();
let filled = 0, lpCount = 0;
const t0 = Date.now();

function walk(k: number, s: S): number {
  if (k === L) {
    const a = ctx.judge(s) === 3;
    if (!a || !B) return a ? 0 : DEAD;
    return sharesHold(spec, picked.slice(0, L).map((x) => ({ child: x.c, parent: x.p }))) ? 0 : DEAD;
  }
  const sig: number[] = [];
  for (const o of ctx.options) {
    const t = ctx.step(s, o);
    if (!t) { sig.push(DEAD); continue; }
    picked[k] = { c: o.c.seq, p: o.p.seq };
    sig.push(walk(k + 1, t));
  }
  if (k === 0) return 0;
  let cls = DEAD;
  if (!sig.every((x) => x === DEAD)) { const key = sig.join(","); cls = internA[k].get(key) ?? internA[k].set(key, internA[k].size).get(key)!; }
  if (k === KT) {
    filled++; lpCount += 8;
    const { bd, sig: sg } = sigOf(s);
    boundaries.add(bd);
    (sigClasses.get(sg) ?? sigClasses.set(sg, new Set()).get(sg)!).add(cls);
  }
  return cls;
}
walk(0, ctx.root);
const impure = [...sigClasses.entries()].filter(([, c]) => c.size > 1);
const liveSigs = [...sigClasses.entries()].filter(([, c]) => !c.has(DEAD) || c.size > 1).length;
console.log(`spec parent ${N}x${d} child ${M}x${p} cap ${cap} L=${L} · test at k=${KT} · ${Date.now() - t0} ms · LPs ${lpCount}`);
console.log(`filled prefixes ${filled} · discrete boundaries ${boundaries.size} · representations (boundary + Cumulative ranges) ${sigClasses.size} (live ${liveSigs}) · minimal classes ${internA[KT].size} · impure representations ${impure.length}`);
for (const [sg, c] of impure.slice(0, 5)) console.log(`  impure: ${sg} → classes ${[...c].join(",")}`);
