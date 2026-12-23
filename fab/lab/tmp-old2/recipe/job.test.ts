import { describe, expect, it } from 'vitest';
import { judge } from '../check/judge';
import { design } from '../layout/design';
import { loadsOf, sum } from '../layout/work';
import { vanillaCatalog, type Catalog } from './catalog';
import { fromExport } from './import';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from './job';

/** 레시피 하나를 기계 `size` 대 몫으로 지어 판정한다 */
function build(c: Catalog, recipe: string, tier: Tier, depth: Depth, size: number) {
  const name = c.recipes.get(recipe)!.out[0].name, make = defaultMake(c, [name], depth); make.set(name, recipe);
  const s = { ...tierSettings(c, tier, make), make }, load = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!;
  const job = toJob(c, { ...s, target: [{ name, rate: size / sum(load) }] }), d = design(job.work);
  return { job, d, v: judge(d, job.work, { arms: job.arms, cycle: job.cycle }) };
}

describe('실제 레시피', () => {
  const c = vanillaCatalog();
  it.each([
    ['advanced-circuit', 'mid', 'basic', 20, '한 물건이 두 곳에 쓰인다'],
    ['advanced-oil-processing', 'mid', 'one', 4, '유체 다섯'],
    ['battery', 'high', 'raw', 20, '유체와 고체가 섞인다'],
    ['iron-stick', 'low', 'raw', 12, '연료를 태우는 용광로'],
    ['kovarex-enrichment-process', 'mid', 'one', 6, '제 산출을 다시 받는다'],
    ['coal-liquefaction', 'mid', 'one', 4, '제 유체를 다시 받는다'],
    ['arithmetic-combinator', 'high', 'basic', 12, '한 번에 열둘을 드는 투입기'],
  ] as [string, Tier, Depth, number, string][])('%s · %s · %s · %i대 — %5$s', (recipe, tier, depth, size) => {
    const { v } = build(c, recipe, tier, depth, size);
    expect(v.faults).toEqual([]);
    expect(v.ok).toBe(true);
  });

  it('받은 유체를 도로 내놓는데 그것을 스스로 대지 않으면, 나오는 자리는 다른 물건으로 센다', () => {
    const make = new Map([['petroleum-gas', 'coal-liquefaction']]), { work, goods } = toJob(c, { ...tierSettings(c, 'mid', make), make, target: [{ name: 'petroleum-gas', rate: 1 }] });
    const t = work.tasks[0], oil = goods.flatMap((g, i) => (g === 'heavy-oil' ? [i] : []));
    expect(oil.length).toBe(2);
    // 들어오는 자리와 나가는 자리가 서로 다른 번호를 본다
    expect(t.ports.filter((p) => p.good === t.takes.find((f) => oil.includes(f.good))!.good).length).toBe(1);
    expect(t.ports.filter((p) => p.good === t.gives.find((f) => oil.includes(f.good))!.good).length).toBeGreaterThan(0);
  });
  it('나올 때마다 양이 다른 산출은 판정에만 따로 적는다', () => {
    const make = new Map([['uranium-235', 'uranium-processing']]), job = toJob(c, { ...tierSettings(c, 'mid', make), make, target: [{ name: 'uranium-235', rate: 1 }] });
    expect(job.luck[0].map((l) => l.chance).sort()).toEqual([0.007, 0.993]);
    expect(job.luck[0].every((l) => l.lo === 1 && l.hi === 1)).toBe(true);
  });

  it('배치에 건네는 것에는 이름이 없다', () => {
    const { job } = build(c, 'electronic-circuit', 'mid', 'basic', 6);
    const words = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(words) : []);
    expect(words(job.work)).toEqual([]);
  });
});

describe('게임에서 뽑은 파일', () => {
  // `scripts/export-gamedata.lua` 가 내는 꼴 그대로 — 바닐라에 없는 기계와 레시피. 유체 자리가 동쪽 면에 있다
  const four = (x: number, y: number) => [{ x, y }, { x: -y, y: x }, { x: -x, y: -y }, { x: y, y: -x }];
  const box = (index: number, production_type: string, x: number, y: number, direction: number) => ({ index, production_type, volume: 1000, connections: [{ positions: four(x, y), direction, connection_type: 'normal' }] });
  const sample = {
    entities: [
      { name: 'zed-press', type: 'assembling-machine', tile_width: 4, tile_height: 4, crafting_speed: 1.5, crafting_categories: ['zed'], energy_drain: 10, energy_usage: 100, fluid_boxes: [box(1, 'input', 1.5, -0.5, 4), box(2, 'output', -1.5, 0.5, 12)] },
      { name: 'zed-belt', type: 'transport-belt', tile_width: 1, tile_height: 1, belt_speed: 0.125 },
      { name: 'zed-underground', type: 'underground-belt', tile_width: 1, tile_height: 1, belt_speed: 0.125, max_underground_distance: 11 },
      { name: 'zed-splitter', type: 'splitter', tile_width: 2, tile_height: 1, belt_speed: 0.125 },
      { name: 'zed-arm', type: 'inserter', tile_width: 1, tile_height: 1, inserter_pickup_position: { x: 0, y: -1 }, inserter_drop_position: { x: 0, y: 1.2 }, inserter_rotation_speed: 0.05 },
      { name: 'zed-long-arm', type: 'inserter', tile_width: 1, tile_height: 1, inserter_pickup_position: { x: 0, y: -2 }, inserter_drop_position: { x: 0, y: 2.2 }, inserter_rotation_speed: 0.03 },
      { name: 'zed-pole', type: 'electric-pole', tile_width: 1, tile_height: 1, supply_area_distance: 3.5, max_wire_distance: 9 },
    ],
    recipes: [
      { name: 'zed-core', category: 'zed', energy: 3, enabled: true, ingredients: [{ type: 'item', name: 'zed-shard', amount: 4 }, { type: 'item', name: 'zed-dust', amount: 3 }, { type: 'item', name: 'iron-plate', amount: 2 }, { type: 'fluid', name: 'zed-juice', amount: 20, fluidbox_index: 1 }], products: [{ type: 'item', name: 'zed-core', amount: 2, probability: 1 }] },
      { name: 'zed-dust', category: 'zed', energy: 1, enabled: true, ingredients: [{ type: 'item', name: 'zed-shard', amount: 1 }], products: [{ type: 'item', name: 'zed-dust', amount_min: 1, amount_max: 3, probability: 1 }] },
      { name: 'zed-nothing', category: 'zed', energy: 1, enabled: true, ingredients: {}, products: {} },
    ],
    modules: [], technologies: [],
  };
  const c = fromExport(sample, vanillaCatalog());

  it('처음 보는 기계 · 벨트 · 재료를 읽는다', () => {
    expect(c.machines.map((m) => [m.name, m.w, m.electric])).toEqual([['zed-press', 4, true]]);
    expect(c.machines[0].ports).toEqual([{ role: 'in', side: 'e', x: -0.5 }, { role: 'out', side: 'w', x: 0.5 }]);
    expect(c.belts.map((b) => [b.name, b.underground, b.reach])).toEqual([['zed-belt', 'zed-underground', 11]]);
    expect(c.inserters.map((i) => i.reach)).toEqual([1, 2]);
    expect(c.recipes.get('zed-dust')!.out[0].amount).toBe(2);
    expect(c.recipes.has('zed-nothing')).toBe(false);
    expect(c.goods.get('iron-plate')!.ko).toBe('철 판');
  });

  it('같은 길로 배치되고 제 양을 낸다', () => {
    const { v, d } = build(c, 'zed-core', 'mid', 'basic', 8);
    expect(v.faults).toEqual([]);
    expect(v.ok).toBe(true);
    expect(d.ents.filter((e) => e.kind === 'machine').every((e) => e.w === 4)).toBe(true);
  });
});
