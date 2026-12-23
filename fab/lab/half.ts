import { cut } from '../src/layout/cut';
import { loadsOf, sum, up } from '../src/layout/work';
import { machinesFor, vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
/** 벨트 한 줄이 두 레인을 다 쓸 때와 레인 하나만 쓸 때의 벨트 줄 수 — 고체만. half.ts [기계 수] */
const c = vanillaCatalog(), size = Number(process.argv[2] ?? 25);
for (const tier of ['low', 'mid', 'high'] as Tier[]) for (const depth of ['basic', 'raw'] as Depth[]) {
  let lines = 0, half = 0, over = 0, made = 0, madeHalf = 0, n = 0;
  for (const r of c.recipes.values()) {
    if (!machinesFor(c, r).length) continue;
    const name = r.out[0].name, make = defaultMake(c, [name], depth); make.set(name, r.name);
    const s = { ...tierSettings(c, tier, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work); if (!l) continue;
    const w = toJob(c, { ...s, target: [{ name, rate: size / sum(l) }] }).work;
    let net; try { net = cut(w); } catch { continue; }
    n++;
    for (const x of net.nets) if (!x.fluid) {
      const k = up(x.flow / (w.tools.belt / 2)); lines++; half += k; if (k > 1) over++;
      if (!x.from.includes('edge')) { made++; madeHalf += k; }
    }
  }
  console.log(`${tier}/${depth}: 일감 ${n} · 벨트 줄 ${lines} · 레인 하나씩만 쓰면 ${half} (${(half / lines).toFixed(2)}배) · 반 벨트를 넘는 줄 ${over} · 그 가운데 안에서 만든 물건의 줄 ${made} → ${madeHalf}`);
}
