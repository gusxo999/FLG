import { readFileSync } from 'node:fs';
import { fits, machinesFor, placeOf, vanillaCatalog, type Catalog, type Place, type Recipe } from '../src/recipe/catalog';
import { fromExport } from '../src/recipe/import';
import type { Settings } from '../src/recipe/job';
/**
 * 모드 레시피로 하는 시험이 함께 쓰는 것 — 데이터 읽기 · 셀 레시피 고르기 · 도구 단계.
 * 데이터는 `data/mods/go.sh` 가 만든 `data/local/<이름>-export.json` 이다. 모드의 내용이 들어 있어 저장소에는 없다.
 */
export const modCatalog = (name = 'k2se'): Catalog => fromExport(JSON.parse(readFileSync(`data/local/${name}-export.json`, 'utf8')), vanillaCatalog());

/** 공장으로 놓지 않는 갈래 — 숨긴 것은 읽을 때 이미 빠졌다 */
const DROP = new Set('kr-void-crushing kr-growing kr-fuel-burning parameters condenser-turbine advanced-condenser-turbine big-turbine arcosphere delivery-cannon delivery-cannon-weapon fixed-recipe se-electric-boiling rocket-building rocket-deploying space-elevator kr-stabilizer-charging'.split(' '));
/** 셀 레시피 — 아코스피어 · 통 채우기와 비우기 · 공장으로 놓지 않는 갈래를 뺀다 */
export const kept = (c: Catalog): Recipe[] => [...c.recipes.values()].filter((r) => !/arcosphere/.test(r.name) && ![...r.in, ...r.out].some((x) => /arcosphere/.test(x.name)) && !DROP.has(r.category) && !/^empty-.*barrel$|-barrel$/.test(r.name) && machinesFor(c, r).length > 0);

export type Kit = 'low' | 'mid' | 'high';
/** 단계마다의 도구 — 벨트와 기계는 그 땅에 놓을 수 있는 것 가운데 가장 느린 것 · 가운데 것 · 가장 빠른 것 */
export function kitOf(c: Catalog, kit: Kit, place: Place, make: Map<string, string>): Omit<Settings, 'target' | 'make'> {
  const at = <X>(l: X[]): X => l[kit === 'low' ? 0 : kit === 'high' ? l.length - 1 : l.length >> 1], here = <X extends { place?: Place }>(l: X[]) => l.filter((x) => fits(x, place));
  const arm = (...names: string[]) => names.map((n) => c.inserters.find((i) => i.name === n)).find(Boolean)!;
  // 땅의 벨트와 우주의 벨트는 놓는 땅이 다르다. 색만 다른 벨트는 하나만 본다
  const belts = here(c.belts).filter((b) => (place === 'land' ? b.place === 'land' || !/^se-/.test(b.name) : true) && !/-(white|red|magenta|blue|cyan|green|yellow)$/.test(b.name));
  return {
    place, belt: at(belts), pipe: at(here(c.pipes).filter((p) => place === 'space' || !/^se-/.test(p.name))),
    // 연료를 태우는 기계는 전기 기계가 없을 때만 — 연료가 재료에 섞여 레시피의 성질이 가려진다
    machine: new Map([...make.values()].map((rn) => { const l = machinesFor(c, c.recipes.get(rn)!, place), e = l.filter((m) => m.electric); return [rn, at(e.length ? e : l).name]; })),
    near: kit === 'low' ? arm('inserter') : kit === 'mid' ? arm('fast-inserter') : arm('kr-superior-inserter', 'bulk-inserter'),
    far: kit === 'high' ? arm('kr-superior-long-inserter', 'long-handed-inserter') : arm('long-handed-inserter'),
    stack: kit === 'high' ? { normal: 3, bulk: 12 } : { normal: 1, bulk: 2 },
    pole: c.poles.find((p) => p.name === 'medium-electric-pole') ?? c.poles[0], fuel: 'coal',
  };
}

/** 안에서 만드는 깊이 — 0 이면 그 레시피만, 1 이면 바로 받는 재료까지. 캐거나 긷는 것과 제자리로 돌아오는 것은 밖에서 받는다 */
export function makeOf(c: Catalog, r: Recipe, name: string, depth: number): Map<string, string> {
  const place = placeOf(c, r), make = new Map([[name, r.name]]), path = new Set([name]);
  const go = (x: Recipe, left: number) => {
    if (!left) return;
    for (const { name: n } of x.in) {
      if (make.has(n) || path.has(n) || c.raw.has(n)) continue;
      const m = c.makers.get(n)?.find((y) => machinesFor(c, y, place).length && !y.in.some((i) => path.has(i.name) || i.name === n));
      if (!m) continue;
      make.set(n, m.name); path.add(n); go(m, left - 1); path.delete(n);
    }
  };
  go(r, depth);
  return make;
}
