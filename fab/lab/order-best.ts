import { readFileSync } from 'node:fs';
import { cut, type Netlist } from '../src/layout/cut';
import { vanillaCatalog } from '../src/recipe/catalog';
import { defaultMake, tierSettings, toJob, type Depth, type Tier } from '../src/recipe/job';
/**
 * 묶음의 순서도 상태 위에서 셀 수 있나 — 가장 좋은 순서를 찾지 않고 낸다.
 *   order-best.ts check                 작은 것은 모든 순서(계승)를 늘어놓은 값과 견준다
 *   order-best.ts all <가장 많은 묶음 수> [i n]   바닐라의 배치마다 가장 좋은 순서와 *계산이 낸 순서 그대로* 를 견준다
 *
 * 묶음을 위에서 아래로 한 줄로 세운다고 본다. 밖에서 들어오는 줄은 맨 위에서, 나가는 줄은 맨 아래로 간다.
 * 두 묶음 사이를 지나가는 줄의 수는 *위에 무엇무엇이 있나* 만으로 정해진다 — 그 안의 순서와는 상관없다. 그래서 기억할 것은 묶음의 모음 하나고,
 * 가짓수는 계승(n!)이 아니라 2의 거듭제곱(2ⁿ)이다. 통로의 폭은 *가장 많이 지나가는 곳의 줄 수*, 벨트의 길이는 *지나가는 줄 수의 합* 으로 본다.
 */
const c = vanillaCatalog();
/** 모음 S 가 위에 있을 때 그 아래 경계를 지나가는 줄 수 */
function cuts(net: Netlist): { n: number; at: (S: number) => number } {
  const n = net.parts.length, l = net.nets.map((x) => ({ up: x.from.includes('edge'), down: x.to.includes('edge'), mask: [...x.from, ...x.to].reduce<number>((m, p) => (p === 'edge' ? m : m | (1 << p)), 0) }));
  return { n, at: (S) => { let k = 0; for (const x of l) if ((x.up || x.mask & S) && (x.down || x.mask & ~S)) k++; return k; } };
}
/** 가장 좋은 순서 — 가장 붐비는 곳의 줄 수를 줄이고, 같으면 지나가는 줄의 합을 줄인다. 합만 가장 작게 한 값도 함께 */
function best(net: Netlist): { crowd: number; sum: number } {
  const { n, at } = cuts(net), full = (1 << n) - 1, top = new Uint8Array(full + 1).fill(255), sum = new Uint16Array(full + 1).fill(65535); top[0] = at(0); sum[0] = 0;
  for (let S = 1; S <= full; S++) {
    let t = 255, s = 65535; for (let r = S; r; r &= r - 1) { const p = S & ~(r & -r); if (top[p] < t) t = top[p]; if (sum[p] < s) s = sum[p]; }
    const k = at(S); top[S] = Math.max(t, k); sum[S] = s + (S === full ? 0 : k);
  }
  return { crowd: top[full], sum: sum[full] };
}
const walk = (net: Netlist, order: number[]) => { const { n, at } = cuts(net); let S = 0, crowd = at(0), sum = 0; order.forEach((p, i) => { S |= 1 << p; const k = at(S); crowd = Math.max(crowd, k); if (i < n - 1) sum += k; }); return { crowd, sum }; };
const given = (net: Netlist) => walk(net, net.parts.map((_, i) => net.parts.length - 1 - i));
function* every(l: number[]): Generator<number[]> { if (!l.length) { yield []; return; } for (const x of l) for (const r of every(l.filter((y) => y !== x))) yield [x, ...r]; }

const rows = readFileSync('lab/out/all.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((x) => x.w);
const netOf = (x: { recipe: string; tier: string; depth: string; rate: number }): Netlist => { const name = c.recipes.get(x.recipe)!.out[0].name, make = defaultMake(c, [name], x.depth as Depth); make.set(name, x.recipe); return cut(toJob(c, { ...tierSettings(c, x.tier as Tier, make), make, target: [{ name, rate: x.rate }] }).work); };

if (process.argv[2] === 'check') {
  let same = 0, bad = 0, most = 0; const until = Date.now() + 40_000;
  for (const x of rows.filter((r) => r.parts >= 3 && r.parts <= 8).sort((a, b) => a.parts - b.parts || a.recipe.localeCompare(b.recipe)).filter((_, i) => i % 3 === 0)) {
    if (Date.now() > until) break;
    const net = netOf(x); let crowd = 1e9, sum = 1e9, k = 0; for (const o of every(net.parts.map((_, i) => i))) { const v = walk(net, o); crowd = Math.min(crowd, v.crowd); sum = Math.min(sum, v.sum); k++; }
    const b = best(net); most = Math.max(most, k); if (b.crowd === crowd && b.sum === sum) same++; else bad++;
  }
  console.log(`모든 순서를 늘어놓은 값과 같은 배치 ${same} · 다른 배치 ${bad} · 늘어놓은 순서 많아야 ${most.toLocaleString('en-US')}`);
} else {
  const N = Number(process.argv[3] ?? 18), [i0, n0] = process.argv.length > 5 ? process.argv.slice(4, 6).map(Number) : [0, 1];
  for (const [k, x] of rows.filter((r) => r.parts > 1).sort((a, b) => b.parts - a.parts || a.recipe.localeCompare(b.recipe)).entries()) {
    if (k % n0 !== i0) continue; const net = netOf(x); if (net.parts.length > N) { console.log(JSON.stringify({ parts: net.parts.length })); continue; }
    const t = performance.now(), b = best(net), ms = performance.now() - t, g = given(net); console.log(JSON.stringify({ parts: net.parts.length, crowd: b.crowd, sum: b.sum, gc: g.crowd, gs: g.sum, ms }));
  }
}
