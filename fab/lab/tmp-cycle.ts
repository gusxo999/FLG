/** 한 번 만드는 틱이 정수가 아닌 레시피 — 반올림하면 양이 얼마나 어긋나나 */
import { writeFileSync } from 'node:fs';
import { machinesFor, placeOf, vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
import { kept, kitOf, makeOf, modCatalog, type Kit } from './modset';
const off = (cy: number[]) => Math.max(...cy.map((x) => Math.abs(Math.max(1, Math.round(x)) - x) / x));
const tell = (t: string, l: { key: string; e: number; min: number }[]) => { const h = (k: number) => l.filter((x) => x.e > k).length; console.log(t, l.length, '어긋남 >0.1%', h(0.001), '>1%', h(0.01), '>3%', h(0.03), '>10%', h(0.1), '· 한 번이 1틱보다 짧은 것', l.filter((x) => x.min < 1).length, l.filter((x) => x.e > 0.1).slice(0, 12).map((x) => `${x.key} ${x.min.toFixed(2)}틱`).join(' · ')); };
{ const c = vanillaCatalog(), all: { key: string; e: number; min: number }[] = [];
  for (const tier of ['low', 'mid', 'high'] as Tier[]) for (const depth of ['one', 'basic', 'raw'] as Depth[]) { const l = [...c.recipes.values()].filter((r) => machinesFor(c, r).length).map((r) => { const name = r.out[0].name, make = defaultMake(c, [name], depth); make.set(name, r.name); const j = toJob(c, { ...tierSettings(c, tier, make), make, target: [{ name, rate: 1 }] }); return { key: `${r.name} ${tier} ${depth}`, e: off(j.cycle), min: Math.min(...j.cycle) }; }); tell(`바닐라 ${tier} ${depth}`, l); all.push(...l); }
  writeFileSync('lab/out/only-cycle-van.json', JSON.stringify(all.filter((x) => x.e > 0.001).map((x) => x.key))); console.log('바닐라 모두', all.filter((x) => x.e > 0.001).length, '/', all.length); }
{ const c = modCatalog(), all: { key: string; e: number; min: number }[] = [];
  for (const kit of ['low', 'high'] as Kit[]) for (const depth of kit === 'high' ? [0, 1, 2] : [0]) { const l = kept(c).map((r) => { const name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name, make = makeOf(c, r, name, depth), j = toJob(c, { ...kitOf(c, kit, placeOf(c, r), make), make, target: [{ name, rate: 1 }] }); return { key: `${r.name} ${kit} ${depth}`, e: off(j.cycle), min: Math.min(...j.cycle) }; }); tell(`모드 ${kit} ${depth}`, l); all.push(...l); }
  writeFileSync('lab/out/only-cycle-mod.json', JSON.stringify(all.filter((x) => x.e > 0.001).map((x) => x.key))); }
