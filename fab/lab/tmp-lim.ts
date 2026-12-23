import { readFileSync } from 'node:fs';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
const c = modCatalog(), tab = new Map<string, number>();
for (const l of readFileSync('lab/out/cross-mods.jsonl', 'utf8').trim().split('\n')) {
  const x = JSON.parse(l), r = c.recipes.get(x.recipe)!, name = (r.out.find((o) => !r.in.some((y) => y.name === o.name)) ?? r.out[0]).name, make = makeOf(c, r, name, Number(x.depth)); make.set(name, r.name);
  const s = { ...kitOf(c, x.tier as Kit, placeOf(c, r), make), make }, ls = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, size = Number(x.depth) ? 12 : 6, job = toJob(c, { ...s, target: [{ name, rate: size / sum(ls) }] }), w = job.work, d = design(w);
  const lane = w.tools.belt / 2, cap = 60 / Math.ceil(60 / lane); // 한 자리가 비는 데 걸리는 틱을 올림
  // 레인마다 지는 양 — 밖에서 오는 것은 두 레인에 반씩, 안에서 만든 것은 묶음의 산출 벨트
  const load = Math.max(...d.net.nets.filter((n) => !w.fluid[n.good]).map((n) => n.flow / 2)), need = cap / load, over = load > cap * 1.001;
  const k = `${over ? '한도를 넘음' : '한도 안'} · ${x.theirs >= 0.99 ? '채움' : '모자람'}`; tab.set(k, (tab.get(k) ?? 0) + 1);
  if (x.theirs < 0.99 || over) console.log(x.recipe, x.tier, x.depth, `레인 ${lane} 한도 ${cap} 가장 많이 지는 레인 ${load.toFixed(2)} → 예상 ${Math.min(1, need).toFixed(4)} 잰 것 ${x.theirs.toFixed(4)}`);
}
console.log([...tab]);
