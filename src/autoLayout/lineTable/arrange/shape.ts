/**
 * 도형 — split belt 후보 하나를 두 기둥의 칸으로(계획서 Step 1 의 전제를 그대로 따른다 · 손으로 지은 꼴은 split belt 정리 폴더의 `놓기/U11-짓기.cjs`).
 *
 *   기둥       자식 기둥은 왼쪽, 부모 기둥은 오른쪽. 머신은 위에서부터 3 칸씩. 두 기둥의 가운데를 맞춘다.
 *   인서터 행  머신이 줄 하나와만 주고받으면 가운데 행, 줄 둘이면 위 줄이 맨 위 행 · 아래 줄이 맨 아래 행, 줄 셋이면 세 행 다.
 *              줄 넷 이상과 주고받으면 3×3 머신 한 면의 인서터 칸(셋)이 모자라 못 짓는다.
 *   자식 면    줄마다 From 의 머신을 적힌 차례대로 지나고, 마지막 머신(하류 끝) 곁에서 동쪽(두 모듈 사이)으로 꺾여 나간다. 남으로 흐르는 줄은
 *              마지막 팔 한 칸 아래에서 꺾는다 — 싣는 팔이 다 한 레인에 놓게(아래 본문). 그 칸이 이웃 줄의 칸이면(줄 셋과 주고받는 머신) 못 짓는다.
 *   부모 면    줄마다 To 의 첫 머신 곁으로 서쪽에서 들어와 적힌 차례대로 지나고, 마지막 머신 곁에서 머신 쪽(동쪽)을 보고 멈춘다(계획서 Step 1 전제 —
 *              줄 끝 칸이 이웃 줄로 흘러들지 않게. 줄 셋과 주고받는 머신은 세 행을 다 써서 흐름 쪽을 보면 다음 행이 이웃 줄이다).
 *   사이       줄마다 나가는 행에서 동쪽으로 → 제 세로 열에서 드는 행까지 위나 아래로 → 동쪽으로. 세로 열의 차례는 서로 건너지 않게 정한다:
 *              줄 b 가 나가는 행이 줄 a 의 세로 구간 안이면 a 는 b 보다 오른쪽, 줄 b 가 드는 행이 a 의 세로 구간 안이면 a 는 b 보다 왼쪽.
 *              두 기둥이 위에서부터 같은 차례로 나누므로(R12) 이 조건이 서로 부딪치지 않는다 *(유도 · AI)* — 부딪치면 못지음으로 알린다.
 * 이 잇기는 모듈 사이 길 문제의 답이 아니다(3판 R15) — 보이고 재려고 잇기만 한다.
 */
import { linesTouching } from "../query";
import type { CandidateRow, LinkSpec } from "../types";
import type { ArmCell, ArrangeResult, BeltCell, Columns, Dir, LineShape, MachineBox, Side } from "./types";

/** 머신 한 대의 높이 — 시험 키트의 3×3 머신. 한 면의 인서터 칸이 셋이다 */
const H = 3;

export function shapeOf(spec: LinkSpec, cand: CandidateRow): ArrangeResult {
  const M = spec.childCount, N = spec.parentCount, L = cand.lineCount;
  // 두 기둥의 가운데를 맞춘다
  const childTop = Math.max(0, Math.floor((H * N - H * M) / 2)), parentTop = Math.max(0, Math.floor((H * M - H * N) / 2));
  const top = (side: Side, m: number) => (side === "child" ? childTop : parentTop) + H * (m - 1);
  const endOf = (side: Side) => (side === "child" ? "from" : "to") as "from" | "to";

  // 인서터 행 — 머신이 주고받는 줄 수로
  for (const side of ["child", "parent"] as const) {
    const count = side === "child" ? M : N;
    for (let m = 1; m <= count; m++) {
      const touch = linesTouching(cand, endOf(side), m);
      if (touch.length > H) {
        return { ok: false, reason: `${side === "child" ? "자식" : "부모"} ${m} 이 줄 ${touch.length} 개와 주고받는다 — 3×3 머신 한 면의 인서터 칸은 셋이다` };
      }
    }
  }
  const rowOf = (side: Side, m: number, line: number): number => {
    const touch = linesTouching(cand, endOf(side), m);
    const i = touch.indexOf(line);
    const offset = touch.length === 1 ? 1 : touch.length === 2 ? (i === 0 ? 0 : 2) : i;
    return top(side, m) + offset;
  };

  // x — 자식 상자 · 넣는 팔 · 머신 · 내는 팔 · 벨트 | 사이 | 벨트 · 넣는 팔 · 머신 · 내는 팔 · 상자
  const childBelt = 6;
  const parentBelt = childBelt + L + 3;
  const columns: Columns = {
    childChest: 0, childArmIn: 1, childMachine: 2, childArm: 5, childBelt,
    parentBelt, parentArm: parentBelt + 1, parentMachine: parentBelt + 2, parentArmOut: parentBelt + 5, parentChest: parentBelt + 6,
  };

  const machines: MachineBox[] = [];
  for (let m = 1; m <= M; m++) machines.push({ side: "child", machine: m, x: columns.childMachine, y: top("child", m) });
  for (let m = 1; m <= N; m++) machines.push({ side: "parent", machine: m, x: columns.parentMachine, y: top("parent", m) });

  const arms: ArmCell[] = [];
  const belts: BeltCell[] = [];
  const lines: LineShape[] = [];
  const along = (x: number, from: number, to: number) => {
    const out: number[] = [];
    for (let y = from; ; y += Math.sign(to - from) || 1) { out.push(y); if (y === to) break; }
    return out.map((y) => ({ x, y }));
  };

  for (const ln of cand.lines) {
    // 자식 면 — 적힌 차례대로 지나고 마지막 머신 곁에서 동쪽으로.
    // 싣는 팔이 다 한 레인에 놓아야 한다(줄 하나는 레인 하나 — C2). 팔은 서쪽에 서서 먼 레인에 놓는다 — 남으로 흐르는 벨트면 왼쪽, 북으로면 오른쪽.
    // 꺾이는 칸(동쪽을 본다)에는 팔이 뒤에서 놓아 오른쪽 레인이다(docs/factorio/belt-lane-semantics.md §2 — 2026-10-25 사용자 확인).
    // 그래서 남으로 흐르는 줄은 마지막 팔 한 칸 아래에서 꺾는다. 북으로 흐르는 줄은 마지막 팔 자리에서 꺾어도 오른쪽 레인 그대로다.
    const cRows = ln.from.map((m) => rowOf("child", m, ln.line));
    ln.from.forEach((m, i) => arms.push({ side: "child", machine: m, line: ln.line, x: columns.childArm, y: cRows[i] }));
    const cFirst = cRows[0], cLast = cRows[cRows.length - 1];
    const cDir: Dir = cLast > cFirst ? "S" : "N";
    let exit = cLast;
    if (cRows.length > 1 && cDir === "S") {
      const lastMachine = ln.from[ln.from.length - 1];
      if (linesTouching(cand, "from", lastMachine).length === H) {
        return {
          ok: false,
          reason: `줄 ${ln.line} 은 자식 ${lastMachine} 에서 끝나는데, 자식 ${lastMachine} 이 줄 셋과 주고받아 그 아래 행이 이웃 줄의 칸이다 — `
            + "꺾이는 칸에서 실으면 다른 레인에 실린다(3×3 머신 · 팔 길이 1 로는 칸이 모자란다)",
        };
      }
      exit = cLast + 1;
    }
    for (const p of along(childBelt, cFirst, exit)) belts.push({ line: ln.line, part: "child", ...p, dir: p.y === exit ? "E" : cDir });
    // 부모 면 — 첫 머신 곁으로 들어와 적힌 차례대로 지나고 마지막 머신 곁에서 멈춘다
    const pRows = ln.to.map((m) => rowOf("parent", m, ln.line));
    ln.to.forEach((m, i) => arms.push({ side: "parent", machine: m, line: ln.line, x: columns.parentArm, y: pRows[i] }));
    const pFirst = pRows[0], pLast = pRows[pRows.length - 1];
    // 마지막 칸은 머신 쪽(동쪽)을 본다 — 흐름 쪽을 보면, 줄 셋과 주고받는 머신에서는 바로 다음 행이 이웃 줄의 칸이라 그리로 흘러든다
    const pDir: Dir = pLast > pFirst ? "S" : "N";
    for (const p of along(parentBelt, pFirst, pLast)) belts.push({ line: ln.line, part: "parent", ...p, dir: p.y === pLast ? "E" : pDir });
    lines.push({ line: ln.line, exitRow: exit, entryRow: pFirst, column: null });
  }

  // 사이 — 세로 열의 차례(왼쪽부터). 서로 건너지 않게 하는 조건을 다 모아 차례를 매긴다
  const span = (s: LineShape) => [Math.min(s.exitRow, s.entryRow), Math.max(s.exitRow, s.entryRow)] as const;
  const inSpan = (v: number, s: LineShape) => { const [a, b] = span(s); return a <= v && v <= b; };
  const leftOf = new Map<number, Set<number>>(lines.map((s) => [s.line, new Set<number>()])); // a → a 보다 오른쪽이어야 하는 줄들
  for (const a of lines) for (const b of lines) {
    if (a === b) continue;
    if (inSpan(b.exitRow, a)) leftOf.get(b.line)!.add(a.line);   // b 가 a 보다 왼쪽
    if (inSpan(b.entryRow, a)) leftOf.get(a.line)!.add(b.line);  // a 가 b 보다 왼쪽
  }
  const order: number[] = [];
  const indeg = new Map<number, number>(lines.map((s) => [s.line, 0]));
  for (const rights of leftOf.values()) for (const r of rights) indeg.set(r, indeg.get(r)! + 1);
  const ready = lines.map((s) => s.line).filter((l) => indeg.get(l) === 0);
  while (ready.length > 0) {
    ready.sort((p, q) => p - q);
    const l = ready.shift()!;
    order.push(l);
    for (const r of leftOf.get(l)!) { indeg.set(r, indeg.get(r)! - 1); if (indeg.get(r) === 0) ready.push(r); }
  }
  if (order.length !== lines.length) return { ok: false, reason: "두 모듈 사이를 땅 위로 서로 건너지 않고 잇는 세로 열의 차례가 없다" };

  for (const s of lines) {
    const c = childBelt + 2 + order.indexOf(s.line);
    const { exitRow: e, entryRow: p } = s;
    if (e === p) {
      for (let x = childBelt + 1; x < parentBelt; x++) belts.push({ line: s.line, part: "gap", x, y: e, dir: "E" });
      continue;
    }
    s.column = c;
    for (let x = childBelt + 1; x < c; x++) belts.push({ line: s.line, part: "gap", x, y: e, dir: "E" });
    const v: Dir = p > e ? "S" : "N";
    for (const q of along(c, e, p)) belts.push({ line: s.line, part: "gap", ...q, dir: q.y === p ? "E" : v });
    for (let x = c + 1; x < parentBelt; x++) belts.push({ line: s.line, part: "gap", x, y: p, dir: "E" });
  }

  // 지킴 — 두 칸이 한 자리에 놓이지 않는다(위 차례가 맞으면 일어나지 않는다)
  const seen = new Map<string, number>();
  for (const b of belts) {
    const k = `${b.x},${b.y}`;
    if (seen.has(k)) return { ok: false, reason: `줄 ${seen.get(k)} 과 줄 ${b.line} 의 벨트가 (${b.x}, ${b.y}) 한 칸에 놓인다` };
    seen.set(k, b.line);
  }
  const height = Math.max(childTop + H * M, parentTop + H * N);
  return { ok: true, built: { machines, arms, belts, lines, columns, width: columns.parentChest + 1, height } };
}
