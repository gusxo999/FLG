// 이어진 번호(3) 뒤의 모든 후보에서 — 지금 문장(4 · 5 · 6)과 새로 지우는 것만 말하는 문장(겹침 · 교차 · 번호)을 견준다
const iv = (n) => { const o = []; for (let t = 1; t <= n; t++) for (let b = t; b <= n; b++) for (const d of t === b ? [0] : [0, 1]) o.push([t, b, d]); return o; };
const touch = (p, q) => p[1] <= q[0] || q[1] <= p[0];                       // 4: 함께 들르면 경계 머신 하나
const above = (p, q) => p[1] <= q[0];
const up = (p, q) => p[0] <= q[0] && p[1] <= q[1] && (p[0] < q[0] || p[1] < q[1]); // 교차(짝): 가장 위 · 가장 아래가 둘 다 위쪽 — 겹쳐도 뜻이 선다
const perms = (L) => { const r = []; const g = (a, rest) => { if (!rest.length) r.push(a); rest.forEach((x, i) => g([...a, x], rest.filter((_, j) => j !== i))); }; g([], [...Array(L).keys()]); return r; };
const cmp = (x, y) => { for (const e of [0, 1]) for (const k of [0, 1, 2]) if (x[e][k] !== y[e][k]) return x[e][k] - y[e][k]; return 0; };
const boards = [[3, 2, 3], [2, 2, 2], [3, 3, 2], [4, 3, 2], [2, 2, 3], [3, 3, 3], [2, 2, 4], [5, 4, 2]];

for (const [nc, np, L] of boards) {
  const opt = []; for (const c of iv(nc)) for (const p of iv(np)) opt.push([c, p]); const P = perms(L);
  const N = {}, add = (k) => (N[k] = (N[k] || 0) + 1); let mism = 0, imp = { "6→5": 1, "5→4": 1, "번호→겹침": 1, "번호→교차": 1, "교차→겹침": 1, "겹침→교차": 1 };
  const go = (ls) => { if (ls.length < L) { for (const o of opt) go([...ls, o]); return; }
    const pairs = []; for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++) pairs.push([ls[a], ls[b]]);
    const r4 = pairs.every(([x, y]) => touch(x[0], y[0]) && touch(x[1], y[1]));
    const r5 = P.some((o) => o.every((k, i) => !i || (above(ls[o[i - 1]][0], ls[k][0]) && above(ls[o[i - 1]][1], ls[k][1]))));
    const r6 = ls.every((x, i) => !i || (above(ls[i - 1][0], x[0]) && above(ls[i - 1][1], x[1])));
    const A = r4, B = pairs.every(([x, y]) => !((up(x[0], y[0]) && up(y[1], x[1])) || (up(y[0], x[0]) && up(x[1], y[1])))), C = ls.every((x, i) => !i || cmp(ls[i - 1], x) <= 0);
    add("all"); if (r4) add("4"); if (r5) add("5"); if (r6) add("6"); if (r4 && r5) add("45"); if (r4 && r6) add("46"); if (r5 && r6) add("56"); if (r4 && r5 && r6) add("456");
    if (A) add("A"); if (B) add("B"); if (C) add("C"); if (A && B) add("AB"); if (A && C) add("AC"); if (B && C) add("BC"); if (A && B && C) add("ABC");
    if (r6 && !r5) imp["6→5"] = 0; if (r5 && !r4) imp["5→4"] = 0; if (C && !A) imp["번호→겹침"] = 0; if (C && !B) imp["번호→교차"] = 0; if (B && !A) imp["교차→겹침"] = 0; if (A && !B) imp["겹침→교차"] = 0;
    if ((A && B) !== (r4 && r5) || (A && B && C) !== (r4 && r5 && r6)) mism++; };
  go([]);
  console.log(JSON.stringify({ board: `${nc}x${np} L${L}`, 지금: { 처음: N.all, 혼자: [N[4], N[5], N[6]], 차례로: [N[4], N[45], N[456]], 하나뺌: { "4뺌": N[56], "5뺌": N[46], "6뺌": N[45] } }, 새문장: { 혼자: [N.A, N.B, N.C], 차례로: [N.A, N.AB, N.ABC], 하나뺌: { 겹침뺌: N.BC, 교차뺌: N.AC, 번호뺌: N.AB } }, 어긋남: mism, 포함: imp }));
}
