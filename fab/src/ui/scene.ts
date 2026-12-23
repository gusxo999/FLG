import type { Ent } from '../layout/block';
import type { Design } from '../layout/design';
import { back, DX, DY, type Dir } from '../layout/work';

/** 그릴 때 거듭 쓰는 것을 미리 셈해 둔다 — 배치 하나에 한 번 */
export interface Scene {
  d: Design;
  /** 함께 움직이는 것끼리 — 묶음마다 하나, 마지막은 통로의 배선 */
  groups: Group[];
  /** 묶음을 펼쳐 놓았을 때의 상자 */
  spread: Box;
  /** 다 놓인 배치의 상자(드나드는 곳의 이름표까지) */
  full: Box;
  threads: Thread[];
  /** 칸 → 놓인 것의 번호 */
  at(x: number, y: number): number;
}
export interface Box { x: number; y: number; w: number; h: number }
export interface Group {
  part: number;
  /** `ents` 의 번호 */
  ids: number[];
  /** 펼쳐 놓았을 때 제자리에서 얼마나 떨어지나 */
  dx: number;
  dy: number;
  box: Box;
}
/** 묶음끼리 주고받는 줄 — 아직 배선이 없을 때 곧은 선으로 보인다 */
export interface Thread { good: number; flow: number; a: { group: number; x: number; y: number }; b: { group: number; x: number; y: number } }

export interface Shape { from: Dir }
const KEY = 65536;

/** 벨트마다 어느 쪽에서 들어오나 — 하나뿐이면 굽는다 */
export function bends(ents: Ent[]): Map<Ent, Dir> {
  const cell = new Map<number, Ent>(), feeds = new Map<number, Dir[]>(), out = new Map<Ent, Dir>(), key = (x: number, y: number) => (y + 64) * KEY + x + 64;
  for (const e of ents) if (e.kind === 'belt') cell.set(key(e.x, e.y), e);
  const push = (x: number, y: number, d: Dir) => { const k = key(x + DX[d], y + DY[d]); const l = feeds.get(k); if (l) l.push(d); else feeds.set(k, [d]); };
  for (const e of ents) {
    if (e.kind === 'belt' || (e.kind === 'ug' && e.io === 'out')) push(e.x, e.y, e.dir);
    else if (e.kind === 'splitter') { push(e.x, e.y, e.dir); push(e.x + e.w - 1, e.y + e.h - 1, e.dir); }
  }
  for (const [k, e] of cell) { const f = feeds.get(k); out.set(e, f?.length === 1 && f[0] !== back(e.dir) ? f[0] : e.dir); }
  return out;
}

/** 땅속으로 이어진 짝 */
export function tunnels(ents: Ent[], beltHop: number, pipeHop: number): { a: Ent; b: Ent }[] {
  const cell = new Map<number, Ent>(), key = (x: number, y: number) => (y + 64) * KEY + x + 64, out: { a: Ent; b: Ent }[] = [], used = new Set<Ent>();
  for (const e of ents) if (e.kind === 'ug' || e.kind === 'ptg') cell.set(key(e.x, e.y), e);
  for (const e of ents) {
    if (used.has(e) || !(e.kind === 'ptg' || (e.kind === 'ug' && e.io === 'in'))) continue;
    const d = e.kind === 'ptg' ? back(e.dir) : e.dir;
    for (let k = 1; k <= (e.kind === 'ptg' ? pipeHop : beltHop); k++) {
      const o = cell.get(key(e.x + DX[d] * k, e.y + DY[d] * k));
      if (!o || o.kind !== e.kind || (o.dir & 1) !== (d & 1)) continue;
      if (e.kind === 'ptg' ? o.dir === d : o.io === 'out' && o.dir === d) { out.push({ a: e, b: o }); used.add(e); used.add(o); }
      break;
    }
  }
  return out;
}

export function sceneOf(d: Design): Scene {
  const { ents, seats, net } = d, N = net.parts.length;
  const groups: Group[] = net.parts.map((p) => ({ part: p.id, ids: [], dx: 0, dy: 0, box: { x: 0, y: 0, w: 0, h: 0 } })), rest: Group = { part: -1, ids: [], dx: 0, dy: 0, box: { x: 0, y: 0, w: d.w, h: d.h } };
  ents.forEach((e, i) => (e.part === undefined ? rest : groups[e.part]).ids.push(i));
  for (const g of groups) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const i of g.ids) { const e = ents[i]; x0 = Math.min(x0, e.x); y0 = Math.min(y0, e.y); x1 = Math.max(x1, e.x + e.w); y1 = Math.max(y1, e.y + e.h); }
    g.box = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  // 받는 쪽에서 몇 걸음 떨어졌나 — 재료에 가까운 묶음을 위에, 다 만든 것을 아래에 둔다
  const depth = Array<number>(N).fill(0);
  for (let k = 0; k < N; k++) {
    let moved = false;
    for (const n of net.nets) for (const f of n.from) for (const t of n.to) if (f !== 'edge' && t !== 'edge' && f !== t && depth[f] < depth[t] + 1 && depth[t] + 1 <= N) { depth[f] = depth[t] + 1; moved = true; }
    if (!moved) break;
  }
  const area = groups.reduce((s, g) => s + (g.box.w + 4) * (g.box.h + 6), 0), wide = Math.max(Math.sqrt(area * 2.2), ...groups.map((g) => g.box.w));
  const rows: Group[][] = [];
  for (const k of [...new Set(depth)].sort((a, b) => b - a)) {
    let row: Group[] = [], w = 0;
    for (const g of groups.filter((_, i) => depth[i] === k).sort((a, b) => b.box.h - a.box.h)) {
      if (row.length && w + g.box.w > wide) { rows.push(row); row = []; w = 0; }
      row.push(g); w += g.box.w + 4;
    }
    if (row.length) rows.push(row);
  }
  let y = 0, most = 0;
  for (const r of rows) {
    const w = r.reduce((s, g) => s + g.box.w + 4, -4), h = Math.max(...r.map((g) => g.box.h));
    let x = -w / 2;
    for (const g of r) { g.dx = x - g.box.x; g.dy = y + (h - g.box.h) / 2 - g.box.y; x += g.box.w + 4; }
    most = Math.max(most, w); y += h + 6;
  }
  const cx = d.w / 2, cy = d.h / 2, H = y - 6;
  for (const g of groups) { g.dx += cx; g.dy += cy - H / 2; }
  const spread: Box = { x: cx - most / 2 - 3, y: cy - H / 2 - 4, w: most + 6, h: H + 8 };

  // 줄마다 — 나오는 묶음의 핀에서 받는 묶음의 핀으로
  const pinAt = (part: number, good: number, role: 'source' | 'sink') => {
    const s = seats.find((o) => o.part.id === part)!;
    const l = s.block.pins.filter((p) => p.good === good && p.link === null && (p.fluid || p.role === role));
    const c = l.length ? { x: l.reduce((a, p) => a + p.x, 0) / l.length, y: l.reduce((a, p) => a + p.y, 0) / l.length } : { x: s.block.w / 2, y: s.block.h / 2 };
    return { group: part, x: s.x + c.x + 0.5, y: s.y + c.y + 0.5 };
  };
  const threads: Thread[] = [];
  for (const n of net.nets) for (const f of n.from) for (const t of n.to) {
    if (f === t) continue;
    const g = d.gates.find((o) => o.net === n.id && o.out === (t === 'edge'));
    const a = f === 'edge' ? (g ? { group: -1, x: g.x + 0.5, y: g.y + 0.5 } : null) : pinAt(f, n.good, 'source');
    const b = t === 'edge' ? (g ? { group: -1, x: g.x + 0.5, y: g.y + 0.5 } : null) : pinAt(t, n.good, 'sink');
    if (a && b) threads.push({ good: n.good, flow: n.flow, a, b });
  }

  const grid = new Int32Array(d.w * d.h).fill(-1);
  ents.forEach((e, i) => { for (let a = 0; a < e.w; a++) for (let b = 0; b < e.h; b++) grid[(e.y + b) * d.w + e.x + a] = i; });
  return {
    d, groups: [...groups, rest], spread, threads,
    full: { x: -2, y: -11, w: d.w + 4, h: d.h + 22 },
    at: (x, yy) => (x < 0 || yy < 0 || x >= d.w || yy >= d.h ? -1 : grid[yy * d.w + x]),
  };
}
