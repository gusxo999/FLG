import { appendFileSync, existsSync, readFileSync } from 'node:fs';
// 기존 앱의 시간 계산기 — 읽기만 한다
import { FlowSim } from '../../../src/analysis/flow/simulate';
import { cellsOfPlacements, gridFromPayload, prototypesOf, type LayoutLinkPayload, type Placement } from '../../../src/layoutLink/codec';
import type { Entity, Recipe } from '../../../src/types/gameData';
import { judge } from '../../src/check/judge';
import { design, type Design } from '../../src/layout/design';
import { loadsOf, sum } from '../../src/layout/work';
import { machinesFor, placeOf, vanillaCatalog } from '../../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Job, type Tier } from '../../src/recipe/job';
import { kept, kitOf, makeOf, modCatalog, type Kit } from '../modset';
import { reachingAll } from './reach';

/**
 * 내 배치를 **기존 앱의 시간 계산기**로 돌려 본다: cross.ts <갈래> 0 <간격> <단계> <깊이> <기계 수> [기록할 파일]
 *
 * 내가 만든 판정기로 내 배치를 판정하면 같은 오해를 두 번 할 수 있다. 기존 계산기는 따로 만들어졌고 게임에서 본 판과 견주어 온 것이다.
 * 낱개로 셈하고, 거기서 모자라면 양으로도 셈한다. 낱개 셈은 물건 하나가 설 빈틈이 있어야 놓는데, 게임은 더 좁은 틈에도 밀어 넣는다(변경 기록 0.16.25).
 * 그 계산기는 분배기를 곧은 벨트로 읽으므로 분배기가 없는 배치만 본다. 유체는 늘 있다고 놓는다.
 * `MOD=1` 이면 모드 레시피를 본다. 깊이는 0 · 1 · 2 로 적는다. 모드의 지하벨트는 기존 계산기가 짝을 찾는 여덟 칸보다 멀리 건너므로 그 상수만 늘린 사본으로 돌린다.
 * 기존 앱에는 인서터의 필터가 없어서, 팔마다 집을 물건을 정한 배치는 보지 않는다.
 * 제 양이 나오기까지 게임 시간으로 `MAX` 분(없으면 100)이 넘게 걸린 배치는 보지 않는다. 기록할 파일에 이미 있는 것은 건너뛴다.
 */
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
const mod = !!process.env.MOD, c = mod ? modCatalog() : vanillaCatalog(), Sim = mod ? (await reachingAll(40)).FlowSim : FlowSim;

/** 배치 → 기존 앱의 격자. 드나드는 벨트에는 무한상자와 팔을 단다 — 레인마다 하나씩 */
function gridOf(d: Design, job: Job) {
  const w = job.work, ents: Entity[] = [], recipes: Recipe[] = [], put: Placement[] = [], over: Record<string, { throughput: number }> = {};
  let id = 0;
  const proto = (e: Partial<Entity> & { name: string; type: string }) => ents.push({ id: ++id, localised_name: e.name, tile_width: 1, tile_height: 1, ...e } as Entity);
  const speed = w.tools.belt / 480;
  proto({ name: 'belt', type: 'transport-belt', belt_speed: speed });
  proto({ name: 'under', type: 'underground-belt', belt_speed: speed, max_underground_distance: w.tools.beltHop });
  proto({ name: 'chest', type: 'infinity-container' });
  const arm = (name: string, pick: number, drop: number, rate: number) => { proto({ name, type: 'inserter', inserter_pickup_position: { x: 0, y: -pick }, inserter_drop_position: { x: 0, y: drop }, inserter_rotation_speed: 0.04 } as never); over[name] = { throughput: rate }; };
  arm('near', 1, 1, (job.arms[0].stack * 60) / job.arms[0].ticks);
  arm('far', 2, 2, (job.arms[1].stack * 60) / job.arms[1].ticks);
  arm('port', 1, 1, 1000);
  w.tasks.forEach((t, i) => {
    proto({ name: `m${i}`, type: 'assembling-machine', tile_width: t.w, tile_height: t.h, crafting_speed: 1, crafting_categories: ['x'] });
    const line = (l: typeof t.takes) => l.map((f) => ({ name: `g${f.good}`, amount: (f.rate * job.cycle[i]) / 60, type: w.fluid[f.good] ? 'fluid' as const : 'item' as const }));
    recipes.push({ id: i + 1, name: `r${i}`, localised_name: `r${i}`, category: 'x', energy_required: job.cycle[i] / 60, ingredients: line(t.takes), products: line(t.gives), enabled: true } as Recipe);
  });
  const ins = d.gates.filter((g) => !g.out && !g.fluid).sort((a, b) => a.x - b.x), outs = d.gates.filter((g) => g.out && !g.fluid);
  if (ins.some((g) => g.dir !== 2)) throw new Error('들어오는 방향');
  const top = 3 * ins.length + 6, left = 6, at = (x: number, y: number) => ({ x: x + left, y: y + top });
  for (const e of d.ents) {
    const p = at(e.x, e.y);
    if (e.kind === 'machine') put.push({ ...p, name: `m${e.task}`, recipe: `r${e.task}` });
    else if (e.kind === 'belt') put.push({ ...p, name: 'belt', dir: (e.dir * 4) as never });
    else if (e.kind === 'ug') put.push({ ...p, name: 'under', dir: (e.dir * 4) as never, ug: e.io === 'in' ? 'input' : 'output' });
    else if (e.kind === 'arm') put.push({ ...p, name: e.far ? 'far' : 'near', dir: (((e.dir + 2) & 3) * 4) as never });
    else if (e.kind === 'splitter') throw new Error('분배기');
  }
  // 들어오는 벨트를 길이가 다르게 늘이고, 머리에서 오른 레인은 뒤에서 · 왼 레인은 옆에서 싣는다
  ins.forEach((g, i) => {
    const long = 1 + 3 * i, y0 = g.y - long, good = [`g${g.good}`];
    for (let k = 1; k <= long; k++) put.push({ ...at(g.x, g.y - k), name: 'belt', dir: 'S' });
    put.push({ ...at(g.x, y0 - 1), name: 'port', dir: 'N' }, { ...at(g.x, y0 - 2), name: 'chest', supply: good });
    put.push({ ...at(g.x - 1, y0), name: 'port', dir: 'W' }, { ...at(g.x - 2, y0), name: 'chest', supply: good });
  });
  for (const g of outs) {
    const p = at(g.x, g.y), [dx, dy] = [DX[g.dir], DY[g.dir]];
    put.push({ x: p.x + dx, y: p.y + dy, name: 'belt', dir: (g.dir * 4) as never });
    put.push({ x: p.x + 2 * dx, y: p.y + 2 * dy, name: 'port', dir: (((g.dir + 2) & 3) * 4) as never }, { x: p.x + 3 * dx, y: p.y + 3 * dy, name: 'chest', sink: true });
  }
  const payload: LayoutLinkPayload = { v: 1, entities: ents, recipes, cells: [], inserterOverrides: over }, look = prototypesOf(payload);
  const { cells, problems } = cellsOfPlacements(put, look.entityMap);
  if (problems.length) throw new Error(problems[0]);
  return { grid: gridFromPayload({ ...payload, cells }), ctx: { ...look, inserterOverrides: over, interiorBbox: null }, task: (name: string) => Number(name.slice(1)), left, top };
}

/** 기존 계산기로 — 원하는 물건이 얼마나 나오나 */
function theirs(d: Design, job: Job, limit: number, unit: 'items' | 'amount' = 'items') {
  const { grid, ctx, task, left, top } = gridOf(d, job), slow = Math.max(60, ...job.cycle), win = Math.max(3 * 3600, Math.ceil(20 * slow));
  const sim = new Sim(grid, ctx, { unit, window: win / 60 }), want = job.work.want;
  let best = -1, still = 0, minutes = 0, done = 0;
  for (;;) {
    for (let i = 0; i < win; i++) sim.step();
    minutes += win / 3600;
    const got = want.map(() => 0);
    for (const m of sim.result().machines) want.forEach((x, k) => { for (const f of job.work.tasks[task(m.recipe!)].gives) if (f.good === x.good) got[k] += m.u * f.rate; });
    done = Math.min(...want.map((x, k) => got[k] / x.rate));
    if (done > best + 0.004) { best = done; still = 0; } else still++;
    if (done >= 0.99 || minutes >= limit || still >= 6) break;
  }
  const br = sim.g.breaks, use = new Map(sim.result().machines.map((m) => [`${m.x - left},${m.y - top}`, m]));
  return { use, done, minutes, dead: br.deadArms.length, headOn: br.headOn.length };
}

const [from, , by] = process.argv.slice(2, 5).map(Number), [tier, depth, size, file] = process.argv.slice(5);
const t9 = performance.now(), limit = Number(process.env.S ?? 60) * 1000;
const list = (mod ? kept(c) : [...c.recipes.values()].filter((r) => machinesFor(c, r).length)).sort((a, b) => (a.name < b.name ? -1 : 1));
const had = new Set(file && existsSync(file) ? readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return `${r.tier}|${r.depth}|${r.recipe}`; }) : []);
for (let i = from; i < list.length; i += by) {
  const r = list[i], name = ((mod && r.out.find((x) => !r.in.some((y) => y.name === x.name))) || r.out[0]).name;
  if ((process.env.ONLY && r.name !== process.env.ONLY) || had.has(`${tier}|${depth}|${r.name}`)) continue;
  if (performance.now() - t9 > limit) { console.log('@안함', r.name); continue; }
  const make = mod ? makeOf(c, r, name, Number(depth)) : defaultMake(c, [name], depth as Depth); make.set(name, r.name);
  const s = { ...(mod ? kitOf(c, tier as Kit, placeOf(c, r), make) : tierSettings(c, tier as Tier, make)), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work);
  if (!l) { console.log('@고리'); continue; }
  const job = toJob(c, { ...s, target: [{ name, rate: Number(size) / sum(l) }] }), w = job.work;
  // 제 산출을 다시 받거나 고체를 둘 내는 일은 기존 계산기가 다루지 않는다(처음 한 번 넣어 주는 것 · 거르는 팔)
  if (w.tasks.some((t) => t.gives.filter((f) => !w.fluid[f.good]).length > 1 || t.gives.some((f) => t.takes.some((g) => g.good === f.good)))) { console.log('@못 봄'); continue; }
  if (w.want.every((x) => w.fluid[x.good]) && w.tasks.every((t) => t.gives.every((f) => w.fluid[f.good]))) { console.log('@유체만'); continue; }
  try {
    const d = design(w);
    if (d.ents.some((e) => e.kind === 'splitter')) { console.log('@분배기'); continue; }
    if (d.ents.some((e) => e.kind === 'arm' && e.filter !== undefined)) { console.log('@거르는 팔'); continue; }
    const mine = judge(d, w, { arms: job.arms, cycle: job.cycle });
    if (mine.minutes > Number(process.env.MAX ?? 100)) { console.log('@오래 걸림'); continue; }
    const t0 = performance.now(), most = Math.max(30, 3 * mine.minutes), it = theirs(d, job, most), amount = it.done < 0.99 ? theirs(d, job, most, 'amount').done : undefined;
    const row = { recipe: r.name, tier, depth, machines: d.ents.filter((e) => e.kind === 'machine').length, mine: Math.min(...mine.goods.map((g) => g.got / g.want)), ok: mine.ok, minutes: mine.minutes, theirs: it.done, amount, theirMinutes: it.minutes, dead: it.dead, headOn: it.headOn, ms: Math.round(performance.now() - t0) };
    if (process.env.DETAIL) for (const e of d.ents) if (e.kind === 'machine') {
      const m = it.use.get(`${e.x},${e.y}`)!, p = (v?: number) => ((v ?? 0) * 100).toFixed(0).padStart(3);
      console.log(`묶음 ${e.part} 일 ${e.task} (${e.x},${e.y}) 내 판정 돎 ${p(mine.sim.use.get(e))} 없음 ${p(mine.sim.starved.get(e))} 막힘 ${p(mine.sim.blocked.get(e))} | 기존 돎 ${p(m.u)} 없음 ${p(m.starved)} 막힘 ${p(m.outputFull)}`);
    }
    if (it.done < 0.99 || !mine.ok || it.dead || it.headOn) console.log('다름', JSON.stringify(row));
    console.log(it.done >= 0.99 ? '@둘 다 채움' : amount! >= 0.99 ? '@기존의 낱개 셈만 모자람' : '@기존은 모자람');
    if (file) appendFileSync(file, JSON.stringify(row) + '\n');
  } catch (e) { console.log('@오류', r.name, (e as Error).message); }
}
