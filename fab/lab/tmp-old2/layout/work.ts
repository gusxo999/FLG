/**
 * 배치가 받는 일감 — **레시피도 이름도 없다. 번호와 수뿐이다.**
 *
 * 이 폴더(`src/layout`)의 코드는 이 형식만 본다. 무엇을 만드는지, 재료가 무엇인지, 어떤 게임 데이터에서 왔는지 모른다.
 * 물건은 번호로만 부르고, 기계는 *크기 · 1초에 받고 내는 양 · 유체가 드나드는 자리* 로만 안다.
 * 그래서 처음 보는 레시피(모드 · 지어낸 것)도 같은 길로 지나간다. 경계는 `boundary.test.ts` 가 지킨다.
 */

/** 방향 — 북 0 · 동 1 · 남 2 · 서 3 */
export type Dir = 0 | 1 | 2 | 3;
export const N = 0, E = 1, S = 2, W = 3;
export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;
export const back = (d: Dir): Dir => ((d + 2) & 3) as Dir;
export const turn = (d: Dir, by: number): Dir => ((d + by) & 3) as Dir;

/** 물건 하나가 1초에 얼마나. `lot` 은 한 번에 몇 개씩 나오나 — 기계는 두 번 만든 만큼만 쌓아 두므로 팔이 한 번에 들 수 있는 수를 묶는다 */
export interface Flow { good: number; rate: number; lot?: number }

/**
 * 유체가 기계에 드나드는 자리 — 북쪽을 보고 놓았을 때 어느 면의 몇째 칸인가(북 · 남은 왼쪽부터, 동 · 서는 위부터 0).
 * `good` 이 -1 이면 이번 일에서는 쓰지 않지만 열려 있는 자리다 — 앞 칸에 다른 관이 닿지 않게만 한다.
 */
export interface Port { good: number; side: Dir; at: number }

/** 하는 일 하나 — 같은 기계 여러 대가 나눠 한다 */
export interface Task {
  w: number;
  h: number;
  /** 쉬지 않고 도는 한 대가 1초에 받는 양 · 내는 양(고체와 유체 모두) */
  takes: Flow[];
  gives: Flow[];
  ports: Port[];
  /** 전기를 쓰나 — 전봇대가 덮어야 하는가 */
  powered: boolean;
}

/** 나르는 도구 */
export interface Tools {
  /** 벨트 한 줄이 1초에 나르는 양(두 레인을 합한 것) */
  belt: number;
  /** 지하벨트 · 지하파이프 — 입구에서 출구까지 가장 먼 거리 */
  beltHop: number;
  pipeHop: number;
  /** 팔 하나가 1초에 옮기는 양 — 바로 옆 벨트에 닿는 팔 · 한 칸 건너에 닿는 팔(없으면 0) */
  arm: [near: number, far: number];
  /** 팔이 한 번에 드는 수 */
  hand: [near: number, far: number];
  /** 전봇대가 가운데에서 사방으로 덮는 칸 수 · 전선이 닿는 거리. 안 세우면 null */
  pole: { cover: number; wire: number } | null;
}

export interface Work {
  /** 물건마다 유체인가 */
  fluid: boolean[];
  tasks: Task[];
  /** 물건마다 그것을 만드는 일의 번호. 밖에서 들어오면 -1 */
  maker: number[];
  /** 공장 밖으로 내보낼 것 */
  want: Flow[];
  tools: Tools;
}

/** 배치할 수 없는 까닭 — 화면은 `code` 와 `task` 로 말을 고른다 */
export class LayoutError extends Error {
  constructor(readonly code: 'loop' | 'slots' | 'arms' | 'route' | 'power' | 'input', readonly task: number = -1, detail = '') {
    super(`${code}${task >= 0 ? ` #${task}` : ''}${detail ? ` ${detail}` : ''}`);
  }
}

export const sum = (l: readonly number[]): number => l.reduce((a, b) => a + b, 0);
export const up = (v: number): number => Math.ceil(v - 1e-6);

/** 씨앗을 주면 늘 같은 차례로 나오는 난수 */
export function dice(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 일마다 쉬지 않고 도는 기계 몇 대 몫이 필요한가 — 함께 나오는 물건은 많이 필요한 쪽에 맞춘다. 돌고 도는 일이면 null */
export function loadsOf(w: Work): number[] | null {
  const load = w.tasks.map(() => 0), need = w.fluid.map(() => 0), left = w.tasks.map(() => 0);
  const net = (t: number, g: number) => sum(w.tasks[t].gives.filter((f) => f.good === g).map((f) => f.rate)) - sum(w.tasks[t].takes.filter((f) => f.good === g).map((f) => f.rate));
  // 받는 일이 모두 정해진 일부터 정한다
  const uses = w.tasks.map((t, i) => new Set(t.takes.map((f) => w.maker[f.good]).filter((m) => m >= 0 && m !== i)));
  for (const u of uses) for (const m of u) left[m]++;
  for (const f of w.want) need[f.good] += f.rate;
  const ready = w.tasks.map((_, i) => i).filter((i) => !left[i]);
  let done = 0;
  while (ready.length) {
    const t = ready.pop()!;
    done++;
    for (const f of w.tasks[t].gives) if (w.maker[f.good] === t && need[f.good] > 0) load[t] = Math.max(load[t], need[f.good] / net(t, f.good));
    for (const f of w.tasks[t].takes) if (w.maker[f.good] !== t) need[f.good] += f.rate * load[t];
    for (const m of uses[t]) if (!--left[m]) ready.push(m);
  }
  return done === w.tasks.length ? load : null;
}
