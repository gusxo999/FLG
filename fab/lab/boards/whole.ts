import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { minLineCount } from "../../src/autoLayout/lineTable/query";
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
  return { parents: u("parent"), children: u("child"), settled: sim.settled };
}
/** 자식을 나누지 않을 때 줄 L 개가 나를 수 있는 가장 많은 양 — 줄마다 자식을 통째로 */
const most = (M: number, L: number, p: number) => { const k = Math.floor(CAP / p + 1e-9), full = Math.min(M, L * k), rest = Math.min(M - full, L); return full * p + rest * (CAP - k * p); };
/** 자식을 통째로 나눈 줄 나눔 하나 — 줄마다 여유가 고르고 걸친 부모가 적은 것. 늘어놓은 목록을 뒤지지 않고 바로 만든다 */
let clash = 0, takers = 0;
/** 두 조건을 다 지키는 줄 나눔 — 자식은 통째로 나누고, 받는 쪽은 한 줄의 양 끝에 작은 몫이 함께 오지 않게 나눌 곳을 고른다. 없으면 null */
function clean({ parentCount: N, parentRate: d, childCount: M, childRate: p }: LinkSpec, L: number): CandidateRow | null {
  const Q = 12, end = N * Q; // 나눌 곳을 부모 한 대의 1/12 단위로
  const share = (x: number) => { const r = x % Q; return r; };
  type S = { cost: number; from: string | null; m: number; pos: number };
  let layer = new Map<string, S>([["0,0", { cost: 0, from: null, m: 0, pos: 0 }]]);
  const all: Map<string, S>[] = [layer];
  for (let k = 0; k < L; k++) {
    const next = new Map<string, S>();
    for (const [key, s0] of layer) {
      const [used, pos] = key.split(",").map(Number);
      for (let m = 1; m <= M - used - (L - k - 1); m++) {
        if (k === L - 1 && used + m !== M) continue;
        const cap = (Math.min(CAP, m * p) / d) * Q + 1e-6;
        for (let to = pos + 1; to <= Math.min(end, pos + cap); to++) {
          if (k === L - 1 && to !== end) continue;
          const one = Math.floor(pos / Q) === Math.floor((to - 1) / Q), top = share(pos) ? Math.min(Q - share(pos), to - pos) : 0, bottom = share(to) ? Math.min(share(to), to - pos) : 0;
          if (!one && top && bottom && top <= Q / 2 && bottom <= Q / 2) continue;
          const id = `${used + m},${to}`, room = (to - pos) / cap, cost = Math.max(s0.cost, room) + (share(to) ? 0.001 : 0), old = next.get(id);
          if (!old || cost < old.cost) next.set(id, { cost, from: key, m, pos });
        }
      }
    }
    all.push(next); layer = next;
  }
  let key: string | null = `${M},${end}`;
  if (!layer.has(key)) return null;
  const lines: CandidateRow["lines"] = [];
  let c = M; takers = 0; clash = 0;
  for (let k = L; k > 0; k--) {
    const s0: S = all[k].get(key!)!, [, to] = key!.split(",").map(Number), pos = s0.pos, a = Math.floor(pos / Q) + 1, b = Math.ceil(to / Q);
    const from = Array.from({ length: s0.m }, (_, j) => c - s0.m + 1 + j), list = Array.from({ length: b - a + 1 }, (_, j) => a + j);
    const top = share(pos) ? Q - share(pos) : 0;
    if (top && top <= Q / 2) list.reverse();
    if (share(to)) takers++;
    lines.unshift({ line: k, from, to: list }); c -= s0.m; key = s0.from;
  }
  return { id: 0, lineCount: L, lines };
}
function whole({ parentCount: N, parentRate: d, childCount: M, childRate: p }: LinkSpec, L: number): CandidateRow | null {
  let best: { m: number[]; room: number; cross: number } | null = null;
  const walk = (m: number[], left: number) => {
    if (m.length === L) {
      if (left) return;
      const S = m.map((k) => Math.min(CAP, k * p)), all = S.reduce((a, b) => a + b, 0);
      if (all < N * d - 1e-9) return;
      let acc = 0, cross = 0;
      for (const v of S.slice(0, -1)) { acc += v * N * d / all; if (Math.abs(acc / d - Math.round(acc / d)) > 1e-6) cross++; }
      const room = -Math.max(...S.map((v) => v)) + Math.min(...S);
      if (!best || cross < best.cross || (cross === best.cross && room > best.room)) best = { m, room, cross };
      return;
    }
    for (let k = 1; k <= left - (L - m.length - 1); k++) walk([...m, k], left - k);
  };
  walk([], M);
  if (!best) return null;
  const { m } = best as { m: number[] }, S = m.map((k) => Math.min(CAP, k * p)), all = S.reduce((a, b) => a + b, 0), lines: CandidateRow["lines"] = [];
  let c = 1, acc = 0; clash = 0; takers = 0;
  m.forEach((k, i) => {
    const from = Array.from({ length: k }, (_, j) => c + j), lo = acc, hi = acc + S[i] * N * d / all; c += k; acc = hi;
    const a = Math.floor(lo / d + 1e-6) + 1, b = Math.ceil(hi / d - 1e-6), to = Array.from({ length: b - a + 1 }, (_, j) => a + j);
    // 걸친 부모의 적은 몫이 하류 끝에 오게
    const top = Math.min(hi, a * d) - lo, bottom = hi - Math.max(lo, (b - 1) * d), t = top < d - 1e-6 && top <= d / 2 + 1e-6, u = bottom < d - 1e-6 && bottom <= d / 2 + 1e-6;
    if (t && !u) to.reverse();
    if (t && u && a !== b) clash++;
    if (bottom < d - 1e-6 && i < m.length - 1) takers++;
    lines.push({ line: i + 1, from, to });
  });
  return { id: 0, lineCount: L, lines };
}
const part = Number(process.argv[2] ?? 0), of = Number(process.argv[3] ?? 1), rows: unknown[] = [];
let i = -1;
for (const N of [2, 3, 4, 5, 6, 7, 8]) for (const d of GRID) for (const p of GRID) {
  const M = Math.ceil((N * d) / p - 1e-9);
  if (M > 8 || N * d <= CAP + 1e-9) continue;
  if (++i % of !== part) continue;
  const L = minLineCount({ parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: CAP });
  let more = 0; while (more < 12 && most(M + more, L, p) < N * d - 1e-9) more++;
  let lines = 0; while (lines < 12 && most(M, L + lines, p) < N * d - 1e-9) lines++;
  const row: Record<string, unknown> = { N, d, M, p, L, more, lines };
  const kp = Math.floor(CAP / d + 1e-9), need = (l: number) => { // 줄 l 개에 부모를 통째로 — 드는 자식의 가장 적은 수
    if (!kp || N > l * kp) return null;
    let best = Infinity;
    const go = (left: number, l2: number, sum: number) => { if (!l2) { if (!left) best = Math.min(best, sum); return; } for (let k = 0; k <= Math.min(kp, left); k++) go(left - k, l2 - 1, sum + (k ? Math.ceil((k * d) / p - 1e-9) : 0)); };
    go(N, l, 0); return best;
  };
  let L2 = L; while (L2 < 20 && need(L2) === null) L2++;
  row.both = { lines: L2 - L, more: need(L2)! - M };
  // 자식을 그만큼 늘려 같은 줄 수로 지어 본다. 안 되면 자식은 그대로 두고 줄을 늘린다
  for (const [m, l] of [[M + more, L], [M, L + lines]] as const) {
    const spec: LinkSpec = { parentCount: N, parentRate: d, childCount: m, childRate: p, lineCap: CAP };
    if (m > 12) continue;
    const c = whole(spec, l);
    const s = c ? simulate(spec, c) : null, key = l === L && m === M + more ? "byMachine" : "byLine";
    row[key] = c ? (s ? { min: Math.min(...s.parents), settled: s.settled, clash, takers } : "못지음") : "없음";
    if (!more) break;
  }
  for (const [e, l] of [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [3, 0], [2, 1], [0, 2], [4, 0], [1, 2], [2, 2]] as const) {
    const spec: LinkSpec = { parentCount: N, parentRate: d, childCount: M + e, childRate: p, lineCap: CAP }, c = clean(spec, L + l);
    if (!c) continue;
    const s = simulate(spec, c);
    row.clean = { more: e, lines: l, min: s ? Math.min(...s.parents) : null, takers, c: c.lines.map((x) => ({ from: x.from, to: x.to })) };
    break;
  }
  // 기계를 하나도 늘리지 않고 줄만 늘릴 때
  for (let l = 0; l <= 6 && L + l <= M; l++) {
    const spec: LinkSpec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: CAP }, c = clean(spec, L + l);
    if (!c) continue;
    const s = simulate(spec, c);
    row.onlyLines = { lines: l, min: s ? Math.min(...s.parents) : null };
    break;
  }
  rows.push(row);
}
writeFileSync(join(here, `whole-${part}.json`), JSON.stringify(rows));
