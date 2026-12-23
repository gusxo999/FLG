import { bestPlans, plansOf } from '../src/layout/face';
import { islandUse } from '../src/layout/island';
import { vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Tier } from '../src/recipe/job';
/** 벨트가 묶음의 모든 기계를 지나게 놓을 수 있는 레시피가 몇인가 — 긴 팔이 있나 · 한 벨트의 두 레인에 다른 물건을 실어도 되나에 따라 */
const c = vanillaCatalog();
for (const tier of ['low', 'mid', 'high'] as Tier[]) for (const far of [true, false]) for (const share of [true, false]) {
  let row = 0, isle = 0, none = 0; const left: string[] = [], by = new Map<number, [number, number]>();
  for (const r of c.recipes.values()) {
    const name = r.out[0].name, make = defaultMake(c, [name], 'one'); make.set(name, r.name);
    const s = { ...tierSettings(c, tier, make), make }; if (!far) s.far = null;
    let w; try { w = toJob(c, { ...s, target: [{ name, rate: 1 }] }).work; } catch { continue; }
    const t = w.tasks[0], ok = plansOf(t, w.fluid, w.tools).filter((p) => share || [...p.X.lines, ...p.Y.lines].every((l) => l.b === null));
    const n = t.takes.filter((f) => !w.fluid[f.good]).length, o = by.get(n) ?? [0, 0];
    o[1]++; if (ok.length) { row++; o[0]++; } else { left.push(`${r.ko}(${n})`); if (islandUse(t, w.fluid, w.tools) > 0) isle++; else none++; }
    by.set(n, o); void bestPlans;
  }
  console.log(`${tier} 긴 팔 ${far ? '있음' : '없음'} · 레인 나눠 싣기 ${share ? '함' : '안 함'} → 줄지어 ${row} · 한 대씩 ${isle} · 못 놓음 ${none}   고체 재료 수마다 ${[...by].sort((a, b) => a[0] - b[0]).map(([k, [a, b]]) => `${k}:${a}/${b}`).join(' ')}${left.length && left.length < 9 ? ` 남은 것 ${left.join(' ')}` : ''}`);
}
