import { guessArms, judge } from '../src/check/judge';
import { design } from '../src/layout/design';
import { randomJob } from '../src/layout/random';
import { loadsOf, sum } from '../src/layout/work';
import { vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
/** 큰 배치가 어느 폭 · 어느 계산량에서 이어지나 — effort.ts <레시피 또는 씨앗> <단계> <더 넓힐 칸> <계산량(백만)> [통로를 몇 번 넓혀 보나] */
const [what, tier, extra, effort, patience] = process.argv.slice(2);
const real = (rn: string) => { const c = vanillaCatalog(), r = c.recipes.get(rn)!, name = r.out[0].name, make = defaultMake(c, [name], (process.env.DEPTH ?? 'basic') as Depth); make.set(name, rn); const s = { ...tierSettings(c, tier as Tier, make), make }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!; return toJob(c, { ...s, target: [{ name, rate: Number(process.env.SIZE ?? 25) / sum(l) }] }); };
const j = Number(what) ? (() => { const x = randomJob(Number(what), 6); return { ...x, arms: guessArms(x.work) }; })() : real(what), t0 = performance.now(), jam: string[] = [];
try {
  const d = design(j.work, { effort: Number(effort ?? 24) * 1e6, extra: Number(extra ?? 0), patience: Number(patience ?? 14), wiring: 'search' }, (q) => jam.push(`W${q.W} ${q.stuck.why} ${(q.expanded / 1e6).toFixed(0)}M`)), t1 = performance.now(), v = judge(d, j.work, { arms: j.arms, cycle: j.cycle });
  console.log(what, tier ?? '', `+${extra}`, '됨', `${d.w}x${d.h}`, '줄', d.net.nets.length, '통로', d.channel.w, '시도', d.tries, `${((t1 - t0) / 1000).toFixed(0)}초`, '판정', v.ok, v.goods.map((g) => (100 * g.got / g.want).toFixed(1)).join(' '), `게임 ${v.minutes.toFixed(0)}분`, '규칙', v.faults.length, jam.join(' / '));
} catch (e) { console.log(what, tier ?? '', `+${extra}`, '안 됨', String(e), `${((performance.now() - t0) / 1000).toFixed(0)}초`, jam.join(' / ')); }
