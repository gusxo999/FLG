/** 보고서에 쓰는 수를 결과 파일에서 뽑는다: node lab/sum.cjs */
const fs = require('fs'), read = (f) => (fs.existsSync(`lab/out/${f}`) ? fs.readFileSync(`lab/out/${f}`, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : []);
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], at = (l, q) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * q))], pct = (a, b) => `${((100 * a) / b).toFixed(1)}%`;
const all = read('all.jsonl'), ok = all.filter((x) => x.state === '좋음');
console.log(`■ 바닐라 ${all.length} · 좋음 ${ok.length}`);
for (const x of all.filter((x) => x.state !== '좋음')) console.log(`   ${x.recipe} ${x.tier}/${x.depth} ${x.state} ${x.got === undefined ? '' : `${(x.got * 100).toFixed(1)}% ${x.minutes.toFixed(0)}분 ${x.filling ? '채우는 중' : ''}`}`);
if (all.length) {
  const d = all.filter((x) => x.w), first = (x) => Math.max(4, Math.max(4, Math.ceil(x.crowd * 1.25) + 2) - 2);
  console.log(`   배치 시간 가운데 ${mid(d.map((x) => x.ms))}ms · 90% ${at(d.map((x) => x.ms), 0.9)}ms · 99% ${at(d.map((x) => x.ms), 0.99)}ms · 최대 ${Math.max(...d.map((x) => x.ms))}ms (${d.sort((a, b) => b.ms - a.ms).slice(0, 3).map((x) => `${x.recipe} ${x.tier}/${x.depth}`).join(' · ')})`);
  console.log(`   게임 시간 가운데 ${mid(ok.map((x) => x.minutes)).toFixed(0)}분 · 90% ${at(ok.map((x) => x.minutes), 0.9).toFixed(0)}분 · 99% ${at(ok.map((x) => x.minutes), 0.99).toFixed(0)}분 · 최대 ${Math.max(...ok.map((x) => x.minutes)).toFixed(0)}분 · 10시간 넘는 것 ${ok.filter((x) => x.minutes > 600).length}`);
  console.log(`   첫 폭에서 배선 ${d.filter((x) => x.tries === 1).length}/${d.length} (${pct(d.filter((x) => x.tries === 1).length, d.length)}) · 넓힌 것의 폭 ÷ 첫 폭 가운데 ${mid(d.filter((x) => x.tries > 1).map((x) => x.width / first(x))).toFixed(2)} 최대 ${Math.max(...d.map((x) => x.width / first(x))).toFixed(2)} · 폭 ÷ 함께 지나는 줄 가운데 ${mid(d.filter((x) => x.crowd > 3).map((x) => x.width / x.crowd)).toFixed(2)}`);
  console.log(`   묶음 가운데 ${mid(d.map((x) => x.parts))} 최대 ${Math.max(...d.map((x) => x.parts))} · 기계 최대 ${Math.max(...d.map((x) => x.machines))}`);
}
const order = read('order.jsonl'), key = (x) => `${x.recipe} ${x.tier}/${x.depth}`;
if (order.length) {
  // 무엇을 찾지 않으면 얼마나 넓어지나 — 같은 배치끼리
  const base = new Map(order.filter((x) => x.how === 'search').map((x) => [key(x), x]));
  for (const [name, l] of [['둘 다 찾음', order.filter((x) => x.how === 'search')], ['순서만 계산이 낸 그대로', order.filter((x) => x.how === 'given')], ['순서만 섞음', order.filter((x) => x.how === 'random')], ['배선만 규칙', read('rule-search.jsonl')], ['둘 다 규칙', read('rule.jsonl')]]) {
    const both = l.filter((x) => x.w && base.has(key(x))), r = (f) => mid(both.map((x) => f(x) / f(base.get(key(x))))).toFixed(2);
    if (both.length) console.log(`■ ${name}: ${both.length}개 · 넓이 ${r((x) => x.w * x.h)}배 · 폭 ${r((x) => Math.max(1, x.width))}배`);
  }
}
const long = read('long.jsonl');
if (long.length) console.log(`■ 오래 다시 잰 것 ${long.length} · 99% 이상 ${long.filter((x) => x.got >= 0.99).length} · 가장 낮은 것 ${(100 * Math.min(...long.map((x) => x.got))).toFixed(1)}% · 다시 뒤로 미뤄 잰 것 ${long.filter((x) => x.again).map((x) => `${key(x)} ${(100 * x.first).toFixed(1)} → ${(100 * x.got).toFixed(1)}%`).join(' · ')}`);
const rule = read('rule.jsonl');
if (rule.length) {
  const base = new Map(all.map((x) => [key(x), x])), d = rule.filter((x) => x.w), times = (l, f) => { const r = l.map((x) => f(x) / f(base.get(key(x)))); return `${mid(r).toFixed(2)}배(90% ${at(r, 0.9).toFixed(2)} · 최대 ${Math.max(...r).toFixed(2)})`; };
  console.log(`■ 찾지 않고 짓기 ${rule.length} · 놓인 것 ${d.length} · 규칙 어긴 것 ${rule.filter((x) => x.state === '규칙').length} · 제 양 ${rule.filter((x) => x.state === '좋음').length} · 배치 시간 가운데 ${mid(d.map((x) => x.ms))}ms · 최대 ${Math.max(...d.map((x) => x.ms))}ms`);
  for (const x of rule.filter((x) => x.state !== '좋음')) console.log(`   ${x.recipe} ${x.tier}/${x.depth} ${x.state} ${x.got === undefined ? '' : `${(x.got * 100).toFixed(1)}% ${x.minutes.toFixed(0)}분 ${x.filling ? '채우는 중' : ''}`}`);
  for (const [name, l] of [['모두', d], ['묶음 하나', d.filter((x) => x.parts === 1)], ['여섯 이상', d.filter((x) => x.parts >= 6)]]) console.log(`   ${name} ${l.length}개: 넓이 ${times(l, (x) => x.w * x.h)} · 폭 ${times(l, (x) => x.width)}`);
}
const cross = read('cross.jsonl');
if (cross.length) console.log(`■ 기존 계산기 ${cross.length} · 둘 다 채움 ${cross.filter((x) => x.theirs >= 0.99 && x.ok).length} · 다른 것 ${cross.filter((x) => x.theirs < 0.99 || !x.ok).map((x) => `${x.recipe} ${x.tier}/${x.depth} 내 ${(x.mine * 100).toFixed(1)}% 기존 ${(x.theirs * 100).toFixed(1)}%${x.amount === undefined ? '' : ` (양으로 ${(x.amount * 100).toFixed(1)}%)`}`).join(' · ')}`);
// 함께 나오는 물건의 벨트에 넘칠 때 나갈 길이 있을 때와 없을 때 — 나눔이 달라지는 지어낸 일감만
if (fs.existsSync('lab/out/pair.jsonl')) {
  const l = fs.readFileSync('lab/out/pair.jsonl', 'utf8').trim().split('\n').map((x) => JSON.parse(x));
  for (const out of [true, false]) for (const wiring of ['search', 'rule']) { const k = l.filter((x) => x.out === out && x.wiring === wiring), bad = k.filter((x) => x.state !== '좋음'); console.log(`■ 나갈 길 ${out ? '있음' : '없음'} · ${wiring === 'rule' ? '규칙' : '찾기'} ${k.length}개 가운데 모자람 ${bad.length} ${bad.map((x) => `${x.seed} ${(100 * x.got).toFixed(0)}%`).join(' · ')}`); }
}
// 모드 — 단계와 깊이마다, 고치기 전과 뒤
const mods = (f) => read(`mods-${f}.jsonl`), say = (l) => { const n = new Map(); for (const x of l) n.set(x.state, (n.get(x.state) ?? 0) + 1); return [...n].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · '); };
for (const [name, f] of [['가장 빠른 도구', 'high'], ['가장 느린 도구', 'low'], ['바로 받는 재료까지 안에서', 'd1'], ['재료의 재료까지 안에서', 'd2'], ['산출을 뽑으며, 첫째', 'luck-1'], ['산출을 뽑으며, 둘째', 'luck-2'], ['양을 아무렇게나 정함, 바로 받는 재료까지', 'd1-much'], ['합격한 뒤에도 더 돌림', 'high-hold'], ['합격한 뒤에도 더 돌림, 바로 받는 재료까지', 'd1-hold'], ['합격한 뒤에도 더 돌림, 재료의 재료까지', 'd2-hold']]) {
  const l = mods(f), k = l.filter((x) => x.state === '좋음');
  if (l.length) console.log(`■ 모드 · ${name} ${l.length} · ${say(l)} · 가장 낮은 것 ${(100 * Math.min(...k.map((x) => x.got))).toFixed(1)}% · 기계 가운데 ${mid(k.map((x) => x.machines))} 최대 ${Math.max(...k.map((x) => x.machines))} · 묶음 가운데 ${mid(k.map((x) => x.parts))}`);
}
for (const [name, f] of [['고치기 전', 'high-before'], ['고친 뒤', 'high']]) {
  const l = mods(f).filter((x) => x.w), part = (t, k) => k.length && `${t} ${k.length}개(바닥에서 기계의 몫 ${pct(mid(k.map((x) => x.core / (x.w * x.h))), 1)} · 밖과 잇는 줄 ${mid(k.map((x) => x.nets))})`;
  if (l.length) console.log(`■ 모드 · ${name} ${l.length} · ${say(l)} · ${part('줄지어 선 것', l.filter((x) => !x.islands))} · ${part('따로 놓은 것', l.filter((x) => x.islands))}`);
}
for (const f of ['d1', 'd2']) {
  const l = mods(`${f}-rule`), base = new Map(mods(f).map((x) => [x.recipe, x])), r = l.filter((x) => x.w && base.get(x.recipe)?.w).map((x) => (x.w * x.h) / (base.get(x.recipe).w * base.get(x.recipe).h));
  if (l.length) console.log(`■ 모드 · 규칙만으로 ${f} ${l.length} · ${say(l)} · 넓이 가운데 ${mid(r).toFixed(2)}배 · 90% ${at(r, 0.9).toFixed(2)}배 · 최대 ${Math.max(...r).toFixed(2)}배`);
}
// 기존 앱의 계산기로 — 낱개로 셌을 때 모자란 것이 양으로 세면 다 찼나
{
  const l = read('cross-mods.jsonl'), low = l.filter((x) => x.theirs < 0.99);
  if (l.length) console.log(`■ 모드 · 기존 앱의 계산기 ${l.length} · 낱개로도 채움 ${l.length - low.length} · 낱개로는 모자람 ${low.length}(가장 낮은 것 ${pct(Math.min(1, ...low.map((x) => x.theirs)), 1)} · 양으로는 가장 낮은 것 ${pct(Math.min(...low.map((x) => x.amount)), 1)})`);
}
