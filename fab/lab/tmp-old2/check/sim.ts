import type { Ent } from '../layout/block';
import type { Gate } from '../layout/design';
import { back, dice, DX, DY, turn, type Dir, type Work } from '../layout/work';
import { isMover, portCells } from './rules';

/**
 * 시간을 흘려 보는 판정 — 텅 빈 공장을 켜고 물건을 하나씩 옮긴다.
 *
 * 벨트는 레인마다 한 칸에 네 자리다. 벨트 한 걸음에 물건이 한 자리씩 나아가고, 앞이 차 있으면 선다. 팔은 틱으로 재서
 * 집고 · 돌고 · 놓는다. 기계는 재료가 다 모이면 시작하고, 산출이 쌓이면 멈춘다. 유체는 한 관에 이어져 있으면 바로 닿는다.
 *
 * 배치 코드가 세운 셈(어느 줄이 얼마를 나르나)은 쓰지 않는다. 놓인 것만 읽어 스스로 잇고 스스로 흘린다.
 */
/** 물건 하나가 `chance` 의 확률로 `lo` 에서 `hi` 개까지 나온다. 같은 물건이 여러 번 적혀 있으면 따로 뽑아 더한다 */
export interface Luck { good: number; chance: number; lo: number; hi: number }
export interface Arm { /** 한 번 오가는 틱 */ ticks: number; stack: number }
export interface SimInput {
  ents: Ent[];
  gates: Gate[];
  work: Pick<Work, 'tasks' | 'fluid'>;
  /** 벨트 한 줄이 1초에 나르는 양 */
  belt: number;
  arms: [near: Arm, far: Arm];
  /** 일마다 한 번 만드는 데 걸리는 틱. 없으면 1초에 한 번 */
  cycle?: number[];
  /** 일마다 — 나올 때마다 양이 다른 고체 산출. 주면 한 번 만들 때마다 `seed` 로 뽑고, 없으면 늘 평균만큼 나온다 */
  luck?: Luck[][];
  seed?: number;
  beltHop: number;
  pipeHop: number;
}
/** 상자(시험용) — `gives` 가 있으면 그 물건을 끝없이 내고, 없으면 받는 대로 삼킨다 */
export interface Box { x: number; y: number; gives?: number }
export interface SimOptions { /** 몇 틱 돌리나 */ ticks: number; /** 마지막 몇 틱을 재나 */ window: number; boxes?: Box[] }
export interface SimResult {
  /** 기계(ents 의 차례)마다 잰 동안 돈 비율 */
  use: Map<Ent, number>;
  /** 나가는 곳마다 잰 동안 1초에 나간 양 · 유체는 만든 양 */
  out: Map<Gate, number>;
  /** 삼킨 상자마다 물건마다 받은 양(잰 동안) */
  taken: Map<string, Map<number, number>>;
  /** 기계가 멈춰 있던 까닭 — 재료가 없어서 · 산출이 쌓여서(잰 동안의 비율) */
  starved: Map<Ent, number>;
  blocked: Map<Ent, number>;
  /** 재료가 없어서 쉰 기계마다 — 어느 물건이 없었나(잰 동안의 비율) */
  lack: Map<Ent, Map<number, number>>;
  /** 엉뚱한 물건이 온 팔과, 엉뚱한 물건이 나간 벨트 */
  strays: Ent[];
}

/** 레인 한 토막 — `at` 부터 `len` 자리 */
interface Lane { at: number; len: number; n: number; next: number; slot: number; /** 분배기의 들어오는 토막이면 두 갈래 */ fork: [number, number] | null; flip: number; /** 늘 먼저 채우는 갈래 */ first: 0 | 1 | -1; /** 거르는 분배기면 — 이 물건(번호 + 1)만 `first` 갈래로, 나머지는 다른 갈래로 */ only: number; sink: Gate | null }

/** 켜서 `ticks` 틱 돌리고 마지막 `window` 틱을 잰다 */
export function simulate(inp: SimInput, { ticks, window, boxes }: SimOptions): SimResult {
  const run = begin(inp, boxes);
  if (ticks > window) run(ticks - window);
  return run(window);
}

/** 부를 때마다 그만큼 더 돌고 그동안 잰 것을 돌려준다. 나머지는 화면이 그릴 때 읽는다 */
export interface Run {
  (ticks: number): SimResult;
  /** 재지 않고 그만큼 흘리기만 한다 */
  go(ticks: number): void;
  /** 벨트의 자리마다 놓인 물건(번호 + 1 · 비었으면 0) — 돌면 바뀐다 */
  item: Uint16Array;
  /** 자리마다 그 물건이 마지막 걸음에 어느 자리에서 왔나 — 움직이지 않았으면 제 자리 */
  came: Int32Array;
  /** 다음 걸음까지 얼마나 왔나 0 ~ 1 */
  phase(): number;
  /** 물건마다 — 벨트 · 손 · 기계 속에 있는 수 */
  stock(): Map<number, number>;
  /** 자리마다 바닥의 어디인가(x, y). 땅속이면 NaN */
  spots(): Float32Array;
  /** 팔마다 — 집는 쪽 0 에서 놓는 쪽 1 까지 어디쯤인가 · 든 물건(번호 + 1). 차례는 `ents` 에 나온 팔의 차례 */
  arms(): Float32Array;
  /** 기계마다 — 만드는 일이 얼마나 되었나 0 ~ 1 · 상태(1 돎 · 2 재료가 없다 · 3 산출이 찼다). 차례는 `ents` 에 나온 기계의 차례 */
  work(): Float32Array;
}

/** 공장을 켠다 */
export function begin(inp: SimInput, boxes: Box[] = []): Run {
  const { ents, gates, work } = inp, key = (x: number, y: number) => (y + 16) * 8192 + x + 16;
  const cell = new Map<number, { e: Ent; s: number }>();
  for (const e of ents) for (let i = 0; i < e.w; i++) for (let j = 0; j < e.h; j++) cell.set(key(e.x + i, e.y + j), { e, s: i + j });
  const at = (x: number, y: number) => cell.get(key(x, y));

  // ── 벨트를 레인 토막으로 ────────────────────────────────────────────────
  const lanes: Lane[] = [];
  let slots = 0;
  const lane = (len: number): number => { lanes.push({ at: slots, len, n: 0, next: -1, slot: 0, fork: null, flip: 0, first: -1, only: 0, sink: null }); slots += len; return lanes.length - 1; };
  /** 칸마다 — 들어오는 레인 둘(왼쪽 · 오른쪽)과 나가는 레인 둘 */
  const into = new Map<number, [number, number]>(), leave: { c: { x: number; y: number }; d: Dir; l: [number, number] }[] = [];
  for (const e of ents) {
    if (e.kind === 'belt') {
      const l: [number, number] = [lane(4), lane(4)];
      into.set(key(e.x, e.y), l); leave.push({ c: e, d: e.dir, l });
    } else if (e.kind === 'ug' && e.io === 'in') {
      for (let k = 1; k <= inp.beltHop; k++) {
        const o = at(e.x + DX[e.dir] * k, e.y + DY[e.dir] * k)?.e;
        if (o?.kind !== 'ug' || (o.dir & 1) !== (e.dir & 1)) continue;
        if (o.io === 'out' && o.dir === e.dir) { const l: [number, number] = [lane(4 * (k + 1)), lane(4 * (k + 1))]; into.set(key(e.x, e.y), l); leave.push({ c: o, d: e.dir, l }); }
        break;
      }
    } else if (e.kind === 'splitter') {
      const sides = [0, 1].map((s) => ({ x: e.x + (e.w > 1 ? s : 0), y: e.y + (e.h > 1 ? s : 0) }));
      const a = sides.map((): [number, number] => [lane(2), lane(2)]), z = sides.map((): [number, number] => [lane(2), lane(2)]);
      sides.forEach((c, s) => { into.set(key(c.x, c.y), a[s]); leave.push({ c, d: e.dir, l: z[s] }); });
      for (const s of [0, 1]) for (const k of [0, 1]) {
        const l = lanes[a[s][k]];
        l.fork = [z[0][k], z[1][k]];
        // 북 · 동으로 흐르면 왼쪽 갈래가 첫째 칸이다
        if (e.prefer) l.first = (e.prefer === 'left') === (e.dir < 2) ? 0 : 1;
        if (e.filter !== undefined) l.only = e.filter + 1;
      }
    }
  }
  const outAt = new Map(gates.filter((g) => g.out && !g.fluid).map((g) => [key(g.x, g.y), g]));
  /** 이 칸으로 들어오는 쪽들 */
  const feeds = new Map<number, Dir[]>();
  for (const o of leave) { const k = key(o.c.x + DX[o.d], o.c.y + DY[o.d]); feeds.set(k, [...(feeds.get(k) ?? []), o.d]); }
  for (const o of leave) {
    const g = outAt.get(key(o.c.x, o.c.y));
    if (g && g.dir === o.d) { for (const l of o.l) lanes[l].sink = g; continue; }
    const fx = o.c.x + DX[o.d], fy = o.c.y + DY[o.d], f = at(fx, fy)?.e, k = key(fx, fy), to = into.get(k);
    if (!f || !isMover(f) || !to || f.dir === back(o.d)) continue;
    if (f.dir === o.d) o.l.forEach((l, i) => { lanes[l].next = to[i]; });
    else if (f.kind !== 'belt') continue;
    else if (feeds.get(k)!.length === 1) o.l.forEach((l, i) => { lanes[l].next = to[i]; }); // 굽은 벨트 — 레인이 그대로다
    else {
      // 옆으로 들어간다 — 두 레인이 다 가까운 레인에 실린다
      const near = back(o.d) === turn(f.dir, 3) ? 0 : 1;
      o.l.forEach((l, i) => { lanes[l].next = to[near]; lanes[l].slot = i ? 1 : 2; });
    }
  }
  /** 앞쪽 토막부터 움직인다 — 그래야 줄 전체가 한 걸음에 한 자리씩 나아간다 */
  const order: number[] = [], mark = new Uint8Array(lanes.length);
  const visit = (i: number) => {
    const stack = [i];
    while (stack.length) {
      const a = stack[stack.length - 1];
      if (mark[a] === 2) { stack.pop(); continue; }
      if (mark[a] === 1) { mark[a] = 2; order.push(a); stack.pop(); continue; }
      mark[a] = 1;
      const l = lanes[a];
      for (const b of l.fork ?? (l.next >= 0 ? [l.next] : [])) if (!mark[b]) stack.push(b);
    }
  };
  lanes.forEach((_, i) => visit(i));
  const item = new Uint16Array(slots), came = Int32Array.from({ length: slots }, (_, i) => i);
  /** 움직일 것이 있는 토막만 본다 — 꽉 차서 선 줄은 앞이 비거나 누가 집을 때까지 건너뛴다 */
  const awake = new Uint8Array(lanes.length).fill(1), behind: number[][] = lanes.map(() => []);
  lanes.forEach((l, i) => { for (const n of l.fork ?? (l.next >= 0 ? [l.next] : [])) behind[n].push(i); });
  const stir = (i: number) => { awake[i] = 1; for (const p of behind[i]) awake[p] = 1; };
  const springs = gates.filter((g) => !g.out && !g.fluid).flatMap((g) => (into.get(key(g.x, g.y)) ?? []).map((l) => ({ l, good: g.good + 1 })));
  const gone = new Map<Gate, number>(gates.filter((g) => g.out).map((g) => [g, 0]));

  // ── 유체 — 이어진 관은 한 그릇 ──────────────────────────────────────────
  const pipes = ents.filter((e) => e.kind === 'pipe' || e.kind === 'ptg'), pid = new Map(pipes.map((e, i) => [e, i]));
  const root = pipes.map((_, i) => i), find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  const opens = (e: Ent, d: Dir) => e.kind === 'pipe' || e.dir === d;
  for (const e of pipes) {
    for (const d of [0, 1, 2, 3] as Dir[]) { const o = at(e.x + DX[d], e.y + DY[d])?.e; if (o && pid.has(o) && opens(e, d) && opens(o, back(d))) root[find(pid.get(e)!)] = find(pid.get(o)!); }
    if (e.kind === 'ptg') for (let k = 1, d = back(e.dir); k <= inp.pipeHop; k++) {
      const o = at(e.x + DX[d] * k, e.y + DY[d] * k)?.e;
      if (o?.kind !== 'ptg' || (o.dir & 1) !== (e.dir & 1)) continue;
      if (o.dir === d) root[find(pid.get(e)!)] = find(pid.get(o)!);
      break;
    }
  }
  let gulp = 0;
  const tank = new Map<number, { good: number; have: number; cap: number; spring: boolean; drain: Gate | null }>();
  const tankAt = (x: number, y: number) => {
    const e = at(x, y)?.e;
    if (!e || !pid.has(e)) return null;
    const r = find(pid.get(e)!);
    if (!tank.has(r)) tank.set(r, { good: e.good ?? -1, have: 0, cap: 100 * pipes.filter((p) => find(pid.get(p)!) === r).length + 4 * gulp, spring: false, drain: null });
    return tank.get(r)!;
  };
  // 한 번에 드나드는 양보다는 넉넉한 그릇 — 큰 기계의 유체 상자 몫
  gulp = Math.max(0, ...work.tasks.flatMap((t, i) => [...t.takes, ...t.gives].filter((f) => work.fluid[f.good]).map((f) => (f.rate * (inp.cycle?.[i] ?? 60)) / 60)));
  for (const g of gates) if (g.fluid) { const t = tankAt(g.x, g.y); if (t) { if (g.out) t.drain = g; else t.spring = true; } }

  // ── 기계 ────────────────────────────────────────────────────────────────
  interface Mill { e: Ent; cycle: number; left: number; /** 지난번 것을 끝내고 남은 틱(0 이하) — 이어서 만들면 다음 것에 쓴다 */ over: number; need: { good: number; n: number; cap: number }[]; make: { good: number; n: number; /** 이만큼 쌓이면 멈춘다 */ full: number; luck: Luck[] | null }[]; wet: { good: number; n: number; tank: NonNullable<ReturnType<typeof tankAt>> | null }[]; pour: { n: number; tank: ReturnType<typeof tankAt> }[]; have: Map<number, number>; done: Map<number, number>; ran: number; dry: number; full: number; now: 0 | 1 | 2 | 3; taken: Map<number, number>; lack: Map<number, number> }
  const mills: Mill[] = [], millOf = new Map<Ent, Mill>(), draw = dice(inp.seed ?? 1);
  for (const e of ents) if (e.kind === 'machine') {
    const t = work.tasks[e.task!], cycle = inp.cycle?.[e.task!] ?? 60, per = (r: number) => (r * cycle) / 60;
    const ports = portCells(e, t), limit = Math.min(100, Math.max(2, 1 + Math.ceil(1.166 / (cycle / 60))));
    const solid = (l: typeof t.takes) => l.filter((f) => !work.fluid[f.good]), wet = (l: typeof t.takes) => l.filter((f) => work.fluid[f.good]);
    const pool = (good: number) => { for (const p of ports) if (p.good === good) { const k = tankAt(p.x, p.y); if (k) return k; } return null; };
    const m: Mill = {
      e, cycle, left: -1, over: 0, have: new Map(), done: new Map(), ran: 0, dry: 0, full: 0, now: 0, taken: new Map(), lack: new Map(),
      need: solid(t.takes).map((f) => ({ good: f.good, n: per(f.rate), cap: Math.max(per(f.rate) * limit, per(f.rate) + 1) })),
      // 두 번 만든 만큼 쌓이면 멈춘다. 드물게 나오는 것도 나올 때는 하나 이상이 나온다
      make: solid(t.gives).map((f) => { const l = (inp.luck?.[e.task!] ?? []).filter((x) => x.good === f.good), n = per(f.rate); return { good: f.good, n, full: 2 * Math.max(n, 1, ...l.map((x) => x.hi)), luck: l.length ? l : null }; }),
      wet: wet(t.takes).map((f) => ({ good: f.good, n: per(f.rate), tank: pool(f.good) })), pour: wet(t.gives).map((f) => ({ n: per(f.rate), tank: pool(f.good) })),
    };
    // 제 산출을 다시 받는 기계는 처음 한 번 쓸 것을 손으로 넣어 준다
    for (const p of m.need) if (m.make.some((x) => x.good === p.good)) m.have.set(p.good, p.n);
    for (const p of m.wet) if (p.tank && t.gives.some((f) => f.good === p.good)) p.tank.have = p.tank.cap / 2;
    // 드물게 나오는 산출이 모든 기계에서 한꺼번에 나오지 않게 어긋나게 시작한다
    for (const p of m.make) if (p.n < 1 && !p.luck) m.done.set(p.good, (mills.length * 0.618) % 1);
    mills.push(m); millOf.set(e, m);
  }

  // ── 팔 ──────────────────────────────────────────────────────────────────
  interface Hand { e: Ent; half: number; stack: number; wait: number; state: 0 | 1 | 2 | 3; hold: number; n: number; mill: Mill | null; to: { lane: number; slot: number } | null; bin: Map<number, number> | null; belt: [number, number] | null; /** 끝없이 내는 상자의 물건 */ spring: number; /** 마지막으로 집은 틱 — 같은 기계의 팔은 오래 쉰 것부터 집는다 */ last: number; /** 손을 덜 채운 채 기다린 틱 */ idle: number }
  const strays = new Set<Ent>(), taken = new Map<string, Map<number, number>>(), boxAt = new Map(boxes.map((s) => [key(s.x, s.y), s]));
  const hands: Hand[] = [];
  for (const e of ents) if (e.kind === 'arm') {
    const r = e.far ? 2 : 1, a = inp.arms[e.far ? 1 : 0], tx = e.x + DX[e.dir] * r, ty = e.y + DY[e.dir] * r, sx = e.x - DX[e.dir] * r, sy = e.y - DY[e.dir] * r;
    const t = at(tx, ty)?.e, s = at(sx, sy)?.e;
    let to: Hand['to'] = null, bin: Hand['bin'] = null;
    if (t?.kind === 'belt') {
      // 먼 레인에 놓는다. 벨트와 나란하면 놓는 쪽에서 본 오른쪽
      const l = into.get(key(tx, ty))!, side = t.dir === turn(e.dir, 1) ? 0 : t.dir === turn(e.dir, 3) ? 1 : t.dir === e.dir ? 1 : 0;
      to = { lane: l[side], slot: 2 };
    } else if (boxAt.has(key(tx, ty))) { const k = `${tx},${ty}`; bin = taken.get(k) ?? new Map(); taken.set(k, bin); }
    const fb = s?.kind === 'belt' ? into.get(key(sx, sy))! : null;
    // 가까운 레인부터 집는다
    const nearFirst: [number, number] | null = fb && s ? (s.dir === turn(e.dir, 1) ? [fb[1], fb[0]] : [fb[0], fb[1]]) : null;
    const box = boxAt.get(key(sx, sy));
    hands.push({ e, spring: box?.gives ?? -1, last: -1, idle: 0, half: a.ticks / 2, stack: a.stack, wait: 0, state: 0, hold: 0, n: 0, mill: t?.kind === 'machine' ? millOf.get(t)! : s?.kind === 'machine' ? millOf.get(s)! : null, to, bin, belt: nearFirst });
  }

  /** 같은 기계의 팔들 — 여럿이 같은 것을 두고 다투면 오래 쉰 팔부터 집는다(게임에서 확인한 규칙) */
  const mates = new Map<Mill, Hand[]>();
  for (const h of hands) if (h.mill) mates.set(h.mill, [...(mates.get(h.mill) ?? []), h]);
  const holds = (h: Hand, v: number) => h.belt!.some((li) => { const l = lanes[li]; if (l.n) for (let c = l.at; c < l.at + l.len; c++) if (item[c] === v) return true; return false; });
  /** 나보다 오래 쉰 팔이 같은 것을 집을 수 있나 */
  const yields = (h: Hand, v: number, out = false) => mates.get(h.mill!)!.some((o) => o !== h && o.state === 0 && !o.wait && !o.n && o.last < h.last && (out ? !o.belt && o.spring < 0 && (o.e.good === undefined || o.e.good === v - 1) : !!o.belt && (o.e.filter === undefined || o.e.filter === v - 1) && holds(o, v)));

  // ── 흘리기 ──────────────────────────────────────────────────────────────
  const pace = inp.belt / 2 / 60; // 한 틱에 몇 자리 — 레인 하나가 1초에 나르는 수 / 60
  let phase = 0;
  let tick = 0;
  const stepBelts = () => {
    for (const i of order) {
      const l = lanes[i];
      if (!l.n || !awake[i]) continue;
      const end = l.at + l.len - 1;
      let moved = false;
      // 맨 앞의 것이 다음 토막으로
      if (item[end]) {
        const v = item[end];
        came[end] = end;
        if (l.sink) { item[end] = 0; l.n--; moved = true; gone.set(l.sink, gone.get(l.sink)! + 1); if (l.sink.good !== v - 1) strays.add(at(l.sink.x, l.sink.y)!.e); }
        else if (l.only) { const to = l.fork![v === l.only ? l.first : 1 - l.first], o = lanes[to]; if (!item[o.at]) { item[o.at] = v; came[o.at] = end; o.n++; awake[to] = 1; item[end] = 0; l.n--; moved = true; } }
        else if (l.fork) {
          for (let k = 0; k < 2; k++) { const to = l.fork[((l.first < 0 ? l.flip : l.first) + k) & 1], o = lanes[to]; if (!item[o.at]) { item[o.at] = v; came[o.at] = end; o.n++; awake[to] = 1; item[end] = 0; l.n--; moved = true; l.flip = (l.flip + k + 1) & 1; break; } }
        } else if (l.next >= 0) { const o = lanes[l.next], c = o.at + l.slot; if (!item[c]) { item[c] = v; came[c] = end; o.n++; awake[l.next] = 1; item[end] = 0; l.n--; moved = true; } }
      }
      for (let c = end - 1; c >= l.at; c--) if (item[c]) { if (item[c + 1]) came[c] = c; else { item[c + 1] = item[c]; came[c + 1] = c; item[c] = 0; moved = true; } }
      if (moved) stir(i); else awake[i] = 0;
    }
    for (const s of springs) { const l = lanes[s.l]; if (!item[l.at]) { item[l.at] = s.good; came[l.at] = l.at; l.n++; awake[s.l] = 1; } }
  };
  const go = (ticks: number): void => {
    for (const end = tick + ticks; tick < end; tick++) {
      for (phase += pace; phase >= 1; phase--) stepBelts();
      // 밖으로 나가는 관은 반 넘게 찼을 때만 뺀다 — 안에서 쓸 것이 먼저다
      for (const t of tank.values()) { if (t.spring) t.have = t.cap; if (t.drain && t.have > t.cap / 2) { gone.set(t.drain, gone.get(t.drain)! + t.have - t.cap / 2); t.have = t.cap / 2; } }
      for (const m of mills) {
        m.over = 0;
        if (m.left > 0 && --m.left < 1e-6) {
          m.over = Math.min(0, m.left); m.left = 0;
          for (const p of m.make) m.done.set(p.good, (m.done.get(p.good) ?? 0) + (p.luck ? p.luck.reduce((a, l) => a + (draw() < l.chance ? l.lo + Math.floor(draw() * (l.hi - l.lo + 1)) : 0), 0) : p.n));
          for (const p of m.pour) if (p.tank) p.tank.have += p.n;
        }
        if (m.left > 0) { m.ran += Math.min(1, m.left); m.now = 1; continue; }
        if (m.make.some((p) => (m.done.get(p.good) ?? 0) >= p.full) || m.pour.some((p) => p.tank && p.tank.have >= p.tank.cap)) { m.full++; m.now = 3; continue; }
        let short = false;
        for (const p of m.need) if ((m.have.get(p.good) ?? 0) < p.n - 1e-9) { short = true; m.lack.set(p.good, (m.lack.get(p.good) ?? 0) + 1); }
        for (const p of m.wet) if (!p.tank || p.tank.have < p.n - 1e-9) { short = true; m.lack.set(p.good, (m.lack.get(p.good) ?? 0) + 1); }
        if (short) { m.dry++; m.now = 2; continue; }
        for (const p of m.need) m.have.set(p.good, m.have.get(p.good)! - p.n);
        for (const p of m.wet) p.tank!.have -= p.n;
        m.left = Math.max(1e-3, m.cycle + m.over);
        m.ran += Math.min(1, m.left) - m.over; m.now = 1;
      }
      for (const h of hands) {
        if (h.wait > 0) { h.wait--; continue; }
        if (h.state === 0) { // 집는다
          if (h.spring >= 0) {
            const want = h.mill?.need.find((p) => p.good === h.spring), got = h.mill ? (h.mill.have.get(h.spring) ?? 0) + (h.mill.taken.get(h.spring) ?? 0) : 0;
            if (want && got < want.cap) { h.hold = h.spring + 1; h.n = h.stack; h.mill!.taken.set(h.spring, (h.mill!.taken.get(h.spring) ?? 0) + h.n); h.state = 1; h.wait = h.half - 1; }
          } else if (h.belt) {
            let grew = false;
            for (const li of h.belt) {
              const l = lanes[li];
              if (!l.n) continue;
              for (let c = l.at + l.len - 1; c >= l.at && h.n < h.stack; c--) {
                const v = item[c];
                if (!v || (h.n && v !== h.hold) || (h.e.filter !== undefined && v !== h.e.filter + 1)) continue;
                if (h.mill) {
                  const want = h.mill.need.find((p) => p.good === v - 1);
                  if (!want) { strays.add(h.e); continue; }
                  // 더 받을 수 있나는 처음 집을 때만 본다 — 손에 든 것은 한도를 넘겨도 다 넣는다
                  if (!h.n && ((h.mill.have.get(v - 1) ?? 0) + (h.mill.taken.get(v - 1) ?? 0) >= want.cap || yields(h, v))) continue;
                  h.mill.taken.set(v - 1, (h.mill.taken.get(v - 1) ?? 0) + 1);
                }
                item[c] = 0; l.n--; stir(li); h.hold = v; h.n++; h.last = tick; grew = true;
                break;
              }
              if (h.n >= h.stack) break;
            }
            // 손이 차거나, 잠깐 기다려도 같은 것이 더 안 오면 간다
            h.idle = grew ? 0 : h.idle + 1;
            if (h.n >= h.stack || (h.n && h.idle > 8)) { h.state = 1; h.wait = h.half - 1; h.idle = 0; }
          } else if (h.mill) {
            const p = h.mill.make.find((x) => (h.e.good === undefined || x.good === h.e.good) && (h.mill!.done.get(x.good) ?? 0) >= 1 && !yields(h, x.good + 1, true));
            if (p) {
              const n = Math.min(h.stack, Math.floor(h.mill.done.get(p.good)!));
              h.mill.done.set(p.good, h.mill.done.get(p.good)! - n); h.hold = p.good + 1; h.n = n; h.state = 1; h.wait = h.half - 1; h.last = tick;
            }
          }
        } else { // 놓는다
          if (h.to) {
            const l = lanes[h.to.lane], c = l.at + h.to.slot;
            if (!item[c]) { item[c] = h.hold; came[c] = c; l.n++; awake[h.to.lane] = 1; h.n--; }
          } else if (h.bin) { h.bin.set(h.hold - 1, (h.bin.get(h.hold - 1) ?? 0) + h.n); h.n = 0; }
          else if (h.mill) {
            const g = h.hold - 1;
            h.mill.have.set(g, (h.mill.have.get(g) ?? 0) + h.n); h.mill.taken.set(g, h.mill.taken.get(g)! - h.n); h.n = 0;
          }
          if (!h.n) { h.state = 0; h.wait = h.half - 1; }
        }
      }
    }
  };
  const run = (ticks: number): SimResult => {
    for (const g of gone.keys()) gone.set(g, 0);
    for (const b of taken.values()) b.clear();
    for (const m of mills) { m.ran = m.dry = m.full = 0; m.lack.clear(); }
    go(ticks);
    const sec = ticks / 60, share = (f: (m: Mill) => number) => new Map(mills.map((m) => [m.e, f(m) / ticks]));
    return { use: share((m) => m.ran), starved: share((m) => m.dry), blocked: share((m) => m.full), lack: new Map(mills.filter((m) => m.lack.size).map((m) => [m.e, new Map([...m.lack].map(([g, n]) => [g, n / ticks]))])), out: new Map([...gone].map(([g, n]) => [g, n / sec])), taken: new Map([...taken].map(([k, b]) => [k, new Map(b)])), strays: [...strays] };
  };

  /** 레인의 자리가 바닥의 어디인가 — 레인은 가운데에서 0.23 칸 옆이고, 굽은 칸은 모퉁이를 돈다 */
  const spots = (): Float32Array => {
    const out = new Float32Array(slots * 2).fill(NaN);
    const put = (l: number, k: number, c: { x: number; y: number }, d: Dir, from: Dir, side: number, t: number) => {
      const off = side ? 0.23 : -0.23, i = (lanes[l].at + k) * 2, r = turn(d, 1), cx = c.x + 0.5, cy = c.y + 0.5;
      if (from === d) { out[i] = cx + DX[d] * (t - 0.5) + DX[r] * off; out[i + 1] = cy + DY[d] * (t - 0.5) + DY[r] * off; return; }
      // 모퉁이 — 들어온 쪽의 반대와 나가는 쪽이 만나는 꼭짓점을 돈다
      const px = cx + (DX[d] - DX[from]) / 2, py = cy + (DY[d] - DY[from]) / 2, right = turn(from, 1) === d, rad = 0.5 + (right ? -off : off), a = (t * Math.PI) / 2;
      out[i] = px - DX[d] * rad * Math.cos(a) + DX[from] * rad * Math.sin(a); out[i + 1] = py - DY[d] * rad * Math.cos(a) + DY[from] * rad * Math.sin(a);
    };
    for (const e of ents) {
      if (e.kind === 'belt') {
        const k = key(e.x, e.y), f = feeds.get(k), from = f?.length === 1 && f[0] !== back(e.dir) ? f[0] : e.dir;
        into.get(k)!.forEach((l, side) => { for (let i = 0; i < 4; i++) put(l, i, e, e.dir, from, side, (i + 0.5) / 4); });
      } else if (e.kind === 'ug' && e.io === 'in') into.get(key(e.x, e.y))?.forEach((l, side) => {
        const n = lanes[l].len, far = n / 4 - 1, o = { x: e.x + DX[e.dir] * far, y: e.y + DY[e.dir] * far };
        for (const i of [0, 1]) { put(l, i, e, e.dir, e.dir, side, (i + 0.5) / 4); put(l, n - 1 - i, o, e.dir, e.dir, side, (3.5 - i) / 4); }
      });
      else if (e.kind === 'splitter') for (const s of [0, 1]) {
        const c = { x: e.x + (e.w > 1 ? s : 0), y: e.y + (e.h > 1 ? s : 0) }, a = into.get(key(c.x, c.y))!;
        a.forEach((l, side) => { for (const i of [0, 1]) { put(l, i, c, e.dir, e.dir, side, (i + 0.5) / 4); put(lanes[l].fork![s], i, c, e.dir, e.dir, side, (i + 2.5) / 4); } });
      }
    }
    return out;
  };
  const arms = (): Float32Array => {
    const out = new Float32Array(hands.length * 2);
    hands.forEach((h, i) => { const t = h.half > 1 ? h.wait / (h.half - 1) : 0; out[i * 2] = h.state === 0 ? t : 1 - t; out[i * 2 + 1] = h.n ? h.hold : 0; });
    return out;
  };
  const stock = (): Map<number, number> => {
    const out = new Map<number, number>(), add = (g: number, n: number) => { if (n) out.set(g, (out.get(g) ?? 0) + n); };
    for (let i = 0; i < slots; i++) if (item[i]) add(item[i] - 1, 1);
    for (const h of hands) if (h.n) add(h.hold - 1, h.n);
    for (const m of mills) { for (const [g, n] of m.have) add(g, n); for (const [g, n] of m.done) add(g, n); }
    for (const t of tank.values()) if (t.good >= 0 && !t.spring) add(t.good, t.have);
    return out;
  };
  const work_ = (): Float32Array => {
    const out = new Float32Array(mills.length * 2);
    mills.forEach((m, i) => { out[i * 2] = m.left > 0 ? 1 - m.left / m.cycle : 0; out[i * 2 + 1] = m.now; });
    return out;
  };
  return Object.assign(run, { go, item, came, phase: () => phase, stock, spots, arms, work: work_ });
}
