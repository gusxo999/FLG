import { coverPoles, front, step, type Block, type Cell, type Ent, type Pin } from './block';
import { drop, lift, pick, rotatePorts } from './face';
import { back, E, N, S, turn, up, W, type Dir, type Port, type Task, type Tools, type Work } from './work';

/**
 * 줄지어 놓을 수 없는 기계 — 받는 물건이 네 벨트에 안 들어가거나, 유체 자리가 옆면에도 있는 것.
 *
 * 한 대씩 따로 두고 **둘레의 칸 하나에 물건 하나**를 맡긴다. 벨트가 기계를 향해 곧장 와서 팔 앞에서 끝나므로,
 * 한 면에 나란히 선 벨트끼리 서로 막지 않는다. 받을 수 있는 물건의 수는 둘레의 칸 수가 정한다.
 */
function needs(task: Task, fluid: boolean[], tools: Tools, use: number): { good: number; out: boolean; arms: number }[] {
  const get = pick(tools.arm[0], tools.hand[0], tools.belt, 2), arms = (rate: number) => Math.max(1, up((rate * use) / get));
  return [
    ...task.gives.filter((f) => !fluid[f.good]).map((f) => ({ good: f.good, out: true, arms: 1 })),
    ...task.takes.filter((f) => !fluid[f.good]).map((f) => ({ good: f.good, out: false, arms: arms(f.rate) })),
  ];
}

/** 홀로 둔 한 대가 낼 수 있는 가동률 — 둘레에 다 못 앉으면 0 */
export function islandUse(task: Task, fluid: boolean[], tools: Tools): number {
  const cells = 2 * (task.w + task.h) - new Set(task.ports.filter((p) => p.good >= 0).map((p) => `${p.side}:${p.at}`)).size;
  const rates = task.takes.filter((f) => !fluid[f.good]).map((f) => f.rate), get = pick(tools.arm[0], tools.hand[0], tools.belt, 2);
  // 산출은 팔 하나 — 한 벨트에 모으는 일을 만들지 않는다
  const cap = Math.min(1, tools.belt, ...task.gives.filter((f) => !fluid[f.good]).map((f) => drop(lift(1, tools.arm[0], tools.hand[0], f.lot), tools.belt / 2) / f.rate));
  const tries = [cap, ...rates.flatMap((r) => [1, 2, 3, 4].map((k) => (k * get) / r))].filter((u) => u <= cap).sort((a, b) => b - a);
  for (const u of tries) if (needs(task, fluid, tools, u).reduce((n, x) => n + x.arms, 0) <= cells) return u;
  return 0;
}

export function islandBlock(work: Work, t: number, load: number): Block | null {
  const task = work.tasks[t], { tools, fluid } = work;
  // 유체 자리가 통로 반대쪽을 보지 않게 돌린다
  let spun = 0, ports: Port[] = task.ports, w = task.w, h = task.h, best = Infinity;
  for (let k = 0, p = task.ports, a = task.w, b = task.h; k < 4; k++) {
    const far = p.filter((x) => x.good >= 0).reduce((n, x) => n + (x.side === E ? 3 : x.side === W ? 0 : 1), 0);
    if (far < best) { best = far; spun = k; ports = p; w = a; h = b; }
    p = rotatePorts(a, b, p); [a, b] = [b, a];
  }
  const used = ports.filter((p) => p.good >= 0), list = needs(task, fluid, tools, load);
  const taken = new Set(used.map((p) => `${p.side}:${p.at}`));
  /** 통로에 가까운 자리부터. 한 칸씩 건너 앉아 벨트가 들어올 틈을 둔다 */
  const seats: { side: Dir; at: number }[] = [];
  for (const odd of [0, 1]) for (const [side, len] of [[W, h], [N, w], [S, w], [E, h]] as [Dir, number][]) {
    for (let at = odd; at < len; at += 2) if (!taken.has(`${side}:${at}`)) seats.push({ side, at });
  }
  const total = list.reduce((n, x) => n + x.arms, 0);
  if (total > seats.length) return null;
  // 산출이 먼저 앉는다 — 통로에 가장 가까운 자리
  const jobs = list.flatMap((x) => Array<typeof x>(x.arms).fill(x)).map((x, i) => ({ ...x, ...seats[i] }));
  const count = (s: Dir) => jobs.filter((j) => j.side === s).length + used.filter((p) => p.side === s).length;
  const room = (s: Dir) => (count(s) ? count(s) + 3 : 1);
  const mx = room(W), my = room(N), BW = mx + w + room(E), BH = my + h + room(S);

  const ents: Ent[] = [{ kind: 'machine', x: mx, y: my, w, h, dir: turn(N, spun), task: t }];
  const pins: Pin[] = [], dry: Cell[] = [];
  for (const j of jobs) {
    const arm = front(mx, my, w, h, j.side, j.at), end = step(arm, j.side), inward = back(j.side);
    ents.push({ kind: 'arm', ...arm, w: 1, h: 1, dir: j.out ? j.side : inward, far: false, task: t, ...(j.out ? { good: j.good } : {}) });
    pins.push({ role: j.out ? 'source' : 'sink', fluid: false, ...end, dir: j.out ? j.side : inward, good: j.good, link: null, flat: true });
  }
  for (const p of ports) {
    const c = front(mx, my, w, h, p.side, p.at);
    if (p.good < 0) dry.push(c); else pins.push({ role: 'sink', fluid: true, ...c, dir: p.side, good: p.good, link: null });
  }
  const pinned = new Set(pins.map((p) => `${p.x},${p.y}`));
  const ring = (x: number, y: number) => x >= mx - 1 && x <= mx + w && y >= my - 1 && y <= my + h && !pinned.has(`${x},${y}`);
  if (tools.pole && !coverPoles(ents, BW, BH, tools.pole.cover, task.powered, ring)) return null;
  return { task: t, rows: 1, w: BW, h: BH, depth: 0, tail: 0, machines: 1, ents, pins, keep: [], dry, open: true, plan: null };
}
