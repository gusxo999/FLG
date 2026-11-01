// 칸 수보다 센 셈 — 지나가는 줄의 몫(2026-10-28 · 면-배정-조사.md §4 · 견적서 S13)
//   node 지나가는-줄.cjs <머신 수> <품목 수> [품목마다 끊는 자리 수]      NOSIDE=1 — 옆 입구를 안 쓴다(C8 이 옆 입구를 막는 경우의 대리)
// 받는 면 하나 · 팔 길이 1 · 3×3 — 머신마다 세로줄의 행 셋. 품목은 모두 그 면의 모든 머신이 받는다.
// 셈 — 머신 m 을 맡는 줄 가운데 m 에서 시작도 끝도 안 하는 줄(지나가는 줄)은 출구 다음 입구(칸 둘)가 든다(C7-3).
//   둘째 칸은 m 의 행이거나, 위 · 아래 경계 건너 이웃 머신의 행이다. 경계 하나는 한 줄만 쓴다(두 행이 한 덩어리).
//   그래서 필요조건: 맡는 줄 수 + max(0, 지나가는 줄 수 − 2) ≤ 3. 칸 수(C5)는 앞의 항만 본다.
// 잣대 — 짓는-법/모델.cjs 의 solve(행마다 주인을 빠짐없이 찾는다 · 방향은 작은 몫을 지키는 것 가운데 다 해 본다).
// 판 — 품목마다 끊는 자리(머신 사이 · 머신 안) 조합 전부 × 작은 몫의 꼴 전부. 칸 수로 이미 빠지는 판은 견주지 않는다.
'use strict';
const M = require('./짓는-법/모델.cjs');
const N = Number(process.argv[2] || 4), NI = Number(process.argv[3] || 3), MAXC = Number(process.argv[4] || 1);
const NOSIDE = process.env.NOSIDE === '1';

function cutForms() {
  const pos = [];
  for (let m = 1; m <= N; m++) { pos.push({ t: 'split', m }); if (m < N) pos.push({ t: 'between', m }); }
  const out = [[]];
  const rec = (start, cur) => { for (let k = start; k < pos.length; k++) { const nx = [...cur, pos[k]]; out.push(nx); if (nx.length < MAXC) rec(k + 1, nx); } };
  rec(0, []);
  // 한 머신이 세 줄에 걸치는 경우(같은 머신 안을 두 번 끊음)는 뺀다 — R18
  return out.filter((c) => !c.some((x, i) => i && x.t === 'split' && c[i - 1].t === 'split' && x.m === c[i - 1].m))
    .map((c) => ({ splits: c.filter((x) => x.t === 'split').map((x) => x.m), betweens: c.filter((x) => x.t === 'between').map((x) => x.m) }));
}
const forms = cutForms();
const names = ['X', 'Y', 'Z', 'W'].slice(0, NI);
function* pick(k, start) { if (k === 0) { yield []; return; } for (let i = start; i < forms.length; i++) for (const rest of pick(k - 1, i)) yield [forms[i], ...rest]; }

const S = { boards: 0, slotOk: 0, built: 0, slotOkFail: 0, boundOk: 0, boundOkFail: 0, boundRejectsBuilt: 0 };
const eg = [];
for (const fs of pick(NI, 0)) {
  const sets = fs.map((f, i) => M.linesOf({ name: names[i], kind: 'single', ...f }, N));
  const lists = sets.map((ls) => [...M.smallSides(ls)]);
  const combos = lists.reduce((acc, l) => acc.flatMap((x) => l.map((s) => [...x, s])), [[]]);
  for (const c of combos) {
    const ls = [];
    sets.forEach((set, k) => set.forEach((L, i) => ls.push({ ...L, small: c[k].get(i) || [], ...(NOSIDE ? { noSideLoad: true } : {}) })));
    S.boards++;
    let slot = true, bound = true;
    for (let m = 1; m <= N; m++) {
      const cov = ls.filter((L) => L.a <= m && m <= L.b).length;
      const pass = ls.filter((L) => L.a < m && m < L.b).length;
      if (cov > 3) slot = false;
      if (cov + Math.max(0, pass - 2) > 3) bound = false;
    }
    if (!slot) continue;
    S.slotOk++;
    const ok = !!M.solve(N, ls, false);
    if (ok) S.built++; else S.slotOkFail++;
    if (bound) { S.boundOk++; if (!ok) { S.boundOkFail++; if (eg.length < 3) eg.push(ls.map((L) => `${L.item}${L.a}-${L.b}`).join(' ')); } }
    else if (ok) S.boundRejectsBuilt++;
  }
}
console.log(`# 지나가는-줄.cjs — 머신 ${N} · 품목 ${NI} · 품목마다 끊는 자리 ${MAXC} 개까지 · ${NOSIDE ? '옆 입구 안 씀' : '옆 입구 허락(다른 면의 방향은 비움)'} · 판 ${S.boards}`);
console.log(`칸 수로 맞는 판 ${S.slotOk} — 섰다 ${S.built} · 안 섰다 ${S.slotOkFail}`);
console.log(`지나가는 줄까지 센 셈으로 맞는 판 ${S.boundOk} — 그래도 안 섰다 ${S.boundOkFail}${eg.length ? ` (보기 ${eg.join(' / ')})` : ''} · 이 셈이 선 판을 뺐다 ${S.boundRejectsBuilt}(있으면 셈이 틀렸다)`);
