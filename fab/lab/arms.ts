import { bestPlans, drop, lift, pick } from '../src/layout/face';
import { machinesFor, vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Tier } from '../src/recipe/job';
/** 기계 한 대가 쉬지 않고 돌려면 물건마다 팔이 몇 개 드나 — 배치의 모양과 상관없이 양만 센다. 벨트는 비어 있고 물건은 두 레인에 다 있다고 본다 */
const c = vanillaCatalog();
for (const tier of ['low', 'mid', 'high'] as Tier[]) {
  const per = new Map<number, number>(), kinds = new Map<number, number>(); let pairs = 0, more = 0, recipes = 0, any = 0, two = 0, four = 0, slow = 0, fit = 0; const uses: [number, string][] = [];
  const top: [number, string][] = [];
  for (const r of c.recipes.values()) {
    if (!machinesFor(c, r).length) continue;
    const name = r.out[0].name, make = defaultMake(c, [name], 'one'); make.set(name, r.name);
    const { work: w } = toJob(c, { ...tierSettings(c, tier, make), make, target: [{ name, rate: 1 }] }), t = w.tasks[0], { arm: [arm], hand: [hand], belt } = w.tools;
    const solid = <T extends { good: number }>(l: T[]) => l.filter((f) => !w.fluid[f.good]);
    const need = [...solid(t.takes).map((f) => Math.ceil(f.rate / pick(arm, hand, belt, 2) - 1e-6)),
      ...solid(t.gives).map((f) => { let n = 1; while (n < 40 && drop(lift(n, arm, hand, f.lot), belt / 2) < f.rate) n++; return n; })];
    // 유체가 드나드는 칸에는 팔을 못 세운다
    const side = (s: number) => (s & 1 ? t.h : t.w) - new Set(t.ports.filter((p) => p.side === s && p.good >= 0).map((p) => p.at)).size, all = need.reduce((a, b) => a + b, 0);
    if (need.length <= Math.max(side(0) + side(2), side(1) + side(3))) fit++;
    if (all > Math.max(side(0) + side(2), side(1) + side(3))) two++;
    if (all > side(0) + side(1) + side(2) + side(3)) four++;
    const plan = bestPlans(t, w.fluid, w.tools)[0]; if (plan && plan.use < 0.999) { slow++; uses.push([plan.use, r.ko]); }
    recipes++; pairs += need.length;
    const many = need.filter((n) => n > 1).length; more += many; if (many) any++;
    for (const n of need) per.set(Math.min(n, 9), (per.get(Math.min(n, 9)) ?? 0) + 1);
    kinds.set(need.length, (kinds.get(need.length) ?? 0) + 1);
    top.push([Math.max(0, ...need), r.ko]);
  }
  top.sort((a, b) => b[0] - a[0]);
  console.log(`${tier}: 레시피 ${recipes} · 물건을 나르는 자리 ${pairs} 가운데 팔이 둘 이상 드는 자리 ${more} · 그런 자리가 있는 레시피 ${any}\n   고체의 종류가 마주 보는 두 면의 칸보다 많지 않은 레시피 ${fit}\n   팔의 합이 마주 보는 두 면의 칸보다 많은 레시피 ${two} · 네 면의 칸보다 많은 레시피 ${four} · 내 배치에서 기계가 100% 돌 수 없는 레시피 ${slow}${uses.length ? ` (가장 낮은 것 ${uses.sort((a, b) => a[0] - b[0]).slice(0, 5).map(([u, s]) => `${s} ${(u * 100).toFixed(0)}%`).join(' · ')} · 가운데 ${(uses[uses.length >> 1][0] * 100).toFixed(0)}%)` : ''}\n   팔 수마다 ${[...per].sort((a, b) => a[0] - b[0]).map(([n, k]) => `${n}${n === 9 ? '+' : ''}개 ${k}`).join(' · ')}\n   고체 종류 수마다 ${[...kinds].sort((a, b) => a[0] - b[0]).map(([n, k]) => `${n}종 ${k}`).join(' · ')}\n   가장 많이 드는 것 ${top.slice(0, 6).map(([n, s]) => `${s} ${n}`).join(' · ')}`);
}
