import { machinesFor, placeOf } from '../src/recipe/catalog';
import { holes } from '../src/recipe/job';
import { kept, kitOf, modCatalog, type Kit } from './modset';
/** 두 방향 다 옆면에 유체 자리가 걸리는 기계 — 자리의 모양마다 레시피 수와, 상자를 다른 것으로 고르면 한 축으로 모이는지: sides.ts [단계] */
const c = modCatalog(process.env.DATA), l = kept(c), kit = (process.argv[2] ?? 'high') as Kit, shape = new Map<string, { n: number; free: number; ex: string }>();
let bad = 0, freed = 0;
for (const r of l) {
  const place = placeOf(c, r), name = kitOf(c, kit, place, new Map([['x', r.name]])).machine.get(r.name), m = machinesFor(c, r, place).find((x) => x.name === name)!, used = holes(c, r, m).filter((h) => h.name !== null);
  const v = used.some((h) => h.side === 'n' || h.side === 's'), hz = used.some((h) => h.side === 'e' || h.side === 'w');
  if (!v || !hz) continue;
  bad++;
  // 받는 유체가 하나면 어느 받는 상자든, 내는 유체가 하나면 어느 내는 상자든 고를 수 있다고 볼 때
  const pick = (role: 'in' | 'out') => { const u = used.filter((h) => h.role === role); return u.length === 1 ? m.ports.filter((p) => p.role === role && !p.spare).map((p) => [p.side]) : u.length ? [u.map((h) => h.side)] : [[]]; };
  const ok = pick('in').some((a) => pick('out').some((b) => { const s = [...a, ...b]; return s.every((x) => x === 'n' || x === 's') || s.every((x) => x === 'e' || x === 'w'); }));
  if (ok) freed++;
  const key = `${m.name} ${m.w}x${m.h} ` + m.ports.map((p) => { const h = used.find((u) => u.side === p.side && u.x === p.x); return `${p.side}${((p.side === 'n' || p.side === 's' ? m.w : m.h) - 1) / 2 + p.x}${p.role === 'in' ? 'i' : 'o'}${h ? '*' : p.spare ? '-' : ''}`; }).sort().join(' ');
  const s = shape.get(key) ?? { n: 0, free: 0, ex: r.name };
  s.n++; if (ok) s.free++; shape.set(key, s);
}
console.log('옆면이 걸리는 레시피', bad, '상자를 고르면 풀리는 것', freed);
for (const [k, s] of [...shape].sort((a, b) => b[1].n - a[1].n)) console.log(String(s.n).padStart(3), String(s.free).padStart(3), k, '|', s.ex);
