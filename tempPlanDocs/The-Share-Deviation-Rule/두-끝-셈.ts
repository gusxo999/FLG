// 두 끝 셈 — 줄마다의 실제 흐름을 The child 쪽(싣기)과 The parent 쪽(집기)이 함께 정한다(AI 유도 · 확인 전 · 2026-12-05).
// 공통-셈구조.cjs 의 걸음 넷(차례 · 자리 · 나눔 · 판정)을 두 쪽에 쓴다. 공통 셈구조는 The parent 쪽을 계획한 양에 고정했는데,
// 그 가정을 걷고 두 쪽을 맞춘다.
//
// 맞추기 — 줄마다 *나가는 상한* D 를 둔다. 처음엔 줄 상한.
//   1. The child 쪽이 D 안에서 싣는다(걸음 넷).
//   2. 줄마다 그 줄만 넉넉히 들어온다고 놓고(다른 줄은 1 에서 실린 양), The parent 쪽이 그 줄에서 집을 양을 센다 → 새 D.
//      밀리는 줄은 D 가 집히는 양으로 내려가고, 덜 찬 줄은 받는 쪽이 더 집을 수 있는 만큼 남는다.
//   3. D 가 그대로면 끝. 끝에서 실린 양 = 집힌 양 인지 확인한다(아니면 맞추지 못한 것).
// 처음 쓴 셈(스크래치)은 2 에서 모든 줄의 D 를 집힌 양으로 내려, 덜 찬 줄까지 막았다(가 · 줄1팔2 에서 자식 3 이 75% 로 나왔다).
//
// 두 줄 머신의 나눔 — 범위 [max(0, r − 다른 줄 팔의 운반량), min(r, 이 줄 팔의 운반량)] 안의 한 값(첫 줄 몫). 게임이 정하므로
// 셈은 그 값을 받는다(choice). 받지 않으면 반. 자리나 상한보다 큰 몫은 다른 줄로 보내고, 어디에도 안 들어가는 몫만큼 쉰다.
// 줄이 셋 이상인 머신 · 고리는 다루지 않는다.

export interface Machine { r: number; cap?: Record<number, number> } // cap: 줄 번호(0 부터) → 그 줄을 맡는 팔의 운반량
export interface Line { child: string[]; parent: string[] }
export interface Board { lines: Line[]; lineCap: number; children: Record<string, Machine>; parents: Record<string, Machine> }
export interface Choice { child?: Record<string, number>; parent?: Record<string, number> } // 두 줄 머신이 앞 번호 줄에 싣는(집는) 몫
type Key = 'child' | 'parent';

const BIG = 1e9;
const capOf = (m: Machine, l: number) => m.cap?.[l] ?? BIG;

/** 셈의 차례 — 어느 줄에서든 앞에 들르는 머신을 먼저. 고리면 null. */
export function order(lines: readonly Line[], key: Key, ids: readonly string[]): string[] | null {
  const before = new Map(ids.map((i) => [i, new Set<string>()]));
  for (const l of lines) l[key].forEach((c, k) => { for (const d of l[key].slice(0, k)) before.get(c)!.add(d); });
  const out: string[] = [], done = new Set<string>();
  while (out.length < ids.length) {
    const next = ids.find((i) => !done.has(i) && [...before.get(i)!].every((d) => done.has(d)));
    if (!next) return null;
    out.push(next); done.add(next);
  }
  return out;
}

export interface SideResult { used: number[]; take: Record<string, number[]> } // take[머신] = 줄마다 실은(집은) 양

/** 한 쪽 셈. avail[l] = 그 줄에서 이 쪽이 쓸 수 있는 양(싣기: 나가는 상한 D · 집기: 도착한 양). */
export function side(lines: readonly Line[], key: Key, ms: Record<string, Machine>, avail: readonly number[], choice: Record<string, number> = {}): SideResult {
  const seq = order(lines, key, Object.keys(ms));
  if (!seq) throw new Error(`${key} 쪽에 고리가 있다`);
  const used = lines.map(() => 0), take: Record<string, number[]> = {};
  for (const c of seq) {
    const m = ms[c], L = lines.map((l, i) => (l[key].includes(c) ? i : -1)).filter((i) => i >= 0);
    const left = (i: number) => avail[i] - used[i];
    const x = lines.map(() => 0);
    if (L.length === 1) { const [l] = L; x[l] = Math.max(0, Math.min(m.r, left(l), capOf(m, l))); }
    else if (L.length === 2) {
      const [l, k] = L, tl = capOf(m, l), tk = capOf(m, k);
      const lo = Math.max(0, m.r - tk), hi = Math.min(m.r, tl);
      const s = Math.min(hi, Math.max(lo, choice[c] ?? m.r / 2));
      x[l] = Math.max(0, Math.min(s, left(l), tl)); x[k] = Math.max(0, Math.min(m.r - s, left(k), tk));
      let ex = m.r - x[l] - x[k];
      for (const i of [l, k]) { const add = Math.max(0, Math.min(ex, left(i) - x[i], capOf(m, i) - x[i])); x[i] += add; ex -= add; }
    } else if (L.length > 2) throw new Error(`머신 ${c} 이 줄 ${L.length} 개에 걸친다 — 다루지 않는다`);
    for (const i of L) used[i] += x[i];
    take[c] = x;
  }
  return { used, take };
}

export interface BothResult {
  flow: number[];                              // 줄마다 흐르는 양
  exit: number[];                              // 줄마다 나가는 상한 D(맞춘 뒤)
  child: Record<string, number[]>;             // 머신마다 줄마다 실은 양
  parent: Record<string, number[]>;            // 머신마다 줄마다 집은 양
  util: Record<string, number>;                // '자식 1' · '부모 2' 꼴 → 가동률(%)
  rounds: number;
  trace: { D: number[]; loaded: number[]; take: Record<string, number[]>; next: number[] }[]; // 돌기마다 — 나가는 상한 · 실린 양 · 새 상한
}

const same = (a: readonly number[], b: readonly number[]) => a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
const pct = (v: number, r: number) => Math.round((v / r) * 1000) / 10;

export function both(b: Board, choice: Choice = {}): BothResult {
  let D = b.lines.map(() => b.lineCap);
  const trace: BothResult['trace'] = [];
  for (let rounds = 1; rounds <= 50; rounds++) {
    const C = side(b.lines, 'child', b.children, D, choice.child);
    const next = b.lines.map((_, l) => { const A = C.used.slice(); A[l] = b.lineCap; return side(b.lines, 'parent', b.parents, A, choice.parent).used[l]; });
    trace.push({ D, loaded: C.used, take: C.take, next });
    if (same(next, D)) {
      const P = side(b.lines, 'parent', b.parents, C.used, choice.parent);
      if (!same(P.used, C.used)) throw new Error(`맞추지 못했다 — 실린 양 ${C.used} · 집힌 양 ${P.used}`);
      const util: Record<string, number> = {};
      for (const [id, x] of Object.entries(C.take)) util[`자식 ${id}`] = pct(x.reduce((a, v) => a + v, 0), b.children[id].r);
      for (const [id, x] of Object.entries(P.take)) util[`부모 ${id}`] = pct(x.reduce((a, v) => a + v, 0), b.parents[id].r);
      return { flow: C.used, exit: D, child: C.take, parent: P.take, util, rounds, trace };
    }
    D = next;
  }
  throw new Error('50 번 돌아도 D 가 서지 않았다');
}
