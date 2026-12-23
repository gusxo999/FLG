import { design } from '../src/layout/design';
import { wants } from '../src/layout/face';
import { loadsOf, sum } from '../src/layout/work';
import { machinesFor, placeOf, vanillaCatalog, type Catalog, type Recipe } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kept, kitOf, makeOf, modCatalog, type Kit } from './modset';
/** 모드 레시피에서 필요해진 꼴을 저마다 몇 레시피가 쓰나 — 그 레시피만 기계 여섯 대 몫으로 배치해서 센다: forms.ts [단계] */
const kit = (process.argv[2] ?? 'high') as Kit, v = vanillaCatalog(), m = modCatalog();
const sets: [string, Catalog, Recipe[]][] = [['바닐라', v, [...v.recipes.values()].filter((r) => machinesFor(v, r).length)], ['모드', m, kept(m)]];
for (const [t, c, list] of sets) {
  const n = new Map<string, number>(), add = (k: string, yes: boolean) => { if (yes) n.set(k, (n.get(k) ?? 0) + 1); };
  for (const r of list) {
    const name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name, make = makeOf(c, r, name, 0), s = { ...kitOf(c, kit, placeOf(c, r), make), make };
    const l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work), { work } = toJob(c, { ...s, target: [{ name, rate: l ? 6 / sum(l) : 1 }] });
    let d; try { d = design(work); } catch { add('못 지음', true); continue; }
    const plans = d.seats.map((x) => x.block.plan), some = (f: (p: NonNullable<(typeof plans)[number]>) => boolean) => plans.some((p) => p && f(p));
    add('한 대씩 따로 놓음', plans.some((p) => !p));
    add('옆면의 유체 — 하나 걸러 뒤집음', some((p) => [...p.X.taps, ...p.Y.taps].some((x) => x.wall)));
    add('산출을 섞어 실음', some((p) => [...p.X.lines, ...p.Y.lines].some((x) => x.rest)));
    add('팔마다 집을 물건을 정함', some((p) => [...p.X.own, ...p.Y.own].some((x) => x.some((k) => k > 0))));
    add('면 가운데를 전봇대에 비움', some((p) => wants(p.w, work.tools) && (p.X.lines.length > 0 || p.Y.lines.length > 0)));
    add('규칙으로 지음', d.ruled);
  }
  console.log(`${t} ${list.length} · ${[...n].map(([k, x]) => `${k} ${x}`).join(' · ')}`);
}
