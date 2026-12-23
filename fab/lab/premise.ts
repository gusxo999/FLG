import { readFileSync } from 'node:fs';
import { plansOf } from '../src/layout/face';
import { islandUse } from '../src/layout/island';
import { beltRate, isFluid, machinesFor, placeOf, vanillaCatalog, type Catalog, type Recipe } from '../src/recipe/catalog';
import { toJob, type Settings } from '../src/recipe/job';
import { kept, kitOf, modCatalog, type Kit } from './modset';
/**
 * 배치 방법이 기대는 전제가 레시피마다 맞는가를 센다 — 바닐라와 모드를 같은 셈으로 견준다: premise.ts 0 0 1 [단계]
 * 레시피 하나 = 머신 한 대가 받고 내는 것. 사슬(안에서 만드는 재료)은 `loops.ts` 가 따로 센다.
 */
const kit = (process.argv[5] ?? 'high') as Kit;
interface Look { r: Recipe; ins: number; outs: number; fin: number; fout: number; w: number; h: number; sides: number; plans: number; top: number; least: number; most: number; wide: number; prob: boolean; self: boolean; mix: number; stay: number; island: number; lines: number; ports: boolean }
function look(c: Catalog, r: Recipe, raw: Map<string, { products: { name: string; probability?: number; amount_min?: number; amount_max?: number }[] }>, s: Omit<Settings, 'target' | 'make'>): Look {
  const name = r.out[0].name, { work } = toJob(c, { ...s, make: new Map([[name, r.name]]), target: [{ name, rate: 1 }] }), t = work.tasks[0], solid = (l: typeof t.takes) => l.filter((f) => !work.fluid[f.good]);
  const used = t.ports.filter((p) => p.good >= 0), axis = new Set(used.map((p) => p.side & 1)), plans = plansOf(t, work.fluid, work.tools), io = [...solid(t.takes), ...solid(t.gives)].map((f) => f.rate), lane = work.tools.belt / 2;
  const p = raw.get(r.name)?.products ?? [];
  return { r, ins: solid(t.takes).length, outs: solid(t.gives).length, fin: t.takes.length - solid(t.takes).length, fout: t.gives.length - solid(t.gives).length, w: t.w, h: t.h, sides: new Set(used.map((x) => x.side)).size, plans: plans.length, top: Math.max(0, ...plans.map((x) => x.use)), most: Math.max(0, ...plans.map((x) => x.most)), least: Math.min(Infinity, ...io) / lane, wide: Math.max(0, ...io) / lane, prob: p.some((x) => (x.probability ?? 1) < 1 || (x.amount_max ?? 0) !== (x.amount_min ?? 0)), self: r.in.some((x) => r.out.some((y) => y.name === x.name)), mix: axis.size, stay: r.in.filter((x) => r.out.some((y) => y.name === x.name)).length, island: islandUse(t, work.fluid, work.tools), lines: solid(t.gives).length + Math.ceil(solid(t.takes).length / 2), ports: used.length > 0 };
}
const sets: [string, Catalog, Look[]][] = [];
for (const [title, c, data, list] of [['바닐라', vanillaCatalog(), 'base', null], ['모드', modCatalog(), 'k2se', null]] as [string, Catalog, string, null][]) {
  void list;
  const raw = new Map((JSON.parse(readFileSync(`data/local/${data}-export.json`, 'utf8')).recipes as { name: string; products: never[] }[]).map((r) => [r.name, { products: Array.isArray(r.products) ? r.products : [] }]));
  const rs = title === '바닐라' ? [...c.recipes.values()].filter((r) => machinesFor(c, r).length) : kept(c);
  sets.push([title, c, rs.map((r) => { const place = placeOf(c, r), s = kitOf(c, kit, place, new Map([['x', r.name]])); return look(c, r, raw, s); })]);
}
const line = (name: string, f: (x: Look) => boolean, of: (x: Look) => boolean = () => true) => console.log(name.padEnd(34, ' '), sets.map(([t, , l]) => { const all = l.filter(of), k = all.filter(f).length; return `${t} ${k}/${all.length} (${all.length ? ((100 * k) / all.length).toFixed(1) : 0}%)`; }).join('   '));
console.log(`도구 단계 ${kit} · 벨트 ${sets.map(([t, c]) => `${t} ${beltRate(kitOf(c, kit, 'land', new Map()).belt)}/s`).join(' · ')}`);
console.log('■ 묶음을 줄지어 놓는 방법의 전제');
line('유체 자리가 한 축(위아래)에만', (x) => x.mix <= 1, (x) => x.ports);
line('고체 산출 + 재료의 짝 ≤ 4줄', (x) => x.lines <= 4);
line('줄지어 놓는 꼴이 있다', (x) => x.plans > 0);
line('  그 꼴로 100% 돈다', (x) => x.top > 1 - 1e-6);
line('한 묶음에 기계 두 대 이상', (x) => x.most >= 2, (x) => x.plans > 0);
line('줄지을 수 없는 것 — 유체 자리 때문', (x) => !x.plans && x.mix > 1);
line('줄지을 수 없는 것 — 줄 수 때문', (x) => !x.plans && x.lines > 4);
line('줄지을 수 없는 것 — 그 밖', (x) => !x.plans && x.mix <= 1 && x.lines <= 4);
line('  따로 놓으면 돈다', (x) => x.island > 0, (x) => !x.plans);
line('  따로 놓으면 100% 돈다', (x) => x.island > 1 - 1e-6, (x) => !x.plans);
console.log('■ 줄 표(3판)의 전제');
line('고체 산출이 하나 이하 (R5)', (x) => x.outs <= 1);
line('받는 고체 재료가 하나나 둘 (R4)', (x) => x.ins <= 2);
line('유체가 없다 (R10)', (x) => x.fin + x.fout === 0);
line('머신이 3×3 (R16)', (x) => x.w === 3 && x.h === 3);
line('셋 다 (R4 · R5 · R10)', (x) => x.outs <= 1 && x.ins <= 2 && x.fin + x.fout === 0);
line('  머신 크기까지', (x) => x.outs <= 1 && x.ins <= 2 && x.fin + x.fout === 0 && x.w === 3 && x.h === 3);
line('드나드는 고체 종류 ≤ 한 면의 칸 (C5)', (x) => x.ins <= x.w);
line('한 대가 레인 하나보다 많이 (R17)', (x) => x.wide > 1, (x) => x.ins + x.outs > 0);
console.log('■ 레시피의 성질');
line('산출이 확률이거나 들쭉날쭉', (x) => x.prob);
line('재료가 산출로 되돌아온다', (x) => x.self);
line('산출이 둘 이상(유체 포함)', (x) => x.outs + x.fout >= 2);
line('유체를 쓴다', (x) => x.fin + x.fout > 0);
for (const [t, c, l] of sets) {
  const h = (f: (x: Look) => number | string) => { const m = new Map<string, number>(); for (const x of l) m.set(String(f(x)), (m.get(String(f(x))) ?? 0) + 1); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => `${k}:${n}`).join(' '); };
  console.log(`□ ${t} — 고체 재료 ${h((x) => x.ins)} · 고체 산출 ${h((x) => x.outs)} · 유체 ${h((x) => x.fin + x.fout)} · 크기 ${h((x) => `${x.w}×${x.h}`)} · 유체 자리의 면 수 ${h((x) => x.sides)}`);
  const why = new Map<string, number>(); for (const x of l.filter((x) => !x.plans)) { const { machine } = toJob(c, { ...kitOf(c, kit, placeOf(c, x.r), new Map([['x', x.r.name]])), make: new Map([[x.r.out[0].name, x.r.name]]), target: [{ name: x.r.out[0].name, rate: 1 }] }).tasks[0]; const k = `${machine.name} ${x.w}×${x.h}`; why.set(k, (why.get(k) ?? 0) + 1); }
  console.log(`   줄지을 수 없는 레시피의 머신: ${[...why].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · ')}`);
}
void isFluid;
