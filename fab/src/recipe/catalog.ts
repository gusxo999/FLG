import vanilla from './vanilla.json';
import { BELTS, INSERTERS, MACHINES, PIPES, POLES, RAW } from './entities';

export type Side = 'n' | 'e' | 's' | 'w';

export interface Good {
  name: string;
  kind: 'item' | 'fluid';
  ko: string;
  color: string;
  group: string;
  order: string;
  /** 연료로 태우면 나오는 열(J) */
  fuel?: number;
}
/** 나올 때마다 양이 다른 산출 — `chance` 의 확률로 `lo` 에서 `hi` 개까지 */
export interface Draw { chance: number; lo: number; hi: number }
export interface Stuff { name: string; /** 한 번에 드나드는 양 — 들쭉날쭉한 산출이면 그 평균 */ amount: number; /** 유체 상자 번호(역할마다 1부터) */ box?: number; draw?: Draw }
export interface Recipe { name: string; ko: string; category: string; time: number; in: Stuff[]; out: Stuff[] }
export interface Port { role: 'in' | 'out'; side: Side; /** 그 면의 가운데에서 몇 칸(북 · 남은 오른쪽, 동 · 서는 아래쪽이 +) */ x: number; /** 같은 상자의 다른 구멍 — 잇지 않고 비워 둔다 */ spare?: boolean }
/** 어느 땅에 놓을 수 있나 — 우주 정거장에 못 놓는 것(land)과 거기에만 놓는 것(space). 적혀 있지 않으면 어디나 놓는다 */
export type Place = 'land' | 'space';
export interface Machine {
  name: string; ko: string; w: number; h: number; speed: number; categories: string[]; place?: Place;
  ports: Port[]; electric: boolean; /** 레시피를 고르지 않는다 — 들어온 재료가 정한다 */ auto?: boolean; /** 연료를 태우는 기계가 쓰는 힘(W) */ burn?: number;
  /** 고체 재료를 몇 가지까지 받나 */ most?: number;
}
export interface Belt { name: string; ko: string; /** 칸/틱 */ speed: number; underground: string; /** 입구에서 출구까지 가장 먼 거리 */ reach: number; splitter: string; color: string; place?: Place }
export interface Inserter { name: string; ko: string; reach: 1 | 2; /** 바퀴/틱 */ rotation: number; stack: number; bulk: boolean; color: string }
export interface Pole { name: string; ko: string; supply: number; wire: number }
export interface Pipe { name: string; ko: string; underground: string; /** 입구에서 출구까지 가장 먼 거리 */ reach: number; place?: Place }

export interface Catalog {
  goods: Map<string, Good>;
  recipes: Map<string, Recipe>;
  /** 아이템 → 그것을 만드는 레시피(앞이 기본) */
  makers: Map<string, Recipe[]>;
  machines: Machine[];
  belts: Belt[];
  inserters: Inserter[];
  poles: Pole[];
  /** 앞이 기본 */
  pipes: Pipe[];
  /** 캐거나 긷는 것 — 레시피가 있어도 만들지 않는다 */
  raw: Set<string>;
}

/** 벨트 한 줄이 1초에 나르는 양 — 두 레인 × 칸마다 4개 × 60틱 */
export const beltRate = (b: Belt): number => b.speed * 480;

/** 한 번 오가는 틱 — 반 바퀴를 정수 틱으로 내린다(기존 저장소에서 게임으로 잰 식: 70 · 50 · 24 · 24 틱) */
export const swingTicks = (i: Inserter): number => 2 * Math.max(1, Math.floor(0.5 / i.rotation + 1e-6));

/** 인서터 하나가 1초에 옮기는 양 */
export const armRate = (i: Inserter, stack: number): number => (stack * 60) / swingTicks(i);

const UNBUILDABLE = new Set(['rocket-building', 'parameters']);

export function index(goods: Good[], recipes: Recipe[], rest: Omit<Catalog, 'goods' | 'recipes' | 'makers'>): Catalog {
  const makers = new Map<string, Recipe[]>();
  for (const r of recipes) for (const p of r.out) {
    const l = makers.get(p.name) ?? [];
    l.push(r);
    makers.set(p.name, l);
  }
  // 이름이 같은 레시피 → 산출이 하나인 것 → 산출의 양이 많은 것
  for (const [item, l] of makers) l.sort((a, b) => Number(b.name === item) - Number(a.name === item) || a.out.length - b.out.length);
  // 도구의 이름은 같은 이름의 아이템에서 — 목록과 도구가 다른 이름으로 불리지 않게
  const ko = new Map(goods.map((g) => [g.name, g.ko])), named = <T extends { name: string; ko: string }>(l: T[]): T[] => l.map((x) => ({ ...x, ko: ko.get(x.name) ?? x.ko }));
  return {
    goods: new Map(goods.map((g) => [g.name, g])), recipes: new Map(recipes.map((r) => [r.name, r])), makers,
    machines: named(rest.machines), belts: named(rest.belts), inserters: named(rest.inserters), poles: named(rest.poles), pipes: named(rest.pipes), raw: rest.raw,
  };
}

interface RawGood { kind: string; ko: string; color?: string; group?: string; order?: string; fuel?: number }
interface RawRecipe { category: string; time: number; ko?: string; in: Stuff[]; out: (Stuff & { probability?: number })[] }

let cached: Catalog | null = null;

/** 앱에 들어 있는 바닐라 데이터 */
export function vanillaCatalog(): Catalog {
  if (cached) return cached;
  const raw = vanilla as unknown as { goods: Record<string, RawGood>; groups: Record<string, { order: string }>; recipes: Record<string, RawRecipe> };
  const goods: Good[] = Object.entries(raw.goods).map(([name, g]) => ({
    name, kind: g.kind as Good['kind'], ko: g.ko, color: g.color ?? '#8a8f98', group: g.group ?? '',
    order: `${raw.groups[g.group ?? '']?.order ?? 'z'}|${g.order ?? name}`, ...(g.fuel ? { fuel: g.fuel } : {}),
  }));
  const ko = new Map(goods.map((g) => [g.name, g.ko]));
  const recipes: Recipe[] = Object.entries(raw.recipes).filter(([, r]) => !UNBUILDABLE.has(r.category)).map(([name, r]) => ({
    name, ko: r.ko ?? ko.get(r.out[0].name) ?? name, category: r.category, time: r.time, in: r.in,
    out: r.out.map(({ probability, ...p }) => ({ ...p, amount: p.amount * (probability ?? 1), ...((probability ?? 1) < 1 ? { draw: { chance: probability!, lo: p.amount, hi: p.amount } } : {}) })),
  }));
  cached = index(goods, recipes, { machines: MACHINES, belts: BELTS, inserters: INSERTERS, poles: POLES, pipes: PIPES, raw: new Set(RAW) });
  return cached;
}

export const good = (c: Catalog, name: string): Good =>
  c.goods.get(name) ?? { name, kind: 'item', ko: name, color: '#8a8f98', group: '', order: name };
export const isFluid = (c: Catalog, name: string): boolean => c.goods.get(name)?.kind === 'fluid';
export const fits = (x: { place?: Place }, place?: Place): boolean => !x.place || !place || x.place === place;
/** 그 레시피를 만들 수 있는 기계 — 느린 것부터. `place` 를 주면 그 땅에 놓을 수 있는 것만 */
export const machinesFor = (c: Catalog, r: Recipe, place?: Place): Machine[] => {
  const fin = r.in.filter((x) => isFluid(c, x.name)).length, fout = r.out.filter((x) => isFluid(c, x.name)).length;
  return c.machines.filter((m) => m.categories.includes(r.category) && fits(m, place) && r.in.length - fin <= (m.most ?? Infinity)
    && m.ports.filter((p) => p.role === 'in' && !p.spare).length >= fin && m.ports.filter((p) => p.role === 'out' && !p.spare).length >= fout);
};
/** 그 레시피를 놓을 땅 — 땅에 놓을 수 있으면 땅이다 */
export const placeOf = (c: Catalog, r: Recipe): Place => (machinesFor(c, r, 'land').length ? 'land' : 'space');
