import { type Dir, type Port, type Task, type Tools } from './work';

/**
 * 기계 한 대가 물건을 받고 내보내는 꼴 — **벨트를 위아래 두 면에 나눠 놓는 법**. 세기만 하면 답이 나온다.
 *
 * 한 면에 놓을 수 있는 벨트는 팔이 닿는 거리의 가짓수만큼이고, 벨트 한 줄에는 레인이 둘이며, 한 면에 설 수 있는 팔은
 * 그 면의 칸 수만큼이다. 이 셋을 넘지 않는 꼴만 만든다. 그리고 **벨트는 묶음 안의 모든 기계를 지난다** — 기계마다 다른
 * 줄을 쓰지 않으므로, 한 면 안에서 줄이 서로를 피해 지나갈 일이 없고, 꼴이 정해지면 놓기는 늘 성공한다.
 */
export interface Line {
  dir: 'in' | 'out';
  a: number;
  /** 다른 레인에 싣는 둘째 물건. 없으면 두 레인에 같은 물건 */
  b: number | null;
  rateA: number;
  rateB: number;
  /** 내보내는 줄이면 — 한 번에 몇 개씩 나오나 */
  lot?: number;
}
export interface Tap { good: number; at: number }
export interface Face {
  lines: Line[];
  taps: Tap[];
  /** 기계 한 대가 줄마다 세우는 팔의 수. 줄이 둘이면 첫 줄이 가까운 기계(0)와 둘째 줄이 가까운 기계(1)가 다르다 */
  arms: number[][];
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
export const rateOf = (l: Line): number => l.rateA + l.rateB;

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

/**
 * 팔이 벨트에서 집어 올 수 있는 양. 손이 닿는 칸에 있는 것(레인마다 넷)은 바로 들고, 손을 채우는 데 모자라는 것은 벨트가 가져오기를
 * 기다린다. 한 번에 하나씩 드는 팔은 기다리지 않지만, 많이 드는 팔은 벨트의 빠르기에 묶인다. `lanes` 는 그 물건이 실린 레인의 수다.
 */
export const pick = (arm: number, hand: number, belt: number, lanes: number): number =>
  arm > 0 ? hand / (hand / arm + Math.max(0, hand - 4 * lanes) / ((lanes * belt) / 2)) : 0;

/**
 * 팔 `n` 개가 한 줄에서 함께 집어 올 수 있는 양. 손을 다 채우지 못한 팔은 레인을 지나가는 것을 혼자 받아 가므로, 다른 팔이 이미 기다리고 있으면
 * 그만큼 더 기다린다 — 레인이 붐빌수록 길다. `goods` 는 한 벨트에 실린 물건의 수다. 둘이면 물건마다 레인이 하나씩이고, 팔은 둘을 번갈아 나른다.
 */
export function crew(n: number, arm: number, hand: number, belt: number, goods: 1 | 2): number {
  if (arm <= 0) return 0;
  const lanes = goods === 2 ? 1 : 2, turn = hand / pick(arm, hand, belt, lanes), wait = turn - hand / arm;
  const busy = Math.min(0.9, ((n - 1) * wait) / (turn * goods));
  return (n * hand) / (turn + (busy * wait) / (2 * (1 - busy)));
}

/** 한 면의 줄(가까운 것부터)마다 팔을 몇 개씩 세우면 가동률이 얼마까지 나오나 */
export function armsFor(lines: Line[], slots: number, { arm, hand, belt }: Tools): { use: number; arms: number[] } {
  const able = (n: number, i: number) => (lines[i].dir === 'in' ? crew(n, arm[i], hand[i], belt, lines[i].b === null ? 1 : 2) : drop(lift(n, arm[i], hand[i], lines[i].lot), belt / 2));
  let best = { use: 0, arms: [] as number[] };
  for (let n = 1; n <= slots; n++) {
    const arms = lines.length > 1 ? [n, slots - n] : [n];
    if (arms.some((k) => k < 1)) break;
    const use = Math.min(1, ...arms.map((k, i) => able(k, i) / rateOf(lines[i])));
    if (use > best.use + EPS) best = { use, arms };
  }
  if (!best.use) return best;
  // 필요한 만큼만 세우되, 남는 칸이 있으면 팔이 바쁘지 않게 더 세운다 — 산출 먼저. 한 벨트의 두 물건을 팔 하나가 번갈아 나르면
  // 하나를 나르는 동안 다른 하나가 끊기므로 둘 이상을 둔다
  const least = best.arms.map((k, i) => { let n = 1; while (n < k && able(n, i) < best.use * rateOf(lines[i]) - EPS) n++; return n; });
  let spare = slots - least.reduce((a, b) => a + b, 0);
  for (const dir of ['out', 'in']) lines.forEach((l, i) => {
    while (l.dir === dir && spare > 0 && ((l.b !== null && least[i] < 2) || best.use * rateOf(l) > 0.6 * (dir === 'out' ? lift(least[i], arm[i], hand[i], l.lot) : able(least[i], i)))) { least[i]++; spare--; }
  });
  return { use: best.use, arms: least };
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
export function lineMost(l: Line, belt: number, arm = Infinity, rate = l.rateA, lanes = 2): number {
  if (l.dir === 'in') return l.b === null ? belt / l.rateA : belt / 2 / Math.max(l.rateA, l.rateB);
  const gap = arm === Infinity ? rate / 2 : (arm * rate) / (2 * arm - rate);
  return (lanes * (belt / 2 - gap + rate / 2)) / l.rateA;
}

export function plansOf(task: Task, fluid: boolean[], tools: Tools): Plan[] {
  const solid = (l: Task['takes']) => l.filter((f) => !fluid[f.good]);
  const outs: Line[] = solid(task.gives).map((f) => ({ dir: 'out', a: f.good, b: null, rateA: f.rate, rateB: 0, lot: f.lot }));
  const perFace = tools.arm[1] > 0 ? 2 : 1;
  const found: Plan[] = [];
  for (const turned of [0, 1] as const) {
    const used = task.ports.filter((p) => p.good >= 0);
    if (turned && !used.length && task.w === task.h) continue;
    const w = turned ? task.h : task.w, h = turned ? task.w : task.h;
    const ports = turned ? rotatePorts(task.w, task.h, used) : used;
    if (ports.some((p) => p.side === 1 || p.side === 3)) continue;
    // 두 면 다 왼쪽부터 센 칸 — 기계를 180도 돌리면 `w - 1 - at` 이 된다
    const taps: [Tap[], Tap[]] = [ports.filter((p) => p.side === 0), ports.filter((p) => p.side === 2)].map((l) => l.map((p) => ({ good: p.good, at: p.at }))) as [Tap[], Tap[]];
    for (const ins of loads(solid(task.takes), perFace * 2 - outs.length)) {
      const lines = [...outs, ...ins];
      if (lines.length > perFace * 2) continue;
      const inMost = Math.min(Infinity, ...ins.map((l) => lineMost(l, tools.belt)));
      for (let mask = 0; mask < 1 << lines.length; mask++) {
        // 유체가 없으면 두 면이 같으므로 첫 줄은 늘 Y 에 둔다
        if (!ports.length && lines.length && mask & 1) continue;
        const X: Face = { lines: lines.filter((_, i) => mask & (1 << i)), taps: taps[0], arms: [] };
        const Y: Face = { lines: lines.filter((_, i) => !(mask & (1 << i))), taps: taps[1], arms: [] };
        if (X.lines.length > perFace || Y.lines.length > perFace) continue;
        let use = Math.min(1, inMost);
        for (const f of [X, Y]) {
          if (!f.lines.length) continue;
          const slots = w - new Set(f.taps.map((t) => t.at)).size;
          // 줄이 둘이면 위의 기계와 아래의 기계가 서로 다른 줄을 가깝게 본다 — 두 차례 다 되어야 한다
          const views = (f.lines.length === 1 ? [f.lines] : [f.lines, [f.lines[1], f.lines[0]]]).map((v) => armsFor(v, slots, tools));
          f.arms = views.map((v) => v.arms);
          use = Math.min(use, ...views.map((v) => v.use));
        }
        if (use <= EPS) continue;
        // 벨트를 끝까지 채워 쓰는 계획은 조금 모자란다 — 두 레인을 고르게 비우지 못해 한쪽이 밀리면 그만큼 덜 들어온다
        let most = inMost / SPARE;
        for (const f of [X, Y]) f.lines.forEach((l, b) => {
          // 두 레인은 벨트를 사이에 둔 위아래 기계가 하나씩 맡는다 — 팔이 약한 쪽에 맞춘다.
          // 유체가 드나드는 면은 위아래가 벨트를 따로 두므로, 굽이도는 줄의 어디서 실어도 늘 같은 레인이다
          const arm = Math.min(...f.arms.map((a, v) => lift(a[b ^ v], tools.arm[b ^ v], tools.hand[b ^ v], l.lot)));
          if (l.dir === 'out') most = Math.min(most, lineMost(l, tools.belt, arm, l.rateA * use, f.taps.length ? 1 : 2) / SPARE);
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
export function bestPlans(task: Task, fluid: boolean[], tools: Tools): Plan[] {
  const own = new Set(task.gives.map((f) => f.good)), wide = (p: Plan) => [...p.X.lines, ...p.Y.lines].every((l) => l.dir === 'out' || l.b === null || !(own.has(l.a) || own.has(l.b)));
  const found = plansOf(task, fluid, tools), all = found.some(wide) ? found.filter(wide) : found;
  const top = Math.max(0, ...all.map((p) => p.use));
  return all.filter((p) => p.use >= top - 1e-6);
}
