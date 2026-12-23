// 물음 (가) — 세 양(계획한 양 · 팔 운반량 · 실제 흐름)이 처리되는 다섯 단계를 판 하나(6/s 판)의 값으로 낸다(2026-12-05).
//   npx vite-node tempPlanDocs/The-Share-Deviation-Rule/다섯-단계.ts   →  src/UI/components/lineTable/tempFiveStages.data.ts 를 새로 쓴다.
//   줄 표 화면의 접는 임시 단계(TempFiveStages.tsx)가 그 값을 읽는다(2026-12-10 — 초안을 쓰지 않아 앱 화면으로 옮겼다). (가)가 끝나면 셋을 함께 걷는다.
// ① 받은 값  ② 계획한 양 — 앱의 선형 계획(amount.ts 의 rangesOf · The Small Share Rule 3 은 앱처럼 끈 채)
// ③ 팔 운반량 → 두 줄 머신의 나눔 범위  ④ 실제 흐름 — 두 끝 셈(두-끝-셈.ts · AI 유도 · 확인 전)  ⑤ 가동률과 판정.
// 시간 셈은 잣대로만 댄다 — 아래 SIM 은 그 값을 옮겨 적은 것이고, 조건으로 쓰지 않는다.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rangesOf } from '../../src/autoLayout/lineTable/make/amount';
import { both, type Board } from './두-끝-셈';

const here = dirname(fileURLToPath(import.meta.url));
const R = 6, CAP = 15, SLOW = 2;
const LINES = [{ child: ['1', '2'], parent: ['1', '2'] }, { child: ['1', '3'], parent: ['3', '2'] }];
const board = (slow: boolean): Board => ({
  lineCap: CAP, lines: LINES,
  children: { 1: { r: R }, 2: { r: R }, 3: { r: R } },
  parents: { 1: { r: R }, 2: { r: R, cap: slow ? { 0: SLOW } : {} }, 3: { r: R } },
});
const ASSIGN = [
  { id: '①', name: '팔 다 100/s', slow: false },
  { id: '②', name: `부모 2 의 줄 1 팔 ${SLOW}/s · 다른 팔 100/s`, slow: true },
];
// 시간 셈(잣대) — 육-판-짓기.cjs 의 배치 육-빠름 · 육-부모2줄1팔2(자식 1 이 두 줄의 첫 머신 · 부모 2 가 두 줄의 끝 머신), 팔-모두.ts 의 낱개 셈 120 초 뒤 120 초.
// 머신마다 줄마다 옮긴 양(줄 1, 줄 2). 시간 셈은 같은 머신의 팔을 번갈아 집어 자식 1 이 3 · 3 으로 나눴다.
const SIM: Record<string, { s: number; take: Record<string, number[]> }> = {
  '①': { s: 3, take: { '자식 1': [3, 3], '자식 2': [6, 0], '자식 3': [0, 6], '부모 1': [6, 0], '부모 2': [3, 3], '부모 3': [0, 6] } },
  '②': { s: 3, take: { '자식 1': [3, 3], '자식 2': [5, 0], '자식 3': [0, 6], '부모 1': [6, 0], '부모 2': [2, 3], '부모 3': [0, 6] } },
};

const name = (end: 'child' | 'parent', id: string) => `${end === 'child' ? '자식' : '부모'} ${id}`;
const share = (end: 'child' | 'parent', id: string, l: number) => `${end === 'child' ? '자식' : '부모'}${id}·줄${l + 1}`;
const ids = (end: 'child' | 'parent') => [...new Set(LINES.flatMap((l) => l[end]))].sort();
const touch = (end: 'child' | 'parent', id: string) => LINES.map((l, k) => (l[end].includes(id) ? k : -1)).filter((k) => k >= 0);

// ① 받은 값
const step1 = {
  machines: [...ids('child').map((i) => name('child', i)), ...ids('parent').map((i) => name('parent', i))].map((m) => [m, R]),
  lineCap: CAP,
  visits: LINES.map((l, k) => ({ line: k + 1, child: l.child.map(Number), parent: l.parent.map(Number) })),
  assign: ASSIGN.map((a) => ({ id: a.id, name: a.name })),
};

// ② 계획한 양 — 식은 amount.ts 의 systemOf 와 같은 다섯 갈래를 이 판으로 적는다.
const spec = { parentCount: 3, childCount: 3, parentRate: R, childRate: R, lineCap: CAP };
const ranges = rangesOf(spec as never, LINES.map((l) => ({ child: l.child.map(Number), parent: l.parent.map(Number) })), false);
if (!ranges) throw new Error('계획한 양의 해가 없다');
const step2 = {
  eqs: [
    { kind: '줄은 실은 만큼 내준다', rows: LINES.map((l, k) => `${l.child.map((i) => share('child', i, k)).join(' + ')} = ${l.parent.map((j) => share('parent', j, k)).join(' + ')}`) },
    { kind: '받는 머신은 다 받는다', rows: ids('parent').map((j) => `${touch('parent', j).map((k) => share('parent', j, k)).join(' + ')} = ${R}`) },
    { kind: '보내는 머신은 낼 수 있는 만큼까지', rows: ids('child').map((i) => `${touch('child', i).map((k) => share('child', i, k)).join(' + ')} ≤ ${R}`) },
    { kind: '줄 하나는 줄 상한까지', rows: LINES.map((_, k) => `줄 ${k + 1} ≤ ${CAP}`) },
    { kind: '들르는 머신은 0 보다 많이 주고받는다', rows: ['몫마다 > 0'] },
  ],
  lines: ranges.amount.map((r) => ({ line: r.line, lo: r.lo, hi: r.hi, loIn: r.loIn, hiIn: r.hiIn })),
  cumulative: ranges.cumulative.map((r) => ({ first: r.first, last: r.last, lo: r.lo, hi: r.hi, loIn: r.loIn, hiIn: r.hiIn })),
  machines: [...ranges.amounts.machines].map(([key, [lo, hi]]) => { const [k, end, m] = key.split(':'); return { share: share(end as 'child', m, Number(k) - 1), lo, hi }; }),
};
const planned = (end: 'child' | 'parent', id: string, l: number) => step2.machines.find((m) => m.share === share(end, id, l))!;

// ③ 팔 운반량 → 두 줄 머신의 나눔 범위(줄 1 몫)
const twoLine = [...ids('child').filter((i) => touch('child', i).length === 2).map((i) => ['child', i] as const),
                 ...ids('parent').filter((j) => touch('parent', j).length === 2).map((j) => ['parent', j] as const)];
const step3 = twoLine.flatMap(([end, id]) => ASSIGN.map((a) => {
  const m = (end === 'child' ? board(a.slow).children : board(a.slow).parents)[id];
  const [l, k] = touch(end, id), arm = (i: number) => m.cap?.[i] ?? 100;
  return { machine: name(end, id), assign: a.id, arms: [arm(l), arm(k)], lo: Math.max(0, m.r - arm(k)), hi: Math.min(m.r, arm(l)), planned: planned(end, id, l) };
}));

// ④ 실제 흐름 · ⑤ 가동률과 판정 — 자식 1 의 줄 1 몫 s 를 0 ~ 6 으로. 부모 2 의 줄 1 몫은 범위 안 정수 점마다 셈해 흐름이 같은지 본다.
const inRange = (v: number, r: { lo: number; hi: number; loIn: boolean; hiIn: boolean }) =>
  (v > r.lo + 1e-9 || (r.loIn && Math.abs(v - r.lo) < 1e-9)) && (v < r.hi - 1e-9 || (r.hiIn && Math.abs(v - r.hi) < 1e-9));
const takeOf = (res: ReturnType<typeof both>) => ({ ...Object.fromEntries(Object.entries(res.child).map(([i, x]) => [name('child', i), x])), ...Object.fromEntries(Object.entries(res.parent).map(([j, x]) => [name('parent', j), x])) });
const parentRange = (a: (typeof ASSIGN)[number]) => step3.find((r) => r.machine === '부모 2' && r.assign === a.id)!;
const step4 = ASSIGN.map((a) => {
  const pr = parentRange(a), b = board(a.slow);
  const rows = Array.from({ length: R + 1 }, (_, s) => {
    const res = both(b, { child: { 1: s }, parent: { 2: (pr.lo + pr.hi) / 2 } });
    const flows = new Set<string>();
    for (let p = pr.lo; p <= pr.hi; p++) flows.add(JSON.stringify(both(b, { child: { 1: s }, parent: { 2: p } }).flow));
    const take = takeOf(res), sim = SIM[a.id].s === s ? SIM[a.id].take : null;
    const simSame = sim ? Object.entries(sim).every(([k, v]) => v.every((x, i) => Math.abs(x - take[k][i]) < 1e-9)) : null;
    const lineIn = res.flow.map((f, k) => inRange(f, step2.lines[k]));
    const sum = res.flow.reduce((x, y) => x + y, 0), cum = step2.cumulative[0];
    const receiving = ids('parent').every((j) => res.util[name('parent', j)] >= 100 - 1e-9);
    return { s, flow: res.flow, take, util: res.util, pSame: flows.size === 1, sim: simSame, lineIn, sum, sumIn: inRange(sum, cum), receiving };
  });
  return { id: a.id, name: a.name, pRange: [pr.lo, pr.hi], rows, holds: rows.every((r) => r.receiving) };
});
// 맞추기를 돌기마다 — 배정 ② · s = 4. 줄이 밀려 나가는 상한이 실제로 내려가는 점이라 골랐다. 부모 2 의 줄 1 몫은 범위의 가운데.
const TP = (parentRange(ASSIGN[1]).lo + parentRange(ASSIGN[1]).hi) / 2;
const T = both(board(true), { child: { 1: 4 }, parent: { 2: TP } });
const traceOf = { assign: '②', s: 4, p: TP, pRange: [parentRange(ASSIGN[1]).lo, parentRange(ASSIGN[1]).hi], rounds: T.trace.map((t) => ({ D: t.D, loaded: t.loaded, take: Object.fromEntries(Object.entries(t.take).map(([i, x]) => [name('child', i), x])), next: t.next })), parent: Object.fromEntries(Object.entries(T.parent).map(([j, x]) => [name('parent', j), x])) };

const FIVE = { step1, step2, step3, step4, trace: traceOf };
// 셈의 잔돈(2.9999999999999996 따위)은 백만분의 일에서 끊는다 — 판정(불 값)은 끊기 전에 셈했다.
const json = JSON.stringify(FIVE, (_, v) => (typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v), 2);
const file = join(here, '..', '..', 'src', 'UI', 'components', 'lineTable', 'tempFiveStages.data.ts');
writeFileSync(file, `// 생성 파일 — 손으로 고치지 않는다. tempPlanDocs/The-Share-Deviation-Rule/다섯-단계.ts 가 쓴다.
// 물음 (가)의 다섯 단계를 6/s 판 하나로 미리 셈한 값이다(임시 — 줄 표 화면의 접는 단계 TempFiveStages.tsx 가 읽는다).
import type { FiveStages } from "./TempFiveStages";

export const FIVE: FiveStages = ${json};
`);
console.log(`씀 — tempFiveStages.data.ts (${json.length} 자) · 배정마다 범위 어디여도: ${step4.map((x) => `${x.id} ${x.holds ? '선다' : '어긴다'}`).join(' · ')} · 시간 셈: ${step4.flatMap((x) => x.rows.filter((r) => r.sim !== null).map((r) => `${x.id} s=${r.s} ${r.sim ? '같다' : '갈린다'}`)).join(' · ')}`);
