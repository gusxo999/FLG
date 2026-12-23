import type { Block, Ent, Pin } from './block';
import type { Netlist } from './cut';
import type { Gate } from './design';
import type { Arrangement, Seat } from './place';
import { finish } from './power';
import { back, DY, E, LayoutError, N, S, W as West, type Dir, type Work } from './work';

/**
 * 묶음 밖의 자리와 배선을 **찾지 않고** 짓는다 — 배선을 찾다가 막혔을 때 쓴다.
 *
 * 한 번 지나가며 짓는다. 놓은 것을 되돌리거나 다른 것을 해 보는 일이 없다.
 *   자리   받은 차례대로 왼쪽과 오른쪽에 쌓는다. 드나드는 높이가 맞은편 묶음과 겹치면 한 칸씩 내린다
 *   세로   줄마다 통로에 세로줄 하나. 위에서 시작하는 줄부터, 들어맞는 첫 칸에 세운다
 *   가로   높이 하나는 줄 하나가 혼자 쓴다. 남의 세로줄은 땅속으로 지난다. 올라왔다 다시 들어갈 두 칸을 지하 사거리마다 비워 둔다
 * 들어맞는 칸이 없으면 통로가 그만큼 넓어질 뿐이므로 못 짓는 일이 생기지 않는다. 대가는 넓이다.
 * 다만 지하벨트가 네 칸, 지하 관이 다섯 칸은 건너야 한다 — 비워 둔 두 칸 사이에 세로줄과 분배기가 설 세 칸이 있어야 한다.
 */

type Side = -1 | 1;
interface Cell { x: number; y: number }
/** 묶음에서 드나드는 곳 — `row` 는 통로를 가로지르는 높이, `x` 는 가로가 끝나는 열. 거기서 꺾어 핀까지 가면 `up` 에 꺾는 칸부터 핀까지를 흐르는 쪽과 함께 적는다 */
interface Term { net: number; side: Side; seat: Seat; row: number; x: number; source: boolean; flat: boolean; first: boolean; up: (Cell & { dir: Dir })[] }
interface Line { id: number; good: number; fluid: boolean; flow: number; top: boolean; bottom: boolean; terms: Term[] }
/** 세로줄이 정한 것 — 가로가 이을 칸 */
interface Joint { t: Term; x: number }
/** 줄 하나의 세로줄. `foot` 은 바닥으로 나가는 열 — 없으면 세우려던 열이다 */
interface Trunk { ents: Ent[]; hold: Cell[]; joints: Joint[]; foot?: number }

export function layByRule(work: Work, net: Netlist, a: Arrangement): ReturnType<typeof finish> {
  // 섞인 줄은 갈래의 차례에 제약이 있어 여기의 규칙으로는 세우지 못한다 — 부른 쪽이 섞지 않고 다시 나눈다
  if (net.nets.some((n) => n.mix)) throw new LayoutError('route', -1, '섞인 줄');
  // 두 칸을 비워 두는 간격. 벨트는 첫 칸을 땅 위로 지나고 둘째 칸에서 들어가므로 사거리보다 한 칸 길어도 된다.
  // 관은 땅 위의 칸이 위아래 줄의 관과 닿을 수 있어 첫 칸에서 바로 들어간다. 그래서 사거리를 넘지 않게 한다
  const hop = work.tools.beltHop, P = Math.min(hop + 1, net.nets.some((n) => n.fluid) ? work.tools.pipeHop : Infinity);
  const seats = [...a.left, ...a.right], lines: Line[] = net.nets.map((n) => ({ id: n.id, good: n.good, fluid: n.fluid, flow: n.flow, top: n.from.includes('edge'), bottom: n.to.includes('edge'), terms: [] }));
  const ents: Ent[] = [];

  // ── 묶음마다 드나드는 곳 ────────────────────────────────────────────────
  const termsOf = new Map<Seat, Term[]>();
  for (const s of seats) {
    const { block: b } = s, side: Side = s.side ? 1 : -1, out = -side, solid = new Set<string>(), key = (x: number, y: number) => `${x},${y}`;
    for (const e of b.ents) for (let i = 0; i < e.w; i++) for (let j = 0; j < e.h; j++) solid.add(key(e.x + i, e.y + j));
    for (const p of b.pins) solid.add(key(p.x, p.y));
    const inner = side > 0 ? -b.depth - 1 : b.depth, channel = (p: Pin) => b.open || (side > 0 ? p.x < 0 : p.x >= 0), clear = (x: number, y: number) => { for (let u = x; side > 0 ? u >= inner : u <= inner; u += out) if (solid.has(key(u, y))) return false; return true; };
    const list: Term[] = [], links = new Map<string, number>(), around: { t: Term; p: Pin }[] = [], bent: { t: Term; p: Pin }[] = [];
    for (const p of b.pins) if (channel(p)) {
      let id: number;
      if (p.link === null) id = s.part.nets.get(p.good)!;
      else { if (!links.has(p.link)) { links.set(p.link, lines.length); lines.push({ id: lines.length, good: p.good, fluid: false, flow: 0, top: false, bottom: false, terms: [] }); } id = links.get(p.link)!; }
      const t: Term = { net: id, side, seat: s, row: p.y, x: p.x, source: p.role === 'source', flat: !!p.flat, first: p.link === null && p.role === 'sink' && !p.fluid && net.nets[id].from[0] === s.part.id, up: [] };
      if (b.open) around.push({ t, p });
      else if (!p.fluid && !(p.dir & 1)) bent.push({ t, p });
      list.push(t); lines[id].terms.push(t);
    }
    // 위아래에서 들어가는 자리 — 앞이 막혔거나 그 높이에 다른 줄이 있으면 뒤로 물러난 높이에서 가로질러 온다
    const waits = new Set(bent.map(({ t }) => t)), held = (r: number, net: number) => list.some((o) => !waits.has(o) && (o.row === r || (o.net === net && Math.abs(o.row - r) === 1)));
    for (const { t, p } of bent) {
      let r = p.y;
      if (!clear(p.x + out, r) || held(r, t.net)) do {
        r -= DY[p.dir];
        if (Math.abs(r - p.y) > 16 || solid.has(key(p.x, r))) throw new LayoutError('route', -1, '핀에 닿지 않는다');
      } while (!clear(p.x, r) || held(r, t.net));
      t.row = r; waits.delete(t);
      for (let y = r; ; y += DY[p.dir]) { t.up.push({ x: p.x, y, dir: p.dir }); solid.add(key(p.x, y)); if (y === p.y) break; }
    }
    termsOf.set(s, list);
    if (b.open) ring(b, side, around); else ents.push(...tail(b, side, hop).map((e) => ({ ...e, seat: s }) as Ent & { seat: Seat }));
  }

  // ── 자리 — 높이 하나를 줄 하나가 혼자 쓰게 쌓는다 ───────────────────────
  const rows = new Map<number, number>(), y = [0, 0], wait = [[...a.left], [...a.right]];
  while (wait[0].length || wait[1].length) {
    const k = !wait[1].length || (wait[0].length && y[0] <= y[1]) ? 0 : 1, s = wait[k].shift()!, l = termsOf.get(s)!;
    const lo = Math.min(0, ...l.map((t) => t.row)), hi = Math.max(s.block.h - 1, ...l.map((t) => t.row));
    let at = y[k] + (y[k] ? 1 : 0) - lo;
    const clash = () => l.some((t) => rows.has(t.row + at) || rows.get(t.row + at - 1) === t.net || rows.get(t.row + at + 1) === t.net);
    while (clash()) at++;
    s.y = at; y[k] = at + hi + 1;
    for (const t of l) { if (rows.has(t.row + at)) throw new LayoutError('route', -1, '한 묶음의 두 줄이 같은 높이'); t.row += at; for (const c of t.up) c.y += at; rows.set(t.row, t.net); }
  }
  const T = -3, B = Math.max(...y) + 2;

  // ── 세로줄 ──────────────────────────────────────────────────────────────
  const hard = new Set<number>(), held = new Map<number, number>(), pipes = new Map<number, number>(), k2 = (x: number, r: number) => (r + 64) * 8192 + x + 64;
  /** 이 칸을 쓸 수 있나. 비워 둔 두 칸은 그 높이의 주인만, 또는 아무 줄도 가로지르지 않는 높이에서만 쓴다 */
  const free = (x: number, r: number, me: number, own: boolean) => { const c = k2(x, r); return x >= 0 && !hard.has(c) && (!held.has(c) || held.get(c) === me) && (x % P >= 2 || own || !rows.has(r)); };
  const joints = new Map<number, Joint[]>(), gates: Gate[] = [];
  let far = 0;
  const top = (l: Line) => (l.top ? T : Math.min(...l.terms.map((t) => t.row)));
  for (const l of lines.filter((x) => x.terms.length + +x.top + +x.bottom > 1 && x.terms.length).sort((p, q) => top(p) - top(q))) {
    for (let c = 2; ; c++) {
      if (c > 4000) throw new LayoutError('route', -1, '세로줄');
      if (c % P < 2) continue;
      const r: Trunk | null = l.fluid ? fluidTrunk(l, c) : beltTrunk(l, c);
      if (!r) continue;
      for (const e of r.ents) { for (let i = 0; i < e.w; i++) for (let j = 0; j < e.h; j++) { hard.add(k2(e.x + i, e.y + j)); far = Math.max(far, e.x + i); } if (e.kind === 'pipe') pipes.set(k2(e.x, e.y), l.id); }
      for (const h of r.hold) { held.set(k2(h.x, h.y), l.id); far = Math.max(far, h.x); }
      ents.push(...r.ents); joints.set(l.id, r.joints);
      if (l.top) gates.push({ good: l.good, fluid: l.fluid, out: false, flow: l.flow, x: c, y: T, dir: S, net: l.id });
      if (l.bottom) gates.push({ good: l.good, fluid: l.fluid, out: true, flow: l.flow, x: r.foot ?? c, y: B, dir: S, net: l.id });
      break;
    }
  }

  function fluidTrunk(l: Line, c: number): Trunk | null {
    const rs = l.terms.map((t) => t.row), lo = l.top ? T : Math.min(...rs), hi = l.bottom ? B : Math.max(...rs), out: Ent[] = [], hold: Cell[] = [], js: Joint[] = [];
    for (let r = lo; r <= hi; r++) {
      if (!free(c, r, l.id, false) || held.has(k2(c, r))) return null;
      for (const [x, z] of [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]]) { const o = pipes.get(k2(x, z)); if (o !== undefined && o !== l.id) return null; }
      out.push({ kind: 'pipe', x: c, y: r, w: 1, h: 1, dir: N, good: l.good, net: l.id });
    }
    for (const t of l.terms) { const x = c + t.side; if (!free(x, t.row, l.id, true)) return null; hold.push({ x, y: t.row }); js.push({ t, x }); }
    return { ents: out, hold, joints: js };
  }

  function beltTrunk(l: Line, c: number): Trunk | null {
    const src = l.terms.find((t) => t.source), sinks = l.terms.filter((t) => !t.source), first = sinks.find((t) => t.first);
    const piece = (e: Partial<Ent> & { kind: Ent['kind']; x: number; y: number; dir: Dir }): Ent => ({ w: 1, h: 1, good: l.good, net: l.id, ...e });
    /** `c` 열에서 한쪽으로 흐르는 세로줄. `v` 는 +1 아래로, −1 위로. `from` 은 첫 칸이고 `flow` 는 그 칸에 옆에서 들어오는 쪽(없으면 null) */
    const leg = (c: number, from: number, v: 1 | -1, list: Term[], edge: boolean, flow: Dir | null) => {
      const out: Ent[] = [], hold: Cell[] = [], js: Joint[] = [], dir: Dir = v > 0 ? S : N, order = [...list].sort((p, q) => (p.row - q.row) * v), end = edge ? B : order[order.length - 1].row;
      const split = new Map<number, Term>(), want = order.findIndex((t) => t === first);
      let prev = from;
      for (const [i, t] of order.entries()) {
        const d = t.side, go: Dir = d > 0 ? E : West;
        if (!edge && i === order.length - 1) {
          if (t.row === from && flow !== null && flow !== go) return null;
          if (!free(c + d, t.row, l.id, true)) return null;
          hold.push({ x: c + d, y: t.row }); js.push({ t, x: c + d });
          break;
        }
        let ys = t.row - v, ok = false;
        for (; (ys - prev) * v > 0; ys -= v) {
          if (!free(c + d, ys, l.id, false) || held.has(k2(c + d, ys))) break;
          ok = true; break;
        }
        if (!ok || !free(c + d, t.row, l.id, true) || !free(c + 2 * d, t.row, l.id, true)) return null;
        split.set(ys, t); prev = ys;
        // 밖으로 나가는 줄이면 갈래를 먼저 채운다. 제 산출을 다시 받는 갈래는 맨 먼저
        const branch = (d > 0) === (v > 0) ? 'left' : 'right', trunk = branch === 'left' ? 'right' : 'left', prefer = want === i ? branch : want > i ? trunk : edge ? branch : undefined;
        out.push(piece({ kind: 'splitter', x: Math.min(c, c + d), y: ys, w: 2, dir, ...(prefer ? { prefer } : {}) }), piece({ kind: 'belt', x: c + d, y: t.row, dir: go }));
        hold.push({ x: c + 2 * d, y: t.row }); js.push({ t, x: c + 2 * d });
      }
      for (let r = from; (r - end) * v <= 0; r += v) {
        if (!free(c, r, l.id, false) || held.has(k2(c, r))) return null;
        const last = !edge && r === end, t = order[order.length - 1];
        if (!split.has(r)) out.push(piece({ kind: 'belt', x: c, y: r, dir: last ? (t.side > 0 ? E : West) : dir }));
      }
      return { ents: out, hold, joints: js };
    };
    const join = (...l2: (ReturnType<typeof leg>)[]) => (l2.some((x) => !x) ? null : { ents: l2.flatMap((x) => x!.ents), hold: l2.flatMap((x) => x!.hold), joints: l2.flatMap((x) => x!.joints) });
    if (!src) return leg(c, T, 1, sinks, l.bottom, null);
    const d0 = src.side, flow: Dir = d0 < 0 ? E : West, above = flow === E ? 'left' : 'right', below = above === 'left' ? 'right' : 'left';
    /** `r0` 높이의 `c + d0` 칸으로 들어온 물건을 `c` 열의 세로줄로. `pin` 이 없으면 바로 앞의 분배기에서 온 것이다. `lean` 은 눕힌 분배기를 위로 걸치나(−1) 아래로 걸치나(+1) */
    const rise = (c: number, r0: number, list: Term[], pin: Term | null, lean: number[]) => {
      const up = list.filter((t) => t.row < r0), down = list.filter((t) => t.row > r0), x = c + d0, came = (u: number) => (pin ? { ents: [], hold: [{ x: u, y: r0 }], joints: [{ t: pin, x: u }] } : { ents: [], hold: [], joints: [] });
      if (!up.length || (!down.length && !l.bottom)) {
        if (!free(x, r0, l.id, !!pin) || (!pin && held.has(k2(x, r0)))) return null;
        return join(came(x), { ents: pin ? [] : [piece({ kind: 'belt', x, y: r0, dir: flow })], hold: [], joints: [] }, up.length ? leg(c, r0, -1, up, false, flow) : leg(c, r0, 1, down, l.bottom, flow));
      }
      // 위로도 아래로도 간다 — 세로줄 앞에 분배기를 눕혀 놓는다
      for (const k of lean) {
        const a0 = Math.min(r0, r0 + k), b0 = Math.max(r0, r0 + k);
        if (!free(x, r0, l.id, !!pin) || !free(x, r0 + k, l.id, false) || held.has(k2(x, r0 + k)) || (pin && !free(c + 2 * d0, r0, l.id, true))) continue;
        if (up.some((t) => t.row > a0) || down.some((t) => t.row < b0)) continue;
        const u = leg(c, a0, -1, up, false, flow), v = leg(c, b0, 1, down, l.bottom, flow);
        if (!u || !v) continue;
        const prefer = first && list.includes(first) ? (up.includes(first) ? above : below) : l.bottom ? above : undefined;
        return join(came(c + 2 * d0), { ents: [piece({ kind: 'splitter', x, y: a0, h: 2, dir: flow, ...(prefer ? { prefer } : {}) })], hold: [], joints: [] }, u, v);
      }
      return null;
    };
    const r0 = src.row, near = sinks.find((t) => t.seat === src.seat && t.side === d0 && Math.abs(t.row - r0) === 1), s = near && near.row < r0 ? -1 : 1, rest = sinks.filter((t) => t !== near);
    if (!near || !((l.bottom && s > 0) || rest.some((t) => (t.row - r0) * s > 0))) return rise(c, r0, sinks, src, [-1, 1]);
    // 되돌려 받는 높이가 내는 높이 바로 옆이고, 줄이 그쪽으로 더 간다 — 사이에 분배기가 설 칸이 없다.
    // 눕힌 분배기로 되돌아갈 갈래를 먼저 떼어 이 열에서 돌리고, 나머지는 옆 열의 세로줄로 보낸다
    const x = c + d0, own = (u: number, r: number) => free(u, r, l.id, false) && !held.has(k2(u, r));
    if (rest.some((t) => Math.abs(t.row - near.row) < 2 || Math.abs(t.row - r0) < 2)) return null;
    if (!free(x, r0, l.id, true) || !own(x, r0 - s) || !free(x + d0, r0, l.id, true) || !own(c, r0) || !own(c, near.row) || !free(x, near.row, l.id, true)) return null;
    const turn = s > 0 ? below : above, on = turn === above ? below : above, prefer = first === near || (!first && l.bottom) ? turn : first ? on : undefined;
    const all = join({
      ents: [piece({ kind: 'splitter', x, y: Math.min(r0, r0 - s), h: 2, dir: flow, ...(prefer ? { prefer } : {}) }), piece({ kind: 'belt', x: c, y: r0, dir: s > 0 ? S : N }), piece({ kind: 'belt', x: c, y: near.row, dir: d0 > 0 ? E : West })],
      hold: [{ x: x + d0, y: r0 }, { x, y: near.row }], joints: [{ t: src, x: x + d0 }, { t: near, x }],
    }, rise(c - d0, r0 - s, rest, null, [-s]));
    return all && { ...all, foot: c - d0 };
  }

  // ── 통로의 폭과 묶음의 자리 ─────────────────────────────────────────────
  // 오른쪽 묶음 앞에도 두 칸을 비운다. 앞의 비워 둔 칸에서 여기까지는 늘 사거리 안이라 간격을 맞출 필요가 없고, 마침 비워 둔 칸에서 끝나면 그것을 쓴다
  const W = Math.min(far + 3, Math.max(1, Math.ceil((far - 1) / P)) * P + 2);
  for (const s of seats) s.x = s.side ? W + s.block.depth : -s.block.depth;
  for (const e of ents as (Ent & { seat?: Seat })[]) if (e.seat) { e.x += e.seat.x; e.y += e.seat.y; delete e.seat; }
  for (const s of seats) ents.push(...s.block.ents.map((e) => ({ ...e, x: e.x + s.x, y: e.y + s.y, part: s.part.id })));

  const bends = new Set(lines.flatMap((l) => l.terms.flatMap((t) => t.up.map((c) => k2(c.x + t.seat.x, c.y)))));

  // ── 가로 ────────────────────────────────────────────────────────────────
  for (const l of lines) for (const { t, x } of joints.get(l.id) ?? []) {
    // 꺾어 들어가는 핀이면 가로는 꺾는 칸의 바로 앞까지다
    const end = t.x + t.seat.x, px = t.up.length ? end - t.side : end, r = t.row, open = (u: number) => !hard.has(k2(u, r)) && !bends.has(k2(u, r)) && (!held.has(k2(u, r)) || held.get(k2(u, r)) === l.id);
    const put = (e: Partial<Ent> & { kind: Ent['kind']; x: number; y: number; dir: Dir }) => ents.push({ w: 1, h: 1, good: l.good, net: l.id, ...e });
    for (const c of t.up) put({ kind: l.fluid ? 'pipe' : 'belt', x: c.x + t.seat.x, y: c.y, dir: l.fluid ? N : c.dir });
    if (l.fluid) {
      const step = -t.side, inward: Dir = t.side > 0 ? E : West;
      if ((px - x) * t.side < 0) continue;
      for (let u = px; ;) {
        if (u === x) { put({ kind: 'pipe', x: u, y: r, dir: N }); break; }
        // 끝 칸도 땅속에서 올라오게 고른다 — 그래야 위아래 줄의 관과 닿지 않는다. 그럴 수 없을 때만 끝 칸에 관을 놓는다
        let z = -1;
        for (const last of [false, true]) for (let k = Math.min(work.tools.pipeHop, Math.abs(x - u)); k >= 1 && z === -1; k--) { const v = u + step * k; if (open(v) && (v === x || (open(v + step) && (last || v + step !== x)))) z = v; }
        if (z === -1) throw new LayoutError('route', -1, '관의 가로');
        put({ kind: 'ptg', x: u, y: r, dir: inward }); put({ kind: 'ptg', x: z, y: r, dir: back(inward) });
        if (z === x) break;
        u = z + step;
      }
      continue;
    }
    const step = t.source ? -t.side : t.side, dir: Dir = step > 0 ? E : West, from = t.source ? px : x, to = t.source ? x : px;
    if ((to - from) * step < 0) continue;
    if (!run(from, to, step, hop, open, (u, kind, io) => put(kind === 'belt' ? { kind, x: u, y: r, dir } : { kind, x: u, y: r, dir, io }), t.flat && !t.source && !t.up.length)) throw new LayoutError('route', -1, '가로');
  }

  return finish(work, ents, gates, seats, W);
}

/**
 * 한 대씩 두는 묶음 — 기계의 네 면에 핀이 있다. 통로 쪽 면은 곧게 들어가고, 위아래 면은 통로에 가까운 핀부터 기계에 가까운 높이를 맡아
 * 가로가 남의 세로를 지나지 않게 한다. 통로 반대쪽 면의 핀은 반씩 나눠 위와 아래로 돌아간다.
 */
function ring(b: Block, side: Side, list: { t: Term; p: Pin }[]): void {
  const m = b.ents.find((e) => e.kind === 'machine')!, U = (x: number) => (side > 0 ? x : -1 - x), m0 = side > 0 ? m.x : -m.x - m.w, inward: Dir = side > 0 ? E : West;
  const rowOf = [m.y - 3, m.y + m.h + 2], colOf = [m0 + m.w + 2, m0 + m.w + 2], last = [-1, -1];
  const lay = (t: Term, p: Pin, k: 0 | 1, col: number) => {
    // 같은 줄의 두 가로는 한 칸을 띄운다 — 세로줄의 분배기가 그 사이에 선다
    const toPin: Dir = k ? N : S, v = k ? -1 : 1, u0 = U(p.x), row = rowOf[k] - (last[k] === t.net ? v : 0);
    rowOf[k] = row - v; last[k] = t.net;
    // 꺾는 칸에서 핀까지. 내는 핀이면 거꾸로 흐른다
    const go = (d: Dir): Dir => (t.source ? back(d) : d);
    for (let y = row; y !== p.y; y += v) t.up.push({ x: U(col), y, dir: go(toPin) });
    for (let u = col; u >= u0; u--) t.up.push({ x: U(u), y: p.y, dir: col === u0 ? go(toPin) : go(back(inward)) });
    if (t.source) { const c = t.up.find((q) => q.y === row && q.x === U(col))!; c.dir = back(inward); if (col !== u0) t.up.find((q) => q.y === p.y && q.x === U(col))!.dir = back(toPin); }
    t.row = row; t.x = U(col);
  };
  const by = (f: (p: Pin) => boolean) => list.filter(({ p }) => f(p)), beside = (p: Pin) => p.y >= m.y && p.y < m.y + m.h;
  by((p) => p.y < m.y).sort((q, r) => U(q.p.x) - U(r.p.x)).forEach(({ t, p }) => lay(t, p, 0, U(p.x)));
  by((p) => p.y >= m.y + m.h).sort((q, r) => U(q.p.x) - U(r.p.x)).forEach(({ t, p }) => lay(t, p, 1, U(p.x)));
  const far = by((p) => beside(p) && U(p.x) >= m0 + m.w).sort((q, r) => q.p.y - r.p.y), half = Math.ceil(far.length / 2);
  // 관끼리 닿지 않게 관은 세로줄 하나를 더 띄운다
  const col = (k: 0 | 1, p: Pin) => { const c = colOf[k]; colOf[k] += p.fluid ? 2 : 1; return c; };
  far.slice(0, half).forEach(({ t, p }) => lay(t, p, 0, col(0, p)));
  far.slice(half).reverse().forEach(({ t, p }) => lay(t, p, 1, col(1, p)));
}

/** 한 높이를 곧게 간다. 막힌 칸은 땅속으로 지난다. `plain` 이면 끝 칸은 땅 위의 벨트여야 한다 */
function run(from: number, to: number, step: number, hop: number, open: (u: number) => boolean, put: (u: number, kind: 'belt' | 'ug', io?: 'in' | 'out') => void, plain: boolean): boolean {
  if (!open(from)) return false;
  for (let u = from; ; ) {
    if (u === to) { put(u, 'belt'); return true; }
    if (open(u + step)) { put(u, 'belt'); u += step; continue; }
    let z: number | null = null;
    for (let k = 2; k <= hop; k++) { const v = u + step * k; if ((to - v) * step < 0) break; if (open(v) && (v === to ? !plain : open(v + step))) { z = v; break; } }
    if (z === null) return false;
    put(u, 'ug', 'in'); put(z, 'ug', 'out');
    if (z === to) return true;
    u = z + step;
  }
}

/** 묶음 뒤쪽에서 같은 줄의 토막을 잇는다 — 가까운 짝부터, 들어맞는 첫 세로줄에 */
function tail(b: Block, side: Side, hop: number): Ent[] {
  const X = (u: number) => (side > 0 ? b.w + u : -b.w - 1 - u), out: Dir = side > 0 ? E : West, key = (u: number, y: number) => y * 512 + u, used = new Set<number>(), ents: Ent[] = [];
  const links = new Map<string, { a?: Pin; z?: Pin }>();
  for (const p of b.pins) if (p.link !== null && (side > 0 ? p.x >= b.w : p.x < 0)) { const l = links.get(p.link) ?? {}; if (p.role === 'source') l.a = p; else l.z = p; links.set(p.link, l); }
  for (const c of b.keep) { const u = side > 0 ? c.x - b.w : -b.w - 1 - c.x; if (u >= 0) used.add(key(u, c.y)); }
  const pins = new Map<number, string>(); for (const [k, l] of links) { pins.set(l.a!.y, k); pins.set(l.z!.y, k); }
  for (const [k, { a, z }] of [...links].sort((p, q) => Math.abs(p[1].a!.y - p[1].z!.y) - Math.abs(q[1].a!.y - q[1].z!.y))) {
    const open = (u: number, y: number) => !used.has(key(u, y)) && !(u === 0 && pins.has(y) && pins.get(y) !== k), v = z!.y > a!.y ? 1 : -1;
    for (let c = 0; ; c++) {
      if (c > 400) throw new LayoutError('route', -1, '묶음 뒤쪽');
      const l: Ent[] = [], put = (u: number, y: number, dir: Dir, kind: 'belt' | 'ug' = 'belt', io?: 'in' | 'out') => l.push({ kind, x: X(u), y, w: 1, h: 1, dir, ...(io ? { io } : {}), good: a!.good });
      let ok = true;
      for (let y = a!.y; ok && (y - z!.y) * v <= 0; y += v) { if (!open(c, y)) ok = false; put(c, y, y === z!.y ? back(out) : v > 0 ? S : N); }
      if (ok && c) ok = run(0, c - 1, 1, hop, (u) => open(u, a!.y), (u, kind, io) => put(u, a!.y, out, kind, io), false) && run(c - 1, 0, -1, hop, (u) => open(u, z!.y), (u, kind, io) => put(u, z!.y, back(out), kind, io), false);
      if (!ok) continue;
      for (const e of l) used.add(key(side > 0 ? e.x - b.w : -b.w - 1 - e.x, e.y));
      ents.push(...l);
      break;
    }
  }
  return ents;
}
