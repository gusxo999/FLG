import { guessArms, judge } from '../src/check/judge';
import { design } from '../src/layout/design';
import { cut } from '../src/layout/cut';
import { randomJob } from '../src/layout/random';
const seed = Number(process.argv[2]), { work: w, cycle } = randomJob(seed, 6), n = cut(w);
console.log('도구', JSON.stringify(w.tools), '묶음', n.parts.length, '줄', n.nets.length);
w.tasks.forEach((t, i) => console.log(`일 ${i} ${t.w}x${t.h} 받음 ${t.takes.map((f) => `${f.good}${w.fluid[f.good] ? '~' : ''}@${f.rate.toFixed(2)}`).join(' ')} 냄 ${t.gives.map((f) => `${f.good}${w.fluid[f.good] ? '~' : ''}@${f.rate.toFixed(2)}(${f.lot})`).join(' ')} 자리 ${JSON.stringify(t.ports)} 주기 ${cycle[i].toFixed(0)}`));
for (const p of n.parts) console.log(`#${p.id} 일 ${p.task} 몫 ${p.load.toFixed(2)} 꼴 ${p.plans.length}`);
const jam: string[] = [];
try {
  const d = design(w, { wiring: 'search' }, (j) => jam.push(`W${j.W} 줄 ${j.stuck.wire}(${w.fluid[j.wires[j.stuck.wire]?.good] ? '유체' : '고체'} ${j.wires[j.stuck.wire]?.good}) ${j.stuck.why} ${(j.expanded / 1e6).toFixed(1)}M`));
  console.log('됨', d.w, d.h, '시도', d.tries, '섬', d.seats.filter((s) => s.block.open).length);
  const v = judge(d, w, { arms: guessArms(w), cycle });
  console.log('판정', v.ok, v.goods.map((g) => (100 * g.got / g.want).toFixed(1)), '게임', v.minutes.toFixed(0), '채우는 중', v.filling, '규칙', v.faults.length);
  for (const { part: p, block: b } of d.seats) {
    const face = (f: NonNullable<typeof b.plan>['X']) => `[${f.lines.map((x) => `${x.dir === 'in' ? '←' : '→'}${x.a}@${x.rateA.toFixed(2)}${x.b !== null ? `|${x.b}@${x.rateB.toFixed(2)}` : ''}`).join(' , ')} 팔 ${JSON.stringify(f.arms)}${f.taps.length ? ` 유체 ${f.taps.length}` : ''}]`;
    const us = d.ents.filter((e) => e.kind === 'machine' && e.part === p.id);
    console.log(`#${p.id} 일 ${p.task} 몫 ${p.load.toFixed(2)} 기계 ${b.machines} 줄 ${b.rows}`, b.plan ? `가동 ${b.plan.use.toFixed(2)} 최대 ${b.plan.most.toFixed(1)} X${face(b.plan.X)} Y${face(b.plan.Y)}` : '홀로', '돎', us.map((e) => (v.sim.use.get(e)! * 100).toFixed(0)).join(' '), '없음', us.map((e) => (v.sim.starved.get(e)! * 100).toFixed(0)).join(' '), '막힘', us.map((e) => (v.sim.blocked.get(e)! * 100).toFixed(0)).join(' '), '모자란 것', [...new Set(us.flatMap((e) => [...(v.sim.lack.get(e) ?? [])].filter(([, k]) => k > 0.05).map(([g]) => g)))].join(','));
  }
  for (const x of d.net.nets) console.log(`줄 ${x.good}${x.fluid ? '~' : ''} ${x.flow.toFixed(2)}/s ${x.from.join('+')} → ${x.to.join('+')}`);
} catch (e) { console.log('안 됨', String(e)); }
console.log(jam.join('\n'));
