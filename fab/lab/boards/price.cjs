/**
 * 한 면에 재료 둘을 대는 두 형태 가운데 어느 것이 크기와 자원에서 나은가 — price.cjs
 *   엮는 형태   머신에 붙은 세로줄 하나를 두 줄이 땅속으로 비켜 가며 나눠 쓴다. 폭 1칸
 *   곧은 형태   줄마다 세로줄 하나를 끝까지 쓴다. 먼 줄은 긴팔이 집는다. 폭 2칸
 * 엮는 형태의 값은 `column.cjs` 의 훑기가 낸 가장 싼 배치다. 작은 판에서는 합치지 않고 다 늘어놓은 최솟값과 견준다.
 * 값은 원석(철 + 구리)의 수다. 한 줄이 모든 머신에 닿고, 재료 하나는 줄 하나로 족한 판이다.
 */
const { sweep, holds, M } = require('./column.cjs');
const TIER = { 노란: { belt: 1.5, ug: 8.75, long: 3 }, 빨간: { belt: 11.5, ug: 48.75, long: 3 } };
const least = (N, L, T, price) => { let out = null; for (const block of [false, true]) { const seen = { most: 0 }, own = sweep(N, L, T, true, block, seen, price); if (own && (!out || seen.pay < out.pay)) out = { ...seen, own }; } return out; };
let same = 0, bad = 0, ways = 0;
for (const N of [1, 2]) for (const T of [1, 2]) for (const [p, q] of [['S', 'S'], ['S', 'N'], ['N', 'N']]) for (const price of Object.values(TIER)) {
  const L = [{ a: 1, b: N, d: p }, { a: 1, b: N, d: q }], x = least(N, L, T, price), y = least(N, L, T, { ...price, all: true }); if (!x && !y) continue;
  if (!(x.pay > 0)) throw new Error('비용이 비었다');
  ways = Math.max(ways, y.ways); if (Math.abs(x.pay - y.pay) < 1e-9) same++; else bad++;
}
console.log(`다 늘어놓은 최솟값과 같은 판 ${same} · 다른 판 ${bad} · 늘어놓은 배치 많아야 ${ways}`);
for (const T of [1, 2, 3]) for (const N of [2, 4, 8]) for (const [name, price] of Object.entries(TIER)) {
  const got = [['S', 'S'], ['S', 'N']].map(([p, q]) => { const L = [{ a: 1, b: N, d: p }, { a: 1, b: N, d: q }], t = performance.now(), x = least(N, L, T, price); if (x) { M.TYPES.length = 0; M.TYPES.push(...['Y', 'R', 'E'].slice(0, T)); if (!holds(N, L, L.map((l, i) => ({ item: `X${i}`, kind: 'single', a: l.a, b: l.b, small: [] })), x.own)) throw new Error('판정에 걸림'); } return x && { ...x, d: p + q, ms: performance.now() - t }; }).filter(Boolean);
  // 곧은 줄도 모든 머신에 닿기만 하면 된다 — 첫 머신의 마지막 칸에서 마지막 머신의 첫 칸까지. 가까운 줄은 위에서 들어와야 해서 더 길 수 있으므로 두 끝을 함께 낸다
  const x = got.reduce((p, q) => (!p || q.pay < p.pay ? q : p), null), straight = (k) => 2 * k * price.belt + N * price.long, lo = straight(3 * N - 4), hi = straight(3 * N);
  console.log(`지하벨트 ${T}종 · ${name} 벨트 · 머신 ${N}대: ${x ? `엮으면 폭 1칸에 ${x.pay} (지하벨트 ${x.ug}개 · 방향 ${x.d} · ${x.ms.toFixed(0)}ms)` : '엮을 수 없음'} · 곧으면 폭 2칸에 ${lo}~${hi}${x ? ` · 엮는 쪽이 ${(x.pay / hi).toFixed(2)}~${(x.pay / lo).toFixed(2)}배` : ''}`);
}
