/**
 * 규칙 4(한 끝에서 겹치지 않는다)를 원점 바로 다음에 걸면 — 대상(함께 들르는 머신)이 어디서 생기고, 이어진 번호(3)보다 앞에 두면 무엇이 달라지나.
 * 2026-12-20 사용자 "이 규칙은 어떤 규칙 다음에 나와야할까요?". npx vite-node 로 돌린다. 앱 코드는 판정(breaks)만 쓴다.
 */
import { breaks } from "../../src/autoLayout/lineTable/make/endState.ts";
type Q = number[];
/** 원점의 Visit Sequence — 머신 1 … n 의 아무 모음 × 들르는 쪽 둘 */
const any = (n: number) => { const o: Q[] = []; for (let m = 1; m < 1 << n; m++) { const s = Array.from({ length: n }, (_, i) => i + 1).filter((i) => (m >> (i - 1)) & 1); o.push(s); if (s.length > 1) o.push([...s].reverse()); } return o; };
const top = (s: Q) => Math.min(...s), bot = (s: Q) => Math.max(...s), run = (s: Q) => bot(s) - top(s) + 1 === s.length;
const pairs = (x: Q[], f: (a: Q, b: Q) => boolean) => x.every((a, i) => x.slice(i + 1).every((b) => f(a, b)));
const common = (a: Q, b: Q) => a.filter((m) => b.includes(m));
const shared = (x: Q[]) => !pairs(x, (a, b) => common(a, b).length === 0);
const J = {
  /** 앱의 판정 */ app: (x: Q[]) => !breaks("noOverlap", x.map((s) => ({ child: s, parent: [1] })) as never),
  /** 지금 문장 그대로 — 많아야 하나 · 두 줄 모두의 가장 위나 가장 아래 */
  now: (x: Q[]) => pairs(x, (a, b) => { const c = common(a, b); return c.length <= 1 && c.every((m) => [a, b].every((s) => top(s) === m || bot(s) === m)); }),
  /** 함께 들르는 머신에서 출발 — 그 머신마다 한 줄이 끝나고 다른 줄이 시작한다 */
  from: (x: Q[]) => pairs(x, (a, b) => common(a, b).every((m) => (bot(a) === m && top(b) === m) || (bot(b) === m && top(a) === m))),
};
const each = (V: Q[], L: number, f: (x: Q[]) => void) => { const go = (x: Q[]) => { if (x.length === L) return f(x); for (const v of V) go([...x, v]); }; go([]); };
for (const [n, L] of [[2, 3], [3, 2], [3, 3], [4, 2], [4, 3], [5, 2]]) {
  const t: Record<string, number> = { 원점: 0, "함께 들르는 머신이 있음": 0, "3 을 건 뒤": 0 };
  for (const k of Object.keys(J)) Object.assign(t, { [`${k} · 4 만`]: 0, [`${k} · 함께 없는데 지움`]: 0, [`${k} · 3 과 4`]: 0 });
  each(any(n), L, (x) => {
    const sh = shared(x), r3 = x.every(run); t["원점"]++; if (sh) t["함께 들르는 머신이 있음"]++; if (r3) t["3 을 건 뒤"]++;
    for (const [k, f] of Object.entries(J)) { const ok = f(x); if (ok) t[`${k} · 4 만`]++; if (!ok && !sh) t[`${k} · 함께 없는데 지움`]++; if (ok && r3) t[`${k} · 3 과 4`]++; }
  });
  console.log(`머신 ${n} 대 · 줄 ${L}`, JSON.stringify(t));
}
// 줄을 하나씩 더할 때 함께 들르는 머신이 처음 생기는 줄 — 머신 3 대 · 줄 3 개의 원점
{ const at = [0, 0, 0, 0]; each(any(3), 3, (x) => { const k = [1, 2, 3].find((i) => shared(x.slice(0, i))); at[k ?? 0]++; }); console.log("처음 생기는 줄 (없음 · 1 · 2 · 3 째)", at.join(" · ")); }
