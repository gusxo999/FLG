import { sum, type Dir, type Flow, type Port, type Task, type Tools } from './work';

/**
 * 기계 한 대가 물건을 받고 내보내는 꼴 — **벨트를 위아래 두 면에 나눠 놓는 법**. 세기만 하면 답이 나온다.
 *
 * 한 면에 놓을 수 있는 벨트는 팔이 닿는 거리의 가짓수만큼이고, 벨트 한 줄에는 레인이 둘이며, 한 면에 설 수 있는 팔은
 * 그 면의 칸 수만큼이다. 이 셋을 넘지 않는 꼴만 만든다. 그리고 **벨트는 묶음 안의 모든 기계를 지난다** — 기계마다 다른
 * 줄을 쓰지 않으므로, 한 면 안에서 줄이 서로를 피해 지나갈 일이 없고, 꼴이 정해지면 놓기는 늘 성공한다.
 *
 * 유체가 옆면으로도 드나들면 기계를 하나 걸러 좌우로 뒤집는다. 이웃한 두 기계가 같은 옆면을 마주 보므로, 그 사이의 틈 하나에 관
 * 하나를 세워 함께 쓰고 위나 아래의 관까지 데려간다. 산출이 많아 줄이 모자라면 산출을 한 줄에 섞어 싣고 통로에서 가른다.
 */
export interface Line {
  dir: 'in' | 'out';
  a: number;
  /** 다른 레인에 싣는 둘째 물건. 없으면 두 레인에 같은 물건 */
  b: number | null;
  rateA: number;
  rateB: number;
  /** 한 레인에만 실려 올 수 있나 — 안에서 만든 물건은 기계가 벨트의 한쪽에만 서면 그쪽 팔이 레인 하나만 채운다. 밖에서 오는 벨트는 두 레인이 찬다 */
  thin?: boolean;
  /** 내보내는 줄이면 — 한 번에 몇 개씩 나오나 */
  lot?: number;
  /** 내보내는 줄에 함께 섞어 싣는 나머지 산출 */
  rest?: Flow[];
}
/** 유체 자리 — `at` 은 위아래 면이면 왼쪽부터, 옆면(`wall` — 동 1 · 서 3)이면 위에서부터 센 칸이다 */
export interface Tap { good: number; at: number; wall?: 1 | 3 }
export interface Face {
  lines: Line[];
  taps: Tap[];
  /** 기계 한 대가 줄마다 세우는 팔의 수. 줄이 둘이면 첫 줄이 가까운 기계(0)와 둘째 줄이 가까운 기계(1)가 다르다 */
  arms: number[][];
  /** 그 가운데 첫 물건만 집는 팔의 수 — 나머지는 둘째 물건만 집는다. 0 이면 팔이 아무거나 집는다 */
  own: number[][];
}
export interface Plan {
  /** 유체 자리가 위아래 면에 오도록 기계를 돌린 횟수(90도씩) */
  turned: 0 | 1;
  w: number;
  h: number;
  X: Face;
  Y: Face;
  /** 한 대가 낼 수 있는 가동률 — 팔이나 벨트가 모자라면 1 보다 작다 */
  use: number;
  /** 묶음 하나가 맡을 수 있는 일(쉬지 않고 도는 기계 몇 대 몫인가) — 벨트가 정한다 */
  most: number;
}

const EPS = 1e-9;
/**
 * 기계와 산출 레인을 필요한 몫보다 조금 넉넉히 잡는다. 딱 맞추면 벨트와 기계 속을 처음 채울 여분이 없어서, 배치가 맞아도 제 양이
 * 나오기까지 한없이 걸린다(채우는 시간 = 담기는 양 ÷ 남는 양). 잇달아 받는 일들은 한 곳만 딱 맞아도 모두 모자란다.
 */
export const SPARE = 1.04;
export const rateOf = (l: Line): number => l.rateA + l.rateB + (l.rest ? sum(l.rest.map((f) => f.rate)) : 0);

/** 기계를 시계 방향으로 90도 돌린다 */
export function rotatePorts(_w: number, h: number, ports: Port[]): Port[] {
  return ports.map((p) => ({ good: p.good, side: ((p.side + 1) & 3) as Dir, at: p.side === 0 || p.side === 2 ? p.at : h - 1 - p.at }));
}

/**
 * 팔이 레인에 실을 수 있는 양. `arm` 은 쉬지 않고 돌 때 1초에 옮기는 양, `gap` 은 그 앞을 1초에 지나가는 빈자리의 수다.
 * 하나를 싣는 시간은 *팔이 도는 시간*(1/arm)과 *빈자리를 기다리는 시간*(1/gap)의 합이다. 그래서 레인이 찰수록 덜 싣고,
 * 레인이 받을 수 있는 양을 딱 채우는 셈은 팔이 바쁘면 이루어지지 않는다.
 */
export const drop = (arm: number, gap: number): number => (arm > 0 && gap > 0 ? (arm * gap) / (arm + gap) : 0);

/**
 * 팔 `n` 개가 기계에서 꺼내 나르는 양. 기계는 두 번 만든 만큼 쌓이면 멈추므로 손이 커도 그보다 많이 들지 못한다. 팔이 오는 때마다 한 번 만든
 * 만큼이나 두 번 만든 만큼이 쌓여 있어서 평균 한 번 반이다. 먼저 온 팔이 그것을 가져가므로 뒤에 온 팔은 그 절반쯤만 든다.
 */
export const lift = (n: number, arm: number, hand: number, lot = Infinity): number =>
  (arm / hand) * (Math.min(hand, 1.5 * lot) + (n - 1) * Math.min(hand, Math.max(1, 0.75 * lot)));

/** 팔 `n` 개가 산출 한 줄에 옮기는 양 — 섞어 싣는 줄이면 팔은 한 번에 한 가지씩, 물건마다 제 몫의 시간을 쓴다 */
export const carry = (l: Line, n: number, arm: number, hand: number): number =>
  l.rest ? rateOf(l) / (l.rateA / lift(n, arm, hand, l.lot) + sum(l.rest.map((f) => f.rate / lift(n, arm, hand, f.lot)))) : lift(n, arm, hand, l.lot);

/**
 * 팔이 벨트에서 집어 올 수 있는 양. 손이 닿는 칸에 있는 것(레인마다 넷)은 바로 들고, 손을 채우는 데 모자라는 것은 벨트가 가져오기를
 * 기다린다. 한 번에 하나씩 드는 팔은 기다리지 않지만, 많이 드는 팔은 벨트의 빠르기에 묶인다. `lanes` 는 그 물건이 실린 레인의 수다.
 */
export const pick = (arm: number, hand: number, belt: number, lanes: number): number =>
  arm > 0 ? hand / (hand / arm + Math.max(0, hand - 4 * lanes) / ((lanes * belt) / 2)) : 0;

/**
 * 팔 `n` 개가 한 줄에서 함께 집어 올 수 있는 양. 손을 다 채우지 못한 팔은 레인을 지나가는 것을 혼자 받아 가므로, 다른 팔이 이미 기다리고 있으면
 * 그만큼 더 기다린다 — 레인이 붐빌수록 길다. `goods` 는 한 벨트에 실린 물건의 수다. 둘이면 물건마다 레인이 하나씩이고, 팔은 둘을 번갈아 나른다.
 * `lanes` 는 물건 하나가 실린 레인의 수다.
 */
export function crew(n: number, arm: number, hand: number, belt: number, goods: 1 | 2, lanes: 1 | 2 = goods === 2 ? 1 : 2): number {
  if (arm <= 0) return 0;
  const turn = hand / pick(arm, hand, belt, lanes), wait = turn - hand / arm;
  const busy = Math.min(0.9, ((n - 1) * wait) / (turn * goods));
  return (n * hand) / (turn + (busy * wait) / (2 * (1 - busy)));
}

/** 팔이 두 레인에서 아무거나 집어도 `crew` 의 셈이 맞는 것을 재서 확인한 가장 빠른 벨트 */
const CALM = 60;
/** 벨트가 그보다 빠르고 손이 커서, 팔이 레인을 두고 다투는가 */
export const rushed = (belt: number, hand: number): boolean => belt > CALM && hand > 4;
/**
 * 두 물건을 실은 벨트에서 팔 `n` 개로 낼 수 있는 가동률과, 그 가운데 첫 물건만 집는 팔의 수(0 이면 아무거나).
 *
 * 팔은 가까운 레인부터 집는다. 그래서 여럿이 한 레인에 몰리고 그동안 다른 레인이 쉰다 — 벨트가 빠르고 손이 크면 레인을 반밖에 못 쓴다.
 * 팔마다 집을 물건을 정하면 레인마다 팔이 몇 개 드는지 따로 셀 수 있고, 레인을 끝까지 쓴다.
 */
export function pairUse(l: Line, n: number, arm: number, hand: number, belt: number): { use: number; own: number } {
  const calm = n < 2 || !rushed(belt, hand);
  const any = calm ? crew(n, arm, hand, belt, 2) / rateOf(l) : 0;
  // 아무거나 집어도 모자라지 않으면 정하지 않는다. 빠른 벨트에서는 팔이 바쁘지 않을 때까지 센다(`armsFor`)
  if (any >= (calm ? 1 : 1 / 0.6)) return { use: any, own: 0 };
  let best = { use: any, own: 0, slack: 0 };
  for (let k = 1; k < n; k++) {
    // 레인이 먼저 차서 가동률이 같으면, 팔이 덜 바쁜 쪽으로 나눈다
    const a = crew(k, arm, hand, belt, 2), b = crew(n - k, arm, hand, belt, 2), slack = Math.min(a / l.rateA, b / l.rateB), use = Math.min(slack, belt / 2 / Math.max(l.rateA, l.rateB));
    if (use > best.use + EPS || (best.own && use > best.use - EPS && slack > best.slack + EPS)) best = { use, own: k, slack };
  }
  return { use: best.use, own: best.own };
}

/** 한 면의 줄(가까운 것부터)마다 팔을 몇 개씩 세우면 가동률이 얼마까지 나오나 */
export function armsFor(lines: Line[], slots: number, { arm, hand, belt }: Tools): { use: number; arms: number[]; own: number[] } {
  const pair = (n: number, i: number) => pairUse(lines[i], n, arm[i], hand[i], belt);
  const able = (n: number, i: number) => (lines[i].dir === 'out' ? drop(carry(lines[i], n, arm[i], hand[i]), belt / 2) : lines[i].b === null ? crew(n, arm[i], hand[i], belt, 1, lines[i].thin && rateOf(lines[i]) <= belt / 2 ? 1 : 2) : pair(n, i).use * rateOf(lines[i]));
  let best = { use: 0, arms: [] as number[], own: [] as number[] };
  for (let n = 1; n <= slots; n++) {
    const arms = lines.length > 1 ? [n, slots - n] : [n];
    if (arms.some((k) => k < 1)) break;
    const use = Math.min(1, ...arms.map((k, i) => able(k, i) / rateOf(lines[i])));
    if (use > best.use + EPS) best = { use, arms, own: [] };
  }
  if (!best.use) return best;
  // 필요한 만큼만 세우되, 남는 칸이 있으면 팔이 바쁘지 않게 더 세운다 — 산출 먼저. 한 벨트의 두 물건을 팔 하나가 번갈아 나르면
  // 하나를 나르는 동안 다른 하나가 끊기므로 둘 이상을 둔다
  const least = best.arms.map((k, i) => { let n = 1; while (n < k && able(n, i) < best.use * rateOf(lines[i]) - EPS) n++; return n; });
  let spare = slots - least.reduce((a, b) => a + b, 0);
  for (const dir of ['out', 'in']) lines.forEach((l, i) => {
    while (l.dir === dir && spare > 0 && ((l.b !== null && least[i] < 2) || best.use * rateOf(l) > 0.6 * (dir === 'out' ? carry(l, least[i], arm[i], hand[i]) : able(least[i], i)))) { least[i]++; spare--; }
  });
  return { use: best.use, arms: least, own: least.map((n, i) => (lines[i].b === null ? 0 : pair(n, i).own)) };
}

/** 재료를 벨트에 나눠 싣는 모든 꼴 — 혼자 한 줄을 쓰거나 다른 하나와 레인을 나눈다. 줄이 `limit` 을 넘으면 만들지 않는다 */
export function* loads(goods: { good: number; rate: number }[], limit: number): Generator<Line[]> {
  if (!goods.length) { yield []; return; }
  if (limit < Math.ceil(goods.length / 2)) return;
  const [h, ...t] = goods;
  for (const rest of loads(t, limit - 1)) yield [{ dir: 'in', a: h.good, b: null, rateA: h.rate, rateB: 0 }, ...rest];
  for (let i = 0; i < t.length; i++) {
    for (const rest of loads([...t.slice(0, i), ...t.slice(i + 1)], limit - 1)) {
      yield [{ dir: 'in', a: h.good, b: t[i].good, rateA: h.rate, rateB: t[i].rate }, ...rest];
    }
  }
}

/**
 * 줄 하나가 나를 수 있는 일의 양(기계 몇 대 몫). 산출은 레인마다 끝 기계가 반은 돌 만큼의 빈자리를 남긴다.
 * `arm` 은 한 대가 그 줄에 세운 팔이 옮기는 양, `rate` 는 한 대가 실제로 내는 양, `lanes` 는 실을 수 있는 레인의 수다.
 */
export function lineMost(l: Line, belt: number, arm = Infinity, rate = rateOf(l), lanes = 2): number {
  if (l.dir === 'in') return l.b === null ? belt / l.rateA : belt / 2 / Math.max(l.rateA, l.rateB);
  const gap = arm === Infinity ? rate / 2 : (arm * rate) / (2 * arm - rate);
  return (lanes * (belt / 2 - gap + rate / 2)) / rateOf(l);
}

/**
 * 옆면의 유체를 틈을 따라 위(X)와 아래(Y) 어느 쪽으로 데려가나 — 되는 모든 꼴. 틈 하나에 관이 위로 하나, 아래로 하나 선다.
 * 그래서 옆면 하나에서 쓰는 자리가 둘까지고, 둘이면 위의 것이 위로 간다. 두 관이 닿지 않게 한 칸은 떨어져 있어야 한다.
 */
function wallWays(ports: Port[]): [Tap[], Tap[]][] {
  let ways: [Tap[], Tap[]][] = [[[], []]];
  for (const wall of [1, 3] as const) {
    const l = ports.filter((p) => p.side === wall).sort((a, b) => a.at - b.at).map((p): Tap => ({ good: p.good, at: p.at, wall }));
    if (l.length > 2 || (l.length === 2 && l[1].at - l[0].at < 2)) return [];
    if (l.length === 1) ways = ways.flatMap(([x, y]): [Tap[], Tap[]][] => [[[...x, l[0]], y], [x, [...y, l[0]]]]);
    if (l.length === 2) ways = ways.map(([x, y]) => [[...x, l[0]], [...y, l[1]]]);
  }
  return ways;
}

/** 되는 꼴 모두. `inner` 는 그 물건을 안에서 만드나. 옆면의 유체와 섞어 싣는 산출은 그것 없이는 꼴이 하나도 없을 때만 쓴다 — 틈과 분배기만큼 자리를 더 쓴다 */
export function plansOf(task: Task, fluid: boolean[], tools: Tools, mixing = true, inner: (good: number) => boolean = () => false): Plan[] {
  for (const mix of mixing ? [false, true] : [false]) for (const walls of [false, true]) {
    if (mix && task.gives.filter((f) => !fluid[f.good]).length < 2) continue;
    const l = plansWith(task, fluid, tools, walls, mix, inner);
    if (l.length) return l;
  }
  return [];
}

/**
 * 유체가 가장 먼 관까지 가려면 땅속으로 몇 칸을 건너나. 면에서 바깥으로 팔 한 칸, 벨트, 그리고 유체마다 올라올 칸과 관이 놓인다.
 * 땅 위로 두 칸을 이어 디딜 곳이 그 사이에 없으므로 한 번에 건너야 한다.
 */
const under = (f: Face): number => { const n = new Set(f.taps.map((t) => t.good)).size; return n ? 2 * (n - 1) + (f.lines.length ? f.lines.length + 1 : 0) : 0; };

/** 팔만으로 면을 다 채우면 가운데 팔까지 전기가 닿지 않나 — 전봇대가 기계 사이의 틈에서 덮는 폭보다 넓은 면이면 한 칸을 비운다 */
export const wants = (w: number, { pole }: Tools): boolean => !!pole && w > 2 * pole.cover;

function plansWith(task: Task, fluid: boolean[], tools: Tools, walls: boolean, mix: boolean, inner: (good: number) => boolean): Plan[] {
  const solid = (l: Task['takes']) => l.filter((f) => !fluid[f.good]), made = solid(task.gives);
  const alone = made.map((f): Line => ({ dir: 'out', a: f.good, b: null, rateA: f.rate, rateB: 0, lot: f.lot }));
  const outs: Line[] = mix ? [{ ...alone[0], rest: made.slice(1) }] : alone;
  const perFace = tools.arm[1] > 0 ? 2 : 1;
  const found: Plan[] = [];
  for (const turned of [0, 1] as const) {
    const used = task.ports.filter((p) => p.good >= 0);
    if (turned && !used.length && task.w === task.h) continue;
    const w = turned ? task.h : task.w, h = turned ? task.w : task.h;
    const ports = turned ? rotatePorts(task.w, task.h, used) : used;
    if (walls !== ports.some((p) => p.side === 1 || p.side === 3)) continue;
    // 두 면 다 왼쪽부터 센 칸 — 기계를 180도 돌리면 `w - 1 - at` 이 된다
    const direct = [0, 2].map((side) => ports.filter((p) => p.side === side).map((p): Tap => ({ good: p.good, at: p.at })));
    for (const way of wallWays(ports)) for (const load of loads(solid(task.takes), perFace * 2 - outs.length)) {
      const ins = load.map((l) => (l.b === null && inner(l.a) ? { ...l, thin: true } : l));
      const taps = way.map((l, i) => [...direct[i], ...l]);
      const lines = [...outs, ...ins];
      if (lines.length > perFace * 2) continue;
      const inMost = Math.min(Infinity, ...ins.map((l) => lineMost(l, tools.belt)));
      for (let mask = 0; mask < 1 << lines.length; mask++) {
        // 유체가 없으면 두 면이 같으므로 첫 줄은 늘 Y 에 둔다
        if (!ports.length && lines.length && mask & 1) continue;
        const X: Face = { lines: lines.filter((_, i) => mask & (1 << i)), taps: taps[0], arms: [], own: [] };
        const Y: Face = { lines: lines.filter((_, i) => !(mask & (1 << i))), taps: taps[1], arms: [], own: [] };
        if (X.lines.length > perFace || Y.lines.length > perFace || [X, Y].some((f) => under(f) > tools.pipeHop)) continue;
        let use = Math.min(1, inMost);
        for (const f of [X, Y]) {
          if (!f.lines.length) continue;
          const slots = w - new Set(f.taps.filter((t) => !t.wall).map((t) => t.at)).size - (wants(w, tools) ? 1 : 0);
          // 줄이 둘이면 위의 기계와 아래의 기계가 서로 다른 줄을 가깝게 본다 — 두 차례 다 되어야 한다
          const views = (f.lines.length === 1 ? [f.lines] : [f.lines, [f.lines[1], f.lines[0]]]).map((v) => armsFor(v, slots, tools));
          f.arms = views.map((v) => v.arms); f.own = views.map((v) => v.own);
          use = Math.min(use, ...views.map((v) => v.use));
        }
        if (use <= EPS) continue;
        // 벨트를 끝까지 채워 쓰는 계획은 조금 모자란다 — 두 레인을 고르게 비우지 못해 한쪽이 밀리면 그만큼 덜 들어온다
        let most = inMost / SPARE;
        for (const f of [X, Y]) f.lines.forEach((l, b) => {
          // 두 레인은 벨트를 사이에 둔 위아래 기계가 하나씩 맡는다 — 팔이 약한 쪽에 맞춘다.
          // 유체가 드나드는 면은 위아래가 벨트를 따로 두므로, 굽이도는 줄의 어디서 실어도 늘 같은 레인이다
          if (l.dir !== 'out') return;
          const arm = Math.min(...f.arms.map((a, v) => carry(l, a[b ^ v], tools.arm[b ^ v], tools.hand[b ^ v])));
          most = Math.min(most, lineMost(l, tools.belt, arm, rateOf(l) * use, f.taps.length ? 1 : 2) / SPARE);
        });
        found.push({ turned, w, h, X, Y, use, most });
      }
    }
  }
  return found;
}

/**
 * 가동률이 가장 높은 꼴들.
 *
 * 제 산출을 제가 다시 받는 물건은 되도록 한 줄을 다 준다. 기계는 한 번 만든 만큼을 한꺼번에 쏟으므로, 되돌리는 줄이 산출 줄보다 좁으면
 * 평균으로는 넉넉해도 쏟아지는 순간에 넘친 것이 밖으로 새고, 줄 끝의 기계가 굶는다.
 */
export function bestPlans(task: Task, fluid: boolean[], tools: Tools, mixing = true, inner?: (good: number) => boolean): Plan[] {
  const own = new Set(task.gives.map((f) => f.good)), wide = (p: Plan) => [...p.X.lines, ...p.Y.lines].every((l) => l.dir === 'out' || l.b === null || !(own.has(l.a) || own.has(l.b)));
  const found = plansOf(task, fluid, tools, mixing, inner), all = found.some(wide) ? found.filter(wide) : found;
  const top = Math.max(0, ...all.map((p) => p.use));
  return all.filter((p) => p.use >= top - 1e-6);
}
