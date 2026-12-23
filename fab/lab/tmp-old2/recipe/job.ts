import type { Arm, Luck } from '../check/sim';
import type { Port as Hole, Task, Work } from '../layout/work';
import type { Names } from '../out/blueprint';
import { armRate, beltRate, fits, isFluid, machinesFor, placeOf, swingTicks, type Belt, type Catalog, type Inserter, type Machine, type Pipe, type Place, type Pole, type Recipe, type Side, type Stuff } from './catalog';

/**
 * 레시피에서 일감으로 — **레시피를 아는 마지막 자리다.** 여기서 나간 것(`work`)에는 번호와 수만 있다.
 * 이름은 `names` 에 따로 남겨 두었다가, 배치가 끝난 뒤 블루프린트와 화면에서만 다시 붙인다.
 */
export interface Settings {
  /** 만들 것과 1초에 몇 개 */
  target: { name: string; rate: number }[];
  /** 물건 → 만드는 레시피. 없으면 밖에서 들여온다 */
  make: Map<string, string>;
  /** 레시피 → 기계 */
  machine: Map<string, string>;
  belt: Belt;
  near: Inserter;
  far: Inserter | null;
  /** 인서터가 한 번에 드는 수 — 연구로 늘어난다. 없으면 기본 */
  stack: { normal: number; bulk: number };
  pole: Pole | null;
  pipe: Pipe;
  /** 어느 땅에 짓나 — 기계와 벨트를 그 땅에 놓을 수 있는 것으로 고른다 */
  place: Place;
  /** 연료를 태우는 기계에 넣을 것 */
  fuel: string;
}
export interface Job {
  work: Work;
  /** 일마다 한 번 만드는 데 걸리는 틱 — 판정에만 쓴다 */
  cycle: number[];
  /** 일마다 나올 때마다 양이 다른 고체 산출 — 판정이 하나씩 뽑아 볼 때만 쓴다. 배치는 평균만 안다 */
  luck: Luck[][];
  arms: [Arm, Arm];
  names: Names;
  /** 화면이 쓰는 것 — 일마다 레시피와 기계, 물건마다 이름 */
  tasks: { recipe: Recipe; machine: Machine }[];
  goods: string[];
}

/** 팔이 믿을 수 있는 몫 — 같은 기계의 팔들이 차례를 기다리고 벨트가 고르지 않은 만큼을 뺀다 */
const TRUST = 0.9;

const SIDE = { n: 0, e: 1, s: 2, w: 3 } as const;
const stackOf = (i: Inserter, s: Settings) => Math.max(i.stack, i.bulk ? s.stack.bulk : s.stack.normal);

/** 레시피의 유체가 기계의 어느 자리로 드나드나 — 번호를 정해 둔 것부터, 나머지는 빈자리에 차례로 */
export function holes(c: Catalog, r: Recipe, m: Machine): { name: string | null; role: 'in' | 'out'; side: Side; x: number }[] {
  const wet = (l: Stuff[]) => l.filter((x) => isFluid(c, x.name));
  if (!wet(r.in).length && !wet(r.out).length) return []; // 유체를 안 쓰는 레시피면 자리도 닫힌다
  const out: ReturnType<typeof holes> = m.ports.filter((p) => p.spare).map((p) => ({ name: null, role: p.role, side: p.side, x: p.x }));
  for (const role of ['in', 'out'] as const) {
    const ports = m.ports.filter((p) => p.role === role && !p.spare), got: (string | null)[] = ports.map(() => null), list = wet(role === 'in' ? r.in : r.out);
    for (const f of list) if (f.box) got[f.box - 1] = f.name;
    for (const f of list) if (!f.box) got[got.indexOf(null)] = f.name;
    ports.forEach((p, i) => out.push({ name: got[i], role, side: p.side, x: p.x }));
  }
  return out;
}

export const machineOf = (c: Catalog, r: Recipe, s: Pick<Settings, 'machine' | 'place'>): Machine => {
  const l = machinesFor(c, r, s.place);
  return l.find((m) => m.name === s.machine.get(r.name)) ?? l[0];
};

export function toJob(c: Catalog, s: Settings): Job {
  const goods: string[] = [], id = new Map<string, number>(), fluid: boolean[] = [], maker: number[] = [];
  const no = (name: string): number => {
    let i = id.get(name);
    if (i === undefined) { i = goods.length; id.set(name, i); goods.push(name); fluid.push(isFluid(c, name)); maker.push(-1); }
    return i;
  };
  const tasks: Task[] = [], cycle: number[] = [], luck: Luck[][] = [], made: Job['tasks'] = [], byRecipe = new Map<string, number>();
  const visit = (name: string): number => {
    const g = no(name), rn = s.make.get(name), r = rn ? c.recipes.get(rn) : undefined;
    if (!r || maker[g] >= 0) return g;
    const had = byRecipe.get(r.name);
    if (had !== undefined) { maker[g] = had; return g; }
    const m = machineOf(c, r, s), t = tasks.length, per = m.speed / r.time;
    const task: Task = { w: m.w, h: m.h, takes: [], gives: [], ports: [], powered: m.electric };
    byRecipe.set(r.name, t); tasks.push(task); cycle.push((60 * r.time) / m.speed); made.push({ recipe: r, machine: m });
    maker[g] = t;
    const add = (l: Task['takes'], good: number, rate: number, lot?: number) => { const f = l.find((x) => x.good === good); if (f) f.rate += rate; else l.push({ good, rate, ...(lot ? { lot } : {}) }); };
    // 받는 것과 내는 것이 같은데 이 일이 그것을 대지 않으면, 나오는 쪽은 다른 물건으로 센다 — 두 줄이 섞이지 않게
    const back = (name: string) => r.in.some((x) => x.name === name) && s.make.get(name) !== r.name;
    const extra = (name: string) => { goods.push(name); fluid.push(isFluid(c, name)); maker.push(-1); return goods.length - 1; };
    const given = new Map<string, number>();
    for (const x of r.out) { if (!given.has(x.name)) given.set(x.name, back(x.name) ? extra(x.name) : no(x.name)); add(task.gives, given.get(x.name)!, x.amount * per, Math.max(1, x.amount)); }
    // 같은 물건이 두 번 적혀 있고 하나만 들쭉날쭉하면, 늘 나오는 것도 함께 적는다
    luck[t] = r.out.filter((x) => !isFluid(c, x.name) && r.out.some((y) => y.name === x.name && y.draw)).map((x) => ({ good: given.get(x.name)!, chance: x.draw?.chance ?? 1, lo: x.draw?.lo ?? x.amount, hi: x.draw?.hi ?? x.amount }));
    for (const x of r.in) add(task.takes, visit(x.name), x.amount * per);
    const heat = c.goods.get(s.fuel)?.fuel;
    if (m.burn && heat) add(task.takes, visit(s.fuel), m.burn / heat);
    task.ports = holes(c, r, m).map((h): Hole => ({ good: h.name === null ? -1 : h.role === 'out' ? given.get(h.name)! : no(h.name), side: SIDE[h.side], at: ((h.side === 'n' || h.side === 's' ? m.w : m.h) - 1) / 2 + h.x }));
    return g;
  };
  const want = s.target.map((t) => ({ good: visit(t.name), rate: t.rate }));
  const arm = (i: Inserter | null): Arm => (i ? { ticks: swingTicks(i), stack: stackOf(i, s) } : { ticks: 60, stack: 1 });
  const rate = (i: Inserter | null) => (i ? armRate(i, stackOf(i, s)) * TRUST : 0);
  return {
    work: {
      fluid, tasks, maker, want,
      tools: { belt: beltRate(s.belt), beltHop: s.belt.reach, pipeHop: s.pipe.reach, arm: [rate(s.near), rate(s.far)], hand: [stackOf(s.near, s), s.far ? stackOf(s.far, s) : 1], pole: s.pole ? { cover: Math.floor(s.pole.supply - 0.5 + 1e-6), wire: s.pole.wire } : null },
    },
    cycle, luck, arms: [arm(s.near), arm(s.far)], tasks: made, goods,
    names: {
      belt: s.belt.name, underground: s.belt.underground, splitter: s.belt.splitter, near: s.near.name, far: s.far?.name ?? '', pipe: s.pipe.name, ptg: s.pipe.underground, pole: s.pole?.name ?? '',
      tasks: made.map(({ recipe, machine }) => ({ machine: machine.name, recipe: machine.auto ? null : recipe.name })),
      goods, sorted: tasks.map((t) => t.gives.filter((f) => !fluid[f.good]).length > 1),
    },
  };
}

// ── 처음 값 ───────────────────────────────────────────────────────────────

/** 흔히 따로 만들어 들여오는 것 */
const BASIC = ['iron-plate', 'copper-plate', 'steel-plate', 'stone-brick', 'petroleum-gas', 'heavy-oil', 'light-oil', 'sulfuric-acid', 'lubricant', 'sulfur', 'plastic-bar', 'solid-fuel'];
export type Depth = 'one' | 'basic' | 'raw';

/**
 * 어디까지 안에서 만드나 — 그것 하나만 · 기초 재료부터 · 원석부터.
 * `flips` 는 사람이 바꾼 것이다: 물건 → 그것을 만들 레시피, 또는 null(밖에서 들여온다).
 */
export function defaultMake(c: Catalog, items: string[], depth: Depth, flips: Record<string, string | null> = {}): Map<string, string> {
  const stop = new Set(depth === 'raw' ? c.raw : [...c.raw, ...BASIC]), make = new Map<string, string>(), path = new Set<string>();
  // 땅에만 놓는 기계와 우주에만 놓는 기계는 한 배치에 함께 있을 수 없다 — 처음 것이 놓이는 땅에서 만들 수 있는 것만 안에서 만든다
  const able = (r: Recipe) => machinesFor(c, r, place).length > 0;
  let place: Place | undefined;
  const go = (name: string, top: boolean) => {
    const flip = flips[name];
    if (make.has(name) || path.has(name) || (!top && (flip === null || (flip === undefined && (depth === 'one' || stop.has(name)))))) return;
    const chosen = flip ? c.recipes.get(flip) : undefined;
    const r = chosen && able(chosen) ? chosen : c.makers.get(name)?.find((x) => able(x) && !x.in.some((i) => path.has(i.name) || i.name === name));
    if (!r) return;
    place ??= placeOf(c, r);
    make.set(name, r.name);
    path.add(name);
    for (const x of r.in) go(x.name, false);
    path.delete(name);
  };
  for (const i of items) go(i, true);
  return make;
}

export type Tier = 'low' | 'mid' | 'high';
export const TIERS: Record<Tier, { machines: string[]; belt: string; near: string; stack: Settings['stack'] }> = {
  low: { machines: ['assembling-machine-1', 'stone-furnace'], belt: 'transport-belt', near: 'inserter', stack: { normal: 1, bulk: 2 } },
  mid: { machines: ['assembling-machine-2', 'electric-furnace'], belt: 'fast-transport-belt', near: 'fast-inserter', stack: { normal: 1, bulk: 2 } },
  high: { machines: ['assembling-machine-3', 'electric-furnace'], belt: 'express-transport-belt', near: 'bulk-inserter', stack: { normal: 3, bulk: 12 } },
};

/** 단계 하나를 고르면 나머지가 정해진다 */
export function tierSettings(c: Catalog, tier: Tier, make: Map<string, string>): Omit<Settings, 'target' | 'make'> {
  const t = TIERS[tier], pick = <X extends { name: string }>(l: X[], name: string): X => l.find((x) => x.name === name) ?? l[0];
  const machine = new Map<string, string>(), first = [...make.values()][0], place = first ? placeOf(c, c.recipes.get(first)!) : 'land';
  const here = <X extends { place?: Place }>(l: X[]): X[] => { const k = l.filter((x) => fits(x, place)); return k.length ? k : l; };
  for (const rn of make.values()) {
    const l = machinesFor(c, c.recipes.get(rn)!, place), m = l.find((x) => t.machines.includes(x.name)) ?? l[0];
    if (m) machine.set(rn, m.name);
  }
  return { machine, place, pipe: here(c.pipes)[0], belt: pick(here(c.belts), t.belt), near: pick(c.inserters, t.near), far: c.inserters.find((i) => i.reach === 2) ?? null, stack: t.stack, pole: c.poles[0] ?? null, fuel: 'coal' };
}
