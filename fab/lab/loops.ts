import { isFluid, machinesFor, placeOf, vanillaCatalog, type Catalog, type Recipe } from '../src/recipe/catalog';
import { kept, modCatalog } from './modset';
/**
 * 재료를 끝까지 안에서 만들 때 레시피가 서로 돌고 도나 · 함께 나오는 물건을 안에서 다시 쓸 수 있나를 센다: loops.ts 0 0 1
 * 물건마다 기본 레시피(이름이 같은 것 → 산출이 적은 것) 하나로 만든다고 본다. 캐거나 긷는 것에서 멈춘다.
 */
for (const [title, c, rs] of [['바닐라', vanillaCatalog(), null], ['모드', modCatalog(), 1]] as [string, Catalog, number | null][]) {
  const all = rs ? kept(c) : [...c.recipes.values()].filter((r) => machinesFor(c, r).length), ok = new Set(all.map((r) => r.name));
  const maker = (n: string): Recipe | undefined => (c.raw.has(n) ? undefined : c.makers.get(n)?.find((r) => ok.has(r.name) && !r.in.some((x) => x.name === n)));
  const next = (r: Recipe): Recipe[] => r.in.map((x) => maker(x.name)).filter((x): x is Recipe => !!x);
  // 강하게 이어진 덩어리(Tarjan)
  const num = new Map<string, number>(), low = new Map<string, number>(), stack: Recipe[] = [], on = new Set<string>(), groups: Recipe[][] = [];
  const visit = (r: Recipe) => {
    num.set(r.name, num.size); low.set(r.name, num.get(r.name)!); stack.push(r); on.add(r.name);
    for (const m of next(r)) if (!num.has(m.name)) { visit(m); low.set(r.name, Math.min(low.get(r.name)!, low.get(m.name)!)); } else if (on.has(m.name)) low.set(r.name, Math.min(low.get(r.name)!, num.get(m.name)!));
    if (low.get(r.name) === num.get(r.name)) { const g: Recipe[] = []; for (;;) { const x = stack.pop()!; on.delete(x.name); g.push(x); if (x === r) break; } groups.push(g); }
  };
  for (const r of all) if (!num.has(r.name)) visit(r);
  const loops = groups.filter((g) => g.length > 1), inLoop = new Set(loops.flat().map((r) => r.name));
  const closure = (r: Recipe) => { const seen = new Set<Recipe>([r]), q = [r]; while (q.length) for (const m of next(q.pop()!)) if (!seen.has(m)) { seen.add(m); q.push(m); } return seen; };
  const cl = all.map((r) => ({ r, set: closure(r) })), hit = cl.filter((x) => [...x.set].some((m) => inLoop.has(m.name)));
  const mixed = cl.filter((x) => new Set([...x.set].map((m) => placeOf(c, m))).size > 1), sizes = cl.map((x) => x.set.size).sort((a, b) => a - b);
  console.log(`■ ${title} ${all.length}개 · 서로 돌고 도는 레시피 ${inLoop.size}개(덩어리 ${loops.length}) · 끝까지 안에서 만들면 그런 덩어리를 지나는 레시피 ${hit.length} · 땅과 우주를 모두 지나는 레시피 ${mixed.length} · 지나는 레시피 수 가운데 ${sizes[sizes.length >> 1]} 최대 ${sizes[sizes.length - 1]}`);
  for (const g of loops.sort((a, b) => b.length - a.length).slice(0, 12)) console.log(`   ${g.length}개: ${g.slice(0, 10).map((r) => r.ko || r.name).join(' · ')}`);
  // 함께 나오는 물건
  const by = all.filter((r) => r.out.length > 1), fresh = (r: Recipe) => r.out.filter((x) => !r.in.some((y) => y.name === x.name));
  const back = all.filter((r) => r.out.some((x) => r.in.some((y) => y.name === x.name)));
  const reuse = by.filter((r) => { const set = closure(r), used = new Set([...set].flatMap((m) => m.in.map((x) => x.name))), main = fresh(r)[0]?.name ?? r.out[0].name; return r.out.some((x) => x.name !== main && used.has(x.name)); });
  const total = new Map<string, number>(); for (const r of by) for (const x of r.out) if (x.name !== (fresh(r)[0]?.name ?? r.out[0].name)) total.set(x.name, (total.get(x.name) ?? 0) + 1);
  const used = new Map<string, number>(); for (const r of all) for (const x of r.in) used.set(x.name, (used.get(x.name) ?? 0) + 1);
  console.log(`   산출이 둘 이상 ${by.length} · 재료가 그대로 되돌아오는 것 ${back.length}(고체 ${back.filter((r) => r.out.some((x) => !isFluid(c, x.name) && r.in.some((y) => y.name === x.name))).length} · 유체 ${back.filter((r) => r.out.some((x) => isFluid(c, x.name) && r.in.some((y) => y.name === x.name))).length}) · 함께 나온 것을 그 물건의 사슬 안에서 다시 쓸 수 있는 것 ${reuse.length}`);
  console.log(`   자주 함께 나오는 것: ${[...total].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([n, k]) => `${c.goods.get(n)?.ko ?? n} ${k}(재료로 쓰는 레시피 ${used.get(n) ?? 0})`).join(' · ')}`);
}
