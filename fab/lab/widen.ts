import { isFluid, machinesFor, placeOf, vanillaCatalog, type Catalog, type Recipe } from '../src/recipe/catalog';
import { toJob } from '../src/recipe/job';
import { kept, kitOf, modCatalog, type Kit } from './modset';
/**
 * 줄 표(3판)의 지금 범위를 하나씩 넓히면 받는 레시피가 얼마나 느나, 그리고 형태마다 몇 레시피를 받나: widen.ts [단계]
 * 범위 넷 — 머신 3×3(R16) · 받는 고체 재료 둘까지(R4) · 고체 산출 하나까지(R5) · 유체 없음(R10) — 가운데 푼 것마다 레시피를 센다.
 */
const kit = (process.argv[2] ?? 'high') as Kit;
const LIMIT: [string, (x: Look) => boolean][] = [['크기', (x) => x.w === 3 && x.h === 3], ['재료 수', (x) => x.ins <= 2], ['산출 수', (x) => x.outs <= 1], ['유체', (x) => x.wet === 0]];
interface Look { w: number; h: number; ins: number; outs: number; wet: number; /** 마주 보는 두 면마다 — 유체가 드나드는 칸을 뺀 빈칸 */ free: [number, number][] }
const look = (c: Catalog, r: Recipe): Look => {
  const place = placeOf(c, r), n = kitOf(c, kit, place, new Map([['x', r.name]])).machine.get(r.name), m = machinesFor(c, r, place).find((y) => y.name === n)!, solid = (l: Recipe['in']) => new Set(l.filter((x) => !isFluid(c, x.name)).map((x) => x.name)).size;
  const name = r.out[0].name, make = new Map([[name, r.name]]), t = toJob(c, { ...kitOf(c, kit, place, make), make, target: [{ name, rate: 1 }] }).work.tasks[0];
  const free = (s: number) => (s & 1 ? t.h : t.w) - new Set(t.ports.filter((p) => p.side === s && p.good >= 0).map((p) => p.at)).size;
  return { w: m.w, h: m.h, ins: solid(r.in), outs: solid(r.out), wet: [...r.in, ...r.out].filter((x) => isFluid(c, x.name)).length, free: [[free(0), free(2)], [free(1), free(3)]] };
};
const v = vanillaCatalog(), k = modCatalog(), sets: [string, Look[]][] = [['바닐라', [...v.recipes.values()].filter((r) => machinesFor(v, r).length).map((r) => look(v, r))], ['모드', kept(k).map((r) => look(k, r))]];
const tell = (f: (x: Look) => boolean) => sets.map(([t, l]) => { const n = l.filter(f).length; return `${t} ${String(n).padStart(4)}/${l.length} (${((100 * n) / l.length).toFixed(1)}%)`; }).join('   ');
console.log(`도구 단계 ${kit}\n■ 줄 표의 범위를 풀면`);
const masks = [...Array(16).keys()].map((mask) => ({ mask, free: LIMIT.filter((_, i) => mask & (1 << i)).map(([n]) => n), n: sets[1][1].filter((x) => LIMIT.every(([, f], i) => mask & (1 << i) || f(x))).length })).sort((a, b) => a.free.length - b.free.length || b.n - a.n);
for (const { mask, free } of masks) console.log(`푼 것: ${(free.join(' · ') || '없음').padEnd(24, ' ')} ${tell((x) => LIMIT.every(([, f], i) => mask & (1 << i) || f(x)))}`);
/**
 * 마주 보는 두 면에 줄이 몇까지 지나가나. 곧은 형태는 팔 길이의 가짓수만큼이다. 엮는 형태는 세로줄 하나를 줄 여럿이 나눠 쓴다. 줄마다 기계 한 대 앞에서 한 칸은
 * 땅 위에 있어야 하고, 땅 위의 토막은 두 칸(출구 · 입구)이다. 줄 둘은 기계의 경계에 토막을 걸쳐 기계마다 한 칸만 쓰고(하나는 홀수 번째 경계, 하나는 짝수 번째), 나머지는
 * 기계마다 두 칸을 쓴다. 칸 H 에 1 + 1 + 2(줄 − 2) 가 들어가므로 ⌊H/2⌋ + 1 줄이다. 5×5 의 세 줄은 놓아서 재 보았다(`boards/braid3.ts`). 지하벨트의 종류가 줄마다 달라야 한다는 것은 보지 않는다(위 끝).
 * 팔은 줄마다 적어도 하나 서고(벨트 하나에 재료가 둘이면 팔 하나가 둘을 다 집는다), 유체가 드나드는 칸에는 서지 못한다. 유체를 데려오는 관이 벨트를 건너는 일은 보지 않는다.
 */
const FORMS: [string, (cells: number) => number][] = [['곧게 · 긴팔 없음', () => 1], ['곧게 · 긴팔 있음', () => 2], ['엮음 · 긴팔 없음', (n) => Math.floor(n / 2) + 1], ['엮음 · 긴팔 있음', (n) => Math.floor(n / 2) + 2]];
const holds = (x: Look, two: boolean, lines: (cells: number) => number) => x.free.some(([a, b]) => (two ? Math.ceil(x.ins / 2) : x.ins) + x.outs <= Math.min(lines(a), a) + Math.min(lines(b), b));
console.log('■ 형태마다 받는 레시피(칸과 줄만 센 위 끝)');
for (const two of [false, true]) for (const [t, lines] of FORMS) console.log(`벨트 하나에 재료 ${two ? '둘까지' : '하나  '} · ${t}   ${tell((x) => holds(x, two, lines))}`);
