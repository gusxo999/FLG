import { writeFileSync } from 'node:fs';
import { beltRate, isFluid, machinesFor, placeOf, vanillaCatalog, type Catalog, type Recipe } from '../src/recipe/catalog';
import { kept, kitOf, modCatalog, type Kit } from './modset';
/**
 * 기존 앱의 줄 표가 받는 값 — 부모 레시피와 그 고체 재료를 만드는 자식 레시피의 쌍마다 — 을 바닐라와 모드에서 센다: table.ts 0 0 1 [단계]
 * `OUT` 을 주면 모드의 쌍을 그 파일에 적는다 — `boards/count.ts` 가 기존 앱의 셈에 넣어 본다.
 * 줄 표의 셈이 읽는 것은 자식 수 M · 자식 한 대가 내는 양 p · 부모 수 N · 부모 한 대가 받는 양 d · 줄 상한(벨트의 반)뿐이다.
 */
const kit = (process.argv[5] ?? 'high') as Kit;
interface Pair { d: number; p: number; cap: number; pw: string; cw: string; outs: number; both: boolean; wet: boolean; self: boolean; shared: number }
const sets: [string, Pair[], number, number, number][] = [];
for (const [title, c, list] of [['바닐라', vanillaCatalog(), null], ['모드', modCatalog(), null]] as [string, Catalog, null][]) {
  void list;
  const rs = title === '바닐라' ? [...c.recipes.values()].filter((r) => machinesFor(c, r).length) : kept(c), pairs: Pair[] = [];
  let away = 0, dug = 0, items = 0;
  for (const r of rs) {
    const place = placeOf(c, r), speed = (x: Recipe) => { const s = kitOf(c, kit, place, new Map([['x', x.name]])), m = machinesFor(c, x, place).find((y) => y.name === s.machine.get(x.name))!; return { m, cap: beltRate(s.belt) / 2 }; };
    const { m, cap } = speed(r);
    for (const x of r.in) {
      if (isFluid(c, x.name)) continue;
      items++;
      const all = c.makers.get(x.name) ?? [], k = all.find((y) => machinesFor(c, y, place).length && !y.in.some((i) => i.name === x.name) && y.name !== r.name);
      if (c.raw.has(x.name)) { dug++; continue; }
      if (!k) { if (all.length) away++; else dug++; continue; }
      const q = speed(k).m, out = k.out.find((o) => o.name === x.name)!;
      const solid = k.out.filter((o) => !isFluid(c, o.name)).length;
      pairs.push({ d: (x.amount * m.speed) / r.time, p: (out.amount * q.speed) / k.time, cap, pw: `${m.w}×${m.h}`, cw: `${q.w}×${q.h}`, outs: solid, both: solid > 1, wet: [...k.in, ...k.out].some((o) => isFluid(c, o.name)), self: r.out.some((o) => o.name === x.name), shared: 0 });
    }
  }
  sets.push([title, pairs, away, dug, items]);
}
const line = (name: string, f: (x: Pair) => boolean) => console.log(name.padEnd(40, ' '), sets.map(([t, l]) => { const k = l.filter(f).length; return `${t} ${k}/${l.length} (${((100 * k) / l.length).toFixed(1)}%)`; }).join('   '));
console.log(`도구 단계 ${kit}`);
for (const [t, l, away, dug, items] of sets) console.log(`${t}: 레시피가 받는 고체 재료 ${items} · 안에서 만드는 자식 레시피가 있는 쌍 ${l.length} · 다른 땅에서만 만드는 것 ${away} · 캐거나 만드는 레시피가 없는 것 ${dug}`);
line('부모 한 대가 줄 하나보다 많이 받는다', (x) => x.d > x.cap + 1e-9);
line('자식 한 대가 줄 하나보다 많이 낸다', (x) => x.p > x.cap + 1e-9);
line('자식의 산출이 하나다(R5)', (x) => !x.both);
line('부모와 자식의 머신 크기가 같다', (x) => x.pw === x.cw);
line('둘 다 3×3 이다(R16)', (x) => x.pw === '3×3' && x.cw === '3×3');
// 한 끝에 12 대까지 — 부모 N 대에 자식 M = ⌈N·d/p⌉ 대
const most = (x: Pair, lim: number) => { let n = 0; for (let k = 1; k <= lim; k++) if (Math.ceil((k * x.d) / x.p - 1e-9) <= lim) n = k; return n; };
line('한 끝 12 대 안에 부모 한 대라도 든다', (x) => most(x, 12) >= 1);
line('한 끝 12 대 안에 부모 두 대 이상 든다', (x) => most(x, 12) >= 2);
line('부모 8 대 · 자식 8 대 안에 부모 두 대 이상(R6)', (x) => most(x, 8) >= 2);
line('부모 한 대에 자식이 12 대 넘게 든다', (x) => x.d / x.p > 12);
line('자식 한 대가 부모 12 대 넘게 먹인다', (x) => x.p / x.d > 12);
for (const [t, l] of sets) {
  const q = (f: (x: Pair) => number) => { const v = l.map(f).sort((a, b) => a - b); return [0.05, 0.25, 0.5, 0.75, 0.95].map((k) => v[Math.floor(k * (v.length - 1))].toFixed(2)).join(' · '); };
  console.log(`□ ${t} — 부모 한 대에 드는 자식 수(5 · 25 · 50 · 75 · 95%) ${q((x) => x.d / x.p)} · 부모 한 대가 받는 양 ÷ 줄 상한 ${q((x) => x.d / x.cap)}`);
}

if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(sets[1][1].map((x) => ({ d: x.d, p: x.p, cap: x.cap, n: most(x, 12) }))));
