import { design } from '../src/layout/design';
import { randomJob } from '../src/layout/random';
const seed = Number(process.argv[2]), size = Number(process.argv[3]), { work: w } = randomJob(seed, size, true);
for (const wiring of ['rule', 'search'] as const) { const t = performance.now(); try { const d = design(w, { how: 'given', wiring }); console.log(wiring, d.w, d.h, d.ruled, ((performance.now() - t) / 1000).toFixed(1)); } catch (e) { console.log(wiring, String(e), ((performance.now() - t) / 1000).toFixed(1)); } }
