import { readFileSync } from 'node:fs';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
/** 고친 뒤의 배치에 아직 한 레인에서 같은 것을 집는 두 팔이 붙어 있나 */
const [list, depth, size, first, by] = process.argv.slice(2), c = modCatalog(), names = (JSON.parse(readFileSync(list, 'utf8')) as string[]).filter((_, i) => i % Number(by) === Number(first));
let seen = 0, near = 0;
for (const l of names) {
  const rn = l.split(' ')[0], r = c.recipes.get(rn)!, name = (r.out.find((o) => !r.in.some((y) => y.name === o.name)) ?? r.out[0]).name, make = makeOf(c, r, name, Number(depth)); make.set(name, r.name);
  const s = { ...kitOf(c, 'high' as Kit, placeOf(c, r), make), make }, ls = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, w = toJob(c, { ...s, target: [{ name, rate: Number(size) / sum(ls) }] }).work;
  for (const how of [{}] as const) {
    const d = design(w, how);
    for (const st of d.seats) {
      const p = st.block.plan; if (!p) continue;
      for (const m of st.block.ents.filter((e) => e.kind === 'machine')) for (const [f, y] of [[p.X, m.y - 1], [p.Y, m.y + m.h]] as const) f.lines.forEach((line, k) => {
        if (!line.thin) return;
        // 위아래가 바뀐 줄도 있으므로, 그 면에 선 팔 가운데 이 줄의 먼 팔 · 가까운 팔만 고른다
        if (f.arms.some((v) => v[k] === 2)) {
          const arms = st.block.ents.filter((e) => e.kind === 'arm' && e.y === y && e.x >= m.x && e.x < m.x + m.w && !!e.far === (k === 1) && e.good === undefined && e.filter === undefined);
          if (arms.length === 2) { seen++; if (Math.abs(arms[0].x - arms[1].x) === 1) { near++; console.log('붙음', rn, JSON.stringify(f.arms), st.block.ents.filter((e) => e.kind === 'arm' && e.y === y && e.x >= m.x && e.x < m.x + m.w).map((e) => `${e.x - m.x}${e.far ? '긴' : ''}${e.good === undefined ? '' : '냄'}`).join(' ')); } }
        }
      });
    }
  }
}
console.log(`두 팔이 한 레인을 집는 기계의 면 ${seen} · 그 가운데 붙은 것 ${near}`);
