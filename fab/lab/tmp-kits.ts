import { kitOf, kept, makeOf, modCatalog, type Kit } from './modset';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
const c = modCatalog(), seen = new Map<string, number>();
for (const r of kept(c)) for (const k of ['low', 'mid', 'high'] as Kit[]) { const name = r.out[0].name, make = makeOf(c, r, name, 0), s = { ...kitOf(c, k, placeOf(c, r), make), make }; try { const j = toJob(c, { ...s, target: [{ name, rate: 1 }] }), t = `${k} 벨트 ${j.work.tools.belt} 팔 ${JSON.stringify(j.arms)} 셈 ${JSON.stringify(j.work.tools.arm)}`; seen.set(t, (seen.get(t) ?? 0) + 1); } catch { /* 넣을 수 없는 것 */ } }
for (const [k, n] of seen) console.log(n, k);
