/**
 * 띄엄띄엄한 범위가 실제로 생기나 — 앱의 기본에서 끝까지 가는 경우를 하나씩 꺼내, 경우마다 선형 계획법으로
 *   (1) 1 ~ k 자리의 Cumulative 와 (2) 자리마다 그 자리 The Amount 의 범위를 내고, 경우를 모은 합이 한 토막인가 본다.
 * 한 경우 안에서는 늘 한 토막이다 — The Amount 를 읽는 The Rule 이 모두 1 차 부등식이다(계획서 §1.1). 토막은 경우를 모을 때만 생긴다.
 *
 * argv: N d M p cap L [sr3] [list]
 *   sr3  — The Small Share Rule 3 까지 넣는다(없으면 세 The Rule 까지)
 *   list — 경우마다 1 자리 The Amount 의 범위를 적는다
 */
import { stateCtx } from "../../src/autoLayout/lineTable/make/state";
import { visitSequences } from "../../src/autoLayout/lineTable/make/visit";
import { lpMax } from "../../src/autoLayout/lineTable/lp";

const args = process.argv.slice(2);
const [N, d, M, p, cap, L] = args.slice(0, 6).map(Number);
const SR3 = args.includes("sr3"), LIST = args.includes("list");
/** 열린 끝(0 보다 크다)을 이만큼으로 · 두 토막의 끝이 이만큼 안이면 맞닿은 것으로 본다(ε 가 쌓인 차) */
const EPS = 1e-6, TOUCH = 1e-4;
const spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
const CS = visitSequences(M).filter((s) => s.contiguous), PS = visitSequences(N).filter((s) => s.contiguous);
const ctx = stateCtx(spec, CS, PS, { lastChild: true, lastParent: true, sameOrder: true, adjacent: true, amount: true });
type Line = { c: number[]; p: number[] };
type V = [number, "c" | "p", number];

/** 한 경우의 부등식 — The Belt Line 하나가 머신 하나와 주고받는 몫마다 변수 하나 */
function system(lines: Line[]) {
  const vars: V[] = [];
  lines.forEach((l, i) => { for (const m of l.c) vars.push([i, "c", m]); for (const m of l.p) vars.push([i, "p", m]); });
  const A: number[][] = [], b: number[] = [];
  const row = (f: (v: V) => number, r: number) => { A.push(vars.map(f)); b.push(r); };
  vars.forEach((_, j) => { A.push(vars.map((__, k) => (k === j ? -1 : 0))); b.push(-EPS); }); // 몫은 0 보다 크다
  lines.forEach((_, i) => {
    row((v) => (v[0] === i ? (v[1] === "c" ? 1 : -1) : 0), 0); // 실은 만큼 준다
    row((v) => (v[0] === i ? (v[1] === "c" ? -1 : 1) : 0), 0);
    row((v) => (v[0] === i && v[1] === "p" ? 1 : 0), cap); // The Belt Line 하나는 The Belt Line Cap 까지
  });
  for (let j = 1; j <= N; j++) { const f = (v: V) => (v[1] === "p" && v[2] === j ? 1 : 0); row(f, d); row((v) => -f(v), -d); } // The parent 는 모두 다 받는다
  for (let i = 1; i <= M; i++) row((v) => (v[1] === "c" && v[2] === i ? 1 : 0), p); // The child 한 대는 낼 수 있는 The Amount 까지
  if (SR3) for (const end of ["c", "p"] as const) for (let m = 1; m <= (end === "c" ? M : N); m++) {
    const ks = lines.map((l, i) => (l[end].includes(m) ? i : -1)).filter((i) => i >= 0);
    const non = ks.filter((i) => lines[i][end][lines[i][end].length - 1] !== m);
    if (ks.length < 2 || non.length !== 1) continue;
    const share = (k: number) => (v: V) => (v[0] === k && v[1] === end && v[2] === m ? 1 : 0);
    for (const w of ks) if (w !== non[0]) row((v) => share(w)(v) - share(non[0])(v), 0); // 마지막이 아닌 쪽의 몫이 작지 않다
  }
  return { vars, A, b };
}
function range(lines: Line[], f: (v: V) => number): [number, number] | null {
  const { vars, A, b } = system(lines);
  const obj = vars.map(f);
  const hi = lpMax(A, b, obj);
  if (hi === -Infinity) return null;
  return [-lpMax(A, b, obj.map((x) => -x)), hi];
}
const union = (iv: [number, number][]) => {
  const out: [number, number][] = [];
  for (const [a, b] of [...iv].sort((x, y) => x[0] - y[0])) {
    const l = out[out.length - 1];
    if (l && a <= l[1] + TOUCH) l[1] = Math.max(l[1], b); else out.push([a, b]);
  }
  return out;
};
const fmtI = ([a, b]: [number, number]) => `${+a.toFixed(3)} ~ ${+b.toFixed(3)}`;
const seqText = (l: Line) => `{ child: [${l.c.join(", ")}], parent: [${l.p.join(", ")}] }`;

const cum: [number, number][][] = Array.from({ length: L }, () => []);
const amt = Array.from({ length: L }, () => new Map<string, [number, number][]>());
const listed: { r: [number, number]; s: string }[] = [];
const picked: Line[] = [];
let three = 0, kept = 0;
const walk = (k: number, s: ReturnType<typeof ctx.step>) => {
  if (!s) return;
  if (k === L) {
    if (ctx.judge(s) !== 3) return;
    three++;
    const lines = picked.slice(0, L);
    const cs: [number, number][] = [];
    for (let j = 1; j < L; j++) { const r = range(lines, (v) => (v[0] < j && v[1] === "p" ? 1 : 0)); if (!r) return; cs.push(r); }
    const as: [number, number][] = [];
    for (let j = 0; j < L; j++) { const r = range(lines, (v) => (v[0] === j && v[1] === "p" ? 1 : 0)); if (!r) return; as.push(r); }
    kept++;
    cs.forEach((r, j) => cum[j + 1].push(r));
    as.forEach((r, j) => { const t = seqText(lines[j]); (amt[j].get(t) ?? amt[j].set(t, []).get(t)!).push(r); });
    if (LIST) listed.push({ r: as[0], s: lines.map(seqText).join(" · ") });
    return;
  }
  for (const o of ctx.options) { picked[k] = { c: o.c.seq, p: o.p.seq }; walk(k + 1, ctx.step(s, o)); }
};
walk(0, ctx.root);
console.log(`spec parent ${N}x${d} child ${M}x${p} cap ${cap} L=${L} · ${SR3 ? "with The Small Share Rule 3" : "three rules"} · cases (three rules) ${three} · kept ${kept}`);
for (let k = 1; k < L; k++) console.log(`  Cumulative after position ${k}: ${union(cum[k]).map(fmtI).join("  ∪  ")}`);
for (let j = 0; j < L; j++) {
  const split = [...amt[j]].filter(([, v]) => union(v).length > 1);
  console.log(`  position ${j + 1}: Visit Sequence pairs ${amt[j].size} · whose Amount is split ${split.length}`);
  for (const [t, v] of split) console.log(`    ${t}: ${union(v).map(fmtI).join("  ∪  ")}`);
}
if (LIST) for (const x of listed.sort((a, b) => a.r[0] - b.r[0])) console.log(`  ${fmtI(x.r).padEnd(16)} ${x.s}`);
