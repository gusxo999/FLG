/**
 * The State 위의 셈 — 경우를 하나씩 만들지 않고 어긴 것을 지우며, 남은 수를 센다(용어 사전 §3 The State · 2026-11-20 의 설명).
 *
 * 경우는 모든 The Belt Line 자리를 한꺼번에 채운 것이다 — 자리마다 The Belt Line 하나가 될 수 있는 것(The child 쪽 Visit Sequence 하나와 The parent 쪽 Visit Sequence 하나).
 * 하나씩 만들지 않으려고 The Belt Line 1 자리에 올 수 있는 것을 모두 놓고 다음 자리를 차례로 붙이며 어긴 것을 지운다 — 붙이는 동안 아무것도 고르지 않는다.
 * The Belt Line k 자리까지 채운 것을 하나씩 들지 않고 **The State 하나와 그 The State 에 든 수**만 든다. The State 는 그것을 앞으로의 판정에 필요한 것만 적은
 * 행 하나다 — Field 는 켠 The Rule 마다 하나(용어 사전 §3 · The-State.md). 행이 같으면 뒤 자리에 무엇을 붙이든 함께 지키거나 함께 어긴다.
 *
 *   The Belt Line 사이를 읽는 The Rule — 새 자리를 붙이는 순간 판정한다(읽는 값이 그때 처음 다 갖춰진다). 어기면 그 The State 에 든 것이 한꺼번에 지워진다.
 *     The Small Share Rule 1 · 2 — 머신마다 *그 머신을 마지막으로 들르지 않는 The Belt Line 이 이미 있었나*
 *     두 끝에서 같은 차례 — 앞 The Belt Line 들이 들른 가장 큰 번호
 *     한 머신을 나눠 갖는 The Belt Line 은 번호가 이어진다 — 바로 앞 The Belt Line 이 들른 머신 · 이미 들른 머신 · 이미 함께 들른 이웃 짝
 *   The Amount 를 읽는 The Rule 셋 — 마지막 The Belt Line 을 더한 뒤에만 판정한다. 최대 흐름 · 최소 자르기 정리로, The parent 무리 S 와 The child 무리 Y 마다
 *     *S 가 받아야 할 것 ≤ Y 가 낼 수 있는 것 + The Belt Line Cap × (S 를 들르면서 Y 밖의 The child 도 들르는 The Belt Line 수)* 가 다 참이면 해가 있다.
 *     그래서 짝마다 그 수를 판정이 더 바뀌지 않는 수에서 멈춰 센다. 등호가 딱 맞는 짝은 *들르는 머신은 0 보다 많이 주고받는다* 때문에 표시 둘을 더 둔다.
 *
 * The Small Share Rule 3 은 여기서 지우지 못한다 — 한 The State 안에서 판정이 갈린다(용어 사전 §2). 고를 때 하나씩 확인한다([amount.ts](./amount.ts)).
 * 옮겨 온 곳: Table 초안 6 의 셈(스크래치 `make-engine4.js`) — 초안의 수와 같은지는 `make.test.ts` 가 잰다.
 */
import type { LinkSpec } from "../types";
import type { VisitSequence } from "./visit";

/** The Belt Line 하나가 고를 수 있는 것 — The child 쪽 · The parent 쪽 Visit Sequence 하나씩 */
export interface LineOption { c: VisitSequence; p: VisitSequence }

/** The State 에 드는 값을 고르는 스위치 — 켠 The Rule 이 읽는 값만 든다 */
export interface StateRules {
  lastChild: boolean;
  lastParent: boolean;
  sameOrder: boolean;
  adjacent: boolean;
  /** The Amount 를 읽는 The Rule 셋의 값(무리 짝마다 센 수)을 넣나 */
  amount: boolean;
}

interface State {
  m: Uint8Array; f1: Uint8Array; f2: Uint8Array;
  cMax: number; pMax: number; prevC: number; prevP: number; seenC: number; seenP: number; pairC: number; pairP: number;
  nlC: number; nlP: number;
}

/** 무리 짝 하나 — The parent 무리 S · The child 무리 Y(비트) */
interface Pair { S: number; Y: number; nS: number; need: number; eqPossible: boolean; capAt: number }

/** 무리 짝을 늘어놓는 한도 — 2^(N+M) 이 이보다 크면 셈하지 않고 까닭을 낸다 */
export const MAX_PAIR_SPACE = 1 << 16;

const bits = (x: number) => { let n = 0; while (x) { n += x & 1; x >>>= 1; } return n; };
const pairsOf = (mask: number) => mask & (mask >> 1);

/** The Amount 를 읽는 셋의 판정 — 0 The parent 가 다 받지 못한다 · 1 The child 한 대가 낼 수 있는 것을 넘는다 · 2 The Belt Line Cap 을 넘는다 · 3 다 지킨다 */
export type AmountVerdict = 0 | 1 | 2 | 3;

export interface StateCtx {
  options: LineOption[];
  root: State;
  keyOf(s: State): string;
  /** The Belt Line 하나를 더한 The State — The Belt Line 사이를 읽는 The Rule 을 어기면 null */
  step(s: State, o: LineOption): State | null;
  judge(s: State): AmountVerdict;
}

export function stateCtx(spec: LinkSpec, childSeqs: readonly VisitSequence[], parentSeqs: readonly VisitSequence[], rules: StateRules): StateCtx {
  const { parentCount: N, childCount: M, parentRate: d, childRate: p, lineCap: cap } = spec;
  const options: LineOption[] = [];
  for (const c of childSeqs) for (const q of parentSeqs) options.push({ c, p: q });
  const SY: Pair[] = [];
  if (rules.amount) {
    if (2 ** (N + M) > MAX_PAIR_SPACE) throw new Error(`무리 짝이 2^${N + M} — The State 로 셀 수 있는 크기(2^16)를 넘는다`);
    for (let S = 1; S < 1 << N; S++) for (let Y = 0; Y < 1 << M; Y++) {
      const need = d * bits(S) - p * bits(Y);
      if (need < -1e-9) continue;
      const q = need / cap, eqPossible = need < 1e-9 || Math.abs(q - Math.round(q)) < 1e-9;
      SY.push({ S, Y, nS: bits(S), need, eqPossible, capAt: Math.max(1, eqPossible ? Math.round(q) + 1 : Math.ceil(q - 1e-9)) });
    }
  }
  const K = SY.length;
  // *두 끝에서 같은 차례* 를 켜면 *한 머신을 나눠 갖는 …* 이 어기는 경우는 그것도 어긴다(The-State §6.2 곁 사실) — 판정할 것이 없으니 Field 셋도 두지 않는다.
  // 두면 판정을 바꾸지 않는 값이 The State 를 가른다(2026-11-26).
  const adjacent = rules.adjacent && !rules.sameOrder;
  const incs = new Map<string, { inc: Uint8Array; f1: Uint8Array; f2: Uint8Array }>();
  const incOf = (o: LineOption) => {
    const key = `${o.c.mask}|${o.p.mask}`;
    let r = incs.get(key);
    if (!r) {
      r = { inc: new Uint8Array(K), f1: new Uint8Array(K), f2: new Uint8Array(K) };
      for (let i = 0; i < K; i++) {
        const t = SY[i];
        const touch = (o.p.mask & t.S) !== 0, inY = (o.c.mask & ~t.Y) === 0, meetY = (o.c.mask & t.Y) !== 0, inS = (o.p.mask & ~t.S) === 0;
        r.inc[i] = touch && !inY ? 1 : 0;
        // 꼭 맞으면 고른 The parent 를 들르는 The Belt Line 은 누가 싣든 제 양을 다 고른 The parent 에게 준다 — 고르지 않은 The parent 가 집는 양이 0(The-State §6.3 단계 5).
        // 2026-11-25 까지는 *고른 The child 만 싣는* The Belt Line 만 봐서, 고르지 않은 The child 도 싣는 The Belt Line 을 놓쳤다(U11 줄 넷 1,209 → 498).
        r.f1[i] = t.eqPossible && touch && !inS ? 1 : 0;
        r.f2[i] = t.eqPossible && meetY && (!touch || !inY) ? 1 : 0;
      }
      incs.set(key, r);
    }
    return r;
  };
  const root: State = { m: new Uint8Array(K), f1: new Uint8Array(K), f2: new Uint8Array(K), cMax: 0, pMax: 0, prevC: 0, prevP: 0, seenC: 0, seenP: 0, pairC: 0, pairP: 0, nlC: 0, nlP: 0 };
  const keyOf = (s: State) =>
    `${s.cMax},${s.pMax}|${s.prevC},${s.prevP},${s.seenC},${s.seenP},${s.pairC},${s.pairP}|${s.nlC},${s.nlP}|${s.m.join("")}|${s.f1.join("")}|${s.f2.join("")}`;
  const step = (s: State, o: LineOption): State | null => {
    if (rules.sameOrder && (s.cMax > o.c.min || s.pMax > o.p.min)) return null;
    if (adjacent && ((o.c.mask & ~s.prevC & s.seenC) || (o.p.mask & ~s.prevP & s.seenP) || (pairsOf(o.c.mask) & s.pairC) || (pairsOf(o.p.mask) & s.pairP))) return null;
    const notLastC = o.c.mask & ~(1 << (o.c.last - 1)), notLastP = o.p.mask & ~(1 << (o.p.last - 1));
    if ((rules.lastChild && (notLastC & s.nlC)) || (rules.lastParent && (notLastP & s.nlP))) return null;
    const t: State = { m: s.m, f1: s.f1, f2: s.f2, cMax: 0, pMax: 0, prevC: 0, prevP: 0, seenC: 0, seenP: 0, pairC: 0, pairP: 0, nlC: 0, nlP: 0 };
    if (rules.sameOrder) { t.cMax = o.c.max; t.pMax = o.p.max; }
    if (adjacent) {
      t.prevC = o.c.mask; t.prevP = o.p.mask; t.seenC = s.seenC | o.c.mask; t.seenP = s.seenP | o.p.mask;
      t.pairC = s.pairC | pairsOf(o.c.mask); t.pairP = s.pairP | pairsOf(o.p.mask);
    }
    if (rules.lastChild) t.nlC = s.nlC | notLastC;
    if (rules.lastParent) t.nlP = s.nlP | notLastP;
    if (K) {
      const x = incOf(o);
      t.m = new Uint8Array(K); t.f1 = new Uint8Array(K); t.f2 = new Uint8Array(K);
      for (let i = 0; i < K; i++) { t.m[i] = Math.min(SY[i].capAt, s.m[i] + x.inc[i]); t.f1[i] = s.f1[i] | x.f1[i]; t.f2[i] = s.f2[i] | x.f2[i]; }
    }
    return t;
  };
  const judge = (s: State): AmountVerdict => {
    if (!K) return 3;
    for (let i = 0; i < K; i++) if (SY[i].nS === 1 && SY[i].Y === 0 && s.m[i] === 0) return 0;
    let r2 = true, r3 = true;
    for (let i = 0; i < K; i++) {
      const t = SY[i], m = s.m[i], back = s.f1[i] || s.f2[i];
      if (m === 0 && (t.need > 1e-9 || (Math.abs(t.need) < 1e-9 && back))) r2 = false;
      const v = cap * m;
      if (v < t.need - 1e-9 || (Math.abs(v - t.need) < 1e-9 && back)) r3 = false;
    }
    return !r2 ? 1 : !r3 ? 2 : 3;
  };
  return { options, root, keyOf, step, judge };
}

/** The Belt Line k 자리를 붙인 뒤의 The State 들 — 열쇠마다 The State 와 그 The State 에 든 수(The Belt Line k 자리까지 채운 것의 가짓수) */
export type Level = Map<string, { count: number; s: State }>;

/** 앞에서부터 — `levels[k]` 는 The Belt Line k 개를 더한 뒤 */
export function forward(ctx: StateCtx, L: number): Level[] {
  const levels: Level[] = [new Map([[ctx.keyOf(ctx.root), { count: 1, s: ctx.root }]])];
  for (let k = 0; k < L; k++) {
    const next: Level = new Map();
    for (const { count, s } of levels[k].values()) {
      for (const o of ctx.options) {
        const t = ctx.step(s, o);
        if (!t) continue;
        const key = ctx.keyOf(t), e = next.get(key);
        if (e) e.count += count; else next.set(key, { count, s: t });
      }
    }
    levels.push(next);
  }
  return levels;
}

/** 뒤에서부터 — The State 마다 거기서 끝까지 가서 The Amount 를 읽는 셋까지 지키는 경우의 수. 없는 열쇠는 0(그 The State 로는 가지 않는다) */
export function backward(ctx: StateCtx, levels: readonly Level[]): Map<string, number>[] {
  const L = levels.length - 1;
  const down = Array.from({ length: L + 1 }, () => new Map<string, number>());
  for (const [key, { s }] of levels[L]) if (ctx.judge(s) === 3) down[L].set(key, 1);
  for (let k = L - 1; k >= 0; k--) {
    for (const [key, { s }] of levels[k]) {
      let n = 0;
      for (const o of ctx.options) { const t = ctx.step(s, o); if (t) n += down[k + 1].get(ctx.keyOf(t)) ?? 0; }
      if (n) down[k].set(key, n);
    }
  }
  return down;
}
