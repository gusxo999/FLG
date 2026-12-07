// 적재기 가정의 레인 채우기 — 적재기.md §4 · §7 의 셈을 판에 대 본다. 실행: node 적재기-채우기.cjs
// 줄 l 의 실을 수 있는 양 T_l = (첫 머신이 두 줄 머신이면 그 몫) + (한 줄 머신들의 내는 양 합)
// 두 줄 머신 c(내는 양 r, 줄 l · l')의 줄 l 몫 = min(A_l, max(r/2, r - A_l'))
// 조건: 모든 줄에서 T_l >= A_l
function shares(r, Al, Alp) { return Math.min(Al, Math.max(r / 2, r - Alp)); }
function check(board) {
  const { A, two = [], one = [] } = board; // two: [{r, l:[a,b]}], one: [{r, l}]
  const T = A.map(() => 0);
  for (const c of two) { const [a, b] = c.l; T[a] += shares(c.r, A[a], A[b]); T[b] += shares(c.r, A[b], A[a]); }
  for (const c of one) T[c.l] += c.r;
  return { T, ok: T.every((t, i) => t >= A[i] - 1e-9) };
}
const boards = {
  '가 · 적재기 ①': { A: [12, 12], two: [{ r: 8, l: [0, 1] }], one: [{ r: 8, l: 0 }, { r: 8, l: 1 }] },
  '가 · 적재기 ②': { A: [12, 12], two: [{ r: 8, l: [0, 1] }], one: [{ r: 8, l: 0 }, { r: 8, l: 0 }] },
  'A · B': { A: [8, 8], two: [{ r: 8, l: [0, 1] }], one: [{ r: 8, l: 0 }] },
  '앞 레인이 작은 판(줄 2 가 3)': { A: [13, 3], two: [{ r: 8, l: [0, 1] }], one: [{ r: 8, l: 0 }] },
};
for (const [n, b] of Object.entries(boards)) console.log(n, JSON.stringify(check(b)));

// U11: The parent 3 × 15 · The child 5 × 9 · Cap 15 · 남는 몫 0 → 모든 자식이 100% 여야 하므로 T_l = A_l
// 줄 수 L 마다, 자식마다 (두 줄 쌍) 또는 (한 줄) 을 고르는 모든 꼴을 늘어놓고(잣대) T 가 Cap 이하 · 합 45 인 꼴을 센다.
function u11(L, r = 9, n = 5, cap = 15) {
  const opts = [];
  for (let a = 0; a < L; a++) opts.push({ one: a });
  for (let a = 0; a < L; a++) for (let b = a + 1; b < L; b++) opts.push({ two: [a, b] });
  let found = [], total = 0;
  const pick = (i, acc) => {
    if (i === n) {
      total++;
      const firsts = new Map(); // 한 줄에 두 줄 머신은 많아야 하나(첫 머신)
      for (const o of acc) if (o.two) for (const l of o.two) { if (firsts.has(l)) return; firsts.set(l, 1); }
      // 남는 몫 0: 두 줄 머신은 r/2 씩(넘침이 없는 꼴만 — 넘침은 A_l' < r/2 일 때)
      const T = Array(L).fill(0);
      for (const o of acc) { if (o.two) { T[o.two[0]] += r / 2; T[o.two[1]] += r / 2; } else T[o.one] += r; }
      if (T.every(t => t > 0 && t <= cap)) found.push(T.slice().sort((x, y) => y - x).join('/'));
      return;
    }
    for (const o of opts) pick(i + 1, [...acc, o]);
  };
  pick(0, []);
  return { L, total, answers: [...new Set(found)] };
}
for (const L of [3, 4, 5]) console.log('U11', JSON.stringify(u11(L)));
