import type { Ent } from './block';
import { back, type Dir } from './work';

/** 배선할 줄 하나 — 벨트는 첫 핀이 내는 곳이고 나머지가 받는 곳이다. 관은 차례가 없다 */
export interface Wire { fluid: boolean; good: number; pins: { x: number; y: number; dir: Dir; /** 이 칸에는 `dir` 을 보는 땅 위의 벨트만 */ flat?: boolean; /** 남는 것만 받는 곳 — 갈래마다 다른 쪽을 먼저 채운다 */ last?: boolean; /** 가장 먼저 받는 곳 */ first?: boolean; /** 섞인 줄이면 — 이 핀이 받을 물건 */ good?: number }[] }

const FREE = -1, WALL = -2;

interface Piece { kind: 'belt' | 'ug' | 'splitter' | 'pipe' | 'ptg'; c: number; dir: Dir; from: Dir; io?: 'in' | 'out'; /** 분배기의 옆 칸 */ q?: number }
interface Under { map: Int32Array; cells: number[] }
/** 핀 하나를 잇는 토막. `parent` 토막의 `tap` 칸에서 갈라져 나온다 — 뿌리면 둘 다 -1 */
interface Seg { pieces: Piece[]; under: Under[]; parent: number; tap: number }
/** 줄 하나가 차지한 것 — 칸마다 어느 토막의 어느 조각인가 */
interface Track { at: Map<number, { p: Piece; seg: number }>; segs: Map<number, Seg> }
interface Path { list: Piece[]; under: Under[]; start: number; end: number }

/**
 * 격자 위의 배선.
 *
 * 핀 하나를 이을 때마다 가장 싼 길을 찾는다(A*). 남의 줄을 밟아야만 싸게 갈 수 있으면 밟힌 가지를 걷어 다시 놓는다.
 * 다툰 칸은 다음부터 조금씩 비싸져서 다툼이 풀린다. 칸이 모자라 끝내 안 풀리면 false — 그때는 통로를 넓힌다.
 *
 * 벨트의 두 레인 · 흐르는 방향 · 지하벨트의 짝 · 분배기의 옆 칸 · 다른 유체의 관끼리 닿지 않기를 모두 길을 찾는 규칙에 넣었다.
 * 그래서 찾은 길은 늘 게임의 규칙을 지킨다. 지켜지는지는 `check/` 가 따로 본다.
 */
export class Router {
  readonly surf: Int32Array;
  /** 정한 줄만 들어갈 수 있는 칸 */
  readonly only: Int32Array;
  readonly noBelt: Uint8Array;
  readonly noPipe: Uint8Array;
  /** 땅 위의 벨트만 놓을 수 있는 칸 — 놓는 방향 + 1, 아니면 0 */
  private readonly flat: Uint8Array;
  /** 못 놓은 줄과 까닭 — 실험용 기록 */
  stuck: { wire: number; why: 'blocked' | 'budget' } | null = null;
  expanded = 0;
  /** 줄을 놓은 횟수(다시 놓은 것까지) */
  laid = 0;

  /** 땅속 — 벨트와 관을 따로, 가로와 세로를 따로 */
  private readonly beltUnder: [Int32Array, Int32Array];
  private readonly pipeUnder: [Int32Array, Int32Array];
  /** 관이 있는 칸의 주인과 열린 쪽(비트) */
  private readonly pipeOf: Int32Array;
  private readonly opens: Uint8Array;
  private readonly heat: Float32Array;
  private readonly delta: number[];
  private readonly tracks: Track[];
  /** 줄마다 핀을 잇는 차례 — 제 줄에 막혀 못 닿은 핀은 다음번에 맨 앞으로 온다 */
  private readonly turnOf: number[][];
  private pen = 6;

  // 길 찾기에 쓰는 표 — 상태는 *칸 × 들어오는 방향*
  private readonly g: Float32Array;
  private readonly seen: Int32Array;
  /** 펼친 상태 — 한 번 펼친 것은 다시 펼치지 않는다 */
  private readonly shut: Int32Array;
  private readonly par: Int32Array;
  private readonly mv: Int8Array;
  private stamp = 0;
  private hk = new Float32Array(1 << 12);
  private hv = new Int32Array(1 << 12);
  private hn = 0;

  constructor(readonly x0: number, readonly y0: number, readonly w: number, readonly h: number, private readonly hop: { belt: number; pipe: number }, private readonly wires: Wire[]) {
    const n = w * h, ints = () => new Int32Array(n).fill(FREE);
    this.surf = ints(); this.only = ints(); this.pipeOf = ints();
    this.beltUnder = [ints(), ints()]; this.pipeUnder = [ints(), ints()];
    this.opens = new Uint8Array(n); this.noBelt = new Uint8Array(n); this.noPipe = new Uint8Array(n); this.flat = new Uint8Array(n);
    this.heat = new Float32Array(n);
    this.g = new Float32Array(n * 4); this.seen = new Int32Array(n * 4); this.shut = new Int32Array(n * 4); this.par = new Int32Array(n * 4); this.mv = new Int8Array(n * 4);
    this.tracks = wires.map(() => ({ at: new Map(), segs: new Map() }));
    this.delta = [-w, 1, w, -1];
    this.turnOf = wires.map((r) => {
      const l = r.pins.map((_, k) => k);
      if (!l.length) return l;
      if (r.fluid) {
        // 가운데에 가까운 핀에서 자라기 시작한다
        const mean = r.pins.reduce((a, p) => a + p.y, 0) / r.pins.length;
        return l.sort((a, b) => Math.abs(r.pins[a].y - mean) - Math.abs(r.pins[b].y - mean));
      }
      const far = (k: number) => Math.abs(r.pins[k].x - r.pins[0].x) + Math.abs(r.pins[k].y - r.pins[0].y);
      return l.slice(1).sort((a, b) => far(a) - far(b));
    });
    for (let x = 0; x < w; x++) { this.surf[x] = WALL; this.surf[(h - 1) * w + x] = WALL; }
    for (let y = 0; y < h; y++) { this.surf[y * w] = WALL; this.surf[y * w + w - 1] = WALL; }
    wires.forEach((r, i) => { for (const p of r.pins) { const c = this.at(p.x, p.y); this.only[c] = i; if (p.flat) this.flat[c] = p.dir + 1; } });
  }

  at(x: number, y: number): number { return (y - this.y0) * this.w + (x - this.x0); }
  private xOf(c: number): number { return (c % this.w) + this.x0; }
  private yOf(c: number): number { return ((c / this.w) | 0) + this.y0; }

  /** 이미 놓인 것 — 땅 위의 칸을 막고, 땅속 구간과 관의 열린 쪽을 적는다 */
  paint(ents: Ent[], wireOf: (e: Ent) => number): void {
    const ug = new Map<number, Ent>(), ptg = new Map<number, Ent>();
    for (const e of ents) {
      for (let i = 0; i < e.w; i++) for (let j = 0; j < e.h; j++) this.surf[this.at(e.x + i, e.y + j)] = WALL;
      const c = this.at(e.x, e.y);
      if (e.kind === 'ug') ug.set(c, e);
      if (e.kind === 'ptg') ptg.set(c, e);
      if (e.kind === 'pipe' || e.kind === 'ptg') { this.pipeOf[c] = wireOf(e); this.opens[c] = e.kind === 'pipe' ? 15 : 1 << e.dir; }
    }
    const span = (map: Int32Array, c: number, d: Dir, to: (e: Ent | undefined) => boolean, l: Map<number, Ent>, far: number) => {
      for (let k = 1; k <= far; k++) if (to(l.get(c + this.delta[d] * k))) { for (let j = 0; j <= k; j++) map[c + this.delta[d] * j] = WALL; return; }
    };
    for (const [c, e] of ug) if (e.io === 'in') span(this.beltUnder[e.dir & 1 ? 0 : 1], c, e.dir, (o) => o?.io === 'out' && o.dir === e.dir, ug, this.hop.belt);
    for (const [c, e] of ptg) { const d = back(e.dir); if (d === 1 || d === 2) span(this.pipeUnder[d & 1 ? 0 : 1], c, d, (o) => o?.dir === d, ptg, this.hop.pipe); }
  }

  // ── 길 찾기 ──────────────────────────────────────────────────────────────
  private push(k: number, v: number): void {
    if (this.hn === this.hk.length) {
      const a = new Float32Array(this.hn * 2), b = new Int32Array(this.hn * 2);
      a.set(this.hk); b.set(this.hv); this.hk = a; this.hv = b;
    }
    const { hk, hv } = this;
    let i = this.hn++;
    while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; }
    hk[i] = k; hv[i] = v;
  }
  private pop(): number {
    const { hk, hv } = this, top = hv[0], n = --this.hn;
    if (n > 0) {
      const k = hk[n], v = hv[n];
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; }
      hk[i] = k; hv[i] = v;
    }
    return top;
  }

  /** 이 칸에 무엇을 놓는 값 — 막혔으면 Infinity, 남의 줄이면 벌점 */
  private cost(c: number, me: number, belt: boolean): number {
    if ((this.only[c] !== FREE && this.only[c] !== me) || (belt ? this.noBelt[c] : this.noPipe[c])) return Infinity;
    const s = this.surf[c];
    if (s === FREE) return this.heat[c];
    return s < 0 || s === me ? Infinity : this.heat[c] + this.pen;
  }
  /** 사방이 열린 관을 놓을 때 옆의 남의 관과 닿나 */
  private touch(c: number, me: number): number {
    let v = 0;
    for (let e = 0; e < 4; e++) {
      const q = c + this.delta[e], o = this.pipeOf[q];
      if (o === FREE || o === me || !(this.opens[q] & (1 << (e ^ 2)))) continue;
      if (this.surf[q] === WALL) return Infinity;
      v += this.pen;
    }
    return v;
  }
  private edge(c: number): boolean { const x = c % this.w, y = (c / this.w) | 0; return x === 0 || y === 0 || x === this.w - 1 || y === this.h - 1; }

  /**
   * 싼 길. `goal` 에 닿은 상태를 돌려준다(없으면 -1).
   * 어림(`guess`)은 벨트에서 실제보다 15% 까지 크게 잡는다 — 목표 쪽으로 먼저 뻗게 하려는 것이다. 이렇게 잡으면 이미 펼친 상태에 더 싼 길이
   * 나중에 닿을 수 있는데, 그때 다시 펼치면 긴 줄 하나가 상태 하나를 수백 번 펼친다. 그래서 한 번만 펼친다. 찾은 길은 가장 싼 길의 1.15배를 넘지 않는다.
   * `last` 는 받는 핀의 칸 — 거기에는 정해진 쪽을 보는 조각만 놓을 수 있다.
   */
  private seek(me: number, starts: { s: number; v: number }[], goal: (n: number, d: number) => boolean, to: number, belt: boolean, last = { c: -1, d: 0 }): number {
    const { delta, g, seen, shut, par, mv, w } = this, id = ++this.stamp, reach = belt ? this.hop.belt : this.hop.pipe;
    const under = belt ? this.beltUnder : this.pipeUnder, unit = belt ? 1.15 : 0.45, tx = to % w, ty = (to / w) | 0;
    const guess = (c: number) => (Math.abs((c % w) - tx) + Math.abs(((c / w) | 0) - ty)) * unit;
    this.hn = 0;
    const relax = (n: number, d: number, v: number, from: number, code: number) => {
      const s = n * 4 + d;
      if (shut[s] === id || (seen[s] === id && g[s] <= v + 1e-6)) return;
      seen[s] = id; g[s] = v; par[s] = from; mv[s] = code;
      this.push(v + guess(n), s);
    };
    for (const { s, v } of starts) relax(s >> 2, s & 3, v, -1, -1);
    while (this.hn) {
      const s = this.pop(), c = s >> 2, d = s & 3, v = g[s];
      if (shut[s] === id) continue;
      shut[s] = id;
      if (par[s] !== -1 && goal(c, d)) return s;
      const here = this.cost(c, me, belt);
      this.expanded++;
      if (here === Infinity) continue;
      const wide = belt ? 0 : this.touch(c, me);
      if (wide !== Infinity) for (let t = -1; t <= 1; t++) {
        const e = (d + t) & 3;
        if ((c === last.c && e !== last.d) || (this.flat[c] && this.flat[c] !== e + 1)) continue;
        relax(c + delta[e], e, v + here + wide + 1 + (t ? 0.15 : 0), s, e);
      }
      // 땅속으로 — 입구와 출구 사이의 땅속이 비어 있어야 한다
      if ((c === last.c && d !== last.d) || this.flat[c]) continue;
      const map = under[d & 1 ? 0 : 1];
      // 벨트는 앞이 비었으면 들어갈 까닭이 없다
      let deep = 0, owner = FREE, worth = !belt;
      for (let j = 0; j <= reach; j++) {
        const x = c + delta[d] * j;
        if (j && this.edge(x)) break;
        const u = map[x];
        if (u === WALL || u === me) break;
        if (u !== FREE && u !== owner) { deep += this.pen; owner = u; }
        if (!j) continue;
        const end = this.cost(x, me, belt);
        if (j > 1 && worth && end !== Infinity && !this.flat[x] && !(x === last.c && d !== last.d)) relax(x + delta[d], d, v + here + end + deep + (belt ? j + 1 + 1.6 : 1.8 + 0.4 * (j + 1)), s, 4 + j);
        if (end > 0) worth = true;
      }
    }
    return -1;
  }

  /** 찾은 길을 조각으로 — 스스로를 밟으면 그 칸을 비싸게 하고 null */
  private pieces(end: number, belt: boolean): Path | null {
    const list: Piece[] = [], under: Under[] = [], used = new Set<number>(), dug = new Set<number>();
    const twice = (set: Set<number>, k: number, c: number) => { if (set.has(k)) { this.heat[c] += 4; return true; } set.add(k); return false; };
    let s = end;
    while (this.par[s] !== -1) {
      const p = this.par[s], c = p >> 2, d = (p & 3) as Dir, m = this.mv[s];
      if (twice(used, c, c)) return null;
      if (m < 4) list.push({ kind: belt ? 'belt' : 'pipe', c, dir: m as Dir, from: d });
      else {
        const k = m - 4, x = c + this.delta[d] * k, axis = d & 1 ? 0 : 1, cells: number[] = [];
        if (twice(used, x, x)) return null;
        for (let j = 0; j <= k; j++) { const u = c + this.delta[d] * j; cells.push(u); if (twice(dug, u * 2 + axis, u)) return null; }
        under.push({ map: (belt ? this.beltUnder : this.pipeUnder)[axis], cells });
        list.push(belt ? { kind: 'ug', c: x, dir: d, from: d, io: 'out' } : { kind: 'ptg', c: x, dir: d, from: d });
        list.push(belt ? { kind: 'ug', c, dir: d, from: d, io: 'in' } : { kind: 'ptg', c, dir: back(d), from: d });
      }
      s = p;
    }
    return { list: list.reverse(), under, start: s, end };
  }
  private trace(belt: boolean, find: () => number): Path | null {
    for (let k = 0; k < 8; k++) {
      const end = find();
      if (end < 0) return null;
      const p = this.pieces(end, belt);
      if (p) return p;
    }
    return null;
  }

  // ── 놓고 걷기 ────────────────────────────────────────────────────────────
  private clear(c: number): void { this.surf[c] = FREE; this.pipeOf[c] = FREE; this.opens[c] = 0; }
  /** 토막 하나와 거기서 갈라져 나온 것들을 걷는다 */
  private strip(i: number, k: number): void {
    const t = this.tracks[i], s = t.segs.get(k);
    if (!s) return;
    for (const [j, o] of [...t.segs]) if (o.parent === k) this.strip(i, j);
    t.segs.delete(k);
    for (const p of s.pieces) { this.clear(p.c); t.at.delete(p.c); }
    for (const u of s.under) for (const c of u.cells) u.map[c] = FREE;
    const tap = t.at.get(s.tap)?.p;
    if (tap?.q !== undefined) { this.clear(tap.q); t.at.delete(tap.q); tap.kind = 'belt'; delete tap.q; }
  }
  private stripAll(i: number): void { for (const k of [...this.tracks[i].segs.keys()]) this.strip(i, k); }

  /** 길을 제 것으로 적는다. 밟힌 남의 가지는 걷는다 */
  private commit(i: number, k: number, path: Pick<Path, 'list' | 'under'>, parent: number, tap: { c: number; q: number } | null, torn: Set<number>): void {
    const hit = (c: number, o: number, seg: number | undefined) => { if (o < 0 || o === i || seg === undefined) return; this.heat[c] += 1.2; torn.add(o); this.strip(o, seg); };
    const top = (c: number) => { const o = this.surf[c]; if (o >= 0) hit(c, o, this.tracks[o].at.get(c)?.seg); };
    for (const p of path.list) {
      top(p.c);
      if (p.kind === 'pipe') for (let e = 0; e < 4; e++) {
        const q = p.c + this.delta[e], o = this.pipeOf[q];
        if (o >= 0 && this.surf[q] === o && this.opens[q] & (1 << (e ^ 2))) hit(p.c, o, this.tracks[o].at.get(q)?.seg);
      }
    }
    if (tap) top(tap.q);
    for (const u of path.under) for (const c of u.cells) {
      const o = u.map[c];
      if (o >= 0 && o !== i) for (const [j, s] of [...this.tracks[o].segs]) if (s.under.some((x) => x.map === u.map && x.cells.includes(c))) hit(c, o, j);
    }
    const t = this.tracks[i];
    for (const p of path.list) {
      t.at.set(p.c, { p, seg: k });
      this.surf[p.c] = i;
      if (p.kind === 'pipe') { this.pipeOf[p.c] = i; this.opens[p.c] = 15; }
      if (p.kind === 'ptg') { this.pipeOf[p.c] = i; this.opens[p.c] = 1 << p.dir; }
    }
    for (const u of path.under) for (const c of u.cells) u.map[c] = i;
    if (tap) { const { p } = t.at.get(tap.c)!; p.kind = 'splitter'; p.q = tap.q; t.at.set(tap.q, { p, seg: k }); this.surf[tap.q] = i; }
    t.segs.set(k, { pieces: path.list, under: path.under, parent, tap: tap ? tap.c : -1 });
  }

  /** 못 닿은 핀을 다음번에 맨 먼저 잇는다 — 제 줄이 막은 것이라 처음부터 다시 놓아야 풀린다 */
  private later(i: number, k: number): false {
    const l = this.turnOf[i], p = this.wires[i].pins[k];
    l.splice(l.indexOf(k), 1); l.unshift(k);
    for (let y = Math.max(this.y0, p.y - 3); y <= Math.min(this.y0 + this.h - 1, p.y + 3); y++) for (let x = Math.max(this.x0, p.x - 3); x <= Math.min(this.x0 + this.w - 1, p.x + 3); x++) {
      const c = this.at(x, y);
      if (this.surf[c] === i) this.heat[c] += 2;
    }
    this.stripAll(i);
    return false;
  }

  /**
   * 섞인 줄 — 토막마다 `past(k, c)` 는 `k` 토막의 `c` 칸 뒤로 가는 물건들, `all(k)` 는 토막 전체가 나르는 물건들.
   * 분배기는 한 가지만 거를 수 있으므로, 갈래의 한쪽은 늘 한 가지이고 두 쪽에 같은 물건이 있어서는 안 된다(둘 다 그 한 가지면 그냥 나눈다).
   */
  private sorting(i: number): { past: (k: number, c: number) => Set<number>; all: (k: number) => Set<number>; kids: (k: number) => { k: number; at: number }[]; spot: (k: number, c: number) => number } {
    const { segs } = this.tracks[i], { pins } = this.wires[i], where = new Map<number, Map<number, number>>(), kids = new Map<number, { k: number; at: number }[]>();
    for (const [k, s] of segs) where.set(k, new Map(s.pieces.map((p, n) => [p.c, n])));
    for (const [k, s] of segs) if (s.parent >= 0) kids.set(s.parent, [...(kids.get(s.parent) ?? []), { k, at: where.get(s.parent)!.get(s.tap)! }].sort((a, b) => a.at - b.at));
    const spot = (k: number, c: number) => where.get(k)!.get(c)!;
    const after = (k: number, n: number): Set<number> => new Set([pins[k].good!, ...(kids.get(k) ?? []).filter((x) => x.at > n).flatMap((x) => [...after(x.k, -1)])]);
    return { past: (k, c) => after(k, spot(k, c)), all: (k) => after(k, -1), kids: (k) => kids.get(k) ?? [], spot };
  }
  private static sorts(a: Set<number>, b: Set<number>): boolean {
    if (a.size > 1 && b.size > 1) return false;
    const [one, more] = a.size === 1 ? [a, b] : [b, a], [g] = one;
    return !more.has(g) || more.size === 1;
  }
  /** 섞인 줄에서 물건 `g` 를 받을 갈래가 갈라져 나와도 되는 칸들 */
  private taps(i: number, g: number): Set<number> {
    const { segs } = this.tracks[i], { past, all, kids, spot } = this.sorting(i), out = new Set<number>(), { sorts } = Router, plus = (s: Set<number>) => new Set([...s, g]), me = new Set([g]);
    const walk = (k: number): void => {
      const l = kids(k);
      let ok = true, n = 0;
      for (const p of segs.get(k)!.pieces) {
        const kid = n < l.length && l[n].at === spot(k, p.c) ? l[n++] : null;
        if (kid) {
          if (ok && sorts(past(k, p.c), plus(all(kid.k)))) walk(kid.k);
          ok &&= sorts(plus(past(k, p.c)), all(kid.k));
        } else if (ok && sorts(past(k, p.c), me)) out.add(p.c);
      }
    };
    for (const [k, s] of segs) if (s.parent < 0) walk(k);
    return out;
  }

  private routeBelt(i: number, torn: Set<number>): boolean {
    const { pins } = this.wires[i], t = this.tracks[i], root = this.at(pins[0].x, pins[0].y) * 4 + pins[0].dir;
    for (const k of [...this.turnOf[i]]) {
      if (t.segs.has(k)) continue;
      const sink = pins[k], pc = this.at(sink.x, sink.y), gc = pc + this.delta[sink.dir];
      const starts: { s: number; v: number }[] = [], taps = new Map<number, { c: number; q: number }>();
      const allowed = sink.good !== undefined && t.segs.size ? this.taps(i, sink.good) : null;
      if (!t.segs.size) starts.push({ s: root, v: 0 });
      else for (const [c, { p }] of t.at) {
        if (allowed && !allowed.has(c)) continue;
        // 곧게 지나는 벨트 자리에 분배기를 놓고 옆 칸에서 갈라진다
        if (p.kind !== 'belt' || p.dir !== p.from || this.flat[c]) continue;
        for (const e of [(p.dir + 1) & 3, (p.dir + 3) & 3]) {
          const q = c + this.delta[e], v = this.cost(q, i, true), s = (q + this.delta[p.dir]) * 4 + p.dir;
          if (v === Infinity || this.flat[q] || q === pc || taps.has(s)) continue;
          taps.set(s, { c, q });
          starts.push({ s, v: v + 2.5 });
        }
      }
      const path = this.trace(true, () => this.seek(i, starts, (n, d) => n === gc && d === sink.dir, gc, true, { c: pc, d: sink.dir }));
      if (!path) return this.later(i, k);
      const tap = taps.get(path.start) ?? null;
      if (tap && path.list.some((p) => p.c === tap.q)) return this.later(i, k);
      this.commit(i, k, path, tap ? t.at.get(tap.c)!.seg : -1, tap, torn);
    }
    return true;
  }

  private routePipe(i: number, torn: Set<number>): boolean {
    const { pins } = this.wires[i], t = this.tracks[i], turns = [...this.turnOf[i]];
    if (!t.segs.size) {
      const c = this.at(pins[turns[0]].x, pins[turns[0]].y);
      if (this.touch(c, i) === Infinity || this.cost(c, i, false) === Infinity) return this.later(i, turns[turns.length - 1]);
      this.commit(i, turns[0], { list: [{ kind: 'pipe', c, dir: 0, from: 0 }], under: [] }, -1, null, torn);
    }
    for (const k of turns) {
      if (t.segs.has(k)) continue;
      const pin = pins[k], c = this.at(pin.x, pin.y);
      const here = t.at.get(c);
      if (here?.p.kind === 'pipe') { t.segs.set(k, { pieces: [], under: [], parent: here.seg, tap: -1 }); continue; }
      // 어느 이음매에 닿아도 된다 — 어림은 가장 가까운 것까지의 거리로 한다
      let near = c, gap = Infinity;
      for (const [q, { p }] of t.at) if (p.kind === 'pipe') {
        const m = Math.abs(this.xOf(q) - pin.x) + Math.abs(this.yOf(q) - pin.y);
        if (m < gap) { gap = m; near = q; }
      }
      const path = this.trace(false, () => this.seek(i, [{ s: c * 4 + pin.dir, v: 0 }], (n) => this.surf[n] === i && t.at.get(n)?.p.kind === 'pipe', near, false));
      if (!path) return this.later(i, k);
      this.commit(i, k, path, t.at.get(path.end >> 2)!.seg, null, torn);
    }
    return true;
  }

  /**
   * 모두 놓는다. 못 놓으면 false. `effort` 는 펼쳐 볼 칸 수의 상한.
   *
   * 폭이 넉넉하면 한 바퀴를 돌 때마다 기다리는 줄이 크게 준다. 모자라면 조금 줄다가 맴돈다. 그래서 두 바퀴를 이어 1/4 도 줄지 않으면
   * 그만둔다 — 오래 찾는 것보다 통로를 조금 넓히는 것이 낫다. 작은 배치는 금방 끝나므로 끝까지 해 본다.
   */
  run(order: number[], limit = 16, effort = Infinity): boolean {
    const queue = [...order], waiting = new Set(order), tries = new Int32Array(this.wires.length), missed = new Int32Array(this.wires.length);
    let budget = order.length * limit, least = Infinity, stall = 0;
    while (queue.length) {
      const i = queue.shift()!;
      waiting.delete(i);
      this.laid++;
      if (this.laid % order.length === 0) {
        stall = queue.length > least * 0.75 ? stall + 1 : 0;
        least = Math.min(least, queue.length);
        if (stall >= 2 && this.expanded > 2e6) { this.stuck = { wire: i, why: 'budget' }; return false; }
      }
      if (--budget < 0 || ++tries[i] > limit * 5 || this.expanded > effort) { this.stuck = { wire: i, why: 'budget' }; return false; }
      this.pen = 5 + Math.min(40, tries[i]);
      const torn = new Set<number>(), ok = this.wires[i].fluid ? this.routePipe(i, torn) : this.routeBelt(i, torn);
      if (!ok && ++missed[i] > 24) { this.stuck = { wire: i, why: 'blocked' }; return false; }
      for (const o of ok ? torn : [...torn, i]) if (!waiting.has(o)) { waiting.add(o); queue.push(o); }
    }
    return true;
  }

  /**
   * 분배기마다 어느 갈래를 먼저 채우나. 공장 밖으로 나가는 갈래는 안에서 쓸 것을 가로채지 않게 나중에 채우고,
   * 제 산출을 다시 받는 갈래는 끊기면 일이 멈추므로 맨 먼저 채운다.
   */
  private favour(i: number): Map<Piece, 'left' | 'right'> {
    const out = new Map<Piece, 'left' | 'right'>(), { segs } = this.tracks[i], { pins } = this.wires[i];
    const side = (p: Piece, tapped: boolean) => ((p.q! - p.c === this.delta[(p.dir + 1) & 3]) === tapped ? 'right' : 'left');
    for (const first of [false, true]) pins.forEach((pin, k) => {
      if (!(first ? pin.first : pin.last)) return;
      // 핀에서 뿌리로 거슬러 올라간다 — `stop` 은 이 토막에서 빠져나간 칸
      for (let s = segs.get(k), stop = -1; s; stop = s.tap, s = segs.get(s.parent)) for (const p of s.pieces) {
        if (p.q !== undefined) out.set(p, side(p, (p.c === stop) === first));
        if (p.c === stop) break;
      }
    });
    return out;
  }

  ents(): Ent[] {
    const out: Ent[] = [];
    this.tracks.forEach((t, i) => {
      const favour = this.favour(i), sort = this.wires[i].pins.some((p) => p.good !== undefined) ? this.sorting(i) : null, filter = new Map<Piece, number>();
      if (sort) for (const [k, s] of t.segs) if (s.parent >= 0) {
        const p = t.at.get(s.tap)!.p, trunk = sort.past(s.parent, s.tap), branch = sort.all(k), side = (tapped: boolean) => ((p.q! - p.c === this.delta[(p.dir + 1) & 3]) === tapped ? 'right' : 'left');
        const [b] = branch, [a] = trunk;
        if (branch.size === 1 && !trunk.has(b)) { filter.set(p, b); favour.set(p, side(true)); } else if (trunk.size === 1 && !branch.has(a)) { filter.set(p, a); favour.set(p, side(false)); }
      }
      for (const [k, s] of t.segs) for (const p of s.pieces) {
        const past = sort?.past(k, p.c), good = past?.size === 1 ? [...past][0] : this.wires[i].good;
        let x = this.xOf(p.c), y = this.yOf(p.c), w = 1, h = 1;
        if (p.q !== undefined) {
          x = Math.min(x, this.xOf(p.q)); y = Math.min(y, this.yOf(p.q));
          if (p.dir & 1) h = 2; else w = 2;
        }
        out.push({ kind: p.kind, x, y, w, h, dir: p.kind === 'pipe' ? 0 : p.dir, ...(p.io ? { io: p.io } : {}), ...(favour.has(p) ? { prefer: favour.get(p) } : {}), ...(filter.has(p) ? { filter: filter.get(p) } : {}), good, net: i });
      }
    });
    return out;
  }
}
