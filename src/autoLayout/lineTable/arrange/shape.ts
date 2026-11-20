/**
 * 도형 — split belt 후보 하나를 두 기둥의 칸으로(계획서 Step 1 의 전제를 그대로 따른다 · 손으로 지은 꼴은 split belt 정리 폴더의 `놓기/U11-짓기.cjs`).
 *
 * **배열로 푼다.** 팔(인서터)은 머신 바로 옆 칸에 서서 그 너머 한 칸에 닿는다 — 기둥을 따라 늘어선 그 한 칸 폭의 세로줄이 도달 가능 영역이다(3판 §0.1).
 * 줄 여럿이 그 세로줄 하나를 나눠 쓰므로, 세로줄의 **행마다 주인(줄 하나 또는 빈칸)** 을 적은 배열을 채운다(짓는 법 README §1 — *내는 것은 세로줄의 행마다 주인*).
 * 배열의 칸 하나에는 값이 하나라, *한 칸에 벨트 하나* 가 배열의 꼴로 지켜진다 — 두 줄이 한 행을 원하면 적을 수 없어 못 짓는다.
 * 두 기둥 사이도 같다 — 세로 열마다 주인 줄을 적은 배열(왼쪽부터). 벨트는 마지막에 이 배열들대로 놓는다.
 *
 *   기둥       자식 기둥은 왼쪽, 부모 기둥은 오른쪽. 머신은 위에서부터 3 칸씩. 두 기둥의 가운데를 맞춘다.
 *   팔 자리    머신이 줄 하나와만 주고받으면 가운데 행, 줄 둘이면 위 줄이 맨 위 행 · 아래 줄이 맨 아래 행, 줄 셋이면 세 행 다.
 *              줄 넷 이상과 주고받으면 3×3 머신 한 면의 팔 자리(셋)가 모자라 못 짓는다.
 *   자식 쪽 배열  줄마다 child 의 첫 팔 자리부터 마지막 팔 자리까지 적힌 차례대로 지나고, 마지막 머신(하류 끝) 곁에서 동쪽(두 모듈 사이)으로 나간다.
 *              남으로 흐르는 줄은 마지막 팔 한 칸 아래 행에서 나간다 — 싣는 팔이 다 한 레인에 놓게(아래 본문). 그 행이 이웃 줄의 것이면 못 짓는다.
 *   부모 쪽 배열  줄마다 parent 의 첫 팔 자리 행으로 서쪽에서 들어와 적힌 차례대로 지나고, 마지막 팔 자리에서 머신 쪽(동쪽)을 보고 멈춘다(계획서 Step 1 전제 —
 *              줄 끝 칸이 이웃 줄로 흘러들지 않게. 줄 셋과 주고받는 머신은 세 행을 다 써서 흐름 쪽을 보면 다음 행이 이웃 줄이다).
 *   사이 배열  줄마다 나가는 행에서 동쪽으로 → 제 세로 열에서 드는 행까지 위나 아래로 → 동쪽으로. 세로 열의 차례는 서로 건너지 않게 정한다:
 *              줄 b 가 나가는 행이 줄 a 의 세로 구간 안이면 a 는 b 보다 오른쪽, 줄 b 가 드는 행이 a 의 세로 구간 안이면 a 는 b 보다 왼쪽.
 *              두 기둥이 위에서부터 같은 차례로 나누므로(R12) 이 조건이 서로 부딪치지 않는다 *(유도 · AI)* — 부딪치면 못지음으로 알린다.
 * 이 잇기는 모듈 사이 길 문제의 답이 아니다(3판 R15) — 보이고 재려고 잇기만 한다.
 */
import { linesTouching } from "../query";
import type { CandidateRow, LinkSpec } from "../types";
import type { ArmCell, ArrangeResult, BeltCell, Columns, Dir, LineShape, MachineBox, RowOwner, Side, Stuck } from "./types";

/** 머신 한 대의 높이 — 시험 키트의 3×3 머신. 한 면의 팔 자리가 셋이다 */
const H = 3;
const SIDE_NAME: Record<Side, string> = { child: "자식", parent: "부모" };

export function shapeOf(spec: LinkSpec, cand: CandidateRow): ArrangeResult {
  const M = spec.childCount, N = spec.parentCount, L = cand.lineCount;
  // 두 기둥의 가운데를 맞춘다
  const childTop = Math.max(0, Math.floor((H * N - H * M) / 2)), parentTop = Math.max(0, Math.floor((H * M - H * N) / 2));
  const height = Math.max(childTop + H * M, parentTop + H * N);
  const top = (side: Side, m: number) => (side === "child" ? childTop : parentTop) + H * (m - 1);

  // 팔 자리 — 머신이 주고받는 줄 수로
  for (const side of ["child", "parent"] as const) {
    const count = side === "child" ? M : N;
    for (let m = 1; m <= count; m++) {
      const touch = linesTouching(cand, side, m);
      if (touch.length > H) {
        return { ok: false, reason: `${SIDE_NAME[side]} ${m} 이 줄 ${touch.length} 개와 주고받는다 — 3×3 머신 한 면의 인서터 칸은 셋이다` };
      }
    }
  }
  const rowOf = (side: Side, m: number, line: number): number => {
    const touch = linesTouching(cand, side, m);
    const i = touch.indexOf(line);
    const offset = touch.length === 1 ? 1 : touch.length === 2 ? (i === 0 ? 0 : 2) : i;
    return top(side, m) + offset;
  };

  // x — 자식 상자 · 넣는 팔 · 머신 · 내는 팔 · 세로줄 | 사이 | 세로줄 · 넣는 팔 · 머신 · 내는 팔 · 상자
  const childBelt = 6;
  const parentBelt = childBelt + L + 3;
  const columns: Columns = {
    childChest: 0, childArmIn: 1, childMachine: 2, childArm: 5, childBelt,
    parentBelt, parentArm: parentBelt + 1, parentMachine: parentBelt + 2, parentArmOut: parentBelt + 5, parentChest: parentBelt + 6,
  };
  const width = columns.parentChest + 1;
  const machines: MachineBox[] = [];
  for (let m = 1; m <= M; m++) machines.push({ side: "child", machine: m, x: columns.childMachine, y: top("child", m) });
  for (let m = 1; m <= N; m++) machines.push({ side: "parent", machine: m, x: columns.parentMachine, y: top("parent", m) });

  // ── 두 세로줄의 배열 — 행마다 주인 ─────────────────────────────────────
  const faces: Record<Side, (RowOwner | null)[]> = { child: Array(height).fill(null), parent: Array(height).fill(null) };
  const arms: ArmCell[] = [];
  const lines: LineShape[] = [];
  const flow: Record<Side, Map<number, Dir>> = { child: new Map(), parent: new Map() };
  const span = (a: number, b: number) => { const out: number[] = []; for (let y = a; ; y += Math.sign(b - a) || 1) { out.push(y); if (y === b) break; } return out; };
  const describe = (o: RowOwner) => (o.role === "팔" ? `줄 ${o.line} 의 팔 자리` : o.edge === "나감" ? `줄 ${o.line} 이 나가는 행` : `줄 ${o.line} 이 지나가는 행`);
  /** 배열의 한 칸에 주인을 적는다 — 이미 다른 줄의 것이면 적을 수 없다(한 칸에 벨트 하나). 그때는 거기까지 채운 배열과 그 칸을 함께 낸다 */
  const claim = (side: Side, row: number, o: RowOwner): Extract<ArrangeResult, { ok: false }> | null => {
    const cur = faces[side][row];
    if (!cur) { faces[side][row] = o; return null; }
    const lastDown = [cur, o].find((x) => x.role === "지나감" && x.edge === "나감");
    const stuck: Stuck = { machines, arms, faces, columns, width, height, conflict: { side, row, has: cur, wants: o } };
    const reason = `${SIDE_NAME[side]} 쪽 세로줄의 행 ${row} 에 두 줄이 함께 놓이려 한다(${describe(cur)} · ${describe(o)})`
      + (lastDown
        ? ` — 아래로 흐르는 줄 ${lastDown.line} 은 싣는 팔이 다 한 레인에 놓게 마지막 팔 한 칸 아래에서 나가야 하는데, 그 행이 이웃 줄의 것이다`
          + "(머신 한 대가 줄 셋과 주고받아 세 행을 다 쓴다 · 3×3 머신 · 팔 길이 1)"
        : "");
    return { ok: false, reason, stuck };
  };

  // 팔 자리 — 줄마다 child · parent 의 머신 곁. 배열을 채우기 전에 다 정해진다(머신이 주고받는 줄 수로만 정해진다)
  const rowsOf = cand.lines.map((ln) => ({ c: ln.child.map((m) => rowOf("child", m, ln.line)), p: ln.parent.map((m) => rowOf("parent", m, ln.line)) }));
  cand.lines.forEach((ln, k) => {
    ln.child.forEach((m, i) => arms.push({ side: "child", machine: m, line: ln.line, x: columns.childArm, y: rowsOf[k].c[i] }));
    ln.parent.forEach((m, i) => arms.push({ side: "parent", machine: m, line: ln.line, x: columns.parentArm, y: rowsOf[k].p[i] }));
  });

  for (const [k, ln] of cand.lines.entries()) {
    // 자식 쪽 — 싣는 팔이 다 한 레인에 놓아야 한다(줄 하나는 레인 하나 — C2). 팔은 서쪽에 서서 먼 레인에 놓는다 — 남으로 흐르는 벨트면 왼쪽, 북으로면 오른쪽.
    // 나가는 칸(동쪽을 본다)에는 팔이 뒤에서 놓아 오른쪽 레인이다(docs/factorio/belt-lane-semantics.md §2 — 2026-10-25 사용자 확인).
    // 그래서 남으로 흐르는 줄은 마지막 팔 한 칸 아래 행에서 나간다. 북으로 흐르는 줄은 마지막 팔 자리에서 나가도 오른쪽 레인 그대로다.
    const cRows = rowsOf[k].c;
    const cFirst = cRows[0], cLast = cRows[cRows.length - 1];
    const cDir: Dir = cLast > cFirst ? "S" : "N";
    const exit = cRows.length > 1 && cDir === "S" ? cLast + 1 : cLast;
    for (const y of span(cFirst, exit)) {
      const stop = claim("child", y, { line: ln.line, role: cRows.includes(y) ? "팔" : "지나감", ...(y === exit ? { edge: "나감" as const } : {}) });
      if (stop) return stop;
    }
    flow.child.set(ln.line, cDir);
    // 부모 쪽 — 첫 팔 자리로 들어와 적힌 차례대로 지나고 마지막 팔 자리에서 멈춘다
    const pRows = rowsOf[k].p;
    const pFirst = pRows[0], pLast = pRows[pRows.length - 1];
    for (const y of span(pFirst, pLast)) {
      const edge = y === pLast ? "멈춤" as const : y === pFirst ? "들어옴" as const : undefined;
      const stop = claim("parent", y, { line: ln.line, role: pRows.includes(y) ? "팔" : "지나감", ...(edge ? { edge } : {}) });
      if (stop) return stop;
    }
    flow.parent.set(ln.line, pLast > pFirst ? "S" : "N");
    lines.push({ line: ln.line, exitRow: exit, entryRow: pFirst, column: null });
  }

  // ── 사이의 배열 — 세로 열마다 주인(왼쪽부터). 서로 건너지 않게 하는 조건을 다 모아 차례를 매긴다 ────
  const vspan = (s: LineShape) => [Math.min(s.exitRow, s.entryRow), Math.max(s.exitRow, s.entryRow)] as const;
  const inSpan = (v: number, s: LineShape) => { const [a, b] = vspan(s); return a <= v && v <= b; };
  const leftOf = new Map<number, Set<number>>(lines.map((s) => [s.line, new Set<number>()])); // a → a 보다 오른쪽이어야 하는 줄들
  for (const a of lines) for (const b of lines) {
    if (a === b) continue;
    if (inSpan(b.exitRow, a)) leftOf.get(b.line)!.add(a.line);   // b 가 a 보다 왼쪽
    if (inSpan(b.entryRow, a)) leftOf.get(a.line)!.add(b.line);  // a 가 b 보다 왼쪽
  }
  const gap: number[] = [];
  const indeg = new Map<number, number>(lines.map((s) => [s.line, 0]));
  for (const rights of leftOf.values()) for (const r of rights) indeg.set(r, indeg.get(r)! + 1);
  const ready = lines.map((s) => s.line).filter((l) => indeg.get(l) === 0);
  while (ready.length > 0) {
    ready.sort((p, q) => p - q);
    const l = ready.shift()!;
    gap.push(l);
    for (const r of leftOf.get(l)!) { indeg.set(r, indeg.get(r)! - 1); if (indeg.get(r) === 0) ready.push(r); }
  }
  if (gap.length !== lines.length) return { ok: false, reason: "두 모듈 사이를 땅 위로 서로 건너지 않고 잇는 세로 열의 차례가 없다" };

  // ── 배열대로 벨트를 놓는다 ─────────────────────────────────────────────
  const belts: BeltCell[] = [];
  faces.child.forEach((o, y) => { if (o) belts.push({ line: o.line, part: "child", x: childBelt, y, dir: o.edge === "나감" ? "E" : flow.child.get(o.line)! }); });
  faces.parent.forEach((o, y) => { if (o) belts.push({ line: o.line, part: "parent", x: parentBelt, y, dir: o.edge === "멈춤" ? "E" : flow.parent.get(o.line)! }); });
  for (const s of lines) {
    const c = childBelt + 2 + gap.indexOf(s.line);
    const { exitRow: e, entryRow: p } = s;
    if (e === p) {
      for (let x = childBelt + 1; x < parentBelt; x++) belts.push({ line: s.line, part: "gap", x, y: e, dir: "E" });
      continue;
    }
    s.column = c;
    for (let x = childBelt + 1; x < c; x++) belts.push({ line: s.line, part: "gap", x, y: e, dir: "E" });
    const v: Dir = p > e ? "S" : "N";
    for (const y of span(e, p)) belts.push({ line: s.line, part: "gap", x: c, y, dir: y === p ? "E" : v });
    for (let x = c + 1; x < parentBelt; x++) belts.push({ line: s.line, part: "gap", x, y: p, dir: "E" });
  }

  // 지킴 — 두 칸이 한 자리에 놓이지 않는다(위 배열이 맞으면 일어나지 않는다)
  const seen = new Map<string, number>();
  for (const b of belts) {
    const k = `${b.x},${b.y}`;
    if (seen.has(k)) return { ok: false, reason: `줄 ${seen.get(k)} 과 줄 ${b.line} 의 벨트가 (${b.x}, ${b.y}) 한 칸에 놓인다` };
    seen.set(k, b.line);
  }
  return { ok: true, built: { machines, arms, belts, lines, faces, gap, columns, width, height } };
}
