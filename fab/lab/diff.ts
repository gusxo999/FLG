import { readFileSync } from 'node:fs';
/** 두 결과 파일을 레시피마다 견준다: diff.ts <옛 것> <새 것> — 상태가 바뀐 것과, 두 쪽에 다 있는 것의 크기 · 줄 · 덮은 비율 */
interface Row { recipe: string; tier: string; depth: string | number; state: string; islands?: number; core?: number; w?: number; h?: number; nets?: number; got?: number; low?: number; machines?: number; parts?: number; fault?: unknown; crowd?: number }
const read = (f: string) => new Map(readFileSync(f, 'utf8').trim().split('\n').map((x) => JSON.parse(x) as Row).map((r) => [`${r.recipe} ${r.tier} ${r.depth}`, r]));
const [a, b] = [read(process.argv[2]), read(process.argv[3])], both = [...b.keys()].filter((k) => a.has(k));
const count = (l: Row[]) => { const m = new Map<string, number>(); for (const r of l) m.set(r.state, (m.get(r.state) ?? 0) + 1); return [...m].sort((x, y) => y[1] - x[1]).map(([k, n]) => `${k} ${n}`).join(' · '); };
console.log(`옛 ${a.size} (${count([...a.values()])}) · 새 ${b.size} (${count([...b.values()])}) · 두 쪽에 다 있는 것 ${both.length}`);
const mid = (v: number[]) => { const s = v.filter((x) => Number.isFinite(x)).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
for (const [t, m] of [['옛', a], ['새', b]] as [string, Map<string, Row>][]) {
  const l = both.map((k) => m.get(k)!).filter((r) => r.w), row = l.filter((r) => !r.islands), isl = l.filter((r) => r.islands);
  const say = (x: Row[]) => `${x.length}개 · 덮은 비율 ${(100 * mid(x.map((r) => r.core! / (r.w! * r.h!)))).toFixed(1)}% · 밖으로 나가는 줄 ${mid(x.map((r) => r.nets!))} · 넓이 ${mid(x.map((r) => r.w! * r.h!))}`;
  console.log(`${t}: 줄로 선 것 ${say(row)}\n    외딴 기계가 있는 것 ${say(isl)}`);
}
const same = both.filter((k) => a.get(k)!.state === '좋음' && b.get(k)!.state === '좋음'), ar = (r: Row) => r.w! * r.h!;
const r = same.map((k) => ar(b.get(k)!) / ar(a.get(k)!)).sort((x, y) => x - y);
console.log(`둘 다 좋은 것 ${same.length} — 새 넓이 ÷ 옛 넓이: 같음 ${r.filter((x) => Math.abs(x - 1) < 1e-9).length} · 줄어듦 ${r.filter((x) => x < 1 - 1e-9).length} · 늘어남 ${r.filter((x) => x > 1 + 1e-9).length} · 5·50·95% ${[0.05, 0.5, 0.95].map((q) => r[Math.floor(q * (r.length - 1))]?.toFixed(2)).join(' · ')}`);
for (const k of both) { const x = a.get(k)!, y = b.get(k)!; if (x.state !== y.state) console.log(`${x.state} → ${y.state}  ${k}  ${x.got ? (100 * x.got).toFixed(1) : '-'} → ${y.got ? (100 * y.got).toFixed(1) : '-'}%  ${x.w}×${x.h} → ${y.w}×${y.h}`); }
for (const [k, y] of b) if (y.state !== '좋음' && !a.has(k)) console.log(`(새로) ${y.state}  ${k}  ${y.got ? (100 * y.got).toFixed(1) : '-'}%  ${JSON.stringify(y.fault ?? '')}`);
