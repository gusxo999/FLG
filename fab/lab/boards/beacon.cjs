/**
 * 신호기 하나의 범위(32×32, 가운데 4×4 는 신호기)에 머신이 몇 대까지 들어가나 — 가로줄로 놓는 구조 안에서.
 *   node beacon.cjs            머신 크기와 벨트 줄 수마다 최댓값
 *   node beacon.cjs check      합치지 않고 모든 차례를 늘어놓은 값과 견준다(작은 범위)
 * 머신은 한 칸만 걸쳐도 효과를 받는다(모드의 값: 범위는 가운데에서 15.7, 머신의 충돌 상자는 칸보다 조금 작다). 그래서 머신은 밖으로 s − 1 칸까지 나가고,
 * 벨트와 인서터는 밖에 있어도 된다. 머신의 줄마다 위나 아래에 *인서터 한 줄 + 벨트 k 줄* 이 붙어 있어야 하고, 벨트 묶음 하나는 위아래 두 줄이 함께 쓴다.
 * 위에서 아래로 훑으며 기억하는 것은 *지금 높이* 와 *바로 위 머신 줄이 벨트를 만났나* 뿐이다. 높이를 기억하므로 가운데의 구멍은 그 높이의 줄이 담는 수만 바꾼다.
 * 신호기에 막히는 것은 둘이다 — 신호기와 높이가 겹치는 머신 줄은 왼쪽과 오른쪽으로 나뉘고, 인서터나 벨트가 신호기와 높이가 겹치는 머신 줄은 신호기 바로 위아래의
 * 머신이 칸을 잃는다. 한 대마다 인서터 둘(받는 것 · 내는 것)이 설 칸이 남아야 센다.
 * 전봇대 · 유체 · 벨트가 나르는 양은 보지 않는다.
 */
function most(s, k, { half = 16, hole = 2, merge = true, need = 2 } = {}) {
  const wide = Math.floor((2 * half + 2 * (s - 1)) / s), part = 2 * Math.floor((half - hole + s - 1) / s), memo = new Map(); let seen = 0;
  // 구멍 [-hole, hole) 에 걸치되 막히지 않은 칸이 need 이상 남는 머신만으로 한 줄에 몇 대 — 왼쪽 끝부터 한 칸씩 밀며 센다
  const x0 = -half - s + 1, x1 = half + s - 1, line = new Array(x1 - x0 + 1).fill(0);
  for (let x = x0 + 1; x <= x1; x++) { const a = x - s, over = Math.max(0, Math.min(x, hole) - Math.max(a, -hole)); line[x - x0] = Math.max(line[x - 1 - x0], a >= x0 && s - over >= Math.min(need, s) ? line[a - x0] + 1 : 0); }
  const shut = line[x1 - x0], meets = (a, b) => hole > 0 && a < hole && b > -hole;
  /** 높이 y 의 머신 줄에 드는 수 — [a, b) 는 그 줄에 붙은 인서터와 벨트의 높이 */
  const holds = (y, a, b) => (meets(y, y + s) ? Math.max(part, 0) : meets(a, b) ? shut : wide), inside = (y) => y < half && y + s > -half;
  /** 높이 y 에서 할 수 있는 것 — st: 'free' 바로 위가 머신이 아니거나 벨트를 이미 만난 머신, 'owe' 벨트를 못 만난 머신 줄 바로 아래, 'belt' 벨트 묶음 바로 아래 */
  const go = (y, st) => {
    const key = y * 4 + { free: 0, owe: 1, belt: 2 }[st]; if (merge && memo.has(key)) return memo.get(key); seen++;
    let best = st === 'owe' ? { n: -Infinity, rows: null } : { n: 0, rows: null };
    const take = (n, r, rows) => { const v = n + r.n; if (v > best.n) best = { n: v, rows: { rows, next: r.rows } }; };
    if (st === 'owe') take(0, go(y + 1 + k, 'belt'), ['벨트', y + 1]);
    else {
      if (y < half) take(0, go(y + 1, 'free'), null);
      if (st === 'belt' && inside(y + 1)) { const n = holds(y + 1, y - k, y + 1); take(n, go(y + 1 + s, 'free'), ['머신', y + 1, n]); } // 인서터 한 줄을 사이에 두고
      if (st === 'free' && inside(y)) { const n = holds(y, y + s, y + s + 1 + k); take(n, go(y + s, 'owe'), ['머신', y, n]); }
      if (st === 'free' && y < half) take(0, go(y + k, 'belt'), ['벨트', y]);
    }
    if (merge) memo.set(key, best); return best;
  };
  const r = go(-half - s - k - 1, 'free'), rows = []; for (let v = r.rows; v; v = v.next) if (v.rows) rows.push(v.rows);
  return { n: r.n, rows, seen, wide, part };
}
module.exports = { most };
if (require.main === module) {
  if (process.argv[2] === 'check') { let same = 0, bad = 0, steps = 0; for (const s of [1, 2, 3]) for (const k of [1, 2]) for (const half of [3, 4, 5, 6]) for (const hole of [0, 1, 2]) { if (half * 2 + s + k > 17) continue; const a = most(s, k, { half, hole }), b = most(s, k, { half, hole, merge: false }); steps = Math.max(steps, b.seen); if (a.n === b.n) same++; else bad++; } console.log(`같은 판 ${same} · 다른 판 ${bad} · 늘어놓은 걸음 많아야 ${steps.toLocaleString('en-US')}`); }
  else for (const s of [3, 5, 7, 9]) {
    const flat = Math.floor((32 + 2 * (s - 1)) / s), room = Math.floor(((32 + 2 * (s - 1)) ** 2 - 16) / (s * s));
    console.log(`${s}×${s} 머신 — 벨트를 빼고 머신만 채워도 많아야 ${room}대 (바둑판으로는 ${flat}×${flat})`);
    for (const k of [1, 2, 3, 4]) { const t = performance.now(), r = most(s, k), none = most(s, k, { hole: 0 }); console.log(`   벨트 ${k}줄씩: ${r.n}대 (신호기 자리가 비어 있다면 ${none.n}) · 머신 줄 ${r.rows.filter((x) => x[0] === '머신').map((x) => `${x[1]}:${x[2]}`).join(' ')} · 벨트 묶음 ${r.rows.filter((x) => x[0] === '벨트').length} · 기억한 것 ${r.seen} · ${(performance.now() - t).toFixed(1)}ms`); }
  }
}
