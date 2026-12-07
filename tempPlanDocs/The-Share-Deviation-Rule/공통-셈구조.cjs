// 공통 셈구조 — 공통-셈구조.md 의 걸음 1 ~ 4 를 그대로 돈다. 실행: node 공통-셈구조.cjs
// 기구(인서터 · 적재기)는 값으로만 들어온다: 줄마다 상한 cap · 두 줄에 다 자리가 있을 때의 나눔 범위 split · 설 자리(여기서는 검사하지 않음).
// 받는 쪽은 다루지 않는다: 줄 l 의 받는 머신들이 A_l 만큼 가져간다고 놓는다.

/** 걸음 1: 어느 줄에서든 앞에 들르는 머신이 먼저인 차례. 고리가 있으면 null. */
function order(board) {
  const ids = Object.keys(board.machines), before = new Map(ids.map(i => [i, new Set()]));
  for (const l of board.lines) l.cvs.forEach((c, k) => { for (const d of l.cvs.slice(0, k)) before.get(c).add(d); });
  const out = [], done = new Set();
  while (out.length < ids.length) {
    const next = ids.find(i => !done.has(i) && [...before.get(i)].every(d => done.has(d)));
    if (!next) return null; // 고리 — 두 줄이 두 머신을 거꾸로 들른다
    out.push(next); done.add(next);
  }
  return out;
}

/** 걸음 2 ~ 4 를 한 번: choice[c] = 두 줄 머신 c 가 *두 줄에 다 자리가 있을 때* 첫 줄에 싣는 몫(범위 안의 한 값). */
function run(board, choice = {}) {
  const seq = order(board);
  if (!seq) return { cycle: true };
  const A = board.lines.map(l => l.A), loaded = A.map(() => 0), util = {};
  for (const c of seq) {
    const m = board.machines[c], L = board.lines.map((l, i) => l.cvs.includes(c) ? i : -1).filter(i => i >= 0);
    const room = i => A[i] - loaded[i];                       // 걸음 2: 그 자리에 남은 자리
    const x = {};
    if (L.length === 1) { const [l] = L; x[l] = Math.min(m.r, room(l), m.cap[l]); }
    else {                                                     // 걸음 3: 두 줄 머신
      const [l, k] = L, [lo, hi] = m.split[l];
      const s = Math.min(hi, Math.max(lo, choice[c] ?? (lo + hi) / 2));
      x[l] = Math.min(s, room(l), m.cap[l]); x[k] = Math.min(m.r - s, room(k), m.cap[k]);
      let excess = m.r - x[l] - x[k];                          // 자리보다 큰 몫은 다른 줄로
      for (const i of [l, k]) { const add = Math.max(0, Math.min(excess, room(i) - x[i], m.cap[i] - x[i])); x[i] += add; excess -= add; }
    }
    for (const i of L) loaded[i] += x[i];
    util[c] = Math.round(L.reduce((a, i) => a + x[i], 0) / m.r * 1000) / 10;
  }
  const lines = loaded.map((v, i) => Math.round(v * 100) / 100);
  return { lines, util, ok: loaded.every((v, i) => v >= A[i] - 1e-9) };    // 걸음 4
}

/** 걸음 4 의 *범위 어디여도* 를 잣대로: 두 줄 머신마다 범위를 다섯 점으로 늘어놓아 다 돈다(늘어놓기는 잣대일 뿐). */
function everywhere(board) {
  const twos = Object.keys(board.machines).filter(c => board.lines.filter(l => l.cvs.includes(c)).length === 2);
  const pts = c => { const l = board.lines.findIndex(L => L.cvs.includes(c)); const [lo, hi] = board.machines[c].split[l]; return [0, .25, .5, .75, 1].map(t => lo + (hi - lo) * t); };
  let worst = null, pass = 0, all = 0;
  const go = (i, ch) => {
    if (i === twos.length) { const r = run(board, ch); all++; if (r.ok) pass++; else if (!worst) worst = { choice: { ...ch }, ...r }; return; }
    for (const p of pts(twos[i])) go(i + 1, { ...ch, [twos[i]]: p });
  };
  go(0, {});
  return { pass, all, worst };
}

// 기구 값 — 인서터: 줄 l 의 나눔 범위 = [max(0, r − 다른 줄 팔 운반량), min(r, 이 줄 팔 운반량)] · 상한 = 팔 운반량
const ins = (r, capL, capK) => ({ r, cap: [capL, capK], split: [[Math.max(0, r - capK), Math.min(r, capL)], [Math.max(0, r - capL), Math.min(r, capK)]] });
//          적재기: 나눔 = r ÷ 2 한 값 · 상한 = 레인 상한
const ldr = (r, lane = 15) => ({ r, cap: [lane, lane], split: [[r / 2, r / 2], [r / 2, r / 2]] });
const one = (r, line, cap = 100) => ({ r, cap: { [line]: cap } });

const boards = {
  '가 · 같음 (인서터 · 팔 다 100)': { lines: [{ A: 12, cvs: ['1', '2', '3'] }, { A: 12, cvs: ['1', '2', '3'] }], machines: { 1: ins(8, 100, 100), 2: ins(8, 100, 100), 3: ins(8, 100, 100) } },
  '가 · 줄1팔2 (인서터 · 자식 1 · 2 의 줄 1 팔 2)': { lines: [{ A: 12, cvs: ['1', '2', '3'] }, { A: 12, cvs: ['1', '2', '3'] }], machines: { 1: ins(8, 2, 100), 2: ins(8, 2, 100), 3: ins(8, 100, 100) } },
  'A · B (인서터 · 팔 다 100)': { lines: [{ A: 8, cvs: ['A', 'B'] }, { A: 8, cvs: ['A'] }], machines: { A: ins(8, 100, 100), B: one(8, 0) } },
  '가 · 적재기 ①': { lines: [{ A: 12, cvs: ['1', '2'] }, { A: 12, cvs: ['1', '3'] }], machines: { 1: ldr(8), 2: one(8, 0, 15), 3: one(8, 1, 15) } },
  '가 · 적재기 ②': { lines: [{ A: 12, cvs: ['1', '2', '3'] }, { A: 12, cvs: ['1'] }], machines: { 1: ldr(8), 2: one(8, 0, 15), 3: one(8, 0, 15) } },
  'A · B (적재기)': { lines: [{ A: 8, cvs: ['A', 'B'] }, { A: 8, cvs: ['A'] }], machines: { A: ldr(8), B: one(8, 0, 15) } },
  '고리 (두 줄이 1 · 2 를 거꾸로 들른다)': { lines: [{ A: 8, cvs: ['1', '2'] }, { A: 8, cvs: ['2', '1'] }], machines: { 1: ins(8, 100, 100), 2: ins(8, 100, 100) } },
};
for (const [name, b] of Object.entries(boards)) {
  const e = everywhere(b);
  console.log(`\n${name}\n  범위 어디여도: ${e.all ? `${e.pass}/${e.all} 점에서 선다` : '—'}${e.worst ? ` · 어기는 보기 ${JSON.stringify(e.worst)}` : ''}`);
}
// 시간 셈이 잰 나눔(자식 1 의 줄 1 몫 1)을 넣으면 시간 셈의 가동률이 나오나
const r = run(boards['가 · 줄1팔2 (인서터 · 자식 1 · 2 의 줄 1 팔 2)'], { 1: 1, 2: 2 });
console.log('\n가 · 줄1팔2 에 시간 셈의 나눔(자식 1 줄 1 = 1)을 넣으면', JSON.stringify(r), '· 부모 1 =', Math.round(r.lines[0] / 12 * 1000) / 10 + '%');
const r2 = run(boards['가 · 줄1팔2 (인서터 · 자식 1 · 2 의 줄 1 팔 2)'], { 1: 2, 2: 2 });
console.log('자식 1 줄 1 = 2 (범위의 위 끝)이면', JSON.stringify(r2));
