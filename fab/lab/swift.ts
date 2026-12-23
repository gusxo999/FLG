import { crew } from '../src/layout/face';
import { fed } from './feed';
/**
 * 빠른 벨트에서 팔 n 개가 한 줄에서 함께 집는 양 — 잰 것과 셈(crew)을 견준다: swift.ts <벨트들> <팔이 도는 틱들> <손들>
 * 두 물건이면 팔이 아무거나 집을 때와, 팔마다 집을 물건을 정했을 때(번갈아 하나씩)를 함께 잰다.
 */
const [belts, ticks, hands] = process.argv.slice(2).map((s) => s.split(',').map(Number));
for (const belt of belts) for (const t of ticks) for (const hand of hands) {
  const arm = { ticks: t, stack: hand }, raw = (hand * 60) / t, cell = (n: number, goods: 1 | 2, own: boolean) => {
    // 기계가 끝없이 먹게 하면 팔이 나르는 양이 곧 가동률이 된다
    const want = Math.ceil(belt * 1.2), counts = goods === 1 ? [want] : [want / 2, want / 2].map(Math.ceil), got = fed(n, false, [arm, arm], belt, counts, 60, own ? (i) => i % 2 : undefined) * counts.reduce((a, b) => a + b, 0);
    const say = own ? 2 * Math.min(belt / 2, crew(n >> 1, raw * 0.9, hand, belt, 1.5 as 1)) : Math.min(belt, crew(n, raw * 0.9, hand, belt, goods));
    return `${got.toFixed(0)}/${say.toFixed(0)}`;
  };
  console.log(`벨트 ${belt} 팔 ${t}틱 손 ${hand}: 한 물건 ${[1, 2, 3, 4, 5].map((n) => cell(n, 1, false)).join(' ')} | 두 물건 ${[1, 2, 3, 4, 5].map((n) => cell(n, 2, false)).join(' ')} | 정한 팔 2·4개 ${[2, 4].map((n) => cell(n, 2, true)).join(' ')}`);
}
