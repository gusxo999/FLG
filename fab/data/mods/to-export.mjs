// run.py 가 낸 원형을 앱이 읽는 꼴(scripts/export-gamedata.lua 가 내는 factorio-data.json)로 바꾼다.
//   node data/mods/to-export.mjs <run.py 가 낸 파일> <낼 파일> [이름 파일(.cfg)이 든 폴더 …]
// 게임에서 뽑은 파일에는 없는 칸을 몇 개 더 적는다: 숨긴 레시피(hidden) · 놓을 수 있는 땅(place) · 재료 가짓수의 한도(ingredient_count) · 벨트의 짝(underground) · 이름(names) · 연료의 열(fuels) ·
// 캐거나 긷는 것(raw).
// 이름 폴더는 뒤에 적은 것이 앞의 것을 덮는다. 낸 파일에는 모드의 내용이 들어 있으므로 저장소에 올리지 않는다.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [from, to, ...dirs] = process.argv.slice(2), raw = JSON.parse(readFileSync(from, 'utf8'));
const arr = (v) => (Array.isArray(v) ? v : Object.values(v ?? {}));
const vec = (v) => (Array.isArray(v) ? { x: v[0], y: v[1] } : { x: v.x ?? v[1], y: v.y ?? v[2] });
const box = (b) => { const [lt, rb] = (Array.isArray(b) ? b : [b.left_top ?? b[1], b.right_bottom ?? b[2]]).map(vec); return [Math.ceil(rb.x - lt.x - 1e-6), Math.ceil(rb.y - lt.y - 1e-6)]; };
const UNIT = { J: 1, W: 1, kJ: 1e3, kW: 1e3, KJ: 1e3, KW: 1e3, MJ: 1e6, MW: 1e6, GJ: 1e9, GW: 1e9, TJ: 1e12, TW: 1e12, PJ: 1e15, PW: 1e15 };
const power = (s) => { const m = /^([\d.e+]+)\s*([a-zA-Z]+)$/.exec(s ?? ''); return m ? Number(m[1]) * (UNIT[m[2]] ?? NaN) : undefined; };

// ── 이름 ──────────────────────────────────────────────────────────────────
const words = {};
const readNames = (p) => {
  if (statSync(p).isDirectory()) { for (const f of readdirSync(p)) readNames(join(p, f)); return; }
  if (!p.endsWith('.cfg')) return;
  let part = '';
  for (const line of readFileSync(p, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const head = /^\[(.+)\]\s*$/.exec(line);
    if (head) { part = head[1]; continue; }
    const at = line.indexOf('=');
    if (at > 0 && line[0] !== ';' && line[0] !== '#') (words[part] ??= {})[line.slice(0, at)] = line.slice(at + 1);
  }
};
for (const d of dirs) readNames(d);
const look = (part, name) => words[part]?.[name];
/** 게임이 이름을 적는 꼴 — 문자열이거나 [열쇠, 채울 말 …]. 못 찾으면 null */
const say = (v) => {
  if (typeof v !== 'object' || v === null) return v === undefined ? null : String(v);
  const [key, ...more] = arr(v), fill = more.map(say);
  if (key === '') return fill.some((x) => x === null) ? null : fill.join('');
  if (key === '?') return fill.find((x) => x !== null) ?? null;
  const dot = String(key).indexOf('.'), text = look(String(key).slice(0, dot), String(key).slice(dot + 1));
  return text === undefined ? null : text.replace(/__(\d+)__/g, (_, n) => fill[n - 1] ?? '');
};
const clean = (s) => s?.replace(/\[[a-z-]+=[^\]]*\]/g, '').replace(/__(?:ITEM|ENTITY|FLUID)__(.+?)__/g, (_, n) => look('item-name', n) ?? look('entity-name', n) ?? look('fluid-name', n) ?? n).trim();
const ITEMS = ['item', 'ammo', 'capsule', 'gun', 'item-with-entity-data', 'module', 'tool', 'armor', 'repair-tool', 'rail-planner', 'selection-tool'];
const items = new Map(ITEMS.flatMap((t) => Object.entries(raw[t] ?? {})));
const entityName = (n, e) => clean((e?.localised_name && say(e.localised_name)) || look('entity-name', n));
const goodName = (n) => {
  if (raw.fluid?.[n]) return clean((raw.fluid[n].localised_name && say(raw.fluid[n].localised_name)) || look('fluid-name', n));
  const i = items.get(n), put = i?.place_result;
  return clean((i?.localised_name && say(i.localised_name)) || look('item-name', n) || (put && entityName(put)) || look('entity-name', n) || look('equipment-name', n));
};

// ── 엔티티 ────────────────────────────────────────────────────────────────
const four = ({ x, y }) => [{ x, y }, { x: -y, y: x }, { x: -x, y: -y }, { x: y, y: -x }];
const boxes = (list) => arr(list).filter((b) => b && typeof b === 'object' && (b.pipe_connections || b.volume)).map((b, i) => ({
  index: i + 1, production_type: b.production_type ?? 'none', volume: b.volume, ...(b.filter ? { filter: b.filter } : {}),
  connections: arr(b.pipe_connections).filter((c) => c.position || c.positions).map((c) => ({ positions: c.positions ? arr(c.positions).map(vec) : four(vec(c.position)), direction: c.direction ?? 0, flow_direction: c.flow_direction, connection_type: c.connection_type ?? 'normal', max_underground_distance: c.max_underground_distance })),
}));
/** 어디에 놓을 수 있나 — 우주의 바닥과 부딪치면 땅에만, 땅의 바닥과 부딪치면 우주에만 */
const place = (e) => { const l = Object.keys(e.collision_mask?.layers ?? {}); return l.includes('space_tile') ? 'land' : l.includes('ground_tile') ? 'space' : undefined; };
const entities = [];
const add = (type, more) => { for (const [name, e] of Object.entries(raw[type] ?? {})) if (!e.hidden && e.collision_box) { const [w, h] = box(e.collision_box); entities.push({ name, type, tile_width: w, tile_height: h, place: place(e), ...more(e) }); } };
for (const t of ['assembling-machine', 'furnace', 'rocket-silo']) add(t, (e) => ({
  crafting_categories: arr(e.crafting_categories), crafting_speed: e.crafting_speed, module_slots: e.module_slots ?? 0, ingredient_count: e.ingredient_count, energy_usage: power(e.energy_usage) / 60,
  // 전기를 쓰지 않는 머신에는 이 칸이 없다(게임에서 뽑은 파일과 같게)
  ...(e.energy_source?.type === 'electric' ? { energy_drain: power(e.energy_usage) / 1800 } : {}), energy_type: e.energy_source?.type, fluid_boxes: boxes(e.fluid_boxes),
}));
for (const t of ['transport-belt', 'underground-belt', 'splitter', 'loader-1x1']) add(t, (e) => ({ belt_speed: e.speed, underground: e.related_underground_belt, ...(e.max_distance ? { max_underground_distance: e.max_distance } : {}) }));
add('inserter', (e) => ({ inserter_pickup_position: vec(e.pickup_position), inserter_drop_position: vec(e.insert_position), inserter_extension_speed: e.extension_speed, inserter_rotation_speed: e.rotation_speed, bulk: e.bulk }));
for (const t of ['pipe', 'pipe-to-ground']) add(t, (e) => ({ fluid_boxes: boxes([e.fluid_box]) }));
add('electric-pole', (e) => ({ supply_area_distance: e.supply_area_distance, max_wire_distance: e.maximum_wire_distance }));

// ── 레시피 ────────────────────────────────────────────────────────────────
const part = ({ type, name, amount, amount_min, amount_max, probability, extra_count_fraction, fluidbox_index }, out) => ({ type: type ?? 'item', name, amount, ...(out ? { amount_min, amount_max, probability, extra_count_fraction } : {}), fluidbox_index });
const recipes = Object.entries(raw.recipe).filter(([, r]) => !r.parameter).map(([name, r]) => ({
  name, category: r.category ?? 'crafting', energy: r.energy_required ?? 0.5, enabled: r.enabled !== false, hidden: r.hidden || undefined, subgroup: r.subgroup, main_product: r.main_product,
  ingredients: arr(r.ingredients).map((x) => part(x, false)), products: arr(r.results).map((x) => part(x, true)),
}));

const names = { good: {}, recipe: {}, entity: {} };
for (const r of recipes) for (const x of [...r.ingredients, ...r.products]) names.good[x.name] ??= goodName(x.name) || undefined;
for (const r of recipes) {
  const own = raw.recipe[r.name], main = r.products.find((p) => p.name === r.main_product) ?? (r.products.length === 1 ? r.products[0] : undefined);
  names.recipe[r.name] = clean((own.localised_name && say(own.localised_name)) || look('recipe-name', r.name)) || (main && names.good[main.name]) || names.good[r.name] || undefined;
}
for (const e of entities) names.entity[e.name] = entityName(e.name, raw[e.type][e.name]) || undefined;
const fuels = Object.fromEntries([...items].filter(([, i]) => i.fuel_value).map(([n, i]) => [n, power(i.fuel_value)]));
const got = (m) => (m ? (m.results ? arr(m.results).map((x) => x.name) : m.result ? [m.result] : []) : []);
const mined = [...new Set([...['resource', 'tree', 'plant', 'fish'].flatMap((t) => Object.values(raw[t] ?? {}).flatMap((e) => got(e.minable))), ...Object.values(raw.tile ?? {}).map((e) => e.fluid).filter(Boolean)])];
const groups = Object.fromEntries([...[...items].map(([n, i]) => [n, i]), ...Object.entries(raw.fluid ?? {})].map(([n, i]) => [n, { group: raw['item-subgroup']?.[i.subgroup]?.group, order: `${raw['item-group']?.[raw['item-subgroup']?.[i.subgroup]?.group]?.order ?? 'z'}|${raw['item-subgroup']?.[i.subgroup]?.order ?? 'z'}|${i.order ?? n}` }]));

writeFileSync(to, JSON.stringify({ entities, recipes, modules: [], technologies: [], names, fuels, groups, raw: mined }));
const count = (o) => `${Object.values(o).filter(Boolean).length}/${Object.keys(o).length}`;
console.log(`엔티티 ${entities.length} · 레시피 ${recipes.length}(숨긴 것 ${recipes.filter((r) => r.hidden).length}) · 캐거나 긷는 것 ${mined.length} · 이름을 찾은 물건 ${count(names.good)} · 레시피 ${count(names.recipe)} · 엔티티 ${count(names.entity)}`);
