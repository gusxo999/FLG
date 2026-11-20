// 배열이 실제로 지은 꼴을 보는 판들 — split belt 후보를 짓고(src/autoLayout/lineTable/arrange) 놓기 파일로 쓰고, 다시 읽고, 시간 셈으로 잰다.
//   npx vite-node tempPlanDocs/도달-가능-영역-배열/보기.ts [자료 JSON 을 쓸 경로]
// 놓기 파일은 이 폴더의 놓기/ 에 쓴다 — `node factoriolayoutgen.mjs place tempPlanDocs/도달-가능-영역-배열/놓기/<파일> --as <이름>` 뒤 `link <이름> --open` · `flow <이름> time`.
// 자료 JSON 은 사람에게 보이는 임시 화면(처음 보는 사람용 페이지)이 읽는다. 시간 셈의 가동률은 보이는 값이지 판정이 아니다(계획서 — 가동률로 판정하지 않는다).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { amountsOf, listCandidates } from "../../src/autoLayout/lineTable/query";
import { candidateName } from "../../src/autoLayout/lineTable/group";
import { lineRecord, orderText } from "../../src/autoLayout/lineTable/record";
import { arrange } from "../../src/autoLayout/lineTable/arrange/build";
import type { LinkSpec } from "../../src/autoLayout/lineTable/types";
import { cellsOfPlacements, gridFromPayload, prototypesOf, type LayoutLinkPayload, type Placement } from "../../src/layoutLink/codec";
import { simulateLayout } from "../../src/analysis/flow/simulate";

const here = dirname(fileURLToPath(import.meta.url));
const kitPath = resolve(here, "../split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json");
const kit = JSON.parse(readFileSync(kitPath, "utf8")) as { entities: unknown[]; recipes: unknown[] };

interface Case { key: string; title: string; story: string; spec: LinkSpec; L: number; n: number }
const cases: Case[] = [
  { key: "u11-1", title: "U11 — 첫 split belt 후보", story: "자식 5 대(한 대 9/s)가 만든 45/s 를 부모 3 대(한 대 15/s)가 다 써야 한다. 벨트 한 줄은 15/s 까지라 줄 셋이면 딱 맞지만, 줄 셋으로는 지을 수 있는 길이 없어 줄 넷이다. 늘어놓은 차례의 첫째를 지었다.", spec: { parentCount: 3, parentRate: 15, childCount: 5, childRate: 9, lineCap: 15 }, L: 4, n: 1 },
  { key: "u11-8", title: "U11 — 손으로 서는 것을 보인 배치(배치 2)", story: "같은 판에서 사람이 손으로 따라가 모든 기계가 다 돈다고 보인 줄 나눔이다. 자식 1 과 부모 1 이 두 줄에 함께 걸친다.", spec: { parentCount: 3, parentRate: 15, childCount: 5, childRate: 9, lineCap: 15 }, L: 4, n: 8 },
  { key: "u11-74", title: "U11 — 계획은 맞는데 게임에서 안 도는 배치(제안 배치)", story: "계획한 양(15 · 3 · 12 · 15)으로는 모든 기계가 다 돈다. 그런데 팔(인서터)은 두 줄에서 반쯤씩 집으려 해서 계획대로 나누지 않는다. 그래서 지금의 목록에는 들어 있지만, 게임처럼 돌려 보면 다 돌지 못한다.", spec: { parentCount: 3, parentRate: 15, childCount: 5, childRate: 9, lineCap: 15 }, L: 4, n: 74 },
  { key: "x-1", title: "보기 2 의 품목 X — 첫 split belt 후보", story: "자식 3 대(한 대 11/s)가 부모 6 대(한 대 4/s)에게 24/s 를 준다. 줄 둘. 둘째 줄은 자식 쪽에서 아래에서 위로 흐른다(3 → 1).", spec: { parentCount: 6, parentRate: 4, childCount: 3, childRate: 11, lineCap: 15 }, L: 2, n: 1 },
  { key: "p1-1", title: "판 1 — 첫 split belt 후보", story: "자식 2 대(한 대 10/s)가 부모 8 대(한 대 2.5/s)에게 20/s 를 준다. 줄 둘.", spec: { parentCount: 8, parentRate: 2.5, childCount: 2, childRate: 10, lineCap: 15 }, L: 2, n: 1 },
  { key: "u11-49", title: "U11 — 배열이 못 지은 것", story: "같은 판의 다른 줄 나눔이다. 자식 2 가 줄 셋과 주고받는데, 그 가운데 위 줄(아래로 흐른다)이 자식 2 에서 끝난다. 그 줄은 자식 2 곁에서 옆으로 꺾여 나가야 하는데, 꺾이는 칸에 팔이 뒤에서 놓으면 물건이 벨트의 다른 쪽 레인에 올라간다. 한 칸 아래로 내려 꺾으려 해도 그 칸은 이웃 줄이 쓴다. 그래서 짓지 않고 까닭을 낸다.", spec: { parentCount: 3, parentRate: 15, childCount: 5, childRate: 9, lineCap: 15 }, L: 4, n: 49 },
  { key: "p1-339", title: "판 1 — 한 기계가 줄 셋과 주고받는 배치", story: "줄 셋. 부모 3 이 세 줄 모두에서 받는다 — 기계 한 면에 팔이 셋 붙는다.", spec: { parentCount: 8, parentRate: 2.5, childCount: 2, childRate: 10, lineCap: 15 }, L: 3, n: 339 },
];

const outPlace = join(here, "놓기");
mkdirSync(outPlace, { recursive: true });
const data = cases.map((c) => {
  const list = listCandidates(c.spec, c.L);
  const cand = list.candidates.find((x) => x.id === c.n - 1);
  if (!cand) throw new Error(`${c.key}: 줄 수 ${c.L} - ${c.n} 이 없다`);
  const name = candidateName(c.L, cand.id);
  const r = arrange(c.spec, cand, `${c.title} · ${name}`);
  if (!r.ok) {
    return {
      key: c.key, title: c.title, story: c.story, name, spec: c.spec, lineCount: c.L, candidates: list.candidates.length, ok: false, reason: r.reason,
      lines: cand.lines.map((l) => ({ line: l.line, from: l.child, to: l.parent, fromText: orderText(l.child), toText: orderText(l.parent), amount: amountsOf(c.spec, cand).lines[l.line - 1] })),
    };
  }
  const file = { ...r.file, prototypes: "../../split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json" };
  writeFileSync(join(outPlace, `${c.key}.json`), JSON.stringify(file, null, 1));
  // 시간 셈 — 앱 캔버스의 시간 셈과 같은 함수
  const merged: LayoutLinkPayload = { v: 1, entities: kit.entities as never, recipes: [...(kit.recipes as never[]), ...(r.file.recipes as never[])], modules: [], cells: [] };
  const lookup = prototypesOf(merged);
  const { cells, problems } = cellsOfPlacements(r.file.place as Placement[], lookup.entityMap);
  if (problems.length) throw new Error(`${c.key}: ${problems.join(" · ")}`);
  const grid = gridFromPayload({ ...merged, cells });
  const sim = simulateLayout(grid, { ...lookup, inserterOverrides: r.file.inserterOverrides, interiorBbox: null });
  const amounts = amountsOf(c.spec, cand);
  const machines = r.built.machines.map((m) => {
    const s = sim.machines.find((q) => q.x === m.x && q.y === m.y);
    return { side: m.side, machine: m.machine, x: m.x, y: m.y, u: s ? Math.round(s.u * 1000) / 10 : null, starved: s ? Math.round(s.starved * 1000) / 10 : null, full: s ? Math.round(s.outputFull * 1000) / 10 : null };
  });
  return {
    key: c.key, title: c.title, story: c.story, name, spec: c.spec, lineCount: c.L, candidates: list.candidates.length, ok: true,
    lines: cand.lines.map((l, i) => ({ line: l.line, from: l.child, to: l.parent, fromText: orderText(l.child), toText: orderText(l.parent), amount: amounts.lines[i] })),
    record: lineRecord(cand.lines, amounts),
    built: { width: r.built.width, height: r.built.height, columns: r.built.columns, machines: r.built.machines, arms: r.built.arms, belts: r.built.belts, lines: r.built.lines },
    readBack: { same: r.same, lines: r.read.lines, problems: r.read.problems },
    sim: { seconds: sim.seconds, settled: sim.settled, full: sim.summary.full, short: sim.summary.short, total: sim.summary.total, machines },
    placeFile: `tempPlanDocs/도달-가능-영역-배열/놓기/${c.key}.json`,
  };
});
const out = process.argv[2];
if (out) writeFileSync(out, JSON.stringify(data));
for (const d of data) {
  if (!d.ok) { console.log(`${d.key}: 못지음 — ${(d as { reason: string }).reason}`); continue; }
  const x = d as Extract<typeof d, { sim: unknown }>;
  console.log(`${x.key} ${x.name}: 다시 읽기 ${x.readBack.same ? "같다" : "다르다"} · 시간 셈 ${x.sim.full}/${x.sim.total} 대 100% (${x.sim.seconds}초${x.sim.settled ? "" : " · 자리 안 잡음"}) · ${x.sim.machines.map((m) => `${m.side === "child" ? "자" : "부"}${m.machine} ${m.u}%`).join(" ")}`);
}
