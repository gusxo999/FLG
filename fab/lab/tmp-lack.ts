import { begin } from '../src/check/sim';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { placeOf } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kitOf, makeOf, modCatalog, type Kit } from './modset';
const [rn, kit, depth, size, wiring] = process.argv.slice(2), c = modCatalog(), r = c.recipes.get(rn)!, name = (r.out.find((x) => !r.in.some((y) => y.name === x.name)) ?? r.out[0]).name;
const make = makeOf(c, r, name, Number(depth)), s = { ...kitOf(c, kit as Kit, placeOf(c, r), make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, job = toJob(c, { ...s, target: [{ name, rate: Number(size) / sum(l) }] }), w = job.work;
const d = design(w, wiring === 'rule' ? { how: 'given', wiring: 'rule' } : {});
const run = begin({ ents: d.ents, gates: d.gates, work: w, belt: w.tools.belt, arms: job.arms, cycle: job.cycle, beltHop: w.tools.beltHop, pipeHop: w.tools.pipeHop });
run(20 * 3600); const sim = run(3600);
const m = d.ents.find((e) => e.kind === 'machine' && e.part === 0)!;
console.log(wiring, '돎', (100 * sim.use.get(m)!).toFixed(1), '없는 것', [...(sim.lack.get(m) ?? [])].map(([g, n]) => `${job.goods[g]} ${(100 * n).toFixed(1)}`).join(' · '));
const st = d.seats.find((x) => x.part.id === 0)!, b = st.block; console.log('자리', st.x, st.y, '옆', st.side, '크기', b.w, b.h);
// 기계 둘레를 그린다 대신 — 팔마다 어디서 무엇을 집나
for (const e of d.ents) if (e.kind === 'arm' && e.part === 0) console.log(`팔 (${e.x - m.x},${e.y - m.y}) ${'↑→↓←'[e.dir]} ${e.far ? '긴' : '짧은'} ${e.filter !== undefined ? '거름 ' + job.goods[e.filter] : ''} ${e.good !== undefined ? '냄 ' + job.goods[e.good] : ''}`);
// 기계 앞 벨트에서 레인마다 무엇이 얼마나 지나가나 — 한 틱씩 세지 않고, 칸마다 찬 자리를 1초마다 살핀다
const spots = run.spots(), near = new Map<string, Map<number, number>>(); let looks = 0;
for (let k = 0; k < 400; k++) { run.go(7); looks++; for (let i = 0; i < run.item.length; i++) { const v = run.item[i]; if (!v) continue; const x = spots[2 * i], y = spots[2 * i + 1]; if (!(x >= m.x - 3 && x < m.x + m.w + 3 && y >= m.y - 1 && y < m.y + m.h + 1)) continue; const lane = `${Math.floor(x)},${Math.floor(y)} ${(x % 1).toFixed(2)}/${(y % 1).toFixed(2)}`; void lane; const col = `${(x - m.x).toFixed(2)}`; const q = near.get(col) ?? new Map(); q.set(v - 1, (q.get(v - 1) ?? 0) + 1); near.set(col, q); } }
for (const [col, q] of [...near].sort((a, b) => Number(a[0]) - Number(b[0]))) { const s = [...q].filter(([, n]) => n > looks * 0.5); if (s.length) console.log(`열 ${col}`, s.map(([g, n]) => `${job.goods[g]} ${(n / looks).toFixed(1)}개`).join(' · ')); }
