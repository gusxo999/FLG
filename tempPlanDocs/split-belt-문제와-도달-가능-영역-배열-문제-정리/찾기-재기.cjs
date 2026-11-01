// 빠짐없는 찾기(짓는-법/모델.cjs 의 solve)가 얼마나 걸리고, 기둥 끝 너머 행 수에 답이 기대나(2026-10-28 · 빠짐없는-찾기-한계.md §2.1 · §4)
//   node 찾기-재기.cjs 판 <머신 수> '<품목 JSON>'          판 하나 — 품목 JSON: [["X",[머신 사이 끊는 자리]], ...]  보기 '[["X",[1]],["Y",[]]]'
//   node 찾기-재기.cjs 묶음 <머신 수> <품목 수> [끊는 자리 수]   지나가는-줄.cjs 와 같은 판 묶음 — 칸 수로 맞는 판만 · 오래 걸린 판 다섯
//   K=<행 수> — 기둥 끝 너머 행(모델은 3) · NOSIDE=1 — 옆 입구를 안 쓴다
// 모델.cjs 는 고치지 않는다 — 글을 읽어 K 만 바꾼 사본을 임시 폴더에 두고 부른다.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '짓는-법', '모델.cjs'), 'utf8');
if (!src.includes('const K = 3;')) throw new Error('모델.cjs 의 K 줄이 바뀌었다 — 이 스크립트를 고친다');
const tmp = path.join(os.tmpdir(), `모델-K${process.env.K || 3}.cjs`);
fs.writeFileSync(tmp, src.replace('const K = 3;', `const K = ${Number(process.env.K || 3)};`));
const M = require(tmp);
const NOSIDE = process.env.NOSIDE === '1';
const tag = `끝 너머 ${M.K} 행${NOSIDE ? ' · 옆 입구 안 씀' : ' · 다른 면 방향 비움'}`;
const withFlags = (L, small) => ({ ...L, small, ...(NOSIDE ? { noSideLoad: true } : {}) });
const name = (ls) => ls.map((L) => `${L.item}${L.a}-${L.b}${L.small.length ? '*' + L.small : ''}`).join(' ');

const [mode, a, b, c] = process.argv.slice(2);
if (mode === '판') {
  const N = Number(a);
  const ls = JSON.parse(b).flatMap(([n, betweens]) => M.linesOf({ name: n, kind: 'single', splits: [], betweens }, N).map((L) => withFlags(L, [])));
  const t = Date.now(), ok = M.solve(N, ls, false);
  console.log(`# 찾기-재기.cjs 판 — 머신 ${N} · 줄 ${ls.length} · ${tag}\n${name(ls)} → ${ok ? '선다' : '안 선다'} · ${Date.now() - t} ms`);
} else if (mode === '묶음') {
  const N = Number(a), NI = Number(b), MAXC = Number(c || 1);
  const pos = [];
  for (let m = 1; m <= N; m++) { pos.push({ t: 'split', m }); if (m < N) pos.push({ t: 'between', m }); }
  const cuts = [[]];
  const rec = (s, cur) => { for (let k = s; k < pos.length; k++) { const nx = [...cur, pos[k]]; cuts.push(nx); if (nx.length < MAXC) rec(k + 1, nx); } };
  rec(0, []);
  const forms = cuts.filter((x) => !x.some((y, i) => i && y.t === 'split' && x[i - 1].t === 'split' && y.m === x[i - 1].m))
    .map((x) => ({ splits: x.filter((y) => y.t === 'split').map((y) => y.m), betweens: x.filter((y) => y.t === 'between').map((y) => y.m) }));
  const names = ['X', 'Y', 'Z', 'W'];
  function* pick(k, s) { if (k === 0) { yield []; return; } for (let i = s; i < forms.length; i++) for (const r of pick(k - 1, i)) yield [forms[i], ...r]; }
  const T = [], t0 = Date.now();
  for (const fsx of pick(NI, 0)) {
    const sets = fsx.map((f, i) => M.linesOf({ name: names[i], kind: 'single', ...f }, N));
    const combos = sets.map((ls) => [...M.smallSides(ls)]).reduce((acc, l) => acc.flatMap((x) => l.map((s) => [...x, s])), [[]]);
    for (const cmb of combos) {
      const ls = [];
      sets.forEach((set, k) => set.forEach((L, i) => ls.push(withFlags(L, cmb[k].get(i) || []))));
      let slot = true;
      for (let m = 1; m <= N; m++) if (ls.filter((L) => L.a <= m && m <= L.b).length > 3) slot = false;
      if (!slot) continue;
      const t = Date.now(), ok = !!M.solve(N, ls, false);
      T.push([Date.now() - t, ok, name(ls)]);
    }
  }
  const ts = T.map((x) => x[0]).sort((x, y) => x - y);
  console.log(`# 찾기-재기.cjs 묶음 — 머신 ${N} · 품목 ${NI} · 끊는 자리 ${MAXC} 개까지 · ${tag}`);
  console.log(`칸 수로 맞는 판 ${T.length} · 섰다 ${T.filter((x) => x[1]).length} · 모두 ${Date.now() - t0} ms · 한 판 가운데 ${ts[Math.floor(ts.length / 2)]} ms · 가장 긴 ${ts.at(-1)} ms`);
  for (const [ms, ok, n] of T.sort((x, y) => y[0] - x[0]).slice(0, 5)) console.log(`  ${ms} ms · ${ok ? '선다' : '안 선다'} · ${n}`);
} else {
  console.log('쓰는 법은 머리말');
}
