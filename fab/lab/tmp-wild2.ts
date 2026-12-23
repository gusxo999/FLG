import { design } from '../src/layout/design';
import { randomJob } from '../src/layout/random';
const { work: w } = randomJob(15, 3, true), d = design(w), D = '북동남서';
for (const e of d.ents.filter((e) => e.kind === 'pipe' || e.kind === 'ptg').sort((a, b) => a.y - b.y || a.x - b.x)) console.log(e.kind, `(${e.x},${e.y})`, e.kind === 'ptg' ? D[e.dir] : '', '물건', e.good);
for (const e of d.ents.filter((e) => e.kind === 'machine')) console.log('기계', e.x, e.y, e.w, e.h, '방향', D[e.dir], e.mirror ? '뒤집음' : '');
console.log(JSON.stringify(d.gates.filter((g) => g.fluid)));
