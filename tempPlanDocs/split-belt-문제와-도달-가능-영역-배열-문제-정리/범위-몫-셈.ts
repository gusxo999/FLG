// 배치 2 문제(2026-11-06) — U11 의 두 판에서 C4 를 바꾸면 남는 split belt 후보가 몇인가. 탐색이라 견적서를 붙이지 않았다.
// **기록이다 — 지금 코드로는 돌지 않는다**(2026-11-12 적음). 2026-11-06 의 줄 표 코드(커밋 fb007fe 의 `src/autoLayout/link/lineTable/`)에서 돌았다.
// 그 뒤 코드가 `src/autoLayout/lineTable/` 로 옮았고(2026-11-10), 이 셈이 끄고 켜던 요구(C4 · R18)와 `lineCountBounds` · `ClauseId` 는 걷었으며(2026-11-11 · 커밋 e06e3c1),
// split belt 후보는 줄마다 From · To 의 머신과 차례로 가르게 됐다(2026-11-12 — 충돌은 split belt 후보가 아니다). 수는 배치-2-문제.md §2.4 에 남아 있고,
// 다시 돌리려면 `git worktree add <폴더> fb007fe` 에서 아래 명령을 친다.
//   npx vite-node tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/범위-몫-셈.ts
// 줄 표 코드(lineTable/query.ts)로 C4 를 끄고 늘어놓은 뒤, 줄마다 작은 몫을 세는 법 셋으로 다시 센다.
//   지금 C4                 — 두 편 합쳐 하나까지(정의 3판)
//   한 값이어야 하는 몫만    — 이웃한 두 줄에 부모 · 자식이 함께 걸친 곳(줄이 나뉘는 곳의 두 쪽이 다 머신 안)의 두 머신은 세지 않는다.
//                             남는 몫이 0 이면 그 두 머신의 몫만 범위를 갖는다(배치-2-문제.md §2.3)
//   같은 편끼리만            — C4 의 *두 편에 하나씩* 을 뺀다
// C3 의 흐름 충돌은 줄 표가 빼지 않으므로 든 채로 센다 — 수는 위 끝 쪽으로 기운다.
import { queryLineTable, lineCountBounds, amountsOf } from "../../src/autoLayout/link/lineTable/query";
import type { Cut, LinkSpec, ClauseId } from "../../src/autoLayout/link/lineTable/types";

const spec = (N: number, d: number, p: number, cap = 15): LinkSpec => ({
  parentCount: N, parentRate: d, childCount: Math.ceil((N * d) / p - 1e-9), childRate: p, lineCap: cap,
});
const side = (c: Cut["parent"]) => (c.kind === "boundary" ? `B${c.i}` : `S${c.i}${c.small[0]}`);
const keyOf = (cuts: Cut[]) => cuts.map((c) => `${side(c.parent)}|${side(c.child)}`).join(" ");
const noC4: ClauseId[] = ["C1", "U10", "R18", "C2"];

console.log(`# 범위-몫-셈.ts — 줄 표 코드 · 건 절 ${noC4.join(" · ")}(C4 는 끄고 아래 셋으로 다시 셈) · 줄 상한 15/s · C3 흐름 충돌은 든 채로`);
for (const [N, d, p] of [[3, 15, 9], [5, 9, 15]] as const) {
  const s = spec(N, d, p);
  const { min, max } = lineCountBounds(s);
  console.log(`\n부모 ${N} × ${d} · 자식 ${s.childCount} × ${p} · 줄 ${min} ~ ${max}`);
  for (let L = min; L <= max; L++) {
    const res = queryLineTable(s, L, { clauses: noC4, kept: 100000 });
    const cands = res.candidates.filter((c) => c.removed.length === 0);
    let now = 0, pinnedOnly = 0, sameSide = 0;
    for (const c of cands) {
      const rows = res.lines.filter((l) => l.candidate === c.id);
      const free = new Set<string>();
      for (const cut of c.cuts) {
        if (cut.parent.kind === "inside" && cut.child.kind === "inside") {
          free.add(`parent:${cut.parent.i + 1}`); free.add(`child:${cut.child.i + 1}`);
        }
      }
      if (rows.every((r) => r.smalls.length <= 1)) now++;
      if (rows.every((r) => r.smalls.filter((m) => !free.has(`${m.end}:${m.machine}`)).length <= 1)) pinnedOnly++;
      if (rows.every((r) => r.smalls.filter((m) => m.end === "child").length <= 1 && r.smalls.filter((m) => m.end === "parent").length <= 1)) sameSide++;
    }
    console.log(`  줄 ${L}: C4 없이 ${cands.length}${res.keptTruncated ? "(잘림)" : ""} · 지금 C4 ${now} · 한 값이어야 하는 몫만 ${pinnedOnly} · 같은 편끼리만 ${sameSide}`);
  }
}
// 배치 2 · 제안 배치의 행이 셋 가운데 어디에 남나
{
  const s = spec(3, 15, 9);
  const res = queryLineTable(s, 4, { clauses: noC4, kept: 100000 });
  for (const [name, key] of [["배치 2(자식 1 의 작은 몫을 줄 1 로)", "S0u|S0u S1u|B2 B2|S3u"], ["제안 배치", "B1|S1d S1u|B2 B2|S3u"]] as const) {
    const c = res.candidates.find((x) => keyOf(x.cuts) === key);
    if (!c) { console.log(`\n${name}: 늘어놓기에 없다`); continue; }
    const rows = res.lines.filter((l) => l.candidate === c.id);
    console.log(`\n${name} — 줄의 양 ${JSON.stringify(amountsOf(s, 4, c.cuts).lines)}`);
    for (const r of rows) console.log(`  줄 ${r.line} 의 작은 몫: ${r.smalls.map((m) => `${m.end === "child" ? "자식" : "부모"} ${m.machine}`).join(" · ") || "없음"}`);
  }
}
