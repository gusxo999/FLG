/**
 * 계획서 Step 2 — 채우는 차례마다 가장 작은 기억을 견준다.
 *   `npx vite-node tempPlanDocs/The-State-고칠-것-셋/가장-작은-기억-견줌.ts <N> <d> <M> <p> <cap> <L> <interim 0|1> [shares 0|1]`
 *
 * 가장 작은 기억 — 같은 자리까지 채운 것 둘은, 뒤 자리에 무엇을 채우든 *끝까지 지키나* 가 모두 같으면 하나의 The State 에 담아도 된다.
 * 그런 묶음의 수는 어떤 Field 를 고르든 그보다 작게 묶을 수 없는 수다. 끝까지 지키는 경우가 하나라도 있는 묶음만 센다(나머지는 모두 한 묶음).
 *
 * 차례 셋 — 경우의 집합은 같고, 무엇을 한 자리로 두나만 다르다.
 *   line         The Belt Line 하나가 한 자리(지금 셈). 한 자리의 값 = The child 쪽 · The parent 쪽 Visit Sequence 하나씩
 *   childFirst   머신 하나가 한 자리 — The child 1 … M, 그다음 The parent 1 … N
 *   parentFirst  머신 하나가 한 자리 — The parent 1 … N, 그다음 The child 1 … M
 *   alternate    머신 하나가 한 자리 — The child 1, The parent 1, The child 2, The parent 2, …(남는 끝은 뒤에)
 *   머신 자리의 값 = The Belt Line 마다 그 머신에서의 표시 — 안 들른다 · 하나만 들른다 · 번호 차례로 처음 만남(커지는 쪽) · 처음 만남(작아지는 쪽) · 가운데 · 끝.
 *   Visit Sequence 는 모음과 들르는 쪽으로 정해지므로(The-State §1.3) 경우 하나와 표시의 한 줄이 하나씩 맞는다.
 *
 * 판정(잣대 — 앱의 셈을 그대로 쓴다): The Belt Line 사이의 The Rule(The Small Share Rule 1 · 2, interim 이면 *두 끝에서 같은 차례*)은 `stateCtx.step`,
 * 세 The Rule(The parent 는 모두 다 받는다 · The child 한 대는 낼 수 있는 The Amount 까지 · The Belt Line 하나는 The Belt Line Cap 까지)은 `judge`,
 * shares 면 The Small Share Rule 3 까지 경우마다 선형 계획법(`sharesHold`). interim 이면 *이어진 번호* 로 Visit Sequence 를 줄인다.
 * 함께 적는 것: 같은 판 · 같은 The Rule 로 지금 셈(`forward`)의 The State 수(The Belt Line 차례 — 자리마다).
 */
import { backward, forward, stateCtx } from "../../src/autoLayout/lineTable/make/state";
import { visitSequences, type VisitSequence } from "../../src/autoLayout/lineTable/make/visit";
import { sharesHold } from "../../src/autoLayout/lineTable/make/amount";

const a = process.argv.slice(2);
const [N, d, M, p, cap, L] = a.slice(0, 6).map(Number);
const interim = a[6] === "1";
const shares = (a[7] ?? "1") === "1";
const spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
const keep = (s: VisitSequence) => !interim || s.contiguous;
const CS = visitSequences(M).filter(keep), PS = visitSequences(N).filter(keep);
const rules = { lastChild: true, lastParent: true, sameOrder: interim, adjacent: false, amount: true };
const ctx = stateCtx(spec, CS, PS, rules);
const t0 = Date.now();

// 1. 끝까지 지키는 경우를 다 만든다 — 지금 셈의 앞에서부터 · 뒤에서부터 센 수로, 세 The Rule 까지 지키는 경우만 따라간다(잣대를 빨리 돌리려는 것일 뿐).
//    그 위에 shares 면 경우마다 선형 계획법. 지금 셈의 The State 수도 여기서 나온다.
//    dfs(아홉째 인자) — 지금 셈의 앞에서부터 셈이 메모리를 넘는 판: The Belt Line 사이의 The Rule 로만 줄이며 다 만들고, 끝에서 세 The Rule 을 판정한다(지금 셈의 The State 수는 적지 않는다).
type Opt = (typeof ctx.options)[number];
const dfs = a[8] === "dfs";
const levels = dfs ? null : forward(ctx, L);
const down = levels ? backward(ctx, levels) : null;
let betweenOk = 0;
if (levels) for (const { count } of levels[L].values()) betweenOk += count;
const passing: Opt[][] = [];
let amountOk = 0;
const picked: Opt[] = [];
const walk = (k: number, s: Parameters<typeof ctx.step>[0]) => {
  for (const o of ctx.options) {
    const t = ctx.step(s, o);
    if (!t || (down && !down[k + 1].get(ctx.keyOf(t)))) continue;
    picked[k] = o;
    if (k === L - 1) {
      if (!down) { betweenOk++; if (ctx.judge(t) !== 3) continue; }
      amountOk++;
      if (shares && !sharesHold(spec, picked.map((x) => ({ child: x.c.seq, parent: x.p.seq })))) continue;
      passing.push([...picked]);
    } else walk(k + 1, t);
  }
};
walk(0, ctx.root);
const tCases = Date.now() - t0;

// 2. 머신 자리의 표시 — The Belt Line 하나의 한 끝에서, 머신 m 의 표시
const mark = (v: VisitSequence, m: number): number => {
  if (!(v.mask & (1 << (m - 1)))) return 0; // 안 들른다
  if (v.seq.length === 1) return 1; // 하나만
  const up = v.seq[0] < v.seq[v.seq.length - 1];
  if (m === v.min) return up ? 2 : 3; // 번호 차례로 처음 만남 — 커지는 쪽 · 작아지는 쪽
  if (m === v.max) return 5; // 번호 차례로 마지막에 만남
  return 4; // 가운데
};
type Unit = { end: "c" | "p"; m: number };
const childUnits: Unit[] = Array.from({ length: M }, (_, i) => ({ end: "c", m: i + 1 }));
const parentUnits: Unit[] = Array.from({ length: N }, (_, i) => ({ end: "p", m: i + 1 }));
const alternateUnits: Unit[] = [];
for (let i = 0; i < Math.max(M, N); i++) { if (i < M) alternateUnits.push(childUnits[i]); if (i < N) alternateUnits.push(parentUnits[i]); }
const unitKey = (c: Opt[], u: Unit) => c.map((o) => mark(u.end === "c" ? o.c : o.p, u.m)).join("");

/** 자리마다 — 앞 자리들의 값(열쇠) → 끝까지 지키는 뒤 자리들의 값 목록. 목록이 같은 앞 자리들이 한 묶음 */
function minimal(units: string[][]): number[] {
  const n = units[0]?.length ?? 0;
  const out: number[] = [];
  for (let t = 1; t < n; t++) {
    const bySuffixSet = new Map<string, string[]>();
    for (const u of units) {
      const pre = u.slice(0, t).join("|"), suf = u.slice(t).join("|");
      let arr = bySuffixSet.get(pre);
      if (!arr) bySuffixSet.set(pre, (arr = []));
      arr.push(suf);
    }
    const classes = new Set<string>();
    for (const arr of bySuffixSet.values()) classes.add(arr.sort().join("/"));
    out.push(classes.size);
  }
  return out;
}

const lineUnits = passing.map((c) => c.map((o) => `${o.c.no}.${o.p.no}`));
const childFirstUnits = passing.map((c) => [...childUnits, ...parentUnits].map((u) => unitKey(c, u)));
const parentFirstUnits = passing.map((c) => [...parentUnits, ...childUnits].map((u) => unitKey(c, u)));
const alternateKeyed = passing.map((c) => alternateUnits.map((u) => unitKey(c, u)));

console.log(JSON.stringify({
  board: `${N}×${d} / ${M}×${p} · cap ${cap} · L ${L} · interim ${interim ? "켬" : "끔"} · SR3 ${shares ? "넣음" : "뺌"}`,
  machinesPerEnd: [M, N],
  cases: { betweenOk, amountOk, passing: passing.length },
  // 머신 자리의 표시 한 줄이 경우와 하나씩 맞나 — 다른 경우가 같은 줄이 되면 false
  oneToOne: new Set(childFirstUnits.map((u) => u.join("|"))).size === passing.length,
  current: levels ? levels.slice(1, L).map((l) => l.size) : "셈하지 않음(dfs)",
  line: minimal(lineUnits),
  childFirst: minimal(childFirstUnits),
  parentFirst: minimal(parentFirstUnits),
  alternate: minimal(alternateKeyed),
  alternateOrder: alternateUnits.map((u) => `${u.end}${u.m}`).join(" "),
  ms: { cases: tCases, all: Date.now() - t0 },
}));
