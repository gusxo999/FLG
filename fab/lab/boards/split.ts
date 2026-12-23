import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listCandidates, minLineCount, amountsOf } from "../../src/autoLayout/lineTable/query";
import { arrange } from "../../src/autoLayout/lineTable/arrange/build";
import type { CandidateRow, LinkSpec } from "../../src/autoLayout/lineTable/types";
import { cellsOfPlacements, gridFromPayload, prototypesOf, type LayoutLinkPayload, type Placement } from "../../src/layoutLink/codec";
import { simulateLayout } from "../../src/analysis/flow/simulate";
const here = dirname(fileURLToPath(import.meta.url));
const kit = JSON.parse(readFileSync(resolve(here, "../split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json"), "utf8")) as { entities: never[]; recipes: never[] };
const CAP = 15, GRID = [1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 9, 10, 12, 15];
function simulate(spec: LinkSpec, cand: CandidateRow) {
  const r = arrange(spec, cand);
  if (!r.ok) return null;
  const merged: LayoutLinkPayload = { v: 1, entities: kit.entities, recipes: [...kit.recipes, ...(r.file.recipes as never[])], modules: [], cells: [] };
  const lookup = prototypesOf(merged);
  const { cells } = cellsOfPlacements(r.file.place as Placement[], lookup.entityMap);
  const sim = simulateLayout(gridFromPayload({ ...merged, cells }), { ...lookup, inserterOverrides: r.file.inserterOverrides, interiorBbox: null });
  const u = (side: string) => r.built.machines.filter((m) => m.side === side).map((m) => sim.machines.find((q) => q.x === m.x && q.y === m.y)?.u ?? NaN);
  return { parents: u("parent"), children: u("child"), settled: sim.settled, seconds: sim.seconds };
}
const rows: unknown[] = [];
for (const N of [2, 3, 4, 5, 6, 7, 8]) for (const d of GRID) for (const p of GRID) {
  const M = Math.ceil((N * d) / p - 1e-9);
  if (M > 8 || N * d <= CAP + 1e-9) continue;
  const spec: LinkSpec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: CAP };
  const L = minLineCount(spec), list = listCandidates(spec, L, { kept: 1 });
  if (!list.candidates.length) continue;
  const c = list.candidates[0], am = amountsOf(spec, c), sim = simulate(spec, c);
  rows.push({ N, d, M, p, L, lines: c.lines.map((l) => ({ from: l.from, to: l.to })), flow: am.lines, share: [...am.machines], sim });
}
writeFileSync(join(here, "가르기.json"), JSON.stringify(rows));
console.log(rows.length, JSON.stringify(rows[0]).slice(0, 900));
