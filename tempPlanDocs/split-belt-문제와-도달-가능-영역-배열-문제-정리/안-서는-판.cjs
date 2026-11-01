// 줄을 늘려도 안 서는 판 — 정한 규칙의 셈(끊는-길.cjs 기본)으로, 줄 수의 위 끝까지 다 봐도 split belt 후보가 없는 판을 찾는다(2026-10-30 · 정의 3판 U11 · U12 · 견적서 S15)
//   node 안-서는-판.cjs            머신 한 대의 양을 0.5 /s 씩 1 ~ 15 로 — 끊는-길.cjs 의 격자(12 값)보다 넓다
// 줄 수의 위 끝 — 품목 하나는 2 × min(N, M) 줄까지다. R18(한 머신은 두 줄까지)로 끊는 자리는 머신 사이 N − 1 과 머신마다 하나라 줄 ≤ 2N, 자식 쪽도 ≤ 2M.
// 판마다 남는 몫(M·p − N·d) · d 나 p 가 줄 상한(15)과 같은가 · d 와 p 의 최소공배수를 같이 찍는다 — 같은 모양인지 보려고.
'use strict';
const { setup, count } = require('./끊는-길.cjs');
const vals = []; for (let v = 1; v <= 15; v += 0.5) vals.push(v);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const t0 = Date.now();
let cfg = 0; const never = [];
for (let N = 2; N <= 8; N++) for (const d of vals) for (const p of vals) {
  const g = setup(N, d, p);
  if (g.M > 8 || g.Ts <= g.Cs) continue;
  cfg++;
  const L0 = Math.ceil(g.Ts / g.Cs), top = 2 * Math.min(N, g.M);
  let ok = false;
  for (let L = L0; L <= top && !ok; L++) ok = count(g, L).n > 0;
  if (!ok) never.push({ N, d, p, M: g.M, L0, top, slack: (g.M * g.ps - g.Ts) / 8, lcm: (g.ds * g.ps) / gcd(g.ds, g.ps) / 8, T: g.Ts / 8 });
}
console.log(`# 안-서는-판.cjs — 정한 규칙의 셈(U9 · U10) · 머신 한 대의 양 1 ~ 15 /s(0.5 씩) · 부모 2 ~ 8 대 · 자식 8 대까지 · 줄 수의 위 끝 2 × min(N, M) · ${Date.now() - t0} ms`);
console.log(`판 ${cfg} 가운데 위 끝까지 안 서는 판 ${never.length}`);
for (const x of never) console.log(`  부모 ${x.N} × ${x.d} · 자식 ${x.M} × ${x.p} · 합 ${x.T} · 줄 ${x.L0} ~ ${x.top} · 남는 몫 ${x.slack} · d · p 의 최소공배수 ${x.lcm}${x.d === 15 || x.p === 15 ? ' · 한 대 = 줄 상한' : ''}`);
