// 기존 저장소의 366판(2026-11-13 커밋 f1f97e6 의 첫 split belt 후보)을, 짓기 전에 셀 수 있는 것 둘로 갈라 본다.
//   여러 줄에 싣는 자식이 있나 · 레인이 얼마나 차나
const B = require('./split.json'), CAP = 15, pct = (a, b) => `${a}/${b}${b ? ` (${(100 * a / b).toFixed(0)}%)` : ''}`;
const rows = B.map((b) => {
  const uses = (side) => { const m = new Map(); for (const l of b.lines) for (const x of l[side]) m.set(x, (m.get(x) ?? 0) + 1); return [...m.values()].filter((n) => n > 1).length; };
  return {
    name: `부모 ${b.N}×${b.d} · 자식 ${b.M}×${b.p} · 줄 ${b.L}`, give: uses('from'), take: uses('to'), full: b.N * b.d / (b.L * CAP),
    // 계획이 허락하는 범위 안에서 가장 덜 찬 줄 나눔 — 줄마다 아래 끝
    tight: Math.max(...b.flow.map(([lo]) => lo)) / CAP, slack: (b.M * b.p) / (b.N * b.d),
    min: Math.min(...b.sim.parents), got: b.sim.parents.reduce((s, u) => s + u, 0) / b.N, settled: b.sim.settled,
  };
});
const ok = (r) => r.min >= 0.995, near = (r) => r.min >= 0.985;
console.log('전체', pct(rows.filter(ok).length, rows.length), '· 98.5% 이상', pct(rows.filter(near).length, rows.length));
const table = (title, key) => { console.log(`\n${title}`); const g = new Map(); for (const r of rows) { const k = key(r); g.set(k, [...(g.get(k) ?? []), r]); } for (const [k, l] of [...g].sort((a, b) => (a[0] > b[0] ? 1 : -1))) console.log(`  ${String(k).padEnd(36)} 100% ${pct(l.filter(ok).length, l.length).padEnd(16)} 98.5% ${pct(l.filter(near).length, l.length).padEnd(16)} 가장 낮은 부모 ${(100 * Math.min(...l.map((r) => r.min))).toFixed(1)}%`); };
table('여러 줄에 싣는 자식의 수', (r) => r.give);
table('여러 줄에서 받는 부모의 수', (r) => r.take);
const band = (f) => (f < 0.85 ? '1. 85% 아래' : f < 0.95 ? '2. 85 ~ 95%' : f < 0.999 ? '3. 95% 위' : '4. 꽉 참');
table('모든 줄을 합해 레인이 찬 정도', (r) => band(r.full));
table('자식의 남는 몫', (r) => (r.slack < 1.001 ? '1. 없음' : r.slack < 1.05 ? '2. 5% 아래' : r.slack < 1.15 ? '3. 15% 아래' : '4. 15% 위'));
table('싣는 자식이 걸치나 × 찬 정도', (r) => `${r.give ? '걸침 있음' : '걸침 없음'} · ${band(r.full)}`);
console.log('\n걸친 자식이 없는데 98.5% 아래'); for (const r of rows.filter((x) => !x.give && !near(x))) console.log('  ', r.name, `찬 정도 ${(r.full * 100).toFixed(0)}% · 남는 몫 ${(r.slack * 100 - 100).toFixed(0)}% · 가장 낮은 ${(r.min * 100).toFixed(1)}% ${r.settled ? '' : '자리 안 잡음'}`);
