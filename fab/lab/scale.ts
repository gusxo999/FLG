import { faults } from '../src/check/rules';
import { design } from '../src/layout/design';
import { loadsOf, sum } from '../src/layout/work';
import { vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
/**
 * 공장이 커지면 짓는 시간이 어떻게 느나: scale.ts <물건> <단계> <깊이> <기계 수> …
 * 배선을 찾다가 막히면 규칙으로 짓는다. `WIRING=rule` 이면 처음부터 규칙으로 짓고, `WIRING=search` 이면 막혔을 때 멈춘다.
 */
const [name, tier, depth, ...sizes] = process.argv.slice(2), c = vanillaCatalog();
for (const size of sizes.map(Number)) {
  const s = { ...tierSettings(c, tier as Tier, defaultMake(c, [name], depth as Depth)), make: defaultMake(c, [name], depth as Depth) }, l = loadsOf(toJob(c, { ...s, target: [{ name, rate: 1 }] }).work)!, rate = size / sum(l), t = performance.now();
  try {
    const w = toJob(c, { ...s, target: [{ name, rate }] }).work, how = process.env.WIRING as 'rule' | 'search' | undefined, d = design(w, how ? { wiring: how } : {}), took = (performance.now() - t) / 1000, bad = faults(d, w).length;
    console.log(`${name} ${rate.toFixed(3)}/s · 기계 ${d.ents.filter((e) => e.kind === 'machine').length} · 묶음 ${d.net.parts.length} · 줄 ${d.net.nets.length} · ${d.w}×${d.h} · 통로 ${d.channel.w} (${d.tries}번째) · 자리 ${(d.took.seat / 1000).toFixed(1)}초 · 배선 ${(d.took.wire / 1000).toFixed(1)}초 · 모두 ${took.toFixed(1)}초${d.ruled ? ' · 규칙으로' : ''} · 어긴 규칙 ${bad} · 투입기 ${d.ents.filter((e) => e.kind === 'arm').length} · 벨트 ${d.ents.filter((e) => e.kind === 'belt' || e.kind === 'ug').length}`);
  } catch (e) { console.log(`${name} 기계 ${size}: ${(e as Error).message} · ${((performance.now() - t) / 1000).toFixed(0)}초`); }
}
