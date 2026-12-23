import { design } from '../src/layout/design';
import { guessArms, judge } from '../src/check/judge';
import { randomJob } from '../src/layout/random';
const seed = Number(process.argv[2]), size = Number(process.argv[3]), { work: w, cycle } = randomJob(seed, size, true), d = design(w), arms = guessArms(w), v = judge(d, w, { arms, cycle });
console.log(JSON.stringify(w.tools), JSON.stringify(arms), '원하는 것', JSON.stringify(w.want), '판정', v.goods.map((g) => (100 * g.got / g.want).toFixed(1)));
for (const [i, t] of w.tasks.entries()) {
  const ms = d.ents.filter((e) => e.kind === 'machine' && e.task === i), avg = (m: Map<unknown, number>) => ms.length ? (100 * ms.reduce((a, e) => a + (m.get(e) ?? 0), 0) / ms.length).toFixed(0) : '-';
  console.log(i, `${t.w}×${t.h}`, `틱 ${cycle[i].toFixed(1)}`, '받음', t.takes.map((f) => `${f.good}${w.fluid[f.good] ? '유' : ''} ${f.rate.toFixed(2)}${w.maker[f.good] >= 0 ? `(일 ${w.maker[f.good]})` : ''}`).join(' · '), '냄', t.gives.map((f) => `${f.good}${w.fluid[f.good] ? '유' : ''} ${f.rate.toFixed(2)}×${f.lot}`).join(' · '));
  console.log('   기계', ms.length, '가동', avg(v.sim.use), '굶음', avg(v.sim.starved), '막힘', avg(v.sim.blocked), '모자란 것', JSON.stringify([...new Set(ms.flatMap((e) => [...(v.sim.lack.get(e) ?? [])].filter(([, n]) => n > 0.03).map(([g]) => g)))]));
  for (const p of d.net.parts.filter((p) => p.task === i)) { const s = d.seats.find((s) => s.part === p)!, pl = s.block.plan; console.log('   묶음', p.id, '맡은', p.load.toFixed(2), '기계', s.block.machines, '줄수', s.block.rows, pl ? `위 ${JSON.stringify(pl.X.lines)} ${JSON.stringify(pl.X.arms)} ${JSON.stringify(pl.X.own)} · 아래 ${JSON.stringify(pl.Y.lines)} ${JSON.stringify(pl.Y.arms)} ${JSON.stringify(pl.Y.own)} 가동 ${pl.use.toFixed(2)}` : '홀로'); }
}
for (const n of d.net.nets) console.log('줄', n.id, '물건', n.good, n.fluid ? '유체' : '', n.flow.toFixed(2), JSON.stringify(n.from), '→', JSON.stringify(n.to), n.mix ? JSON.stringify(n.mix) : '');
