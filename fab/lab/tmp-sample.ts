import { writeFileSync } from 'node:fs';
import { kept, modCatalog } from './modset';
/** 레시피를 고르게 뽑는다 — 이름 차례에서 n 개마다 하나 */
const [depth, step, at, file] = process.argv.slice(2), l = kept(modCatalog()).map((r) => r.name).sort();
const s = l.filter((_, i) => i % Number(step) === Number(at)).map((n) => `${n} high ${depth}`);
writeFileSync(file, JSON.stringify(s)); console.log(s.length);
