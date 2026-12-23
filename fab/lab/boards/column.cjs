/**
 * 엮는 형태에서 *배열이 못 짓는 판* 을 줄 표에서 미리 지울 수 있나.
 *
 *   node column.cjs all  <머신 수> <지하벨트 종류 수> <옆 입구 1|0> <초> [씨앗]    기존 저장소의 빠짐없는 찾기와 견준다
 *   node column.cjs sure <머신 수> <지하벨트 종류 수> <옆 입구 1|0> <초> [씨앗]    된다고 한 판을 지어 기존 저장소의 판정에 넣는다(찾기가 못 따라오는 큰 판)
 *   node column.cjs items <머신 수> <지하벨트 종류 수> <옆 입구 1|0> <품목 수> <품목마다 끊는 자리 수> [find]    기존 기록 S13 의 판 — 품목마다 모든 머신이
 *                                                                          받고, 방향은 작은 몫이 하류 끝에 오는 것 가운데 아무것이나
 *
 * 판은 받는 면 하나다. 3×3 머신을 세로로 붙여 세우고 팔 길이는 1, 세로줄도 하나다. 줄마다 맡는 머신의 구간과 흐르는 방향이 정해져 있다.
 * 찾기와 판정은 tempPlanDocs/…/짓는-법/모델.cjs 를 그대로 부른다. 견주는 셈은 둘이다.
 *   식     머신마다 맡는 줄 수 + (지나가는 줄 수 − 2, 음수면 0) ≤ 3 — 기존 기록 S13 의 식. 종류와 방향은 보지 않는다
 *   훑기   위에서 아래로 한 번 훑는다. 머신 경계에서 기억하는 것은 *바로 위 칸이 누구의 무엇인가* 하나다
 *
 * 훑기는 두 가지를 스스로 포기한다. 줄은 제 머신에 붙은 곳에서만 올라오고(기둥 밖은 끝 머신의 줄만), 남의 줄로 흘러드는 끝을 막는 칸에는
 * 지하벨트 한 종류를 따로 남겨 둔다. 그래서 되는 판을 안 된다고 할 수는 있어도, 안 되는 판을 된다고 하지는 않는다.
 */
const path = require('path');
const M = require(path.join(__dirname, '../../../tempPlanDocs/split-belt-문제와-도달-가능-영역-배열-문제-정리/짓는-법/모델.cjs'));
const K = M.K;

/**
 * 줄 `L`({a, b, d}) 을 놓을 수 있으면 행마다 누구의 칸인지, 아니면 null. `T` 는 지하벨트의 종류 수, `block` 이면 그 가운데 하나를 막는 칸에 남겨 둔다.
 * `price`({belt, ug}) 를 주면 같은 것을 기억한 것 가운데 비용이 가장 작은 것만 남긴다 — 그러면 나온 것이 가장 싼 배치다. `price.all` 이면 합치지 않고 다 늘어놓는다(시험용).
 */
function sweep(N, L, T, side, block, seen, price) {
  if (block && T < 1) return null;
  const kinds = block ? T - 1 : T, n = L.length, S = (i) => L[i].d === 'S', R0 = -K, R1 = 3 * N - 1 + K;
  const mach = (r) => (r < 0 ? 0 : r >= 3 * N ? N + 1 : ((r / 3) | 0) + 1);
  // st 줄마다 0 아직 · 1 땅 위 · 2 땅속 · 3 끝남 | o 이 칸의 줄 · len 덩어리의 길이(1, 2 이상) · top 그 줄의 맨 위 덩어리인가 · next c 이어짐 · u 땅속으로 · f 끝남
  let cur = new Map([['', { st: new Array(n).fill(0), o: -1, len: 0, top: false, next: '', met: 0, can: false, r: R0 - 1, back: null, pay: 0, ug: 0 }]]);
  for (let r = R0; r <= R1; r++) {
    const m = mach(r), nxt = new Map();
    for (const s of cur.values()) for (const o of s.next === 'c' ? [s.o] : [-1, ...L.keys()]) {
      let st = s.st, len = 0, top = false, owe = false;
      if (o >= 0) {
        if (s.next === 'c') { len = 2; top = s.top; }
        else {
          if (o === s.o || st[o] === 3) continue; // 붙은 두 칸은 한 덩어리다
          len = 1; top = st[o] === 0;
          // 끝난 줄 바로 아래에서 같은 방향의 줄이 시작한다 — 흘러들지 않게 끝을 막는 칸으로 바꾼다
          if (top && s.o >= 0 && s.next === 'f' && L[s.o].d === L[o].d) { if (!block || (S(o) && !s.can)) continue; owe = !S(o); }
        }
        if (S(o) ? m > L[o].b : m < L[o].a) continue;
        if (m < L[o].a || m > L[o].b) { // 제 머신이 아닌 곳
          const outside = (m === 0 && L[o].a === 1) || (m === N + 1 && L[o].b === N);
          if (!outside && !(S(o) ? m === L[o].a - 1 : m === L[o].b + 1 && s.next === 'c')) continue;
        }
        st = st.slice(); st[o] = 1;
      }
      for (const next of o < 0 ? [''] : ['c', 'u', 'f']) {
        if (o >= 0) {
          if (len === 1 && next === 'u' && (owe || !top || (S(o) && !side))) continue; // 가운데 덩어리는 두 칸 · 옆 입구
          if (len === 1 && next === 'f' && !side && (owe || (!top && !S(o)))) continue;
          if (next !== 'c' && S(o) && m < L[o].a && m > 0) continue;
          if (next === 'u' && !S(o) && m > L[o].b && m <= N) continue;
        }
        const dig = { S: 0, N: 0 }; // 같은 방향으로 이 행을 지나는 땅속 구간
        for (let i = 0; i < n; i++) if (i !== o && st[i] === 2) dig[L[i].d]++;
        if (o >= 0 && ((len === 1 && !top) || next === 'u')) dig[L[o].d]++;
        if (dig.S > kinds || dig.N > kinds) continue;
        const to = o >= 0 ? st.slice() : st; if (o >= 0) to[o] = next === 'c' ? 1 : next === 'u' ? 2 : 3;
        let met = m < 1 ? 0 : s.met | (o >= 0 ? 1 << o : 0); // 이 머신에서 선 줄
        if (m >= 1 && m <= N && r === 3 * m - 1) { // 머신의 마지막 행 — 맡는 줄이 다 섰나, 더 갈 줄과 끝난 줄이 맞나
          let ok = true;
          for (let i = 0; i < n && ok; i++) {
            const on = to[i] === 1 || to[i] === 2, l = L[i];
            if (l.a <= m && m <= l.b && !(met & (1 << i))) ok = false;
            if (l.a <= m && m < l.b && !on) ok = false;
            if (S(i) ? l.b <= m && on : l.a > m && to[i] !== 0) ok = false;
            if (!S(i) && l.b === m && m < N && to[i] === 2) ok = false;
          }
          if (!ok) continue; met = 0;
        }
        const can = next === 'f' && (len === 2 || (top && side));
        const key = `${to.join('')}|${next}${o}${next === 'c' && top ? 't' : ''}${can ? 'e' : ''}|${met}`;
        const under = o >= 0 && (next === 'u' || (len === 1 && !top)) ? 1 : 0, pay = s.pay + (price && o >= 0 ? (under ? price.ug : price.belt) : 0), had = nxt.get(key);
        if (price?.all) nxt.set(nxt.size, { st: to, o, len, top, next, met, can, r, back: s, pay, ug: s.ug + under });
        else if (!had || pay < had.pay) nxt.set(key, { st: to, o, len, top, next, met, can, r, back: s, pay, ug: s.ug + under });
      }
    }
    cur = nxt;
    if (seen && r >= 0 && r < 3 * N - 1 && r % 3 === 2) seen.most = Math.max(seen.most, cur.size);
  }
  const done = [...cur.values()].filter((s) => s.st.every((x) => x === 3)); if (!done.length) return null;
  const s = price ? done.reduce((p, q) => (q.pay < p.pay ? q : p)) : done[0], own = []; for (let v = s; v.back; v = v.back) if (v.o >= 0) own.push([v.r, v.o]);
  if (seen && price) Object.assign(seen, { pay: s.pay, ug: s.ug, ways: done.length });
  return new Map(own.reverse());
}
const fits = (N, L, T, side, seen) => sweep(N, L, T, side, false, seen) ?? sweep(N, L, T, side, true, seen);
const formula = (N, L) => { for (let m = 1; m <= N; m++) { const c = L.filter((l) => l.a <= m && m <= l.b).length, p = L.filter((l) => l.a < m && m < l.b).length; if (c + Math.max(0, p - 2) > 3) return false; } return true; };
/** 지은 것을 기존 저장소의 판정에 넣는다. 그 판정이 보지 않는 것(맡는 머신마다 칸이 있나)은 여기서 본다 */
const holds = (N, L, lines, own) => L.every((l, i) => { for (let m = l.a; m <= l.b; m++) if (![3 * m - 3, 3 * m - 2, 3 * m - 1].some((r) => own.get(r) === i)) return false; return true; }) && M.finalCheck(N, lines, L.map((l) => l.d), own);
module.exports = { sweep, fits, formula, holds, M };

/** 기존 기록 S13 의 판을 그대로 늘어놓고(지나가는-줄.cjs 와 같은 차례), 방향을 다 해 본다 */
function items(N, T, side, NI, MAXC, find) {
  M.TYPES.length = 0; M.TYPES.push(...['Y', 'R', 'E'].slice(0, T));
  const pos = []; for (let m = 1; m <= N; m++) { pos.push({ t: 'split', m }); if (m < N) pos.push({ t: 'between', m }); }
  const cuts = [[]]; const rec = (start, cur) => { for (let k = start; k < pos.length; k++) { const nx = [...cur, pos[k]]; cuts.push(nx); if (nx.length < MAXC) rec(k + 1, nx); } }; if (MAXC) rec(0, []);
  const forms = cuts.map((c) => ({ splits: c.filter((x) => x.t === 'split').map((x) => x.m), betweens: c.filter((x) => x.t === 'between').map((x) => x.m) }));
  function* pick(k, start) { if (!k) { yield []; return; } for (let i = start; i < forms.length; i++) for (const rest of pick(k - 1, i)) yield [forms[i], ...rest]; }
  const n = { slot: 0, form: 0, sweep: 0, find: 0, formOnly: 0, sweepOnly: 0, findOnly: 0 }, eg = [];
  for (const fs of pick(NI, 0)) {
    const sets = fs.map((f, i) => M.linesOf({ name: 'XYZW'[i], kind: 'single', ...f }, N));
    // 칸이 넘치는 판은 작은 몫을 보기 전에 뺀다
    const flat = sets.flat(); let slot = true; for (let m = 1; m <= N && slot; m++) if (flat.filter((l) => l.a <= m && m <= l.b).length > 3) slot = false; if (!slot) continue;
    for (const c of sets.map((ls) => [...M.smallSides(ls)]).reduce((acc, l) => acc.flatMap((x) => l.map((v) => [...x, v])), [[]])) {
      const ls = []; sets.forEach((set, k) => set.forEach((l, i) => ls.push({ ...l, small: c[k].get(i) || [], ...(side ? {} : { noSideLoad: true }) })));
      n.slot++; const form = formula(N, ls); if (form) n.form++;
      let ok = false;
      for (let mask = 0; mask < 1 << ls.length && !ok && form; mask++) {
        const L = ls.map((l, i) => ({ a: l.a, b: l.b, d: mask & (1 << i) ? 'N' : 'S' }));
        if (ls.every((l, i) => l.small.every((m) => m === (L[i].d === 'S' ? l.b : l.a)))) { const own = fits(N, L, T, !!side); if (own) { if (!holds(N, L, ls, own)) throw new Error('판정에 걸림'); ok = true; } }
      }
      if (ok) n.sweep++; else if (form) { n.formOnly++; if (eg.length < 3) eg.push(ls.map((l) => `${l.item}${l.a}-${l.b}`).join(' ')); }
      if (find) { const real = !!M.solve(N, ls, false); if (real) n.find++; if (ok && !real) n.sweepOnly++; if (!ok && real) n.findOnly++; }
    }
  }
  console.log(`머신 ${N} · 품목 ${NI} · 끊는 자리 ${MAXC}까지 · 지하벨트 ${T}종 · 옆 입구 ${side ? '씀' : '안 씀'}: 칸 수로 맞는 판 ${n.slot} · 식으로도 맞는 판 ${n.form} · 훑기가 지은 판 ${n.sweep}${n.formOnly ? ` (식은 된다는데 못 지은 판 ${n.formOnly}: ${eg.join(' / ')})` : ''}${find ? ` · 찾기가 지은 판 ${n.find} (훑기만 ${n.sweepOnly} · 찾기만 ${n.findOnly})` : ''}`);
}

if (require.main === module && process.argv[2] === 'items') { const [N, T, side, NI, MAXC] = process.argv.slice(3).map(Number); items(N, T, side, NI, MAXC, process.argv[8] === 'find'); }
else if (require.main === module) {
  const what = process.argv[2], [N, T, side, sec = 30, seed = 1] = process.argv.slice(3).map(Number);
  M.TYPES.length = 0; M.TYPES.push(...['Y', 'R', 'E'].slice(0, T));
  let x = seed; const rnd = () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const lines = (L) => L.map((l, i) => ({ item: `X${i}`, kind: 'single', a: l.a, b: l.b, small: [], ...(side ? {} : { noSideLoad: true }) }));
  const done = new Set(), seen = { most: 0 }, n = { all: 0, full: 0, real: 0, yes: 0, bad: 0, formNo: 0, falseYes: 0, falseNo: 0, formYes: 0, formBad: 0 }, eg = [];
  const until = Date.now() + sec * 1000; let same = 0, tFind = 0, tMine = 0;
  while (Date.now() < until && same < 20000) {
    // 머신마다 줄이 셋까지 차게 무작위로 채운다
    const L = [], room = new Array(N + 2).fill(3); room[0] = room[N + 1] = 0;
    for (let k = 0; k < 6 * N; k++) { const a = 1 + ((rnd() * N) | 0), b = Math.min(N, a + ((rnd() * Math.min(N, 5)) | 0)); let ok = true; for (let m = a; m <= b; m++) if (!room[m]) ok = false; if (!ok) continue; for (let m = a; m <= b; m++) room[m]--; L.push({ a, b, d: rnd() < 0.5 ? 'S' : 'N' }); }
    if (L.length < 2 || L.length > 3 * N) continue;
    L.sort((p, q) => p.a - q.a || p.b - q.b || (p.d < q.d ? -1 : 1));
    const name = L.map((l) => `${l.a}-${l.b}${l.d}`).join(' '); if (done.has(name)) { same++; continue; } done.add(name);
    n.all++; if (room.slice(1, N + 1).every((v) => v === 0)) n.full++;
    let t = performance.now(); const own = fits(N, L, T, !!side, seen); tMine += performance.now() - t;
    const f = formula(N, L); if (f) n.formYes++;
    if (own) { n.yes++; if (!holds(N, L, lines(L), own)) n.bad++; }
    if (what !== 'all') continue;
    t = performance.now(); const real = !!M.searchRows(N, lines(L), L.map((l) => l.d), -K, 3 * N - 1 + K); tFind += performance.now() - t;
    if (real) n.real++; if (f && !real) n.formBad++; if (!f && real) n.formNo++;
    if (own && !real) n.falseYes++; if (!own && real) { n.falseNo++; if (eg.length < 3) eg.push(name); }
  }
  const head = `머신 ${N} · 지하벨트 ${T}종 · 옆 입구 ${side ? '씀' : '안 씀'}: 판 ${n.all}(칸이 꽉 찬 판 ${n.full})`;
  if (what === 'all') console.log(`${head} · 찾기가 지은 판 ${n.real}\n   식 — 된다고 했는데 못 지음 ${n.formBad} · 안 된다고 했는데 지음 ${n.formNo}\n   훑기 — 된다고 했는데 못 지음 ${n.falseYes} · 안 된다고 했는데 지음 ${n.falseNo}${eg.length ? `(${eg.join(' / ')})` : ''} · 지은 것이 판정에 걸림 ${n.bad}\n   경계에서 기억한 것 많아야 ${seen.most}가지 · 판 하나에 찾기 ${(tFind / n.all).toFixed(1)} ms, 훑기 ${(tMine / n.all).toFixed(1)} ms`);
  else console.log(`${head} · 식이 된다고 한 판 ${n.formYes} · 훑기가 된다고 한 판 ${n.yes} · 그 가운데 지은 것이 판정에 걸림 ${n.bad} · 경계에서 기억한 것 많아야 ${seen.most}가지 · 판 하나에 ${(tMine / n.all).toFixed(1)} ms`);
}
