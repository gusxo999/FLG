import { readFileSync } from 'node:fs';
import { rowBlock, type Block, type Ent } from '../src/layout/block';
import { cut } from '../src/layout/cut';
import { plansOf, type Plan } from '../src/layout/face';
import type { Seat } from '../src/layout/place';
import { layByRule } from '../src/layout/rule';
import { loadsOf, sum, up } from '../src/layout/work';
import { machinesFor, vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Job, type Tier } from '../src/recipe/job';
/**
 * 세 기준으로 배치를 잰다 — 바깥과 잇는 벨트의 수 · 크기 · 자원.
 *   three.ts exits [결과 파일]                       바깥과 잇는 벨트의 수를, 물건마다 *양 ÷ 벨트 한 줄* 을 올림한 하한과 견준다
 *   three.ts forms <단계> <기계 수들> [i n]           묶음 하나를 지을 수 있는 꼴을 모두 끝까지 지어, 크기와 자원에서 가장 좋은 꼴을 견준다(레시피를 n 갈래로 나눈 것 가운데 i)
 */
const c = vanillaCatalog(), what = process.argv[2];

// ── 자원 — 놓는 것 하나를 원석으로 풀어 센다 ─────────────────────────────────
const memo = new Map<string, Map<string, number>>();
function raw(name: string, path = new Set<string>()): Map<string, number> {
  const had = memo.get(name); if (had) return had;
  const rn = defaultMake(c, [name], 'raw').get(name), r = ['iron-ore', 'copper-ore', 'coal', 'stone', 'wood', 'water', 'crude-oil'].includes(name) ? undefined : c.recipes.get(rn ?? ''), out = new Map<string, number>();
  if (!r || path.has(name)) return new Map([[name, 1]]);
  path.add(name);
  const made = r.out.find((x) => x.name === name)!.amount;
  for (const x of r.in) for (const [k, v] of raw(x.name, path)) out.set(k, (out.get(k) ?? 0) + (v * x.amount) / made);
  path.delete(name);
  memo.set(name, out);
  return out;
}
const FLUID = new Set(['water', 'crude-oil', 'heavy-oil', 'light-oil', 'petroleum-gas']);
/** 원석의 값을 더한 것. `weight` 에 없으면 1, 유체는 0 */
const price = (name: string, weight: Record<string, number> = {}): number => sum([...raw(name)].map(([k, v]) => (FLUID.has(k) ? 0 : v * (weight[k] ?? 1))));

const jobOf = (name: string, recipe: string, tier: Tier, depth: Depth, rate: number): Job => {
  const make = defaultMake(c, [name], depth); make.set(name, recipe);
  return toJob(c, { ...tierSettings(c, tier, make), make, target: [{ name, rate }] });
};

if (what === 'exits') {
  const rows = readFileSync(process.argv[3] ?? 'lab/out/all.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((x) => x.w), tot = new Map<string, Record<string, number>>();
  const extra: number[] = [], lane: number[] = [];
  for (const x of rows) {
    const name = c.recipes.get(x.recipe)!.out[0].name, { work: w } = jobOf(name, x.recipe, x.tier, x.depth, x.rate), n = cut(w), B = w.tools.belt;
    const got = { in: 0, out: 0 }, flow = { in: new Map<number, number>(), out: new Map<number, number>() };
    for (const e of n.nets) if (!e.fluid) for (const [side, l] of [['in', e.from], ['out', e.to]] as const) if (l.includes('edge')) got[side]++;
    // 물건마다 드나드는 양 — 들어오는 것은 쓰는 만큼, 나가는 것은 시킨 만큼과 남는 부산물
    const load = w.tasks.map((_, t) => sum(n.parts.filter((p) => p.task === t).map((p) => p.load)));
    w.fluid.forEach((wet, g) => {
      if (wet) return;
      const used = sum(w.tasks.map((t, i) => load[i] * sum(t.takes.filter((f) => f.good === g).map((f) => f.rate)))), made = sum(w.tasks.map((t, i) => load[i] * sum(t.gives.filter((f) => f.good === g).map((f) => f.rate))));
      if (used - made > 1e-6) flow.in.set(g, used - made); if (made - used > 1e-6) flow.out.set(g, made - used);
    });
    const low = { in: 0, out: 0 }, half = { in: 0, out: 0 };
    for (const side of ['in', 'out'] as const) for (const v of flow[side].values()) { low[side] += up(v / B); half[side] += up(v / (B / 2)); }
    for (const key of ['모두', `${x.tier}/${x.depth}`]) {
      const s = tot.get(key) ?? { n: 0, in: 0, inLow: 0, inHalf: 0, out: 0, outLow: 0, outHalf: 0, best: 0, bestHalf: 0 }; tot.set(key, s);
      s.n++; s.in += got.in; s.out += got.out; s.inLow += low.in; s.outLow += low.out; s.inHalf += half.in; s.outHalf += half.out;
      if (got.in + got.out <= low.in + low.out) s.best++; if (half.in + half.out <= low.in + low.out) s.bestHalf++;
    }
    if (low.in + low.out) { extra.push((got.in + got.out) / (low.in + low.out)); lane.push((half.in + half.out) / (low.in + low.out)); }
  }
  for (const [k, s] of tot) console.log(`${k} ${s.n}개 · 들어오는 벨트 ${s.in} / 하한 ${s.inLow} · 나가는 벨트 ${s.out} / 하한 ${s.outLow} · 합 ${((s.in + s.out) / (s.inLow + s.outLow)).toFixed(3)}배 · 하한과 같은 배치 ${s.best} · 레인 하나씩만 쓰면 ${s.inHalf + s.outHalf} (${((s.inHalf + s.outHalf) / (s.inLow + s.outLow)).toFixed(3)}배, 하한과 같은 배치 ${s.bestHalf})`);
  const at = (l: number[], q: number) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))].toFixed(2);
  for (const [k, l] of [['이 앱', extra], ['레인 하나씩', lane]] as const) console.log(`배치마다의 비(고체가 드나드는 ${l.length}개) — ${k} 가운데 ${at(l, 0.5)} · 80% ${at(l, 0.8)} · 90% ${at(l, 0.9)} · 최대 ${at(l, 1)}`);
}

if (what === 'forms') {
  const tier = process.argv[3] as Tier, sizes = process.argv[4].split(',').map(Number), [i0, n0] = (process.argv.slice(5, 7).length === 2 ? process.argv.slice(5, 7) : [0, 1]).map(Number);
  const list = [...c.recipes.values()].filter((r) => machinesFor(c, r).length).filter((_, i) => i % n0 === i0);
  for (const r of list) for (const size of sizes) {
    const name = r.out[0].name, { work: w, names } = jobOf(name, r.name, tier, 'one', 1), l = loadsOf(w); if (!l) continue;
    const j = jobOf(name, r.name, tier, 'one', size / l[0]), net = cut(j.work); if (net.parts.length !== 1) continue; // 묶음 하나로 되는 크기만
    const part = net.parts[0], forms: { sig: string; use: number; w: number; h: number; ore: number; core: number; ug: number; long: number; arms: number; belts: number; machines: number }[] = [];
    const named = { machine: names.tasks[0].machine, belt: names.belt, ug: names.underground, splitter: names.splitter, pipe: names.pipe, ptg: names.ptg, pole: names.pole };
    const shapes = plansOf(j.work.tasks[0], j.work.fluid, j.work.tools).filter((p) => p.most >= part.load * (1 - 1e-9)), sigOf = (p: Plan) => `${p.turned}|${[p.X, p.Y].map((f) => f.lines.map((q) => `${q.dir === 'in' ? 'i' : 'o'}${q.b === null ? 1 : 2}`).join('')).join('/')}`;
    for (const plan of shapes) for (let R = 1; R <= 10; R++) for (const phase of [0, 1] as const) for (const gap of [0, 1, 2] as const) {
      const b: Block | null = rowBlock(j.work, part.task, part.load, { plan, rows: R, phase, gap }); if (!b) continue;
      const seat: Seat = { part, block: b, side: 1, x: 0, y: 0 };
      let laid: ReturnType<typeof layByRule>; try { laid = layByRule(j.work, net, { left: [], right: [seat], wl: 0, wr: b.depth + b.w + b.tail, h: b.h, crowd: net.nets.length, cost: 0 }); } catch { continue; } if (!laid) continue;
      const d = laid;
      const k = (f: (e: Ent) => boolean) => d.ents.filter(f).length;
      forms.push({ sig: `${sigOf(plan)}|${R}|${phase}|${gap}`, use: plan.use, w: d.w, h: d.h, machines: k((e) => e.kind === 'machine'), ug: k((e) => e.kind === 'ug'), belts: k((e) => e.kind === 'belt'), arms: k((e) => e.kind === 'arm'), long: k((e) => e.kind === 'arm' && !!e.far),
        core: k((e) => e.kind === 'machine') * price(named.machine), ore: sum(d.ents.map((e) => price(e.kind === 'arm' ? (e.far ? names.far : names.near) : named[e.kind]))) });
      break;
    }
    console.log(JSON.stringify({ recipe: r.name, tier, size, goods: r.in.length + r.out.length, forms }));
  }
}
