import { guessArms, judge } from '../src/check/judge';
import { design } from '../src/layout/design';
import { randomJob } from '../src/layout/random';
/** 지어낸 일감을 배치하고 판정한다: fuzz.ts <처음> <끝> <간격> [자세히] [크기]. `WIRING=rule` 이면 묶음 밖을 찾지 않고 규칙으로, `WILD=1` 이면 산출이 많고 유체가 네 면으로 드나드는 일감으로 짓는다 */
const [a, b, by, show, size] = process.argv.slice(2).map(Number);
const t9 = performance.now(), sec = (t: number) => (t / 1000).toFixed(1);
for (let seed = a; seed <= b; seed += by || 1) {
  if (performance.now() - t9 > Number(process.env.ROOM ?? 38) * 1000) { console.log(`안함 ${seed}`); continue; }
  const { work: w, cycle } = randomJob(seed, size || 6, !!process.env.WILD), t0 = performance.now();
  try {
    const d = design(w, process.env.WIRING === 'rule' ? { how: 'given', wiring: 'rule' } : {}), t1 = performance.now(), v = judge(d, w, { arms: guessArms(w), cycle }), t2 = performance.now();
    const k = new Map<string, number>(); for (const f of v.faults) k.set(f.rule, (k.get(f.rule) ?? 0) + 1);
    const how = v.faults.length ? '규칙' : v.ok ? '좋음' : '모자람';
    if (show || !v.ok || t2 - t0 > 9000) console.log(`${how} ${seed}: 묶음 ${d.net.parts.length} ${d.w}x${d.h} 통로 ${d.channel.w}/${d.crowd} 시도 ${d.tries} 배치 ${sec(t1 - t0)}s 판정 ${sec(t2 - t1)}s 게임 ${v.minutes.toFixed(0)}분`, how === '좋음' ? '' : `${v.goods.map((g) => `${(g.got / g.want * 100).toFixed(1)}%`).join(' ')} 엉뚱 ${v.sim.strays.length} ${[...k].map(([r, c]) => `${r}×${c}`).join(', ')} ${v.faults.length ? JSON.stringify(v.faults[0]) : ''}`);
    console.log(`@${how}`);
  } catch (e) { console.log('실패', seed, (e as Error).message); console.log('@실패'); }
}
