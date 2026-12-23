import { readFileSync } from 'node:fs';
import { design } from './tmp-old2/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
const c = modCatalog(), DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], out: [number, string][] = [];
for (const l of readFileSync('lab/out/cross-mods.jsonl', 'utf8').trim().split('\n')) {
  const x = JSON.parse(l); if (x.depth !== '1') continue;
  const r = c.recipes.get(x.recipe)!, name = (r.out.find((o) => !r.in.some((y) => y.name === o.name)) ?? r.out[0]).name, make = makeOf(c, r, name, 1); make.set(name, r.name);
  const s = { ...kitOf(c, x.tier as Kit, placeOf(c, r), make), make }, ls = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, job = toJob(c, { ...s, target: [{ name, rate: 12 / sum(ls) }] }), w = job.work, d = design(w);
  let top = 0, what = '';
  for (const n of d.net.nets) {
    if (w.fluid[n.good]) continue;
    const from = n.from.filter((p) => typeof p === 'number') as number[];
    if (!from.length) { if (n.flow / 2 > top) { top = n.flow / 2; what = `밖 ${job.goods[n.good]}`; } continue; }
    for (const p of from) {
      // 이 묶음에서 이 물건을 벨트에 놓는 팔 — 어느 쪽 레인에 놓나
      const arms = d.ents.filter((e) => e.kind === 'arm' && e.part === p && e.good === n.good), side = new Map<string, number>();
      for (const e of arms) { const k = e.far ? 2 : 1, tx = e.x + DX[e.dir] * k, ty = e.y + DY[e.dir] * k; const b = d.ents.find((v) => v.kind === 'belt' && v.x === tx && v.y === ty); if (b) side.set(`${b.dir === ((e.dir + 1) & 3) ? 0 : 1}`, (side.get(`${b.dir === ((e.dir + 1) & 3) ? 0 : 1}`) ?? 0) + 1); }
      const flow = n.flow / from.length, tot = [...side.values()].reduce((a, b) => a + b, 0) || 1;
      for (const v of side.values()) if ((flow * v) / tot > top) { top = (flow * v) / tot; what = `안 ${job.goods[n.good]}`; }
    }
  }
  out.push([top, `${x.recipe} 가장 많이 지는 레인 ${top.toFixed(1)}/22.5 (${what}) 낱개 ${x.theirs.toFixed(3)} 양 ${(x.amount ?? 0).toFixed(3)}`]);
}
for (const [, t] of out.sort((a, b) => b[0] - a[0])) console.log(t);
