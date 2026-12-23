import { rowBlock } from './tmp-block';
import { cut } from '../src/layout/cut';
import { randomJob } from '../src/layout/random';
const seed = Number(process.argv[2]), size = Number(process.argv[3]), { work: w } = randomJob(seed, size, true), n = cut(w);
const all = new Map<string, number>();
for (const p of n.parts) { const m = new Map<string, number>(); let ok = 0;
  for (const plan of p.plans) for (let rows = 1; rows <= 4; rows++) for (const phase of [0, 1] as const) for (const gap of [0, 1, 2] as const) { const b = rowBlock(w, p.task, p.load, { plan, rows, phase, gap }); if (b) ok++; else { const k = (globalThis as any).why; m.set(k, (m.get(k) ?? 0) + 1); } }
  const t = `일 ${p.task} 맡은 ${p.load.toFixed(2)} 꼴 ${p.plans.length} 됨 ${ok} · ${[...m].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ×${v}`).join(' · ')}`; all.set(t, (all.get(t) ?? 0) + 1); }
for (const [t, k] of all) console.log(k, t);
