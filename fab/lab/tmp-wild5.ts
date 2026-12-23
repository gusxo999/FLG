import { bestPlans, plansOf } from '../src/layout/face';
import { islandUse } from '../src/layout/island';
import { randomJob } from '../src/layout/random';
const seed = Number(process.argv[2]), size = Number(process.argv[3]), t = Number(process.argv[4]), { work: w } = randomJob(seed, size, true), task = w.tasks[t];
const inner = (g: number) => w.maker[g] >= 0;
for (const p of plansOf(task, w.fluid, w.tools, true, inner)) console.log(JSON.stringify({ use: p.use, turned: p.turned, X: { l: p.X.lines.map((l) => `${l.dir}${l.a}${l.b ?? ''}${l.rest ? '+' : ''}`), t: p.X.taps }, Y: { l: p.Y.lines.map((l) => `${l.dir}${l.a}${l.b ?? ''}${l.rest ? '+' : ''}`), t: p.Y.taps } }));
console.log('best', bestPlans(task, w.fluid, w.tools, true, inner).length, '홀로', islandUse(task, w.fluid, w.tools, inner));
