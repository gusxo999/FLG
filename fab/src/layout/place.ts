import { rowBlock, spin, type Block } from './block';
import type { Netlist, Part } from './cut';
import type { Plan } from './face';
import { islandBlock, islandUse } from './island';
import { dice, LayoutError, type Work } from './work';

/** 자리를 받은 묶음 — `block` 의 칸에 `x, y` 를 더하면 바닥의 칸이다. 왼쪽(side 0)이면 이미 돌려 놓았다 */
export interface Seat { part: Part; block: Block; side: 0 | 1; x: number; y: number }

const outer = (b: Block): number => b.depth + b.w + b.tail;
const effort = (b: Block): number => b.pins.length + 2 * b.tail + b.depth;

/** 묶음 하나를 지을 수 있는 꼴 가운데 폭과 높이에서 남에게 지지 않는 것들 */
export function optionsOf(work: Work, part: Part): Block[] {
  const seen = new Map<string, Plan>();
  const sig = (p: Plan) => JSON.stringify([p.turned, ...[p.X, p.Y].map((f) => [f.lines.map((l) => [l.dir, l.b !== null]), f.taps.filter((t) => t.wall).map((t) => [t.wall, t.at])])]);
  for (const p of part.plans) if (!seen.has(sig(p)) || seen.get(sig(p))!.most < p.most) seen.set(sig(p), p);
  const all: Block[] = [];
  for (const plan of seen.values()) for (let rows = 1; rows <= 10; rows++) for (const phase of [0, 1] as const) {
    for (const gap of [0, 1, 2] as const) {
      const b = rowBlock(work, part.task, part.load, { plan, rows, phase, gap }, part.more);
      if (!b) continue;
      all.push(b);
      break;
    }
  }
  if (!all.length) {
    // 섞어 싣기로 했는데 자리가 안 나면 한 대씩 두는 꼴로 바꿀 수 없다 — 줄이 이미 합쳐져 있다. `design` 이 섞지 않고 다시 나눈다
    if (part.plans.some((p) => [...p.X.lines, ...p.Y.lines].some((l) => l.rest))) throw new LayoutError('slots', part.task);
    const b = part.load <= islandUse(work.tasks[part.task], work.fluid, work.tools, (g) => work.maker[g] >= 0) * (1 + 1e-6) ? islandBlock(work, part.task, part.load) : null;
    if (!b) throw new LayoutError('slots', part.task);
    return [b];
  }
  all.sort((a, b) => outer(a) - outer(b) || a.h - b.h || effort(a) - effort(b));
  const best: Block[] = [];
  for (const b of all) if (!best.some((o) => o.h <= b.h && outer(o) <= outer(b))) best.push(b);
  return best;
}

export interface Arrangement { left: Seat[]; right: Seat[]; wl: number; wr: number; h: number; /** 통로의 어느 높이에서 함께 지나가는 줄의 최대 수 */ crowd: number; cost: number }

/** 통로의 폭 — 함께 지나가는 줄 수에서 어림한다 */
export const channelFor = (crowd: number): number => Math.max(4, Math.ceil(crowd * 1.25) + 2);

/**
 * 묶음을 통로의 양쪽에 어떤 차례로 세우나.
 *
 * 여기서부터는 세어서 답이 나오지 않는다 — 차례의 가짓수가 묶음 수의 계승이다. 그래서 **찾는다**: 두 묶음을 맞바꾸고,
 * 하나를 옮기고, 꼴을 바꿔 보며 바닥의 넓이를 줄인다. 어떤 차례를 골라도 배치는 성립하고, 고른 차례는 넓이만 바꾼다.
 * `how` 는 그것을 확인하는 실험용이다 — 찾지 않고 처음 차례 그대로(`given`) 또는 아무렇게나 섞은 차례로(`random`) 세운다.
 */
export type Seating = 'search' | 'given' | 'random';
export function arrange(work: Work, net: Netlist, seed: number, slim: number, how: Seating = 'search'): Arrangement {
  const cache = new Map<string, Block[]>();
  const opts = net.parts.map((p) => {
    const k = `${p.task}:${p.load.toFixed(6)}:${p.more}`;
    if (!cache.has(k)) cache.set(k, optionsOf(work, p));
    return cache.get(k)!;
  });
  const N = net.parts.length, M = net.nets.length;
  // 꼴마다 · 쪽마다 줄이 닿는 높이의 처음과 끝
  type Hit = { net: number; lo: number; hi: number };
  const hits: Hit[][][] = opts.map((l, i) => l.flatMap((b) => {
    const at = (flip: boolean): Hit[] => {
      const m = new Map<number, Hit>();
      for (const p of b.pins) if (p.link === null) {
        const n = net.parts[i].nets.get(p.good)!, y = flip ? b.h - 1 - p.y : p.y, o = m.get(n);
        if (!o) m.set(n, { net: n, lo: y, hi: y }); else { o.lo = Math.min(o.lo, y); o.hi = Math.max(o.hi, y); }
      }
      return [...m.values()];
    };
    return [at(true), at(false)];
  }));
  /** 줄마다 통로에서 몇 갈래로 나란히 가나 — 섞인 줄은 갈라지면 물건마다 하나다 */
  const wide = net.nets.map((n) => n.mix?.length ?? 1);
  const isIn = new Uint8Array(M), isOut = new Uint8Array(M);
  for (const n of net.nets) { if (n.from.includes('edge')) isIn[n.id] = 1; if (n.to.includes('edge')) isOut[n.id] = 1; }

  const r = dice(seed), pick = (n: number) => Math.floor(r() * n);
  const shape = opts.map((l) => {
    // 넓이가 가장 작은 꼴에서 시작한다
    let b = 0;
    l.forEach((o, i) => { if (outer(o) * o.h < outer(l[b]) * l[b].h) b = i; });
    return b;
  });
  const side: number[][] = [[], []];
  const total = shape.reduce((a, s, i) => a + opts[i][s].h, 0);
  let acc = 0;
  // 받는 쪽이 앞 번호다 — 번호가 큰(재료에 가까운) 것부터 위에 놓는다
  for (let i = N - 1; i >= 0; i--) { side[acc * 2 < total ? 0 : 1].push(i); acc += opts[i][shape[i]].h; }

  if (how === 'random') {
    const all = [...side[0], ...side[1]];
    for (let i = all.length - 1; i > 0; i--) { const j = pick(i + 1), v = all[i]; all[i] = all[j]; all[j] = v; }
    side[0] = []; side[1] = []; acc = 0;
    for (const i of all) { side[acc * 2 < total ? 0 : 1].push(i); acc += opts[i][shape[i]].h; }
  }

  const lo = new Float64Array(M), hi = new Float64Array(M), up = new Int32Array(4096), down = new Int32Array(4096);
  const measure = (): { cost: number; crowd: number; h: number; wl: number; wr: number } => {
    lo.fill(1e9); hi.fill(-1e9);
    const h = [0, 0], w = [0, 0];
    for (const s of [0, 1]) for (const i of side[s]) {
      const b = opts[i][shape[i]], o = outer(b);
      if (o > w[s]) w[s] = o;
      for (const t of hits[i][shape[i] * 2 + s]) {
        const a = h[s] + t.lo, z = h[s] + t.hi;
        if (a < lo[t.net]) lo[t.net] = a;
        if (z > hi[t.net]) hi[t.net] = z;
      }
      h[s] += b.h;
    }
    const H = Math.max(h[0], h[1]);
    let spanSum = 0;
    const top = Math.min(4095, H + 3);
    up.fill(0, 0, top + 1); down.fill(0, 0, top + 1);
    for (let n = 0; n < M; n++) {
      if (isIn[n]) lo[n] = -1;
      if (isOut[n]) hi[n] = H + 1;
      spanSum += hi[n] - lo[n];
      up[Math.max(0, Math.min(top, lo[n] + 1))] += wide[n]; down[Math.max(0, Math.min(top, hi[n] + 1))] += wide[n];
    }
    let crowd = 0;
    for (let y = 0, c = 0; y <= top; y++) { c += up[y]; if (c > crowd) crowd = c; c -= down[y]; }
    const W = w[0] + w[1] + channelFor(crowd), HH = H + 6;
    const ratio = W / HH, want = slim;
    const skew = Math.max(1, ratio / want, want / ratio);
    return { cost: W * HH * (0.75 + 0.25 * skew) + spanSum * 0.6, crowd, h: H, wl: w[0], wr: w[1] };
  };

  let now = measure(), best = now, keep = { shape: [...shape], side: side.map((l) => [...l]) };
  const steps = how !== 'search' ? 0 : N < 2 ? 40 : Math.min(24000, 2500 + 700 * N);
  let T = now.cost * 0.05;
  const cool = Math.pow(0.004, 1 / steps);
  for (let k = 0; k < steps; k++, T *= cool) {
    const m = r(), old = m < 0.25 ? null : side.map((l) => [...l]);
    let undo: () => void;
    if (m < 0.25) {
      const i = pick(N), was = shape[i];
      if (opts[i].length < 2) continue;
      shape[i] = (was + 1 + pick(opts[i].length - 1)) % opts[i].length;
      undo = () => { shape[i] = was; };
    } else {
      undo = () => { side[0] = old![0]; side[1] = old![1]; };
      const s = side[0].length && (!side[1].length || r() < side[0].length / N) ? 0 : 1, a = pick(side[s].length);
      if (m < 0.65) {
        const [i] = side[s].splice(a, 1), t = pick(2);
        side[t].splice(pick(side[t].length + 1), 0, i);
      } else {
        const t = side[0].length && (!side[1].length || r() < side[0].length / N) ? 0 : 1, b = pick(side[t].length);
        const v = side[s][a]; side[s][a] = side[t][b]; side[t][b] = v;
      }
    }
    const next = measure();
    if (next.cost <= now.cost || r() < Math.exp((now.cost - next.cost) / T)) {
      now = next;
      if (now.cost < best.cost - 1e-9) { best = now; keep = { shape: [...shape], side: side.map((l) => [...l]) }; }
    } else undo();
  }

  const seat = (s: 0 | 1): Seat[] => {
    let y = 0;
    return keep.side[s].map((i) => {
      const b = opts[i][keep.shape[i]], o: Seat = { part: net.parts[i], block: s ? b : spin(b), side: s, x: 0, y };
      y += b.h;
      return o;
    });
  };
  return { left: seat(0), right: seat(1), wl: best.wl, wr: best.wr, h: best.h, crowd: best.crowd, cost: best.cost };
}
