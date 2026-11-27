/** 같은가 — 무작위 판 40 개에서 원래 셈(src)과 스위치를 켠 시험셈이 끝까지 지키는 경우의 수 · 꺼낸 답 · Unit 마다 The State 수가 같나와 시간의 합. `npx vite-node 같은가.ts` */
import { widen as widen0, downCounts as down0, extractOne as ex0, type MachineRules } from "../../src/autoLayout/lineTable/make/machine";
import { minLineCount } from "../../src/autoLayout/lineTable/query";
import { widen as widen1, downCounts as down1, extractOne as ex1 } from "./시험셈/machine";
import { OPT } from "./시험셈/region";
const VARIANTS: Record<string, Partial<typeof OPT>> = {
  "B1 num+nocopy": { num: true, nocopy: true },
  "B2 +dir": { num: true, nocopy: true, dir: true },
  "B3 +cher": { num: true, nocopy: true, dir: true, cher: true },
  "B3+C1": { num: true, nocopy: true, dir: true, cher: true, lastFeas: true },
};
const AMOUNT_ORDER = ["parentAll", "childCap", "lineCap", "shares"] as const;
let seed = 12345; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const pick = <T,>(xs: T[]) => xs[Math.floor(rnd() * xs.length)];
type Spec = { parentCount: number; parentRate: number; childCount: number; childRate: number; lineCap: number };
const boards: { name: string; s: Spec; L: number }[] = [];
for (let i = 0; boards.length < 40 && i < 1000; i++) {
  const N = pick([1, 2, 2, 3]), M = pick([1, 2, 3, 3, 4]); if (N + M > 5) continue;
  const d = pick([6, 8, 9, 10, 12, 15, 16]), p = pick([6, 7.5, 9, 10, 12, 15]), cap = pick([7.5, 10, 15, 15, 30]);
  if (M * p < N * d) continue;
  const s = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
  const L0 = minLineCount(s); if (L0 > 3) continue;
  boards.push({ name: `${N}x${d}/${M}x${p} cap${cap}`, s, L: L0 + (rnd() < 0.3 ? 1 : 0) });
}
const base = (interim: boolean): MachineRules => ({ contiguous: interim, lastChild: true, lastParent: true, sameOrder: interim, adjacent: interim, parentAll: false, childCap: false, lineCap: false, shares: false });
const LIMIT = 20000;
const mismatches: string[] = []; let compared = 0, skipped = 0;
const times: Record<string, number> = { orig: 0 }; for (const v in VARIANTS) times[v] = 0;
for (const b of boards) for (const interim of [false, true]) for (const shares of [false, true]) {
  const r = base(interim);
  for (const id of AMOUNT_ORDER) {
    if (id === "shares" && !shares) continue;
    (r as any)[id] = true;
    let w0; const t0 = performance.now();
    try { w0 = widen0(b.s, b.L, r, LIMIT, { until: performance.now() + 15000, limitMs: 15000 }); } catch { skipped++; console.log(`건너뜀 ${b.name} L${b.L} interim ${interim} upto ${id}`); break; }
    times.orig += performance.now() - t0;
    const sizes0 = w0.levels.map((l) => l.size), path0 = JSON.stringify(ex0(w0, down0(w0)));
    for (const [vn, o] of Object.entries(VARIANTS)) {
      Object.assign(OPT, { num: false, dir: false, cher: false, nocopy: false, lastFeas: false }, o);
      const t1 = performance.now(); const w1 = widen1(b.s, b.L, r, 1e9); times[vn] += performance.now() - t1;
      const sizes1 = w1.levels.map((l) => l.size), path1 = JSON.stringify(ex1(w1, down1(w1)));
      const U = w1.units.length;
      const sizeOk = sizes0.every((x, i) => (o.lastFeas && i === U - 1) || x === sizes1[i]);
      if (w0.total !== w1.total || path0 !== path1 || !sizeOk) mismatches.push(`${vn} | ${b.name} L${b.L} interim ${interim} upto ${id}: total ${w0.total}/${w1.total} sizes ${sizes0.join(",")} / ${sizes1.join(",")} path ${path0 === path1}`);
    }
    compared++;
  }
}
console.log(`판 ${boards.length} · 견준 셈 ${compared} · 한도로 건너뜀 ${skipped}`);
console.log("시간(ms)", Object.fromEntries(Object.entries(times).map(([k, v]) => [k, Math.round(v)])));
console.log(mismatches.length ? mismatches.slice(0, 30).join("\n") : "어긋남 없음");
console.log("어긋남 수", mismatches.length);
