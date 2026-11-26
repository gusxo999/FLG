/**
 * 이산값의 고름을 정확히 담으려면 자리마다 *적어도* 몇 가지를 기억해야 하나 — 어떤 표현을 쓰든 피할 수 없는 수.
 *
 * k 자리까지 채운 것 둘은, 뒤에 무엇을 붙이든 판정이 모두 같으면 하나로 담아도 된다. 그런 묶음의 수가 가장 작은 기억이다.
 * 판정을 둘로 잰다: A = The Belt Line 사이 The Rule + The Amount 의 세 The Rule(지금 The State 가 판정하는 것) · B = A + The Small Share Rule 3.
 * The Interim Rule 은 *이어진 번호* · *두 끝에서 같은 차례* 를 켠다(앱 기본 — *한 머신을 나눠 갖는 …* 은 이때 지우는 것이 없어 끈다).
 *
 * 함께 잰다: 자리 사이에 넘기는 이산값(함께 들를 수 있는 머신 번호와 그 머신을 이미 마지막이 아닌 채 들른 것이 있나) 한 값에
 * 가장 작은 묶음이 몇 개 드나 — 1 이면 이산값만으로 충분하고, 크면 이어진 값(The Amount)의 범위가 더 든다.
 */
import { stateCtx } from "../../src/autoLayout/lineTable/make/state";
import { visitSequences } from "../../src/autoLayout/lineTable/make/visit";
import { sharesHold } from "../../src/autoLayout/lineTable/make/amount";

const [N, d, M, p, cap, L] = process.argv.slice(2).map(Number);
const spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
const CS = visitSequences(M).filter((s) => s.contiguous), PS = visitSequences(N).filter((s) => s.contiguous);
const ctx = stateCtx(spec, CS, PS, { lastChild: true, lastParent: true, sameOrder: true, adjacent: false, amount: true });
const DEAD = -1;
const t0 = Date.now();

type S = Parameters<typeof ctx.step>[0];
// 자리마다: 묶음 사전(판정 무늬 → 번호) · 채운 것 수 · 지금 The State 수 · 경계별 묶음
const internA = Array.from({ length: L }, () => new Map<string, number>());
const internB = Array.from({ length: L }, () => new Map<string, number>());
const prefixes = new Array(L + 1).fill(0);
const liveA = new Array(L).fill(0), liveB = new Array(L).fill(0);
const refKeys = Array.from({ length: L }, () => new Set<string>());
const byBoundaryA = Array.from({ length: L }, () => new Map<string, Set<number>>());
const byBoundaryB = Array.from({ length: L }, () => new Map<string, Set<number>>());
const examples = Array.from({ length: L }, () => new Map<string, Map<number, string>>());
const picked: { c: number[]; p: number[] }[] = [];
let leavesA = 0, leavesB = 0, lpCalls = 0;

const boundaryOf = (s: S, o: { c: { max: number }; p: { max: number } }) => {
  const st = s as unknown as { nlC: number; nlP: number };
  return `c${o.c.max}${(st.nlC >> (o.c.max - 1)) & 1 ? "*" : ""}|p${o.p.max}${(st.nlP >> (o.p.max - 1)) & 1 ? "*" : ""}`;
};

function walk(k: number, s: S, last: { c: { max: number }; p: { max: number } } | null): [number, number] {
  if (k === L) {
    prefixes[L]++;
    const a = ctx.judge(s) === 3;
    let b = false;
    if (a) { lpCalls++; b = sharesHold(spec, picked.map((x) => ({ child: x.c, parent: x.p }))); }
    if (a) leavesA++; if (b) leavesB++;
    return [a ? 0 : DEAD, b ? 0 : DEAD];
  }
  const sigA: number[] = [], sigB: number[] = [];
  for (const o of ctx.options) {
    const t = ctx.step(s, o);
    if (!t) { sigA.push(DEAD); sigB.push(DEAD); continue; }
    picked[k] = { c: o.c.seq, p: o.p.seq };
    const [ca, cb] = walk(k + 1, t, o);
    sigA.push(ca); sigB.push(cb);
  }
  if (k === 0) return [0, 0];
  const lv = k; // k 자리까지 채운 것(1 ~ L-1)
  prefixes[lv]++;
  refKeys[lv].add(ctx.keyOf(s));
  const intern = (sig: number[], m: Map<string, number>) => {
    if (sig.every((x) => x === DEAD)) return DEAD;
    const key = sig.join(",");
    let id = m.get(key);
    if (id === undefined) { id = m.size; m.set(key, id); }
    return id;
  };
  const ca = intern(sigA, internA[lv]), cb = intern(sigB, internB[lv]);
  const bd = boundaryOf(s, last!);
  if (ca !== DEAD) { liveA[lv]++; (byBoundaryA[lv].get(bd) ?? byBoundaryA[lv].set(bd, new Set()).get(bd)!).add(ca); }
  if (cb !== DEAD) {
    liveB[lv]++; (byBoundaryB[lv].get(bd) ?? byBoundaryB[lv].set(bd, new Set()).get(bd)!).add(cb);
    const ex = examples[lv].get(bd) ?? examples[lv].set(bd, new Map()).get(bd)!;
    if (!ex.has(cb) && ex.size < 4) ex.set(cb, picked.slice(0, lv).map((x, i) => `L${i + 1} c[${x.c}] p[${x.p}]`).join(" · "));
  }
  return [ca, cb];
}

walk(0, ctx.root, null);
console.log(`spec parent ${N}x${d} child ${M}x${p} cap ${cap} L=${L} · options/position ${ctx.options.length} · full cases ${(ctx.options.length) ** L}`);
console.log(`leaves after between-line rules ${prefixes[L]} · pass A ${leavesA} · pass B ${leavesB} · LP calls ${lpCalls} · ${Date.now() - t0} ms`);
for (let k = 1; k < L; k++) {
  const stat = (m: Map<string, Set<number>>) => {
    const sizes = [...m.values()].map((x) => x.size);
    return `boundaries ${sizes.length} · classes/boundary max ${Math.max(0, ...sizes)} avg ${(sizes.reduce((a, b) => a + b, 0) / Math.max(1, sizes.length)).toFixed(2)}`;
  };
  console.log(`k=${k}: filled ${prefixes[k]} · current The State ${refKeys[k].size} · A: live ${liveA[k]} minimal ${internA[k].size} (${stat(byBoundaryA[k])}) · B: live ${liveB[k]} minimal ${internB[k].size} (${stat(byBoundaryB[k])})`);
}
if (process.argv.includes("--ex")) {
  const k = L - 1;
  const worst = [...byBoundaryB[k].entries()].sort((a, b) => b[1].size - a[1].size)[0];
  if (worst) { console.log(`boundary ${worst[0]} at k=${k} has ${worst[1].size} classes (B). examples:`); for (const [c, txt] of examples[k].get(worst[0])!) console.log(`  class ${c}: ${txt}`); }
}
