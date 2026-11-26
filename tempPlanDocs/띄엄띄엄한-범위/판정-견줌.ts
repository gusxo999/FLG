/**
 * 지금 The State 의 마지막 판정(`judge` — 세 The Rule 을 The Parent-Child Pair 로 판정)이, 경우 하나의 1 차식 부등식을
 * 선형 계획법으로 직접 푼 것과 같은가. The Small Share Rule 3 은 넣지 않는다(세 The Rule 만 견준다).
 * argv: N d M p cap L [all] — all 이면 judge 가 지운 경우도 다 견준다(느리다)
 */
import { stateCtx } from "../../src/autoLayout/lineTable/make/state";
import { visitSequences } from "../../src/autoLayout/lineTable/make/visit";
import { lpMax } from "../../src/autoLayout/lineTable/lp";

const [N, d, M, p, cap, L] = process.argv.slice(2).map(Number);
const all = process.argv.includes("all");
const interimOff = process.argv.includes("off");
const spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
const keep = (s: { contiguous: boolean }) => interimOff || s.contiguous;
const CS = visitSequences(M).filter(keep), PS = visitSequences(N).filter(keep);
const ctx = stateCtx(spec, CS, PS, { lastChild: true, lastParent: true, sameOrder: !interimOff, adjacent: false, amount: true });
const EPS = 1e-6;

function lpFeasible(lines: { c: number[]; p: number[] }[]): boolean {
  const vars: [number, "c" | "p", number][] = [];
  lines.forEach((l, k) => { for (const i of l.c) vars.push([k, "c", i]); for (const j of l.p) vars.push([k, "p", j]); });
  const A: number[][] = [], b: number[] = [];
  const row = (f: (v: [number, "c" | "p", number]) => number, rhs: number) => { A.push(vars.map(f)); b.push(rhs); };
  vars.forEach((_, j) => { const r = new Array(vars.length).fill(0); r[j] = -1; A.push(r); b.push(-EPS); });
  lines.forEach((_, k) => {
    row((v) => (v[0] === k ? (v[1] === "c" ? 1 : -1) : 0), 0); row((v) => (v[0] === k ? (v[1] === "c" ? -1 : 1) : 0), 0);
    row((v) => (v[0] === k && v[1] === "p" ? 1 : 0), cap);
  });
  for (let j = 1; j <= N; j++) {
    if (!vars.some((v) => v[1] === "p" && v[2] === j)) return false;
    row((v) => (v[1] === "p" && v[2] === j ? 1 : 0), d); row((v) => (v[1] === "p" && v[2] === j ? -1 : 0), -d);
  }
  for (let i = 1; i <= M; i++) if (vars.some((v) => v[1] === "c" && v[2] === i)) row((v) => (v[1] === "c" && v[2] === i ? 1 : 0), p);
  return lpMax(A, b, new Array(vars.length).fill(0)) > -Infinity;
}

type S = Parameters<typeof ctx.step>[0];
const picked: { c: number[]; p: number[] }[] = [];
let leaves = 0, judgePass = 0, falsePass = 0, falseFail = 0, checked = 0;
const exPass: string[] = [], exFail: string[] = [];
const t0 = Date.now();
function walk(k: number, s: S) {
  if (k === L) {
    leaves++;
    const j = ctx.judge(s) === 3;
    if (j) judgePass++;
    if (!j && !all) return;
    checked++;
    const lp = lpFeasible(picked.slice(0, L));
    const txt = picked.slice(0, L).map((x, i) => `L${i + 1} c[${x.c}] p[${x.p}]`).join(" · ");
    if (j && !lp) { falsePass++; if (exPass.length < 3) exPass.push(txt); }
    if (!j && lp) { falseFail++; if (exFail.length < 3) exFail.push(txt); }
    return;
  }
  for (const o of ctx.options) { const t = ctx.step(s, o); if (!t) continue; picked[k] = { c: o.c.seq, p: o.p.seq }; walk(k + 1, t); }
}
walk(0, ctx.root);
console.log(`spec parent ${N}x${d} child ${M}x${p} cap ${cap} L=${L}${interimOff ? " (interim off)" : ""} · leaves ${leaves} · judge pass ${judgePass} · LP checked ${checked} · judge passes but LP has no solution ${falsePass} · judge fails but LP has a solution ${falseFail} · ${Date.now() - t0} ms`);
for (const e of exPass) console.log(`  judge pass, LP none: ${e}`);
for (const e of exFail) console.log(`  judge fail, LP has: ${e}`);
