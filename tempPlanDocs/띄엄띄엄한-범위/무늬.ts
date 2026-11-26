/**
 * 배열이 머신 번호 없이 짓는다면(2026-11-26 사용자의 가정) 경우가 몇 가지인가 — 번호를 뺀 경우로 묶는다(계획서 §7 정할 것 2).
 * 번호를 뺀 경우: The Belt Line 마다 끝마다 (들르는 머신의 모음 · 마지막으로 들르는 머신)을 보고, The child 끼리 · The parent 끼리
 * 번호를 바꿔 같아지면 하나로 본다. 들르는 차례는 마지막만 본다 — The Rule 이 읽는 것이 그것뿐이다(The Small Share Rule 1 · 2 · 3).
 * The Belt Line 의 차례(위에서 몇째)도 배열이 정하면 The Belt Line 들을 차례 없이 견준다.
 * 모든 The Rule(The Small Share Rule 3 까지)을 지키는 경우를 늘어놓고 묶는다 — 셈이 줄어드는 길이 아니라 크기를 재는 것이다.
 *
 * argv: N d M p cap L
 */
import { stateCtx } from "../../src/autoLayout/lineTable/make/state";
import { visitSequences } from "../../src/autoLayout/lineTable/make/visit";
import { sharesHold } from "../../src/autoLayout/lineTable/make/amount";

const [N, d, M, p, cap, L] = process.argv.slice(2).map(Number);
const spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
const perms = (n: number): number[][] => (n === 0 ? [[]] : perms(n - 1).flatMap((q) => Array.from({ length: n }, (_, i) => [...q.slice(0, i), n, ...q.slice(i)])));
const PC = perms(M), PP = perms(N);
type Line = { c: number[]; p: number[] };
const setOf = (seq: number[], pi: number[]) => seq.map((m) => pi[m - 1]).sort((a, b) => a - b).join(".");
const lineText = (l: Line, pc: number[], pp: number[]) => `${setOf(l.c, pc)}>${pc[l.c[l.c.length - 1] - 1]}|${setOf(l.p, pp)}>${pp[l.p[l.p.length - 1] - 1]}`;
/** 번호를 바꾼 것 가운데 글자로 가장 앞선 것 — 같은 묶음이면 같다 */
function canon(lines: Line[], freeOrder: boolean) {
  let best = "";
  for (const pc of PC) for (const pp of PP) {
    const ts = lines.map((l) => lineText(l, pc, pp));
    if (freeOrder) ts.sort();
    const t = ts.join(" ; ");
    if (!best || t < best) best = t;
  }
  return best;
}
function run(interim: boolean) {
  const CS = visitSequences(M).filter((s) => !interim || s.contiguous), PS = visitSequences(N).filter((s) => !interim || s.contiguous);
  const ctx = stateCtx(spec, CS, PS, { lastChild: true, lastParent: true, sameOrder: interim, adjacent: interim, amount: true });
  const picked: Line[] = [];
  let all = 0;
  const kept = new Set<string>(), free = new Set<string>();
  const walk = (k: number, s: ReturnType<typeof ctx.step>) => {
    if (!s) return;
    if (k === L) {
      if (ctx.judge(s) !== 3) return;
      const lines = picked.slice(0, L);
      if (!sharesHold(spec, lines.map((x) => ({ child: x.c, parent: x.p })))) return;
      all++; kept.add(canon(lines, false)); free.add(canon(lines, true));
      return;
    }
    for (const o of ctx.options) { picked[k] = { c: o.c.seq, p: o.p.seq }; walk(k + 1, ctx.step(s, o)); }
  };
  walk(0, ctx.root);
  return { all, kept, free };
}
const on = run(true), off = run(false);
const onlyOff = [...off.free].filter((x) => !on.free.has(x));
console.log(`spec parent ${N}x${d} child ${M}x${p} cap ${cap} L=${L}`);
for (const [name, r] of [["The Interim Rule on ", on], ["The Interim Rule off", off]] as const)
  console.log(`  ${name}: cases ${r.all} → without machine numbers ${r.kept.size} (Belt Line order kept) → ${r.free.size} (order free too)`);
console.log(`  off-only (order free): ${onlyOff.length} — non-neighbouring Belt Lines share a machine`);
for (const x of onlyOff.slice(0, 3)) console.log(`    ${x}`);
