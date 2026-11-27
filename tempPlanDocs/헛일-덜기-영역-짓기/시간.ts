/** 시간 — 판마다 양을 읽는 The Rule 을 차례로 더해 가는 셈(makeItemLink 의 The State 로 셈 가운데 느린 셋)의 시간: 원래 · 변형들 · A(차례 바꾸기). `npx vite-node 시간.ts [판 이름의 앞머리]` · 행마다 300 초에서 멈춘다 */
import { widen as widen0, type MachineRules } from "../../src/autoLayout/lineTable/make/machine";
import { widen as widen1 } from "./시험셈/machine";
import { OPT } from "./시험셈/region";
const which = process.argv[2] ?? "all";
const spec = (N: number, d: number, M: number, p: number, cap = 15) => ({ parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap });
const boards: [string, ReturnType<typeof spec>, number, boolean][] = [
  ["느린 판 2×12/3×9 cap7.5 L4 끔", spec(2, 12, 3, 9, 7.5), 4, false],
  ["Cap 넉넉 2×12/3×9 cap15 L4 끔", spec(2, 12, 3, 9, 15), 4, false],
  ["4×9/4×9 L3 끔", spec(4, 9, 4, 9), 3, false],
  ["U11 3×15/5×9 L4 끔", spec(3, 15, 5, 9), 4, false],
  ["문서 2×16/3×12 L3 끔", spec(2, 16, 3, 12), 3, false],
  ["6×6/6×6 L3 켬", spec(6, 6, 6, 6), 3, true],
  ["12×3/12×3 L3 켬", spec(12, 3, 12, 3), 3, true],
  ["U11 L3 켬", spec(3, 15, 5, 9), 3, true],
];
const ORDERS: Record<string, string[]> = { now: ["parentAll", "childCap", "lineCap"], A: ["parentAll", "lineCap", "childCap"] };
const VARIANTS: Record<string, Partial<typeof OPT> | null> = {
  orig: null,
  "B1": { num: true, nocopy: true },
  "B2": { num: true, nocopy: true, dir: true },
  "B3": { num: true, nocopy: true, dir: true, cher: true },
  "C1": { lastFeas: true },
  "B3+C1": { num: true, nocopy: true, dir: true, cher: true, lastFeas: true },
};
for (const [name, s, L, interim] of boards) {
  if (which !== "all" && !name.startsWith(which)) continue;
  for (const [on, order] of Object.entries(ORDERS)) for (const [vn, o] of Object.entries(VARIANTS)) {
    if (on === "A" && vn !== "orig" && vn !== "B3+C1") continue;
    const r: MachineRules = { contiguous: interim, lastChild: true, lastParent: true, sameOrder: interim, adjacent: interim, parentAll: false, childCap: false, lineCap: false, shares: false };
    const rows: string[] = []; let tot = 0;
    for (const id of order) {
      (r as any)[id] = true;
      if (o) Object.assign(OPT, { num: false, dir: false, cher: false, nocopy: false, lastFeas: false }, o);
      const t = performance.now();
      const lim = { until: t + 300000, limitMs: 300000 };
      let w;
      try { w = o ? widen1(s, L, r, 1e9, lim) : widen0(s, L, r, 1e9, lim); } catch { rows.push(`${id} 300초 넘어 멈춤`); tot += 300000; break; }
      const ms = performance.now() - t; tot += ms;
      rows.push(`${id} ${w.total} (${(ms / 1000).toFixed(2)}s · 가장 많은 Unit ${w.peak})`);
    }
    console.log(`${name} | 차례 ${on} | ${vn} | 합 ${(tot / 1000).toFixed(2)}s | ${rows.join(" · ")}`);
  }
}
