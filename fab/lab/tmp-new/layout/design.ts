import type { Ent } from './block';
import { cut, type Netlist } from './cut';
import { arrange, channelFor, type Arrangement, type Seat, type Seating } from './place';
import { finish } from './power';
import { Router, type Wire } from './route';
import { layByRule } from './rule';
import { LayoutError, S, type Dir, type Work } from './work';

/** 공장이 바깥과 물건을 주고받는 칸 */
export interface Gate { good: number; fluid: boolean; out: boolean; flow: number; x: number; y: number; dir: Dir; net: number }
export interface Design {
  ents: Ent[];
  w: number;
  h: number;
  gates: Gate[];
  /** 전봇대끼리 잇는 전선 — `ents` 의 번호 */
  cables: [number, number][];
  net: Netlist;
  seats: Seat[];
  /** 통로가 놓인 열 */
  channel: { x: number; w: number };
  /** 통로 폭을 몇 번 바꿔 보았나 */
  tries: number;
  /** 통로의 한 높이에서 함께 지나가는 줄의 최대 수 */
  crowd: number;
  /** 줄 하나를 평균 몇 번 놓았나 */
  laid: number;
  /** 묶음 밖을 찾지 않고 규칙으로 지었나 */
  ruled: boolean;
  /** 걸린 시간(ms) — 나누기 · 자리 잡기 · 잇기 */
  took: { cut: number; seat: number; wire: number };
}

/** 바닥에 놓은 묶음에서 이을 줄을 모은다 */
function wiresOf(net: Netlist, seats: Seat[], gates: Gate[]): Wire[] {
  const wires: (Wire & { src?: Wire['pins'][number] })[] = net.nets.map((n) => ({ fluid: n.fluid, good: n.good, pins: [] }));
  const source = (n: number): number | undefined => wires[n].src?.y;
  const put = (w: (typeof wires)[number], p: Wire['pins'][number], src: boolean) => { if (src && !w.fluid) w.src = p; else w.pins.push(p); };
  /** 섞인 줄이면 갈래마다 받을 물건을 적는다 */
  const wants = (n: number, good: number) => (net.nets[n].mix ? { good } : {});
  for (const g of gates) put(wires[g.net], { x: g.x, y: g.y, dir: g.fluid ? ((g.dir + (g.out ? 2 : 0)) & 3) as Dir : g.dir, flat: !g.fluid, last: g.out, ...wants(g.net, g.good) }, !g.out);
  const links = new Map<string, (typeof wires)[number]>();
  const tees = new Map<string, { net: number; good: number; p: Wire['pins'][number] }[]>();
  for (const s of seats) for (const p of s.block.pins) {
    const at = { x: p.x + s.x, y: p.y + s.y, dir: p.dir, flat: p.flat };
    if (p.link !== null) {
      const k = `${s.part.id}:${p.link}`;
      let w = links.get(k);
      if (!w) { links.set(k, (w = { fluid: false, good: p.good, pins: [] })); wires.push(w); }
      put(w, at, p.role === 'source');
    } else if (p.tee) {
      const k = `${s.part.id}:${p.tee}`;
      tees.set(k, [...(tees.get(k) ?? []), { net: s.part.nets.get(p.good)!, good: p.good, p: at }]);
    } else {
      const n = s.part.nets.get(p.good)!, self = p.role === 'sink' && !p.fluid && net.nets[n].from[0] === s.part.id;
      put(wires[n], { ...at, ...(self ? { first: true } : {}), ...wants(n, p.good) }, p.role === 'source');
    }
  }
  // 두 물건이 위아래로 들어가는 자리 — 위에서 오는 것을 위에
  for (const [a, b] of tees.values()) {
    const [ya, yb] = [source(a.net) ?? 0, source(b.net) ?? 0], swap = ya > yb === a.p.y < b.p.y && ya !== yb;
    wires[a.net].pins.push({ ...(swap ? b.p : a.p), ...wants(a.net, a.good) }); wires[b.net].pins.push({ ...(swap ? a.p : b.p), ...wants(b.net, b.good) });
  }
  return wires.map((w) => ({ fluid: w.fluid, good: w.good, pins: w.src ? [w.src, ...w.pins] : w.pins }));
}

/** 드나드는 곳의 차례 — 같은 물건을 한데 모으고, 받는 쪽이 왼쪽에 많으면 왼쪽에 */
function gatesOf(work: Work, net: Netlist, a: Arrangement, W: number, top: number, bottom: number): Gate[] {
  const lean = new Map<number, { s: number; n: number }>();
  for (const s of [...a.left, ...a.right]) for (const p of s.block.pins) if (p.link === null) {
    const n = s.part.nets.get(p.good)!, o = lean.get(n) ?? { s: 0, n: 0 };
    const y = s.y + p.y, k = 1.2 - y / Math.max(1, a.h);
    o.s += (s.side ? 1 : -1) * k; o.n += 1;
    lean.set(n, o);
  }
  const out: Gate[] = [];
  for (const down of [false, true]) {
    const list = net.nets.flatMap((n) => {
      const l = lean.get(n.id), k = l ? l.s / l.n : 0;
      return (down ? n.mix ?? [n] : [n]).filter((x) => (down ? x.to : n.from).includes('edge')).map((x) => ({ n, good: x.good, flow: x.flow, k }));
    });
    const mean = new Map<number, number>();
    for (const g of new Set(list.map((x) => x.good))) { const l = list.filter((x) => x.good === g); mean.set(g, l.reduce((s, x) => s + x.k, 0) / l.length); }
    list.sort((p, q) => mean.get(p.good)! - mean.get(q.good)! || p.good - q.good || p.k - q.k);
    // 관끼리는 한 칸 띄운다
    let x = 0;
    const cols = list.map(({ n }, i) => { if (i && n.fluid && list[i - 1].n.fluid) x++; return x++; });
    const spare = Math.max(0, W - 2 - x), gap = list.length > 1 ? Math.min(1, Math.floor(spare / (list.length - 1))) : 0;
    const width = x + gap * Math.max(0, list.length - 1), x0 = Math.floor((W - width) / 2);
    list.forEach(({ n, good, flow }, i) => out.push({ good, fluid: work.fluid[good], out: down, flow, x: x0 + cols[i] + gap * i, y: down ? bottom : top, dir: S, net: n.id }));
  }
  return out;
}

export interface Options { seed?: number; /** 가로 : 세로 */ slim?: number; /** 통로를 얼마나 넓혀 보나 */ patience?: number; /** 배선에서 펼쳐 볼 칸 수의 상한 — 백만에 1초쯤 */ effort?: number; /** 통로를 처음부터 몇 칸 더 넓히나 — 실험용 */ extra?: number; /** 차례를 찾지 않고 세운다 — 실험용 */ how?: Seating; /** 배선을 찾기만 한다 · 규칙으로만 한다. 없으면 찾아 보고, 막히면 규칙으로 짓는다 */ wiring?: 'search' | 'rule' }

/** 배선이 막혔을 때의 모습 — 실험용 */
export interface Jam { W: number; tries: number; stuck: { wire: number; why: string }; wires: Wire[]; ents: Ent[]; expanded: number; /** 줄 하나를 평균 몇 번 놓았나 */ laid: number }

/** 일감 하나를 바닥에 놓는다. 산출을 섞어 싣는 꼴로 끝내 막히면, 섞지 않고 다시 나눠 짓는다 */
export function design(work: Work, options: Options = {}, trace?: (j: Jam) => void): Design {
  const t0 = performance.now(), net = cut(work);
  if (!net.nets.some((n) => n.mix)) return build(work, net, t0, options, trace);
  try { return build(work, net, t0, options, trace); } catch (e) { if (!(e instanceof LayoutError)) throw e; return build(work, cut(work, false), t0, options, trace); }
}

function build(work: Work, net: Netlist, t0: number, { seed = 1, slim = 1.3, patience = 14, effort = 24e6, extra = 0, how, wiring }: Options, trace?: (j: Jam) => void): Design {
  const t1 = performance.now(), a = arrange(work, net, seed, slim, how), t2 = performance.now();
  const seats = [...a.left, ...a.right];
  let W = Math.max(4, channelFor(a.crowd) - 2) + extra, tries = 0, spent = 0;
  const ruled = (): Design => {
    const d = layByRule(work, net, a);
    if (!d) throw new LayoutError('power');
    return { ...d, net, seats, tries, crowd: a.crowd, laid: 1, ruled: true, took: { cut: t1 - t0, seat: t2 - t1, wire: performance.now() - t2 } };
  };
  if (wiring === 'rule') return ruled();
  // 막히면 통로를 넓힌다 — 넓은 통로일수록 크게. 끝내 막히면 찾지 않고 짓는다. 넓어지지만 막히지 않는다
  for (;; W += Math.max(tries < 4 ? 1 : 2, Math.round(W * (tries < 4 ? 0.06 : 0.12)))) {
    if (++tries > patience || spent > effort) { if (wiring === 'search') throw new LayoutError('route'); return ruled(); }
    const ins = net.nets.filter((n) => n.from.includes('edge')).length, outs = net.nets.reduce((a, n) => a + (n.mix ?? [n]).filter((x) => x.to.includes('edge')).length, 0);
    const mt = 3 + Math.ceil(Math.max(0, ins - W + 2) / 2), mb = 3 + Math.ceil(Math.max(0, outs - W + 2) / 2);
    for (const s of a.left) s.x = -s.block.depth;
    for (const s of a.right) s.x = W + s.block.depth;
    const gates = gatesOf(work, net, a, W, -mt, a.h + mb - 1);
    const wires = wiresOf(net, seats, gates);
    const x0 = Math.min(-a.wl - 3, ...gates.map((g) => g.x - 2)), x1 = Math.max(W + a.wr + 3, ...gates.map((g) => g.x + 3));
    const r = new Router(x0, -mt - 1, x1 - x0, a.h + mt + mb + 2, { belt: work.tools.beltHop, pipe: work.tools.pipeHop }, wires);
    const fixed: Ent[] = [];
    for (const s of seats) {
      const { block: b } = s;
      if (!b.open) for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) r.surf[r.at((s.side ? x : -1 - x) + s.x, y + s.y)] = -2;
      const own = b.ents.map((e) => ({ ...e, x: e.x + s.x, y: e.y + s.y, part: s.part.id }));
      r.paint(own, (e) => s.part.nets.get(e.good!) ?? -3);
      for (const c of b.keep) r.noBelt[r.at(c.x + s.x, c.y + s.y)] = 1;
      for (const c of b.dry) r.noPipe[r.at(c.x + s.x, c.y + s.y)] = 1;
      fixed.push(...own);
    }
    const reach = (w: Wire) => Math.max(...w.pins.map((p) => p.y)) - Math.min(...w.pins.map((p) => p.y)) + Math.max(...w.pins.map((p) => p.x)) - Math.min(...w.pins.map((p) => p.x));
    const order = wires.map((_, i) => i).filter((i) => wires[i].pins.length > 1).sort((p, q) => reach(wires[p]) - reach(wires[q]));
    const ok = r.run(order, 16, effort - spent);
    spent += r.expanded;
    if (!ok) { trace?.({ W, tries, stuck: r.stuck!, wires, ents: [...fixed, ...r.ents()], expanded: r.expanded, laid: r.laid / order.length }); continue; }
    const ents = [...fixed, ...r.ents()];
    const done = finish(work, ents, gates, seats, W);
    if (!done) continue;
    return { ...done, net, seats, tries, crowd: a.crowd, laid: r.laid / order.length, ruled: false, took: { cut: t1 - t0, seat: t2 - t1, wire: performance.now() - t2 } };
  }
}
