import { design } from '../src/layout/design';
import { faults } from '../src/check/rules';
import { islandUse } from '../src/layout/island';
import { plansOf } from '../src/layout/face';
import { randomJob } from '../src/layout/random';
const seed = Number(process.argv[2]), size = Number(process.argv[3]), { work: w } = randomJob(seed, size, true);
console.log(JSON.stringify(w.tools));
for (const [i, t] of w.tasks.entries()) console.log(i, `${t.w}×${t.h}`, '받음', t.takes.map((f) => `${f.good}${w.fluid[f.good] ? '유' : ''} ${f.rate.toFixed(2)}`).join(' · '), '냄', t.gives.map((f) => `${f.good}${w.fluid[f.good] ? '유' : ''} ${f.rate.toFixed(2)}×${f.lot}`).join(' · '), '자리', JSON.stringify(t.ports), '꼴', plansOf(t, w.fluid, w.tools).length, '홀로', islandUse(t, w.fluid, w.tools));
try { const d = design(w), f = faults(d, w); console.log(d.w, d.h, d.ruled, f.slice(0, 5));
  for (const x of f.slice(0, 1)) { const near = d.ents.filter((e) => Math.abs(e.x - x.x!) <= 4 && Math.abs(e.y - x.y!) <= 4 && (e.kind === 'pipe' || e.kind === 'ptg' || e.kind === 'machine')); for (const e of near) console.log(e.kind, e.x, e.y, e.dir, '물건', e.good, '줄', (e as { net?: number }).net, 'part', (e as { part?: number }).part); } } catch (e) { console.log(String(e)); }
