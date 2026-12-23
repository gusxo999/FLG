import { downCounts, extractAll, widen, type MachineRules, type Widened } from '../../../src/autoLayout/lineTable/ruler/machine';
/**
 * 경우를 세는 셈이 *가장 좋은 경우* 도 찾아 주나 — 기존 저장소의 The State 셈(`ruler/machine.ts`)을 그대로 부르고, 그 위에서 더하기를 최솟값으로 바꾼다.
 * 세는 셈은 The State 마다 *거기까지 온 경우의 수* 를 더한다. 같은 자리에서 *거기까지 온 것 가운데 가장 작은 비용* 을 들면 가장 좋은 비용이 나온다.
 *   저장소의 뿌리에서   npx vite-node fab/lab/boards/best.ts same     경우를 모두 늘어놓아 찾은 최솟값과 견준다(비용은 무작위)
 *                       npx vite-node fab/lab/boards/best.ts big      늘어놓을 수 없는 판에서 걸리는 시간
 *                       npx vite-node fab/lab/boards/best.ts interim <씨앗> <초>   The Interim Rule 을 켜고 끌 때 줄 수와 가장 적은 인서터 수가 달라지나
 *                       npx vite-node fab/lab/boards/best.ts lines    줄 수를 늘리면 가장 적은 인서터 수가 달라지나 — 줄 표의 보기 판들
 */
const RULES: MachineRules = { contiguous: true, lastChild: true, lastParent: true, sameOrder: true, parentAll: true, childCap: true, lineCap: true, shares: false };
type Cost = (t: number, codes: readonly number[]) => number;
let x = 7; const rnd = () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** The State 를 앞에서부터 — 가장 작은 비용과 그런 경우의 수 */
function best(w: Widened, cost: Cost): { cost: number; ways: number } | null {
  let cur = new Map([...w.levels[0].keys()].map((k) => [k, { cost: 0, ways: 1 }]));
  for (let t = 0; t < w.units.length; t++) {
    const next: typeof cur = new Map();
    for (const [key, v] of cur) for (const e of w.levels[t].get(key)!.edges) {
      const c = v.cost + cost(t, e.codes), had = next.get(e.next);
      if (!had || c < had.cost - 1e-9) next.set(e.next, { cost: c, ways: v.ways }); else if (Math.abs(c - had.cost) <= 1e-9) had.ways += v.ways;
    }
    cur = next;
  }
  let out: { cost: number; ways: number } | null = null;
  for (const v of cur.values()) if (!out || v.cost < out.cost - 1e-9) out = { ...v }; else if (Math.abs(v.cost - out.cost) <= 1e-9) out.ways += v.ways;
  return out;
}
/** 인서터의 수 — 머신이 들르는 줄마다 하나 */
const hands: Cost = (_, codes) => codes.filter((k) => k).length;
const one = (n: number) => n + 2 * (2 ** n - 1 - n), all = (N: number, M: number, L: number) => (one(N) * one(M)) ** L;
const big = (v: number) => (v < 1e6 ? v.toLocaleString('en-US') : v.toExponential(1));

if (process.argv[2] === 'same') {
  let boards = 0, tried = 0, wrong = 0, most = 0;
  const until = Date.now() + 40_000;
  while (Date.now() < until && boards < 400) {
    const N = 2 + Math.floor(rnd() * 5), M = 2 + Math.floor(rnd() * 5), cap = 15, d = Math.round((1.5 + rnd() * 20) * 2) / 2, p = Math.round((1.5 + rnd() * 25) * 2) / 2;
    if (M * p < N * d) continue;
    const L = Math.ceil((N * d) / cap - 1e-9) + (rnd() < 0.3 ? 1 : 0); if (L > 5) continue;
    let w; try { w = widen({ parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap }, L, RULES, 60_000, { until: performance.now() + 2500, limitMs: 2500 }); } catch { continue; }
    if (!w.total || w.total > 60_000) continue;
    const paths = extractAll(w, downCounts(w)); if (paths.length !== w.total) throw new Error('늘어놓은 수가 다르다');
    boards++; most = Math.max(most, w.total);
    for (let k = 0; k < 5; k++) {
      // 머신 · 줄 · 표시마다 무작위 값 — 더해서 매기는 기준이면 무엇이든 되나
      const table = w.units.map(() => Array.from({ length: L }, () => Array.from({ length: 6 }, (_, q) => (q ? Math.floor(rnd() * 100) : 0)))), cost: Cost = k ? (t, codes) => codes.reduce((s, q, b) => s + table[t][b][q], 0) : hands;
      const real = Math.min(...paths.map((path) => path.reduce((s, codes, t) => s + cost(t, codes), 0))), mine = best(w, cost)!; tried++;
      if (Math.abs(real - mine.cost) > 1e-9) wrong++;
    }
  }
  console.log(`판 ${boards} · 비용 ${tried}가지 · 다 늘어놓아 찾은 최솟값과 다른 것 ${wrong} · 남은 경우가 가장 많은 판 ${most.toLocaleString('en-US')}`);
} else if (process.argv[2] === 'interim') {
  x = Number(process.argv[3] ?? 1); const until = Date.now() + Number(process.argv[4] ?? 45) * 1000, FREE: MachineRules = { ...RULES, contiguous: false, sameOrder: false }, seen = new Set<string>();
  const out = { boards: 0, same: 0, moreHands: 0, moreLines: 0, none: 0, late: 0 }, eg: string[] = [];
  while (Date.now() < until) {
    const N = 2 + Math.floor(rnd() * 4), M = 2 + Math.floor(rnd() * 4), cap = 15, d = Math.round((1.5 + rnd() * 25) * 2) / 2, p = Math.round((1.5 + rnd() * 25) * 2) / 2, L0 = Math.ceil((N * d) / cap - 1e-9);
    if (M * p < N * d || L0 > 4) continue; const key = [N, d, M, p].join(); if (seen.has(key)) continue; seen.add(key);
    const least = (rules: MachineRules): { L: number; cost: number } | null => { for (let L = L0; L <= Math.min(L0 + 1, 4); L++) { const w = widen({ parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap }, L, rules, 60_000, { until: performance.now() + 4000, limitMs: 4000 }), b = w.total ? best(w, hands) : null; if (b) return { L, cost: b.cost }; } return null; };
    let on, off; try { on = least(RULES); off = least(FREE); } catch { out.late++; continue; }
    out.boards++;
    if (!off) out.none++; else if (!on || on.L > off.L) { out.moreLines++; if (eg.length < 4) eg.push(`줄 ${key}: ${on?.L ?? '없음'} / ${off.L}`); } else if (on.cost > off.cost) { out.moreHands++; if (eg.length < 4) eg.push(`인서터 ${key}: ${on.cost} / ${off.cost}`); } else out.same++;
  }
  console.log(JSON.stringify(out), eg.join(' · '));
} else if (process.argv[2] === 'lines') {
  for (const [name, N, d, M, p, cap] of [['교육 보기', 2, 10, 2, 12, 15], ['원본 보기', 2, 16, 3, 12, 15], ['두 끝이 다 셋인 판', 3, 10, 3, 12, 15], ['줄 상한이 작은 판', 2, 16, 3, 12, 7.5], ['The child 6 대', 3, 15, 6, 12, 15], ['판 가', 2, 12, 3, 8, 15], ['앱의 기본 크기', 12, 6, 12, 6, 15]] as const) {
    const L0 = Math.ceil((N * d) / cap - 1e-9), out: string[] = [];
    for (let L = L0; L <= L0 + 2; L++) {
      let w; try { w = widen({ parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap }, L, RULES, 60_000, { until: performance.now() + 6000, limitMs: 6000 }); } catch { out.push(`줄 ${L} 시간 초과`); continue; }
      const b = w.total ? best(w, hands) : null; out.push(b ? `줄 ${L} 에 ${b.cost}개` : `줄 ${L} 에 남는 경우 없음`);
    }
    // 줄마다 양쪽 머신을 같은 수로 나누어 맡기면 두 줄에 걸치는 머신이 없어 머신마다 인서터가 하나다. 그렇게 되는 가장 적은 줄 수
    let even = L0; while (even <= Math.min(N, M) && (N % even || M % even || (N / even) * d > cap + 1e-9 || (M / even) * p < (N / even) * d - 1e-9)) even++;
    console.log(`${name}: ${out.join(' · ')}${even <= Math.min(N, M) ? ` · 머신을 고르게 나누면 줄 ${even} 에 ${N + M}개` : ''}`);
  }
} else {
  for (const [N, d, M, p, cap, more] of [[2, 16, 3, 12, 15, 0], [4, 10, 6, 7, 15, 0], [6, 10, 5, 13, 15, 0], [8, 7, 8, 8, 15, 0], [8, 7, 8, 8, 15, 1], [5, 16, 7, 12, 15, 0], [12, 5, 10, 6.5, 15, 0], [16, 3.5, 12, 5, 15, 0]] as const) {
    const L = Math.ceil((N * d) / cap - 1e-9) + more, spec = { parentCount: N, parentRate: d, childCount: M, childRate: p, lineCap: cap };
    const t0 = performance.now(); let w; try { w = widen(spec, L, RULES, 400_000, { until: performance.now() + 50_000, limitMs: 50_000 }); } catch (e) { console.log(`받는 머신 ${N}×${d} · 만드는 머신 ${M}×${p} · 줄 ${L}: ${(e as Error).message.slice(0, 80)}`); continue; }
    const t1 = performance.now(), b = best(w, hands), t2 = performance.now(), worst = best(w, (t, c) => -hands(t, c));
    console.log(`받는 머신 ${N}×${d} · 만드는 머신 ${M}×${p} · 줄 ${L}: 처음 경우 ${big(all(N, M, L))} · 규칙을 지키는 경우 ${big(w.total)} · 기억한 상태 많아야 ${w.peak} · 세는 시간 ${(t1 - t0).toFixed(0)}ms · 가장 적은 인서터 ${b?.cost}(그런 경우 ${b ? big(b.ways) : 0}) 가장 많은 인서터 ${worst ? -worst.cost : '-'} · 고르는 데 더 든 시간 ${(t2 - t1).toFixed(1)}ms`);
  }
}
