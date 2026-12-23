import { coverPoles, front, step, type Block, type Cell, type Ent, type Pin } from './block';
import { drop, lift, pick, rotatePorts, wants } from './face';
import { back, E, N, S, turn, up, W, type Dir, type Port, type Task, type Tools, type Work } from './work';

/** 그 물건을 안에서 만드나 — 그러면 벨트의 한 레인에만 실려 올 수 있다 */
type Inner = (good: number) => boolean;
/** 팔 하나가 제 앞의 벨트에서 집어 오는 양 */
const get = (good: number, tools: Tools, inner: Inner): number => pick(tools.arm[0], tools.hand[0], tools.belt, inner(good) ? 1 : 2);

/**
 * 줄지어 놓을 수 없는 기계 — 받는 물건이 네 벨트에 안 들어가거나, 한 옆면에 유체 자리가 셋 넘게 있는 것.
 *
 * 한 대씩 따로 두고 **둘레의 칸 하나에 물건 하나**를 맡긴다. 벨트가 기계를 향해 곧장 와서 팔 앞에서 끝나므로,
 * 한 면에 나란히 선 벨트끼리 서로 막지 않는다. 받을 수 있는 물건의 수는 둘레의 칸 수가 정한다.
 */
function needs(task: Task, fluid: boolean[], tools: Tools, use: number, inner: Inner): { good: number; out: boolean; arms: number }[] {
  return [
    ...task.gives.filter((f) => !fluid[f.good]).map((f) => ({ good: f.good, out: true, arms: 1 })),
    ...task.takes.filter((f) => !fluid[f.good]).map((f) => ({ good: f.good, out: false, arms: Math.max(1, up((f.rate * use) / get(f.good, tools, inner))) })),
  ];
}

/**
 * 팔이나 산출이 앉을 수 있는 둘레의 칸 — 통로에 가까운 자리부터, 한 칸씩 건너 앉아 벨트가 들어올 틈을 둔다.
 * 변이 길어서 모서리의 전봇대가 가운데까지 닿지 못하면 가운데 칸은 전봇대의 자리로 비워 둔다.
 */
function seatsOf(w: number, h: number, ports: Port[], tools: Tools): { side: Dir; at: number }[] {
  const taken = new Set(ports.filter((p) => p.good >= 0).map((p) => `${p.side}:${p.at}`)), seats: { side: Dir; at: number }[] = [];
  const sides = ([[W, h], [N, w], [S, w], [E, h]] as [Dir, number][]).map(([side, len]) => {
    const free = [...Array(len).keys()].filter((at) => !taken.has(`${side}:${at}`)), off = (at: number) => Math.abs(at - (len >> 1));
    return { side, len, free: new Set(wants(len, tools) && free.length ? free.filter((at) => at !== free.reduce((a, b) => (off(b) < off(a) ? b : a))) : free) };
  });
  for (const odd of [0, 1]) for (const { side, len, free } of sides) for (let at = odd; at < len; at += 2) if (free.has(at)) seats.push({ side, at });
  return seats;
}

/** 홀로 둔 한 대가 낼 수 있는 가동률 — 둘레에 다 못 앉으면 0 */
export function islandUse(task: Task, fluid: boolean[], tools: Tools, inner: Inner = () => false): number {
  const cells = seatsOf(task.w, task.h, task.ports, tools).length;
  const takes = task.takes.filter((f) => !fluid[f.good]);
  // 산출은 팔 하나 — 한 벨트에 모으는 일을 만들지 않는다. 받는 물건마다 벨트는 한 줄이다
  const cap = Math.min(1, ...takes.map((f) => tools.belt / f.rate), ...task.gives.filter((f) => !fluid[f.good]).map((f) => drop(lift(1, tools.arm[0], tools.hand[0], f.lot), tools.belt / 2) / f.rate));
  const tries = [cap, ...takes.flatMap((f) => [1, 2, 3, 4].map((k) => (k * get(f.good, tools, inner)) / f.rate))].filter((u) => u <= cap).sort((a, b) => b - a);
  for (const u of tries) if (needs(task, fluid, tools, u, inner).reduce((n, x) => n + x.arms, 0) <= cells) return u;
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
  const used = ports.filter((p) => p.good >= 0), list = needs(task, fluid, tools, load, (g) => work.maker[g] >= 0);
  const seats = seatsOf(w, h, ports, tools);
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
