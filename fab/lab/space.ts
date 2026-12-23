import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth } from '../src/recipe/job';
/** 바닥이 어디에 쓰이나 — 기계 · 묶음 · 통로 · 빈터: space.ts <갈래> <갈래 수> */
const [k, of] = process.argv.slice(2).map(Number), c = vanillaCatalog();
[...c.recipes.values()].forEach((r, i) => { if (i % of !== k || r.name === 'landfill') return; for (const depth of ['basic', 'raw'] as Depth[]) {
  const name = r.out[0].name, make = defaultMake(c, [name], depth); make.set(name, r.name);
  const s = { ...tierSettings(c, 'mid', make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work); if (!l) return;
  const d = design(toJob(c, { ...s, target: [{ name, rate: 25 / sum(l) }] }).work), all = d.w * d.h;
  const mach = sum(d.ents.filter((e) => e.kind === 'machine').map((e) => e.w * e.h)), box = sum(d.seats.map((x) => x.block.h * (x.block.w + x.block.depth + x.block.tail))), used = new Set<string>();
  for (const e of d.ents) for (let a = 0; a < e.w; a++) for (let b = 0; b < e.h; b++) used.add(`${e.x + a},${e.y + b}`);
  const x0 = d.channel.x, x1 = x0 + d.channel.w; let ch = 0; for (const q of used) { const x = Number(q.split(',')[0]); if (x >= x0 && x < x1) ch++; }
  console.log(JSON.stringify({ n: r.name, depth, parts: d.net.parts.length, all, mach: mach / all, box: box / all, way: (d.channel.w * d.h) / all, used: used.size / all, wayFull: ch / (d.channel.w * d.h), crowd: d.crowd, w: d.channel.w, tries: d.tries, laid: d.laid, cut: d.took.cut, seat: d.took.seat, wire: d.took.wire }));
} });
