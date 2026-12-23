import { carry, drop, rateOf, rotatePorts, rushed, SPARE, type Line, type Plan, type Tap, wants } from './face';
import { back, DX, DY, E, N, S, turn, up, W, type Dir, type Work } from './work';

export type Kind = 'machine' | 'arm' | 'belt' | 'ug' | 'splitter' | 'pipe' | 'ptg' | 'pole';

/** 놓이는 것 하나. 무엇이라는 이름은 없다 — 종류와 번호뿐이다 */
export interface Ent {
  kind: Kind;
  /** 왼쪽 위 칸과 크기 */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 벨트 · 지하벨트 · 분배기는 흐르는 쪽, 팔은 놓는 쪽, 지하파이프는 땅 위로 열린 쪽, 기계는 북쪽 면이 보는 쪽 */
  dir: Dir;
  /** 지하벨트의 입구인가 출구인가 */
  io?: 'in' | 'out';
  /** 먼저 채울 갈래가 있는 분배기 — 흐르는 쪽에서 본 왼쪽 · 오른쪽 */
  prefer?: 'left' | 'right';
  /** 거르는 분배기 — 이 물건만 `prefer` 쪽으로, 나머지는 모두 다른 쪽으로 보낸다. 거르는 팔 — 이 물건만 집는다 */
  filter?: number;
  /** 좌우로 뒤집은 기계 — 뒤집은 다음 `dir` 만큼 돌린 꼴이다 */
  mirror?: boolean;
  /** 한 칸 건너에 닿는 팔 */
  far?: boolean;
  /** 기계가 하는 일 · 팔이 돕는 일 */
  task?: number;
  /** 팔이 꺼내는 물건 · 관 안의 물건 */
  good?: number;
  part?: number;
  net?: number;
}
export interface Cell { x: number; y: number }

/**
 * 묶음과 바깥을 잇는 곳. `x, y` 는 바깥쪽 첫 칸이다.
 * 받는 곳(sink)이면 그 칸에 놓인 벨트가 `dir` 을 봐야 하고, 내는 곳(source)이면 그 칸으로 `dir` 쪽 흐름이 들어온다.
 * 유체는 받고 내는 구별 없이 `dir` 이 바깥쪽을 가리킨다.
 */
export interface Pin {
  role: 'source' | 'sink';
  fluid: boolean;
  x: number;
  y: number;
  dir: Dir;
  good: number;
  /** 묶음 안에서 같은 줄의 토막끼리 잇는 핀이면 그 짝의 이름, 다른 묶음 · 바깥과 잇는 핀이면 null */
  link: string | null;
  /** 이 칸에는 `dir` 을 보는 땅 위의 벨트만 — 팔이 바로 앞에서 집거나 놓는 칸 */
  flat?: boolean;
  /** 두 물건이 한 벨트에 들어가는 자리의 이름 — 같은 이름의 두 핀은 물건을 맞바꿔도 된다 */
  tee?: string;
}

/**
 * 배치의 단위. 오른쪽에 놓은 꼴로 짓는다 — 통로가 서쪽에 있고, `x = 0` 이 기계 줄의 첫 칸이다.
 * 통로 쪽으로 `depth` 칸, 바깥쪽으로 `tail` 칸을 더 쓴다. 왼쪽에 놓을 때는 통째로 180도 돌린다(레인이 그대로다).
 */
export interface Block {
  task: number;
  rows: number;
  w: number;
  h: number;
  depth: number;
  tail: number;
  machines: number;
  ents: Ent[];
  pins: Pin[];
  /** 벨트가 놓이면 안 되는 칸 — 막다른 벨트의 앞 */
  keep: Cell[];
  /** 관이 놓이면 안 되는 칸 — 쓰지 않는 유체 자리의 앞 */
  dry: Cell[];
  /** 상자 안의 빈칸을 다른 줄이 지나가도 되나 */
  open: boolean;
  /** 어느 꼴로 지었나. 한 대씩 따로 두었으면 null */
  plan: Plan | null;
}

type T = 'X' | 'Y';
type Layer =
  | { t: 'machine'; row: number }
  | { t: 'blank' }
  | { t: 'arm' | 'conn'; row: number; up: boolean }
  | { t: 'exit'; row: number; up: boolean; f: number }
  | { t: 'belt'; type: T; b: number }
  | { t: 'pipe'; type: T; f: number };
type Placed = Layer & { y: number };

export interface Shape { plan: Plan; rows: number; phase: 0 | 1; /** 전봇대 열 — 0 없음 · 1 두 대마다 · 2 한 대마다 */ gap: 0 | 1 | 2 }

/** 기계를 줄지어 놓은 묶음. 벨트의 두 레인이 양을 다 받지 못하거나 전봇대가 설 곳이 없으면 null. `more` 는 필요한 것보다 더 세울 기계의 수다 */
export function rowBlock(work: Work, t: number, load: number, { plan, rows: R, phase, gap }: Shape, more = 0): Block | null {
  const task = work.tasks[t], { tools } = work, { w, h } = plan;
  let total = Math.max(1, up((load * SPARE) / plan.use)) + more;
  if (R > total) return null;

  const type = (k: number): T => ((k + phase) % 2 ? 'Y' : 'X');
  const fluids = { X: [...new Set(plan.X.taps.map((p) => p.good))], Y: [...new Set(plan.Y.taps.map((p) => p.good))] };
  const ports = plan.turned ? rotatePorts(task.w, task.h, task.ports) : task.ports;
  const shy = { X: ports.some((p) => p.side === 0), Y: ports.some((p) => p.side === 2) };
  const colOf = (j: number) => j * w + (gap === 0 ? 0 : gap === 1 ? (j + 1) >> 1 : j + 1);
  const widthOf = (n: number) => (n ? colOf(n - 1) + w + (gap === 0 ? 0 : gap === 1 ? n % 2 : 1) : 0);
  const flipped = (row: number) => type(row) === 'Y';

  // ── 옆면으로 드나드는 유체 — 이웃한 두 기계가 같은 옆면을 마주 보게 하나 걸러 뒤집는다 ──
  const walls = [...new Set([...plan.X.taps, ...plan.Y.taps].flatMap((p) => (p.wall ? [p.wall] : [])))];
  if (walls.length > gap) return null;
  /** 틈이 두 대마다면(gap 1) 짝을 이룬 두 대의 사이로 쓰는 옆면이 오게, 한 대마다면(gap 2) 번갈아 */
  const mirrored = (row: number, j: number): boolean => walls.length > 0 && (j % 2 === 1) !== (gap === 1 && (walls[0] === E) === flipped(row));
  /** 기계의 면과 칸이 놓인 대로는 어디인가 */
  const placed = (row: number, j: number, side: Dir, at: number): { side: Dir; at: number } => {
    let s = side, a = at;
    if (flipped(row)) { a = (s % 2 ? h : w) - 1 - a; s = back(s); }
    if (mirrored(row, j)) { if (s % 2) s = back(s); else a = w - 1 - a; }
    return { side: s, at: a };
  };

  // ── 층 쌓기 — 위에서 아래로 ─────────────────────────────────────────────
  /** 기계 줄에서 바깥으로 나가며 한 면이 쓰는 층 */
  const half = (row: number, upper: boolean, ty: T): Layer[] => {
    const { lines } = plan[ty], fl = fluids[ty], out: Layer[] = [];
    if (lines.length) {
      out.push({ t: 'arm', row, up: upper });
      lines.forEach((_, b) => out.push({ t: 'belt', type: ty, b }));
      fl.forEach((_, f) => out.push({ t: 'exit', row, up: upper, f }, { t: 'pipe', type: ty, f }));
    } else if (fl.length === 1 && !(shy[ty] && plan[ty].taps.some((p) => p.wall))) out.push({ t: 'pipe', type: ty, f: 0 });
    else if (fl.length) {
      out.push({ t: 'conn', row, up: upper }, { t: 'pipe', type: ty, f: 0 });
      for (let f = 1; f < fl.length; f++) out.push({ t: 'exit', row, up: upper, f }, { t: 'pipe', type: ty, f });
    } else if (shy[ty]) out.push({ t: 'blank' });
    return out;
  };
  const layers: Placed[] = [];
  let y = 0;
  const put = (l: Layer) => { layers.push({ ...l, y } as Placed); y += l.t === 'machine' ? h : 1; };
  for (let k = 0; k <= R; k++) {
    const ty = type(k), { lines } = plan[ty];
    if (k === 0) half(0, true, ty).reverse().forEach(put);
    else if (k === R) half(R - 1, false, ty).forEach(put);
    else if (fluids[ty].length || !lines.length) {
      // 유체가 드나드는 사이 — 가장 바깥 관을 위아래가 함께 쓴다
      half(k - 1, false, ty).forEach(put);
      half(k, true, ty).reverse().slice(1).forEach(put);
    } else {
      // 벨트뿐인 사이 — 위아래 두 줄의 기계가 같은 벨트를 함께 쓴다
      put({ t: 'arm', row: k - 1, up: false });
      lines.forEach((_, b) => put({ t: 'belt', type: ty, b }));
      put({ t: 'arm', row: k, up: true });
    }
    if (k < R) put({ t: 'machine', row: k });
  }
  const H = y;

  // ── 산출 벨트의 두 레인이 양을 다 받나 — 모자라면 기계를 몇 대 늘린다 ──
  const stopsOf = new Map<string, Placed[]>();
  for (const l of layers) if (l.t === 'belt') stopsOf.set(`${l.type}${l.b}`, [...(stopsOf.get(`${l.type}${l.b}`) ?? []), l]);
  const lineOf = (key: string): Line => plan[key[0] as T].lines[Number(key.slice(1))];
  /** 들어오는 줄은 첫 토막이 통로에서 멀어지고, 나가는 줄은 마지막 토막이 통로로 간다 */
  const away = (l: Line, s: number, n: number): boolean => (l.dir === 'in' ? s % 2 === 0 : (n - 1 - s) % 2 === 1);
  const beltAt = (yy: number) => layers.find((l) => l.t === 'belt' && l.y === yy);
  /** 팔의 층에서 가까운 벨트와 먼 벨트, 그리고 한 대가 거기에 세우는 팔의 수 */
  const seen = (a: Placed): { st: Placed & { t: 'belt' }; far: 0 | 1; n: number; own: number }[] => {
    if (a.t !== 'arm') return [];
    const s = a.up ? -1 : 1, face = plan[type(a.up ? a.row : a.row + 1)], near = beltAt(a.y + s);
    return [near, near && beltAt(a.y + 2 * s)].flatMap((st, i) => {
      if (st?.t !== 'belt') return [];
      const v = near!.t === 'belt' && face.lines.length > 1 ? near!.b : 0;
      return [{ st, far: i as 0 | 1, n: face.arms[v][i], own: face.own[v][i] }];
    });
  };
  const spread = (n: number) => [...Array(R)].map((_, i) => Math.floor(n / R) + (i < n % R ? 1 : 0));
  /** 레인마다 흐름의 앞에서부터 — 레인이 찰수록 한 대가 덜 싣는다 */
  const fits = (cnt: number[]) => [...stopsOf].every(([key, stops]) => {
    const l = lineOf(key);
    if (l.dir !== 'out') return true;
    const lane = [0, 0];
    stops.forEach((st, s) => {
      for (const a of layers) for (const v of seen(a)) if (v.st === st && a.t === 'arm') {
        // 팔은 먼 레인에 놓는다 — 위에 선 팔은 남쪽 레인, 아래에 선 팔은 북쪽 레인
        const k = a.y < st.y === away(l, s, stops.length) ? 1 : 0;
        for (let j = 0; j < cnt[a.row]; j++) lane[k] += Math.min(rateOf(l) * plan.use, drop(carry(l, v.n, tools.arm[v.far], tools.hand[v.far]), tools.belt / 2 - lane[k]));
      }
    });
    return lane[0] + lane[1] >= load * SPARE * rateOf(l) * (1 - 1e-6);
  });
  let cnt = spread(total);
  for (let k = 0; k < 4 && !fits(cnt); k++) cnt = spread(++total);
  if (!fits(cnt)) return null;
  const L = Math.max(...cnt.map(widthOf));

  // ── 놓기 ────────────────────────────────────────────────────────────────
  const ents: Ent[] = [], pins: Pin[] = [], keep: Cell[] = [], dry: Cell[] = [];
  const add = (e: Omit<Ent, 'w' | 'h'> & { w?: number; h?: number }) => ents.push({ w: 1, h: 1, ...e });
  const machineY = layers.filter((l) => l.t === 'machine').map((l) => l.y);
  for (let r = 0; r < R; r++) for (let j = 0; j < cnt[r]; j++) {
    const mx = colOf(j), my = machineY[r], d = plan.turned + (flipped(r) ? 2 : 0), m = mirrored(r, j);
    // 바닥에서 좌우로 뒤집힌 것은, 먼저 뒤집고 반대쪽으로 그만큼 돌린 것이다
    add({ kind: 'machine', x: mx, y: my, w, h, dir: turn(N, m ? -d : d), task: t, ...(m ? { mirror: true } : {}) });
    for (const p of ports) if (p.good < 0) { const q = placed(r, j, p.side, p.at); dry.push(front(mx, my, w, h, q.side, q.at)); }
  }

  // 팔 — 그리고 벨트마다 팔이 닿는 첫 열과 끝 열
  const span = new Map<Placed, { lo: number; hi: number }>();
  for (const a of layers) if (a.t === 'arm') {
    const ty = type(a.up ? a.row : a.row + 1), { lines, taps } = plan[ty];
    const side: Dir = ty === 'X' ? N : S;
    /**
     * 두 물건을 나눠 맡은 팔이나 한 레인에만 실린 것을 함께 집는 두 팔이 있으면, 같은 것을 집는 팔끼리 붙지 않게 고루 편다.
     * 빠른 벨트에서 바로 옆에 선 두 팔은 한 레인을 4분의 3밖에 못 쓴다.
     */
    const list = seen(a).flatMap(({ st, far, n, own }) => {
      const l = lines[st.b], pair = n === 2 && !!l.thin && rushed(tools.belt, tools.hand[far]), some = (k: number, only?: number) => [...Array(k)].map((_, i) => ({ st: st as Placed, l, far: far === 1, only, pair, turn: (i + 0.5) / k }));
      return own ? [...some(own, l.a), ...some(n - own, l.b!)] : some(n);
    });
    if (list.some((v) => v.only !== undefined || v.pair)) list.sort((p, q) => p.turn - q.turn);
    for (let j = 0; j < cnt[a.row]; j++) {
      const busy = new Set(taps.filter((p) => !p.wall).map((p) => placed(a.row, j, side, p.at).at)), seat = [...Array(w).keys()].filter((i) => !busy.has(i));
      // 넓은 면이면 가운데에 가까운 칸 하나를 전봇대에 남긴다
      if (wants(w, tools) && list.length < seat.length) seat.splice(seat.reduce((b, v, i) => (Math.abs(v - (w >> 1)) < Math.abs(seat[b] - (w >> 1)) ? i : b), 0), 1);
      if (list.length > seat.length) return null;
      const pick = list.length === 1 ? [seat[seat.length >> 1]] : list.length === 2 && list[0].pair && seat.length > 2 ? [seat[0], seat[2]] : seat;
      list.forEach(({ st, l, far, only }, i) => {
        const x = colOf(j) + pick[i], inward: Dir = a.up ? S : N;
        add({ kind: 'arm', x, y: a.y, dir: l.dir === 'in' ? inward : back(inward), far, task: t, ...(l.dir === 'out' && !l.rest ? { good: l.a } : {}), ...(only === undefined ? {} : { filter: only }) });
        const c = span.get(st) ?? { lo: x, hi: x };
        span.set(st, { lo: Math.min(c.lo, x), hi: Math.max(c.hi, x) });
      });
    }
  }

  // 유체 — 관 한 줄과, 벨트 밑을 지나 그 관까지 가는 지하파이프
  const pipeEnd = new Map<Placed, number>();
  /** 옆면의 자리 앞에 놓은 관 — 다른 유체의 가로 관이 바로 위나 아래를 지나면 닿는다 */
  const taps: { x: number; y: number; good: number }[] = [];
  /** 틈에서 땅 위로 올라올 수 있는 높이 — 벨트와 다른 관의 층은 밑으로 지난다 */
  const surface = (yy: number) => layers.some((l) => (l.t === 'machine' ? yy >= l.y && yy < l.y + h : l.y === yy && l.t !== 'belt' && l.t !== 'pipe'));
  /** 옆면의 자리 앞에 관을 놓고, 틈을 따라 `main` 까지 지하파이프를 이어 간다. 마주 본 두 기계가 관 하나를 함께 쓴다 */
  const climb = (r: number, tap: Tap, wall: 1 | 3, main: Placed, s: number): boolean => {
    const done = new Set<number>(), go: Dir = s < 0 ? N : S;
    for (let j = 0; j < cnt[r]; j++) {
      const q = placed(r, j, wall, tap.at), x = q.side === E ? colOf(j) + w : colOf(j) - 1, y0 = machineY[r] + q.at, end = main.y - s;
      pipeEnd.set(main, Math.max(pipeEnd.get(main) ?? 0, x));
      if (done.has(x)) continue;
      done.add(x);
      add({ kind: 'pipe', x, y: y0, dir: N, good: tap.good });
      taps.push({ x, y: y0, good: tap.good });
      // 끝에서부터 거꾸로, 칸마다 거기서 `end` 까지 가는 가장 적은 조각의 수를 적는다. `z` 는 땅속으로 들어가 올라올 칸이고, 없으면 관 하나를 놓는다
      const beside = (v: number) => v >= machineY[r] && v < machineY[r] + h, shut = (v: number) => beside(v) && ports.some((o) => { const c = placed(r, j, o.side, o.at); return c.side === q.side && c.at === v - machineY[r]; });
      const path = new Map<number, { n: number; z?: number }>([[end + s, { n: 0 }]]);
      for (let v = end; (v - y0) * s > 0; v -= s) if (v === end || v === y0 + s || surface(v)) {
        let b: { n: number; z?: number } | undefined;
        for (let k = tools.pipeHop; k >= 1; k--) { const z = v + s * k, rest = (end - z) * s >= 0 && (z === end || surface(z)) ? path.get(z + s) : undefined; if (rest && !(b && b.n <= rest.n + 2)) b = { n: rest.n + 2, z }; }
        const rest = (v === end || beside(v)) && !shut(v) ? path.get(v + s) : undefined;
        if (rest && !(b && b.n <= rest.n + 1)) b = { n: rest.n + 1 };
        if (b) path.set(v, b);
      }
      for (let v = y0 + s; (end - v) * s >= 0; ) {
        const b = path.get(v);
        if (!b) return false;
        if (b.z === undefined) { add({ kind: 'pipe', x, y: v, dir: N, good: tap.good }); v += s; continue; }
        add({ kind: 'ptg', x, y: v, dir: back(go), good: tap.good });
        add({ kind: 'ptg', x, y: b.z, dir: go, good: tap.good });
        v = b.z + s;
      }
    }
    return true;
  };
  for (let r = 0; r < R; r++) for (const upper of [true, false]) {
    const ty = type(upper ? r : r + 1), s = upper ? -1 : 1, y0 = upper ? machineY[r] - 1 : machineY[r] + h;
    for (const tap of plan[ty].taps) {
      const f = fluids[ty].indexOf(tap.good);
      const main = layers.filter((l) => l.t === 'pipe' && l.type === ty && l.f === f && (l.y - y0) * s >= 0).sort((a, b) => Math.abs(a.y - y0) - Math.abs(b.y - y0))[0];
      if (tap.wall) { if (!climb(r, tap, tap.wall, main, s)) return null; continue; }
      if (Math.abs(main.y - y0) - 1 > tools.pipeHop) return null;
      for (let j = 0; j < cnt[r]; j++) {
        const x = colOf(j) + placed(r, j, ty === 'X' ? N : S, tap.at).at;
        pipeEnd.set(main, Math.max(pipeEnd.get(main) ?? 0, x));
        if (main.y === y0) continue;
        if (main.y === y0 + s) { add({ kind: 'pipe', x, y: y0, dir: N, good: tap.good }); continue; }
        const open: Dir = upper ? S : N;
        add({ kind: 'ptg', x, y: y0, dir: open, good: tap.good });
        add({ kind: 'ptg', x, y: main.y - s, dir: back(open), good: tap.good });
      }
    }
  }
  for (const [l, end] of pipeEnd) if (l.t === 'pipe') {
    const good = fluids[l.type][l.f];
    if (taps.some((p) => p.good !== good && Math.abs(p.y - l.y) === 1 && p.x <= end)) return null;
    for (let x = 0; x <= end; x++) add({ kind: 'pipe', x, y: l.y, dir: N, good });
    pins.push({ role: 'sink', fluid: true, x: -1, y: l.y, dir: W, good, link: null });
  }

  // 벨트 — 토막마다 어느 쪽으로 흐르고, 양 끝에서 무엇과 이어지나
  interface End { st: Placed; l: Line; state: 'none' | 'dead' | 'enter' | 'leave'; link: string | null }
  const ends: End[] = [];
  let links = 0;
  for (const [key, stops] of stopsOf) {
    const l = lineOf(key), n = stops.length;
    stops.forEach((st, s) => {
      const out = away(l, s, n), c = span.get(st) ?? { lo: 0, hi: 0 }, first = s === 0, last = s === n - 1;
      let x0 = 0, x1 = L - 1;
      if (l.dir === 'in' && last) { if (out) x1 = c.hi; else x0 = c.lo; }
      if (l.dir === 'out' && first) { if (out) x0 = c.lo; else x1 = c.hi; }
      for (let x = x0; x <= x1; x++) add({ kind: 'belt', x, y: st.y, dir: out ? E : W, good: l.a });
      if (l.dir === 'in' && last) keep.push({ x: out ? x1 + 1 : x0 - 1, y: st.y });
      const linkIn = first ? null : `${key}.${s - 1}`, linkOut = last ? null : `${key}.${s}`;
      const end: End = { st, l, state: 'none', link: null };
      if (out) {
        if (l.dir === 'in' || !first) { end.state = 'enter'; end.link = linkIn; }
        if (linkOut) { pins.push({ role: 'source', fluid: false, x: L, y: st.y, dir: E, good: l.a, link: linkOut }); links++; }
      } else {
        if (l.dir === 'out' || !last) { end.state = 'leave'; end.link = linkOut; } else if (x0 === 0) end.state = 'dead';
        if (linkIn) pins.push({ role: 'sink', fluid: false, x: L, y: st.y, dir: W, good: l.a, link: linkIn });
      }
      ends.push(end);
    });
  }

  // 통로 쪽 끝. 두 물건을 한 벨트에 싣는 자리는 위아래 양쪽에서 옆으로 들어가게 짓는다 — 그래야 물건마다 제 레인에 실린다
  let depth = 0;
  /** 핀에 다가오는 길로 비워 둘 줄 */
  const lanes: number[] = [];
  const ug = (x: number, yy: number, dir: Dir, io: 'in' | 'out') => add({ kind: 'ug', x, y: yy, dir, io });
  const plain = (e: End, x: number) => {
    if (e.state === 'enter') pins.push({ role: 'sink', fluid: false, x, y: e.st.y, dir: E, good: e.l.a, link: e.link });
    if (e.state === 'leave') pins.push({ role: 'source', fluid: false, x, y: e.st.y, dir: W, good: e.l.a, link: e.link });
  };
  const tee = (e: End, x: number, to: number) => {
    for (let c = x; c < to; c++) add({ kind: 'belt', x: c, y: e.st.y, dir: E, good: e.l.a });
    const name = `${e.st.y}`;
    pins.push({ role: 'sink', fluid: false, x, y: e.st.y - 1, dir: S, good: e.l.a, link: null, tee: name });
    pins.push({ role: 'sink', fluid: false, x, y: e.st.y + 1, dir: N, good: e.l.b!, link: null, tee: name });
    depth = Math.max(depth, -x);
  };
  const isTee = (e: End) => e.state === 'enter' && e.link === null && e.l.b !== null;
  const done = new Set<End>();
  for (const e of [...ends].sort((a, b) => a.st.y - b.st.y)) {
    if (done.has(e)) continue;
    const mate = ends.find((o) => o.st.y === e.st.y + 1);
    done.add(e);
    if (!mate) { if (isTee(e)) tee(e, -1, 0); else plain(e, -1); continue; }
    done.add(mate);
    const [p, q] = isTee(e) || !isTee(mate) ? [e, mate] : [mate, e];
    if (!isTee(p)) { plain(p, -1); plain(q, -1); continue; }
    if (q.state === 'none') { tee(p, -1, 0); continue; }
    tee(p, -2, 0);
    if (q.state === 'dead') continue;
    // 옆 줄은 p 의 한쪽 입구 밑으로 지나간다
    const into = q.state === 'enter';
    ug(-1, q.st.y, into ? E : W, into ? 'out' : 'in');
    ug(-3, q.st.y, into ? E : W, into ? 'in' : 'out');
    depth = Math.max(depth, 3);
    if (isTee(q)) tee(q, -4, -3); else plain(q, -4);
    // 옆 줄 쪽 핀은 옆 줄의 바깥에서만 들어올 수 있다 — 거기까지 비워 둔다
    lanes.push(q.st.y + (q.st.y - p.st.y) * (isTee(q) ? 2 : 1));
  }

  if (tools.pole && !coverPoles(ents, L, H, tools.pole.cover, task.powered)) return null;

  // 위아래 여백 — 이웃 묶음의 핀 · 관과 닿지 않게
  const top = layers[0], end = layers[layers.length - 1];
  const low = Math.min(0, ...lanes, ...pins.map((p) => p.y), top.t === 'pipe' ? -1 : 0);
  const high = Math.max(H - 1, ...lanes, ...pins.map((p) => p.y), end.t === 'pipe' ? H : 0);
  for (const o of [ents, pins, keep, dry]) for (const c of o) c.y -= low;
  return { task: t, rows: R, w: L, h: high - low + 1, depth, tail: links ? links + 1 : 0, machines: total, ents, pins, keep, dry, open: false, plan };
}

/** 기계의 어느 면 몇째 칸 앞 */
export function front(mx: number, my: number, w: number, h: number, side: Dir, at: number): Cell {
  if (side === N) return { x: mx + at, y: my - 1 };
  if (side === S) return { x: mx + at, y: my + h };
  if (side === W) return { x: mx - 1, y: my + at };
  return { x: mx + w, y: my + at };
}

/** 팔과 전기 기계를 모두 덮을 때까지 빈칸에 전봇대를 세운다. 덮을 수 없으면 false */
export function coverPoles(ents: Ent[], w: number, h: number, cover: number, powered: boolean, allowed?: (x: number, y: number) => boolean): boolean {
  const used = new Set<number>(), key = (x: number, y: number) => (y + 64) * 4096 + x + 64;
  for (const e of ents) for (let i = 0; i < e.w; i++) for (let j = 0; j < e.h; j++) used.add(key(e.x + i, e.y + j));
  const reach = (px: number, py: number, e: Ent) => px + cover >= e.x && px - cover <= e.x + e.w - 1 && py + cover >= e.y && py - cover <= e.y + e.h - 1;
  let left = ents.filter((e) => e.kind === 'arm' || (powered && e.kind === 'machine')).sort((a, b) => a.x - b.x || a.y - b.y);
  while (left.length) {
    const e = left[0];
    let bx = 0, by = 0, score = 0;
    for (let x = Math.max(0, e.x - cover); x <= Math.min(w - 1, e.x + e.w - 1 + cover); x++) {
      for (let y = Math.max(0, e.y - cover); y <= Math.min(h - 1, e.y + e.h - 1 + cover); y++) {
        if (used.has(key(x, y)) || (allowed && !allowed(x, y))) continue;
        let n = 0;
        for (const o of left) if (reach(x, y, o)) n++;
        if (n > score || (n === score && n && x > bx)) { bx = x; by = y; score = n; }
      }
    }
    if (!score) return false;
    ents.push({ kind: 'pole', x: bx, y: by, w: 1, h: 1, dir: N });
    used.add(key(bx, by));
    left = left.filter((o) => !reach(bx, by, o));
  }
  return true;
}

/** 묶음을 통째로 180도 돌린다 — 통로의 왼쪽에 놓을 때. 거울에 비추지 않으므로 레인도 유체 자리도 그대로 맞는다 */
export function spin(b: Block): Block {
  const cell = <C extends Cell>(c: C): C => ({ ...c, x: -1 - c.x, y: b.h - 1 - c.y });
  return {
    ...b,
    ents: b.ents.map((e) => ({ ...e, x: -(e.x + e.w), y: b.h - (e.y + e.h), dir: back(e.dir) })),
    pins: b.pins.map((p) => ({ ...cell(p), dir: back(p.dir) })),
    keep: b.keep.map(cell),
    dry: b.dry.map(cell),
  };
}
export const step = (c: Cell, d: Dir, k = 1): Cell => ({ x: c.x + DX[d] * k, y: c.y + DY[d] * k });
