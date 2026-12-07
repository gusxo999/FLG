// The Interim Rule 셋을 켠 셈과 끈 셈을 작은 판 25 개에서 견준다(2026-12-07 · 시험 전용 잣대 ruler/ · The Small Share Rule 3 끔 · 판마다 15 초 한도).
// 돌리기: npx vite-node tempPlanDocs/경우의-수-식/임시-규칙-켬끔.ts — 결과는 흐름-판단.md §2 *얼마나 큰가*.
import { countItemLink } from "../../src/autoLayout/lineTable/ruler/build.ts";
import { ruleTable } from "../../src/autoLayout/lineTable/ruler/rules.ts";
import type { LinkSpec } from "../../src/autoLayout/lineTable/types.ts";

const seqs = (n: number) => n + 2 * (2 ** n - 1 - n);
const ON = ruleTable(), OFF = ruleTable({ contiguous: false, sameOrder: false, adjacent: false });
const boards: [string, LinkSpec][] = [
  ["교육 보기", { parentCount: 2, parentRate: 10, childCount: 2, childRate: 12, lineCap: 15 }],
  ["원본 보기", { parentCount: 2, parentRate: 16, childCount: 3, childRate: 12, lineCap: 15 }],
];
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const rates = [6, 7.5, 9, 10, 12, 15, 16, 20, 22.5];
while (boards.length < 26) {
  const N = 2 + Math.floor(rnd() * 3), M = 2 + Math.floor(rnd() * 3);
  const d = rates[Math.floor(rnd() * rates.length)], p = rates[Math.floor(rnd() * rates.length)], cap = rnd() < 0.5 ? 7.5 : 15;
  if (M * p < N * d) continue;
  boards.push([`판 ${boards.length - 1}`, { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap }]);
}
const run = (s: LinkSpec, rules: typeof ON) => {
  const t = performance.now();
  const r = countItemLink({ itemLink: "x", childModule: "x", parentModule: "0", spec: s }, rules, undefined, { timeLimitMs: 15000 });
  const last = new Map<number, number>();
  for (const row of r.remaining) if (row.rule === "lineCap") last.set(row.beltLineCount, row.confirmedCount);
  return { L: r.beltLineCount, last, stopped: r.stopped, ms: performance.now() - t };
};
console.log(["판", "N×d", "M×p", "cap", "켬 L", "끔 L", "L에서 끔 전체", "L에서 켬 전체", "L 끔 답", "L 켬 답", "켬 ms", "끔 ms", "멈춤"].join("\t"));
for (const [name, s] of boards) {
  const on = run(s, ON), off = run(s, OFF);
  const L = on.L ?? off.L;
  const all = (c: (n: number) => number) => L == null ? "-" : String((c(s.childCount) * c(s.parentCount)) ** L);
  console.log([name, `${s.parentCount}×${s.parentRate}`, `${s.childCount}×${s.childRate}`, s.lineCap, on.L ?? "없음", off.L ?? "없음",
    all(seqs), all((n) => n * n), L == null ? "-" : off.last.get(L) ?? "?", L == null ? "-" : on.last.get(L) ?? "?",
    Math.round(on.ms), Math.round(off.ms), [on.stopped && on.L == null ? "켬:" + on.stopped.slice(0, 40) : "", off.stopped && off.L == null ? "끔:" + off.stopped.slice(0, 40) : ""].join(" ")].join("\t"));
}
