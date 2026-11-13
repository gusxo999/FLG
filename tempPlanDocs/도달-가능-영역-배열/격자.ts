// 계획서 Step 1 의 *끝났다고 알 길* — 견적서 S7 의 격자 378 판을 한 번 돌린다(2026-11-13).
//   npx vite-node tempPlanDocs/도달-가능-영역-배열/격자.ts   →  격자-결과.txt (같은 폴더)
// 격자 — 부모 2 ~ 8 대 · 머신 한 대의 양 1.5 · 2 · 2.5 · 3 · 4 · 5 · 6 · 7.5 · 9 · 10 · 12 · 15 /s(부모 · 자식 따로) · 자식은 올림 대수로 8 대까지 ·
//        받는 합 > 줄 상한 · 줄 상한 15/s(벨트 30/s). 같은 격자를 split belt 정리 폴더의 `끊는-길.cjs 훑기` 가 쓴다(실제 레시피의 분포가 아니다).
// 판마다 가장 적은 줄 수에서:
//   - split belt 후보 목록(담는 한도 5,000)을 늘어놓고, split belt 후보마다 짓고 다시 읽는다 — 못지음의 까닭 · 다시 읽기가 다른 것
//   - 첫 split belt 후보(현재 목표)를 시간 셈으로 잰다 — 보이는 값이지 판정이 아니다(계획서 — 가동률로 판정하지 않는다)
//   - split belt 후보가 없으면 줄 하나 더에서 같은 것을 한 번 본다(알려고 보는 것이다 — 배열은 줄 수를 올려 찾지 않는다)
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { listCandidates, minLineCount } from "../../src/autoLayout/lineTable/query";
import { candidateName } from "../../src/autoLayout/lineTable/group";
import { lineRecord } from "../../src/autoLayout/lineTable/record";
import { arrange } from "../../src/autoLayout/lineTable/arrange/build";
import type { CandidateRow, LinkSpec } from "../../src/autoLayout/lineTable/types";
import { cellsOfPlacements, gridFromPayload, prototypesOf, type LayoutLinkPayload, type Placement } from "../../src/layoutLink/codec";
import { simulateLayout } from "../../src/analysis/flow/simulate";

const here = dirname(fileURLToPath(import.meta.url));
const kit = JSON.parse(readFileSync(resolve(here, "../split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json"), "utf8")) as { entities: never[]; recipes: never[] };
const CAP = 15;
const GRID = [1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 9, 10, 12, 15];
const KEPT = 5000;

const reasonKind = (r: string) =>
  r.includes("줄 셋과 주고받아 그 아래 행이 이웃 줄의 칸") ? "아래로 흐르는 줄이 줄 셋과 주고받는 자식에서 끝난다(싣는 팔이 한 레인에 못 놓는다)"
    : r.includes("인서터 칸은 셋") ? "머신 한 대가 줄 넷 이상과 주고받는다(인서터 칸 셋)"
      : r.includes("세로 열의 차례가 없다") ? "사이를 건너지 않고 잇는 차례가 없다"
        : r.includes("한 칸에 놓인다") ? "두 줄의 벨트가 한 칸에 놓인다" : `그 밖 — ${r}`;

function simulate(spec: LinkSpec, cand: CandidateRow) {
  const r = arrange(spec, cand);
  if (!r.ok) return null;
  const merged: LayoutLinkPayload = { v: 1, entities: kit.entities, recipes: [...kit.recipes, ...(r.file.recipes as never[])], modules: [], cells: [] };
  const lookup = prototypesOf(merged);
  const { cells, problems } = cellsOfPlacements(r.file.place as Placement[], lookup.entityMap);
  if (problems.length) throw new Error(problems.join(" · "));
  const sim = simulateLayout(gridFromPayload({ ...merged, cells }), { ...lookup, inserterOverrides: r.file.inserterOverrides, interiorBbox: null });
  const parents = r.built.machines.filter((m) => m.side === "parent").map((m) => sim.machines.find((q) => q.x === m.x && q.y === m.y)?.u ?? NaN);
  const children = r.built.machines.filter((m) => m.side === "child").map((m) => sim.machines.find((q) => q.x === m.x && q.y === m.y)?.u ?? NaN);
  return { parentMin: Math.min(...parents), parentsFull: parents.every((u) => u >= 0.995), childMin: Math.min(...children), settled: sim.settled, seconds: sim.seconds };
}

const s = {
  cases: 0, withCands: 0, truncated: [] as string[], cands: 0, built: 0, refused: 0, readDiff: 0,
  reasons: new Map<string, number>(), casesWithRefusal: 0,
  firstBuilt: 0, firstRefused: [] as string[], firstReadDiff: [] as string[],
  firstFull: 0, firstShort: [] as string[], firstUnsettled: 0,
  none: [] as string[], noneNext: [] as string[],
};
const t0 = Date.now();
for (const N of [2, 3, 4, 5, 6, 7, 8]) for (const d of GRID) for (const p of GRID) {
  const M = Math.ceil((N * d) / p - 1e-9);
  if (M > 8 || N * d <= CAP + 1e-9) continue;
  const spec: LinkSpec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: CAP };
  const label = `부모 ${N}×${d} · 자식 ${M}×${p}`;
  s.cases++;
  const L = minLineCount(spec);
  const list = listCandidates(spec, L, { kept: KEPT });
  if (list.candidates.length === 0) {
    const next = listCandidates(spec, L + 1, { kept: KEPT });
    let note = `${label} 줄 ${L} 없음 → 줄 ${L + 1} 에 ${next.keptTruncated ? `${KEPT} 넘게` : next.candidates.length}`;
    if (next.candidates.length > 0) {
      const r = arrange(spec, next.candidates[0]);
      const sim = r.ok ? simulate(spec, next.candidates[0]) : null;
      note += r.ok ? ` · 첫 split belt 후보 지어짐(다시 읽기 ${r.same ? "같다" : "다르다"} · 시간 셈 부모 ${sim!.parentsFull ? "다 100%" : `가장 낮은 ${(sim!.parentMin * 100).toFixed(1)}%`})` : ` · 첫 split belt 후보 못지음 — ${reasonKind(r.reason)}`;
      s.noneNext.push(note);
    } else s.none.push(note);
    continue;
  }
  s.withCands++;
  if (list.keptTruncated) s.truncated.push(`${label} 줄 ${L}`);
  let refusedHere = false;
  list.candidates.forEach((c, i) => {
    s.cands++;
    const r = arrange(spec, c);
    if (!r.ok) {
      s.refused++; refusedHere = true;
      const k = reasonKind(r.reason);
      s.reasons.set(k, (s.reasons.get(k) ?? 0) + 1);
      if (i === 0) s.firstRefused.push(`${label} ${candidateName(L, c.id)} — ${k}`);
      return;
    }
    s.built++;
    if (!r.same) { s.readDiff++; if (i === 0) s.firstReadDiff.push(`${label} ${candidateName(L, c.id)}`); }
    if (i === 0) s.firstBuilt++;
  });
  if (refusedHere) s.casesWithRefusal++;
  const first = list.candidates[0];
  const sim = simulate(spec, first);
  if (sim) {
    if (sim.parentsFull) s.firstFull++;
    else s.firstShort.push(`${label} ${candidateName(L, first.id)} — 부모 가장 낮은 ${(sim.parentMin * 100).toFixed(1)}%${sim.settled ? "" : " · 자리 안 잡음"} · ${lineRecord(first.lines, null).replace(/\n/g, " / ")}`);
    if (!sim.settled) s.firstUnsettled++;
  }
}
const pct = (a: number, b: number) => `${a}/${b}`;
const out = [
  `# 격자 ${s.cases} 판 — 배열 Step 1 (가장 적은 줄 수 · 줄 상한 ${CAP}/s · 담는 한도 ${KEPT}) — ${((Date.now() - t0) / 1000).toFixed(0)} 초`,
  ``,
  `가장 적은 줄 수에 split belt 후보가 있는 판 ${pct(s.withCands, s.cases)} · 없는 판 ${s.cases - s.withCands}`,
  `  담는 한도에서 멈춘 판 ${s.truncated.length}${s.truncated.length ? ` — ${s.truncated.join(" · ")}` : ""}`,
  ``,
  `## split belt 후보 전부(가장 적은 줄 수)`,
  `split belt 후보 ${s.cands} — 지어짐 ${s.built} · 못지음 ${s.refused}(못지음이 있는 판 ${s.casesWithRefusal}) · 지었는데 다시 읽기가 다르다 ${s.readDiff}`,
  ...[...s.reasons].map(([k, n]) => `  못지음 — ${k}: ${n}`),
  ``,
  `## 첫 split belt 후보(현재 목표)`,
  `지어짐 ${pct(s.firstBuilt, s.withCands)} · 못지음 ${s.firstRefused.length} · 다시 읽기가 다르다 ${s.firstReadDiff.length}`,
  ...s.firstRefused.map((x) => `  못지음: ${x}`),
  ...s.firstReadDiff.map((x) => `  다시 읽기 다름: ${x}`),
  `시간 셈(보이는 값 · 판정 아님) — 부모가 다 100% ${pct(s.firstFull, s.firstBuilt)} · 아닌 판 ${s.firstShort.length} · 값이 자리 안 잡은 판 ${s.firstUnsettled}`,
  ...s.firstShort.map((x) => `  ${x}`),
  ``,
  `## 가장 적은 줄 수에 split belt 후보가 없는 판(줄 하나 더를 알려고 본다 — 배열은 줄 수를 올려 찾지 않는다)`,
  ...s.noneNext.map((x) => `  ${x}`),
  ...s.none.map((x) => `  ${x} — 줄 하나 더에도 없다`),
];
writeFileSync(join(here, "격자-결과.txt"), out.join("\n") + "\n");
console.log(out.join("\n"));
