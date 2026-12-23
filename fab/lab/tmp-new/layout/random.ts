import { dice, sum, type Dir, type Port, type Task, type Tools, type Work } from './work';

export interface Job { work: Work; /** 일마다 한 번 만드는 데 걸리는 틱 — 배치 코드는 모르고, 판정만 쓴다 */ cycle: number[] }

/**
 * 지어낸 일감 — 배치 코드를 시험하는 데 쓴다.
 *
 * 어떤 게임의 레시피도 옮기지 않는다. 기계 크기 · 물건 가짓수 · 속도 · 유체 자리 · 벨트와 팔의 능력을 모두 난수로 정한다.
 * 한 번에 다루는 양이 정수이고 한 번 만드는 데 시간이 걸린다는 것만 지킨다.
 * `wild` 면 기계가 더 크고, 산출이 다섯까지고, 유체가 넷까지 네 면으로 드나든다. 도구도 아무 값이나 갖는다 — 벨트가 두 배 빠르고, 팔이 열둘을 들고, 지하 관이
 * 지하벨트보다 짧고, 전봇대가 기계보다 좁게 덮을 수 있다.
 */
export const randomWork = (seed: number, size = 6, wild = false): Work => randomJob(seed, size, wild).work;

export function randomJob(seed: number, size = 6, wild = false): Job {
  const r = dice(seed), int = (a: number, b: number) => a + Math.floor(r() * (b - a + 1));
  const pick = <V>(l: V[]): V => l[int(0, l.length - 1)];
  const belt = pick([15, 30, 45]);
  const tools: Tools = {
    belt, beltHop: { 15: 5, 30: 7, 45: 9 }[belt]!, pipeHop: 10,
    arm: [pick([0.85, 2.4, 7]), pick([0, 1.2, 1.2, 3.5])], hand: [1, 1], pole: r() < 0.9 ? { cover: 3, wire: 9 } : null,
  };
  /** 한 대가 한 물건을 1초에 많아야 몇 개 다루나 */
  let top = 6;
  if (wild) {
    const q = dice(seed * 31 + 5), any = <V>(l: V[]): V => l[Math.floor(q() * l.length)], hand = [any([1, 1, 3, 4, 12]), any([1, 1, 3, 12])] as [number, number];
    const arm = hand.map((h) => (0.9 * h * 60) / any([16, 24, 36, 50, 70])) as [number, number];
    if (q() < 0.2) arm[1] = 0;
    Object.assign(tools, { belt: any([15, 30, 45, 60, 90]), beltHop: any([4, 5, 7, 9, 17, 30, 40]), pipeHop: any([5, 6, 10, 20]), arm, hand, pole: q() < 0.9 ? any([{ cover: 2, wire: 7.5 }, { cover: 3, wire: 9 }, { cover: 4, wire: 9 }, { cover: 9, wire: 18 }]) : null });
    top = any([6, 6, 20, 60]);
  }
  const fluid: boolean[] = [], maker: number[] = [], tasks: Task[] = [], cycle: number[] = [];
  const newGood = (wet: boolean, by: number) => { fluid.push(wet); maker.push(by); return fluid.length - 1; };
  const n = int(1, size);
  for (let t = 0; t < n; t++) {
    const w = pick(wild ? [3, 5, 5, 6, 7, 7, 9] : [2, 3, 3, 3, 3, 4, 5]), h = r() < 0.85 ? w : pick([2, 3, 4]);
    const solids = pick([0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 5, 6]), wets = pick(wild ? [0, 0, 1, 1, 2, 2, 3] : [0, 0, 0, 0, 1, 1, 2]);
    const takes: Task['takes'] = [], gives: Task['gives'] = [], ports: Port[] = [];
    // 한 번에 몇 개씩 · 몇 초에 한 번 — 한 대가 한 물건을 1초에 `top` 보다 많이 다루지는 않는다
    const lump = () => pick([1, 1, 1, 1, 2, 2, 3, 4, 5, 10]), pour = () => pick([5, 10, 20, 30, 50, 100]);
    const amounts: { f: { good: number; rate: number }; wet: boolean }[] = [];
    const flow = (good: number, wet: boolean) => { const f = { good, rate: wet ? pour() : lump() }; amounts.push({ f, wet }); return f; };
    const choose = (wet: boolean) => {
      // 앞서 만든 것을 쓰거나 밖에서 들여온다
      const have = fluid.map((f, g) => (f === wet && !takes.some((x) => x.good === g) ? g : -1)).filter((g) => g >= 0);
      const made = have.filter((g) => maker[g] >= 0);
      return made.length && r() < 0.7 ? pick(made) : have.length && r() < 0.3 ? pick(have) : newGood(wet, -1);
    };
    const free: { side: Dir; at: number }[] = [];
    const twoFace = r() < (wild ? 0.3 : 0.8);
    for (const [side, len] of [[0, w], [1, h], [2, w], [3, h]] as [Dir, number][]) if (!twoFace || side % 2 === 0) for (let at = 0; at < len; at++) free.push({ side, at });
    const port = (good: number) => {
      // 서로 닿지 않는 자리로
      const ok = free.filter((f) => !ports.some((p) => p.side === f.side && Math.abs(p.at - f.at) < 2));
      if (!ok.length) return false;
      ports.push({ good, ...pick(ok) });
      return true;
    };
    for (let i = 0; i < Math.max(solids, wets ? 0 : 1); i++) takes.push(flow(choose(false), false));
    for (let i = 0; i < wets; i++) { const g = choose(true); if (port(g)) takes.push(flow(g, true)); }
    const outs = pick(wild ? [1, 2, 3, 4, 5] : [1, 1, 1, 1, 2]);
    for (let i = 0; i < outs; i++) {
      const wet = r() < 0.2;
      const g = newGood(wet, t);
      if (!wet) gives.push(flow(g, false));
      else if (port(g)) gives.push(flow(g, true));
      else { fluid[g] = false; gives.push(flow(g, false)); }
    }
    if (r() < 0.2) port(-1);
    const sec = Math.max(pick([0.4, 0.7, 1, 1, 2, 2, 4, 6, 10]), ...amounts.filter((a) => !a.wet).map((a) => a.f.rate / top));
    for (const a of amounts) a.f.rate /= sec;
    cycle.push(sec * 60);
    tasks.push({ w, h, takes, gives, ports, powered: r() < 0.8 });
  }
  // 마지막 일의 산출을 원한다. 양은 기계가 모두 몇 대쯤 필요한가로 정한다
  const last = tasks[n - 1].gives[0], load = tasks.map(() => 0);
  const ask = (good: number, rate: number): void => {
    const t = maker[good];
    if (t < 0) return;
    const more = rate / tasks[t].gives.find((f) => f.good === good)!.rate;
    load[t] += more;
    for (const f of tasks[t].takes) ask(f.good, f.rate * more);
  };
  ask(last.good, 1);
  const want = [{ good: last.good, rate: int(1, 12 * n) / sum(load) }];
  if (!wild) tools.hand = tools.arm.map((a) => Math.max(1, Math.round((a / 0.9) * 0.4))) as [number, number];
  tasks.forEach((t, i) => { for (const f of t.gives) f.lot = Math.max(1, Math.round((f.rate * cycle[i]) / 60)); });
  return { work: { fluid, tasks, maker, want, tools }, cycle };
}
