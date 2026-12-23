import { readFileSync, writeFileSync } from 'node:fs';
import { design as was } from './tmp-old2/layout/design';
import { design as now } from './tmp-new/layout/design';
import { loadsOf, sum, LayoutError, type Work } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kept, kitOf, makeOf, modCatalog, type Kit } from './modset';
/** 고치기 전과 뒤의 배치를 견준다: tmp-cmp.ts <단계> <깊이> <기계 수> <건너뛰기> <기록할 파일> [rule] */
const [kit, depth, size, step, file, how] = process.argv.slice(2), c = modCatalog(), only = process.env.ONLY ? new Set(JSON.parse(readFileSync(process.env.ONLY, 'utf8')) as string[]) : null, list = kept(c).filter((r) => !only || only.has(`${r.name} ${kit} ${depth}`)), o = how === 'rule' ? { how: 'given', wiring: 'rule' } as const : {};
let same = 0, off = 0, skip = 0, close = 0; const diff: string[] = [];
const run = (f: typeof was, w: Work) => { try { return f(w, o); } catch (e) { return e instanceof Error ? (e as LayoutError).code ?? e.message : 'x'; } };
const [first, by] = step.split("/").map(Number);
for (let i = first; i < list.length; i += by) {
  const r = list[i], name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name, make = makeOf(c, r, name, Number(depth)); make.set(name, r.name);
  const s = { ...kitOf(c, kit as Kit, placeOf(c, r), make), make };
  let w: Work;
  try { const l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work); w = toJob(c, { ...s, target: [{ name, rate: l ? Number(size) / sum(l) : 1 }] }).work; } catch { skip++; continue; }
  if (Number(depth) && process.env.TASKS && w.tasks.length > Number(process.env.TASKS)) { skip++; continue; }
  const a = run(was, w), b = run(now, w);
  if (typeof a === 'string' || typeof b === 'string') { if (a === b) same++; else { off++; diff.push(r.name); } continue; }
  if (JSON.stringify(a.ents) === JSON.stringify(b.ents)) same++; else { off++; diff.push(r.name); }
  // 고친 뒤에도 한 레인에서 같은 것을 집는 두 팔이 붙어 있나
  for (const st of b.seats) if (st.block.plan) for (const f of [st.block.plan.X, st.block.plan.Y]) f.lines.forEach((l, k) => { if (l.thin && f.arms.some((v) => v[k] === 2) && w.tools.belt > 60 && w.tools.hand[0] > 4) { const all = f.arms[0].reduce((x, y) => x + y, 0); if (all === 2) close++; } });
}
console.log(`${kit}/${depth} ${how ?? ''} 같음 ${same} · 다름 ${off} · 넣을 수 없음 ${skip} · 두 팔뿐인 면 ${close}`);
writeFileSync(file, JSON.stringify(diff));
