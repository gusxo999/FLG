/** 같은 영역 — 들르는 상태가 같은 The State 끼리 영역(닫힌 것)이 서로 들어가면 같은 영역이다. Unit 마다 The State 수와 같은 영역을 묶은 수. 판은 4 × 9 / 4 × 9 · The Belt Line 셋 · The Interim Rule 끔 · 양을 읽는 셋. `npx vite-node 같은-영역.ts` */
import { widen, type MachineRules } from "./시험셈/machine";
import { OPT, lpOver, type Ineq } from "./시험셈/region";
const s = { parentCount: 4, parentRate: 9, childCount: 4, childRate: 9, lineCap: 15 };
const r: MachineRules = { contiguous: false, lastChild: true, lastParent: true, sameOrder: false, adjacent: false, parentAll: true, childCap: true, lineCap: true, shares: false };
const L = 3;
const inside = (A: Ineq[], B: Ineq[]) => B.every((q) => lpOver(A, q.a, L, 0) <= q.b + 1e-7);
for (const [name, o] of [["원래(B 없음)", {}], ["B2", { num: true, nocopy: true, dir: true }]] as const) {
  Object.assign(OPT, { num: false, dir: false, cher: false, nocopy: false, lastFeas: false }, o);
  const w = widen(s, L, r, 1e9);
  const out: string[] = [];
  w.levels.forEach((lv, t) => {
    const groups = new Map<string, Ineq[][]>();
    for (const n of lv.values()) { const k = n.s.st.join("") + "|" + n.s.prev; (groups.get(k) ?? groups.set(k, []).get(k)!).push(n.s.ineqs ?? []); }
    let classes = 0;
    for (const g of groups.values()) {
      const rep: Ineq[][] = [];
      for (const R of g) if (!rep.some((Q) => inside(R, Q) && inside(Q, R))) rep.push(R);
      classes += rep.length;
    }
    out.push(`${lv.size}→${classes}`);
  });
  console.log(name, "total", w.total, "Unit 마다 The State 수 → 영역이 같은 것을 묶은 수:", out.join(" · "));
}
