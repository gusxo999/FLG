import { index, type Belt, type Catalog, type Good, type Inserter, type Machine, type Pipe, type Place, type Pole, type Port, type Recipe, type Side } from './catalog';

/**
 * 게임에서 뽑은 데이터(`scripts/export-gamedata.lua` 가 내는 `factorio-data.json`)를 읽는다. 모드를 켠 게임도 같은 길이다.
 *
 * 이름과 색은 파일에 없으므로 바닐라에 있는 것은 거기서 빌리고, 없는 것은 게임의 이름을 그대로 쓴다. `data/mods/to-export.mjs` 가 낸 파일이면
 * 게임의 이름 · 묶음 · 놓을 수 있는 땅 · 캐거나 긷는 것까지 들어 있으므로 그것을 쓴다.
 */
interface RawBox { production_type?: string; connections?: unknown }
interface RawConnection { positions?: { x: number; y: number }[]; direction?: number; connection_type?: string; max_underground_distance?: number }
interface RawEntity {
  place?: Place; ingredient_count?: number; underground?: string; bulk?: boolean;
  name: string; type: string; tile_width: number; tile_height: number; energy_drain?: number; energy_usage?: number;
  crafting_categories?: unknown; crafting_speed?: number; fluid_boxes?: unknown; belt_speed?: number; max_underground_distance?: number;
  inserter_pickup_position?: { x: number; y: number }; inserter_drop_position?: { x: number; y: number }; inserter_rotation_speed?: number;
  supply_area_distance?: number; max_wire_distance?: number;
}
interface RawStuff { type: string; name: string; amount?: number; amount_min?: number; amount_max?: number; probability?: number; fluidbox_index?: number }
interface RawRecipe { name: string; category: string; energy: number; hidden?: boolean; ingredients: unknown; products: unknown }
interface RawMore { names?: { good?: Record<string, string>; recipe?: Record<string, string>; entity?: Record<string, string> }; fuels?: Record<string, number>; groups?: Record<string, { group?: string; order?: string }>; raw?: unknown }

/** 루아의 빈 표는 `{}` 로 나온다 */
const list = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const SIDES: Side[] = ['n', 'e', 's', 'w'];

function portsOf(e: RawEntity): Port[] {
  const out: Port[] = [];
  for (const b of list<RawBox>(e.fluid_boxes)) {
    const role = b.production_type === 'output' ? 'out' : b.production_type === 'input' || b.production_type === 'input-output' ? 'in' : null;
    if (!role) continue;
    list<RawConnection>(b.connections).filter((c) => (c.connection_type ?? 'normal') === 'normal' && c.positions?.length).forEach((c, i) => {
      const p = c.positions![0], side = SIDES[((c.direction ?? 0) / 4) & 3];
      out.push({ role, side, x: side === 'n' || side === 's' ? p.x : p.y, ...(i ? { spare: true } : {}) });
    });
  }
  return out;
}
/** 모르는 이름의 색 — 이름마다 늘 같다 */
function tint(name: string): string {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const hue = h % 360, f = (n: number) => { const k = (n + hue / 30) % 12; return Math.round(255 * (0.58 - 0.22 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return `#${f(0)}${f(8)}${f(4)}`;
}

export function fromExport(raw: unknown, base: Catalog): Catalog {
  const { entities, recipes, ...more } = raw as { entities?: unknown; recipes?: unknown } & RawMore, es = list<RawEntity>(entities), rs = list<RawRecipe>(recipes).filter((r) => !r.hidden);
  const { good: goodName = {}, recipe: recipeName = {}, entity: entityName = {} } = more.names ?? {}, { fuels = {}, groups = {} } = more, dug = list<string>(more.raw);
  if (!es.length || !rs.length) throw new Error('entities · recipes');
  const goods = new Map<string, Good>();
  const good = (s: RawStuff) => {
    if (goods.has(s.name)) return;
    const old = base.goods.get(s.name), g = groups[s.name], fuel = fuels[s.name] ?? old?.fuel;
    goods.set(s.name, { name: s.name, kind: s.type === 'fluid' ? 'fluid' : 'item', ko: goodName[s.name] ?? old?.ko ?? s.name.replace(/-/g, ' '), color: old?.color ?? tint(s.name), group: g?.group ?? old?.group ?? 'mod', order: g?.order ?? old?.order ?? `y|${s.name}`, ...(fuel ? { fuel } : {}) });
  };
  const known = <T extends { name: string; ko: string; color?: string }>(l: T[], name: string) => l.find((x) => x.name === name);
  const label = (name: string) => entityName[name] ?? goodName[name] ?? base.goods.get(name)?.ko ?? name.replace(/-/g, ' ');

  const stuff = (s: RawStuff) => {
    good(s);
    const lo = s.amount ?? s.amount_min ?? 0, hi = s.amount ?? s.amount_max ?? 0, chance = s.probability ?? 1;
    return { name: s.name, amount: ((lo + hi) / 2) * chance, ...(s.fluidbox_index ? { box: s.fluidbox_index } : {}), ...(chance < 1 || lo !== hi ? { draw: { chance, lo, hi } } : {}) };
  };
  const made: Recipe[] = rs.filter((r) => r.category !== 'parameters' && list(r.products).length).map((r) => {
    const out = list<RawStuff>(r.products).map(stuff).filter((x) => x.amount > 0);
    return { name: r.name, ko: recipeName[r.name] ?? base.recipes.get(r.name)?.ko ?? label(out.length === 1 ? out[0].name : r.name), category: r.category, time: r.energy, in: list<RawStuff>(r.ingredients).map(stuff), out };
  }).filter((r) => r.out.length);

  const machines: Machine[] = es.filter((e) => (e.type === 'assembling-machine' || e.type === 'furnace') && (e.crafting_speed ?? 0) > 0).map((e) => {
    const electric = typeof e.energy_drain === 'number';
    return { name: e.name, ko: known(base.machines, e.name)?.ko ?? label(e.name), w: e.tile_width, h: e.tile_height, speed: e.crafting_speed!, categories: list<string>(e.crafting_categories), ports: portsOf(e), electric, ...(e.place ? { place: e.place } : {}), ...(e.ingredient_count ? { most: e.ingredient_count } : {}), ...(e.type === 'furnace' ? { auto: true } : {}), ...(!electric && e.energy_usage ? { burn: e.energy_usage * 60 } : {}) };
  }).sort((a, b) => a.speed - b.speed);
  // 벨트와 지하 벨트 · 분배기는 빠르기가 같은 것끼리 짝이다. 빠르기가 같은 것이 여럿이면(모드의 땅 벨트와 우주 벨트 · 색만 다른 벨트) 벨트에 적힌 짝을 쓰고,
  // 적혀 있지 않으면 종류를 뺀 이름이 같은 것을 고른다
  const stem = (name: string) => name.replace(/transport-belt|underground-belt|splitter/, '').replace(/-+/g, '-');
  const same = (type: string, e: RawEntity) => { const l = es.filter((o) => o.type === type && Math.abs((o.belt_speed ?? 0) - e.belt_speed!) < 1e-6).sort((a, b) => a.name.length - b.name.length); return l.find((o) => o.name === e.underground) ?? l.find((o) => stem(o.name) === stem(e.name)) ?? l[0]; };
  const belts: Belt[] = es.filter((e) => e.type === 'transport-belt' && e.belt_speed).flatMap((e) => {
    const u = same('underground-belt', e), s = same('splitter', e);
    return u && s ? [{ name: e.name, ko: known(base.belts, e.name)?.ko ?? label(e.name), speed: e.belt_speed!, underground: u.name, reach: u.max_underground_distance ?? 5, splitter: s.name, color: known(base.belts, e.name)?.color ?? tint(e.name), ...(e.place ? { place: e.place } : {}) }] : [];
  }).sort((a, b) => a.speed - b.speed);
  const inserters: Inserter[] = es.filter((e) => e.type === 'inserter' && e.inserter_pickup_position && e.inserter_drop_position && e.inserter_rotation_speed).flatMap((e) => {
    const p = e.inserter_pickup_position!, d = e.inserter_drop_position!, far = (v: { x: number; y: number }) => Math.round(Math.max(Math.abs(v.x), Math.abs(v.y))), reach = far(p), old = known(base.inserters, e.name);
    // 마주 보는 두 칸 사이를 옮기는 것만 쓴다
    if (reach !== far(d) || reach < 1 || reach > 2 || Math.sign(Math.round(p.y)) === Math.sign(Math.round(d.y)) && Math.round(p.y) !== 0) return [];
    const bulk = e.bulk ?? old?.bulk ?? /bulk|stack/.test(e.name);
    return [{ name: e.name, ko: old?.ko ?? label(e.name), reach: reach as 1 | 2, rotation: e.inserter_rotation_speed!, stack: old?.stack ?? (bulk ? 2 : 1), bulk, color: old?.color ?? tint(e.name) }];
  });
  const poles: Pole[] = es.filter((e) => e.type === 'electric-pole' && e.tile_width === 1 && e.tile_height === 1 && e.supply_area_distance && e.max_wire_distance)
    .map((e) => ({ name: e.name, ko: label(e.name), supply: e.supply_area_distance!, wire: e.max_wire_distance! })).sort((a, b) => Math.abs(a.supply - 3.5) - Math.abs(b.supply - 3.5));
  // 파이프의 짝은 이름으로 — `X-pipe` 와 `X-pipe-to-ground`. 멀리 가는 거리는 땅속으로 이어지는 연결에 적혀 있다
  const hop = (e: RawEntity) => Math.max(0, ...list<RawBox>(e.fluid_boxes).flatMap((b) => list<RawConnection>(b.connections)).map((c) => c.max_underground_distance ?? 0));
  const pipes: Pipe[] = es.filter((e) => e.type === 'pipe').flatMap((e) => { const u = es.find((o) => o.type === 'pipe-to-ground' && o.name === `${e.name}-to-ground`); return u && hop(u) ? [{ name: e.name, ko: label(e.name), underground: u.name, reach: hop(u), ...(e.place ? { place: e.place } : {}) }] : []; }).sort((a, b) => Number(b.name === base.pipes[0].name) - Number(a.name === base.pipes[0].name) || a.reach - b.reach);
  if (!machines.length || !belts.length || !inserters.some((i) => i.reach === 1)) throw new Error('machines · belts · inserters');
  return index([...goods.values()], made, { machines, belts, inserters, poles, pipes: pipes.length ? pipes : base.pipes, raw: dug.length ? new Set(dug) : base.raw });
}
