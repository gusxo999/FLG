import { readFileSync } from 'node:fs';
import { dice, loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kept, kitOf, makeOf, modCatalog, type Kit } from './modset';
const c = modCatalog(), only = new Set(JSON.parse(readFileSync('lab/out/q/much-1.json', 'utf8')) as string[]), roll = dice(1);
const l = kept(c).filter((r) => only.has(`${r.name} high 1`)).map((r) => { const name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name, make = makeOf(c, r, name, 1), size = 12 * (0.3 + 2.7 * roll()), s = { ...kitOf(c, 'high' as Kit, placeOf(c, r), make), make }, x = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work), rate = x ? size / sum(x) : 1; return { n: r.name, rate, size }; }).sort((a, b) => a.rate - b.rate);
console.log(l.slice(0, 5).map((x) => `${x.n} 하나에 ${(1 / x.rate / 60).toFixed(1)}분 · 머신 ${x.size.toFixed(1)}대 몫`).join('\n'));
