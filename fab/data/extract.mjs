// 설치된 Factorio 의 base 원본에서 앱이 쓰는 값만 뽑아 src/recipe/vanilla.json 을 만든다.
//   node data/extract.mjs "F:/Program Files (x86)/Steam/steamapps/common/Factorio/data/base"
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extended } from './lua.mjs';
import { mainColor } from './png.mjs';

const base = process.argv[2];
if (!base) throw new Error('base 폴더의 경로를 주세요');
const read = (f) => fs.readFileSync(path.join(base, f), 'utf8');

// ── 한국어 이름 ────────────────────────────────────────────────────────────
const locale = {};
{
  let sec = '';
  for (const line of read('locale/ko/base.cfg').split(/\r?\n/)) {
    const s = /^\[(.+)\]$/.exec(line);
    if (s) { sec = s[1]; locale[sec] = {}; continue; }
    const e = line.indexOf('=');
    if (e > 0 && sec) locale[sec][line.slice(0, e)] = line.slice(e + 1);
  }
}
const nameOf = (id, ...secs) => { for (const s of secs) if (locale[s]?.[id]) return locale[s][id].replace(/\[.*?\]/g, ''); return undefined; };

const iconColor = (icon) => {
  if (typeof icon !== 'string') return undefined;
  const f = path.join(base, icon.replace('__base__/', ''));
  try { return mainColor(fs.readFileSync(f)); } catch { return undefined; }
};
const joule = (v) => {
  const m = /^([\d.]+)\s*([kMG]?)J$/.exec(v ?? '');
  return m ? Number(m[1]) * { '': 1, k: 1e3, M: 1e6, G: 1e9 }[m[2]] : undefined;
};

// ── 아이템 · 유체 ──────────────────────────────────────────────────────────
const goods = {};
for (const p of extended(read('prototypes/item.lua'))) {
  if (!p.name || !p.stack_size || p.parameter || p.name.includes('undefined')) continue;
  goods[p.name] = {
    kind: 'item',
    ko: nameOf(p.name, 'item-name', 'entity-name', 'equipment-name') ?? nameOf(p.place_result ?? '', 'entity-name') ?? p.name,
    color: iconColor(p.icon ?? p.icons?.[0]?.icon),
    group: p.subgroup, order: p.order, stack: p.stack_size,
    ...(p.fuel_category === 'chemical' ? { fuel: joule(p.fuel_value) } : {}),
  };
}
for (const p of extended(read('prototypes/fluid.lua'))) {
  if (!p.name || p.parameter || p.name.includes('undefined')) continue;
  const c = p.base_color;
  const hex = (v) => Math.round((v > 1 ? v / 255 : v) * 255).toString(16).padStart(2, '0');
  const rgb = Array.isArray(c) ? c : c ? [c.r, c.g, c.b] : null;
  goods[p.name] = {
    kind: 'fluid', ko: nameOf(p.name, 'fluid-name') ?? p.name,
    color: iconColor(p.icon) ?? (rgb ? `#${rgb.map(hex).join('')}` : undefined), group: 'fluid', order: p.order,
  };
}

// ── 레시피 ─────────────────────────────────────────────────────────────────
const recipes = {};
for (const p of extended(read('prototypes/recipe.lua'))) {
  if (!p.name || p.parameter || p.category === 'parameters' || p.name.includes('undefined')) continue;
  if (!Array.isArray(p.ingredients) || !Array.isArray(p.results)) continue;
  const part = (x) => ({
    name: x.name, amount: x.amount ?? ((x.amount_min + x.amount_max) / 2), ...(x.probability !== undefined ? { probability: x.probability } : {}),
    ...(x.fluidbox_index ? { box: x.fluidbox_index } : {}),
  });
  if (p.hidden) continue;
  recipes[p.name] = {
    category: p.category ?? 'crafting', time: p.energy_required ?? 0.5,
    in: p.ingredients.map(part), out: p.results.map(part),
    ko: nameOf(p.name, 'recipe-name'),
  };
}

// ── 묶음(고르는 화면의 차례) ───────────────────────────────────────────────
const groups = extended(read('prototypes/item-groups.lua'));
const groupOrder = {};
const top = Object.fromEntries(groups.filter((g) => g.type === 'item-group').map((g) => [g.name, g.order ?? g.name]));
for (const g of groups) if (g.type === 'item-subgroup') groupOrder[g.name] = { top: g.group, order: `${top[g.group] ?? 'z'}|${g.order ?? ''}` };

const used = new Set();
for (const r of Object.values(recipes)) for (const x of [...r.in, ...r.out]) used.add(x.name);
const missing = [...used].filter((n) => !goods[n]);
if (missing.length) console.warn('이름을 못 찾은 것:', missing.join(', '));

const out = {
  version: '2.0.77', source: 'base/prototypes (recipe · item · fluid · item-groups) + locale/ko',
  goods: Object.fromEntries(Object.entries(goods).filter(([n, g]) => used.has(n) || g.fuel)),
  groups: groupOrder, recipes,
};
const to = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/recipe/vanilla.json');
fs.writeFileSync(to, JSON.stringify(out, null, 1));
console.log(`레시피 ${Object.keys(recipes).length} · 아이템/유체 ${Object.keys(out.goods).length} → ${to}`);
