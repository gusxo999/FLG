import { describe, expect, it } from 'vitest';
import { guessArms, judge } from '../check/judge';
import { simulate } from '../check/sim';
import { toBlueprint } from '../out/blueprint';
import type { Ent } from './block';
import { design } from './design';
import { pairUse } from './face';
import { randomJob } from './random';
import type { Port, Task, Work } from './work';

/** 일 하나짜리 일감 — 물건 번호는 받는 고체 · 받는 유체 · 내는 고체 · 내는 유체 차례다. 한 번 만드는 데 1초 */
function one(size: number, load: number, takes: number[], wetIn: Port['side'][], gives: number[], wetOut: Port['side'][], tools: Partial<Work['tools']> = {}): Work {
  let n = 0;
  const flow = (l: number[]) => l.map((rate) => ({ good: n++, rate }));
  const a = flow(takes), b = flow(wetIn.map(() => 10)), c = flow(gives).map((f) => ({ ...f, lot: Math.max(1, f.rate) })), d = flow(wetOut.map(() => 10)), wet = [...b, ...d].map((f) => f.good);
  // 같은 면을 두 번 쓰면 두 칸씩 띄운다
  const sides = [...wetIn, ...wetOut], ports = wet.map((good, i): Port => ({ good, side: sides[i], at: 1 + 2 * sides.slice(0, i).filter((s) => s === sides[i]).length }));
  const task: Task = { w: size, h: size, takes: [...a, ...b], gives: [...c, ...d], ports, powered: true };
  return {
    fluid: [...Array(n)].map((_, i) => wet.includes(i)), tasks: [task], maker: [...Array(n)].map((_, i) => (i < a.length + b.length ? -1 : 0)),
    want: [{ good: [...c, ...d][0].good, rate: load * [...c, ...d][0].rate }],
    tools: { belt: 30, beltHop: 7, pipeHop: 10, arm: [6, 3], hand: [3, 3], pole: { cover: 3, wire: 9 }, ...tools },
  };
}
const run = (w: Work) => { const d = design(w); return { d, v: judge(d, w, { arms: guessArms(w), cycle: [60] }) }; };
const good = ({ v }: ReturnType<typeof run>) => { expect(v.faults).toEqual([]); expect(v.sim.strays).toEqual([]); expect(v.ok).toBe(true); };
const kinds = (d: { ents: Ent[] }, f: (e: Ent) => boolean) => d.ents.filter(f).length;

describe('모드 레시피에서 필요해진 꼴', () => {
  it('유체가 옆면으로도 드나들면 하나 걸러 뒤집고 틈의 관을 함께 쓴다', () => {
    for (const [wetIn, wetOut] of [[[0, 3], []], [[0], [1]], [[0, 3], [2, 1]], [[0, 3, 3], [1]], [[0, 3], [1, 1]]] as [Port['side'][], Port['side'][]][]) {
      const r = run(one(5, 5, [1], wetIn, [1], wetOut));
      good(r);
      expect(r.d.seats.every((s) => !s.block.open), JSON.stringify([wetIn, wetOut])).toBe(true);
      expect(kinds(r.d, (e) => !!e.mirror)).toBeGreaterThan(0);
      expect(kinds(r.d, (e) => e.kind === 'machine' && !e.mirror)).toBeGreaterThan(0);
    }
  });
  it('유체가 마주 보는 두 면으로만 드나들면 뒤집지 않는다', () => {
    for (const [wetIn, wetOut] of [[[1], [3]], [[3, 3], [1]], [[0, 0], [2, 2]]] as [Port['side'][], Port['side'][]][]) {
      const r = run(one(5, 5, [1], wetIn, [1], wetOut));
      good(r);
      expect(kinds(r.d, (e) => !!e.mirror)).toBe(0);
    }
  });

  it('산출이 많으면 한 줄에 섞어 싣고 거르는 분배기로 가른다', () => {
    for (const outs of [[2, 1, 1, 1], [3, 1, 0.5, 0.1, 0.05], [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]]) {
      const w = one(5, 5, [1, 1], [], outs, []), r = run(w);
      good(r);
      expect(r.d.seats.every((s) => !s.block.open)).toBe(true);
      // 산출이 n 가지면 거르는 분배기가 n - 1 개, 나가는 곳은 산출마다 하나
      expect(kinds(r.d, (e) => e.kind === 'splitter' && e.filter !== undefined)).toBe(outs.length - 1);
      const out = r.d.gates.filter((g) => g.out);
      expect(new Set(out.map((g) => g.good)).size).toBe(outs.length);
      expect(out.length).toBe(outs.length);
    }
  });
  it('섞지 않아도 되면 섞지 않는다', () => {
    const r = run(one(5, 5, [1, 1], [], [1, 1], []));
    good(r);
    expect(kinds(r.d, (e) => e.filter !== undefined)).toBe(0);
  });

  it('벨트가 빠르고 손이 크면 팔마다 집을 물건을 정한다', () => {
    const l = { dir: 'in' as const, a: 0, b: 1, rateA: 40, rateB: 40 };
    expect(pairUse(l, 4, 40, 12, 90)).toMatchObject({ own: 2 });
    expect(pairUse({ ...l, rateA: 10, rateB: 10 }, 4, 40, 12, 45).own).toBe(0);
    expect(pairUse({ ...l, rateA: 60, rateB: 20 }, 4, 40, 12, 90).own).toBe(3);
    const w = one(5, 3, [30, 30, 30, 30, 30], [], [1], [], { belt: 90, beltHop: 20, arm: [40, 40], hand: [12, 12] }), r = run(w);
    good(r);
    expect(kinds(r.d, (e) => e.kind === 'arm' && e.filter !== undefined)).toBeGreaterThan(0);
  });
  it('빠른 벨트에서 한 레인에만 실린 재료를 두 팔이 집으면, 두 팔을 붙여 세우지 않는다', () => {
    // 물건 1 과 4 는 안에서 만들어 한 레인에만 실린다. 나란히 붙은 두 팔은 그 레인을 4분의 3밖에 못 쓴다
    const task = (takes: [number, number][], good: number, rate: number, lot: number): Task => ({ w: 5, h: 5, ports: [], powered: true, takes: takes.map(([g, r]) => ({ good: g, rate: r })), gives: [{ good, rate, lot }] });
    const w: Work = {
      fluid: Array(7).fill(false), maker: [0, 1, -1, -1, 2, -1, -1], want: [{ good: 0, rate: 5.2 }],
      tasks: [task([[1, 80], [3, 10], [4, 80], [6, 40]], 0, 10, 1), task([[2, 10]], 1, 20, 2), task([[5, 10]], 4, 20, 2)],
      tools: { belt: 90, beltHop: 40, pipeHop: 30, arm: [40.5, 40.5], hand: [12, 12], pole: { cover: 4, wire: 9.75 } },
    };
    for (const how of [{}, { how: 'given', wiring: 'rule' }] as const) {
      const d = design(w, how), v = judge(d, w, { arms: [{ ticks: 16, stack: 12 }, { ticks: 16, stack: 12 }], cycle: [6, 6, 6], hold: true });
      expect(v.faults).toEqual([]);
      expect(v.ok, JSON.stringify(v.goods)).toBe(true);
    }
  });
  it('다른 물건만 집는 팔에게는 차례를 양보하지 않는다', () => {
    // 팔 하나는 0번만, 하나는 1번만 집는다. 재료 0 이 훨씬 많이 들어 1번 팔이 오래 쉰다
    const ents: Ent[] = [{ kind: 'machine', x: 0, y: 0, w: 3, h: 3, dir: 0, task: 0 }, ...[0, 2].map((x, i): Ent => ({ kind: 'arm', x, y: 3, w: 1, h: 1, dir: 0, filter: i }))];
    for (let x = -4; x < 3; x++) ents.push({ kind: 'belt', x, y: 4, w: 1, h: 1, dir: 1 });
    ents.push({ kind: 'belt', x: -4, y: 3, w: 1, h: 1, dir: 2 }, { kind: 'belt', x: -4, y: 5, w: 1, h: 1, dir: 0 });
    const gates = [{ good: 0, fluid: false, out: false, flow: 15, x: -4, y: 3, dir: 2 as const, net: 0 }, { good: 1, fluid: false, out: false, flow: 15, x: -4, y: 5, dir: 0 as const, net: 1 }], arm = { ticks: 20, stack: 3 };
    const task: Task = { w: 3, h: 3, ports: [], powered: true, takes: [{ good: 0, rate: 5 }, { good: 1, rate: 1 }], gives: [] };
    const r = simulate({ ents, gates, work: { tasks: [task], fluid: [false, false] }, belt: 30, arms: [arm, arm], beltHop: 5, pipeHop: 10 }, { ticks: 7200, window: 3600 });
    expect(r.use.get(ents[0])).toBeGreaterThan(0.99);
  });

  it('전봇대가 옆에서 다 덮지 못하는 넓은 면에는 가운데에 전봇대 칸을 남긴다', () => {
    const r = run(one(9, 3, [30, 30, 30], [], [30], [], { belt: 60, beltHop: 15, arm: [10, 10], hand: [3, 3], pole: { cover: 4, wire: 9 } }));
    good(r);
    expect(r.d.seats.every((s) => !s.block.open)).toBe(true);
  });

  it('따로 놓은 넓은 기계도 둘레의 팔에 모두 전기가 닿는다', () => {
    for (const [size, takes] of [[9, 9], [9, 14], [7, 9], [5, 9]]) {
      const r = run(one(size, 2, Array(takes).fill(0.4), [], [1], [], { pole: { cover: size >> 1, wire: 9 } }));
      good(r);
      expect(r.d.seats.every((s) => s.block.open), `${size}칸 재료 ${takes}`).toBe(true);
    }
  });

  it('산출이 많고 유체가 네 면으로 드나들고 도구도 아무 값인 일감을 지어내도 제 양을 낸다', () => {
    // 15 는 옆면의 관이 바로 위의 가로 관과, 39 는 짧은 지하 관이 바깥 관까지 닿는지, 73 은 묶음 하나가 홀로 대는 물건이 빠듯할 때를 본다
    for (const seed of [2, 7, 11, 15, 18, 39, 73]) {
      const { work, cycle } = randomJob(seed, 3, true), d = design(work), v = judge(d, work, { arms: guessArms(work), cycle });
      expect(v.faults, `씨앗 ${seed}`).toEqual([]);
      expect(v.ok, `씨앗 ${seed}`).toBe(true);
    }
  });

  it('나올 때마다 양이 다른 산출을 하나씩 뽑아 흘려도 제 양을 낸다', () => {
    const w = one(5, 5, [1, 1], [], [0.8, 0.5, 0.2, 0.05], []), d = design(w), luck = [w.tasks[0].gives.map((f) => ({ good: f.good, chance: f.rate, lo: 1, hi: 1 }))];
    for (const seed of [1, 2, 3]) { const v = judge(d, w, { arms: guessArms(w), cycle: [60], luck, seed }); expect(v.ok, `씨앗 ${seed}`).toBe(true); expect(v.sim.strays).toEqual([]); }
  });

  it('블루프린트에 뒤집기와 거르기를 적는다', () => {
    const w = one(5, 5, [1], [0, 3], [1, 1, 1, 1], []), d = design(w), names = [...w.fluid.keys()].map((i) => `g${i}`);
    const bp = toBlueprint(d.ents, d.cables, { belt: 'b', underground: 'u', splitter: 's', near: 'n', far: 'f', pipe: 'p', ptg: 'q', pole: 'o', tasks: [{ machine: 'm', recipe: 'r' }], goods: names, sorted: [false] }, '', 'r');
    d.ents.forEach((e, i) => {
      const o = bp.entities[i] as { mirror?: boolean; filter?: { name: string }; output_priority?: string };
      if (e.kind === 'machine') expect(!!o.mirror).toBe(!!e.mirror);
      if (e.kind === 'splitter') expect(o.filter?.name).toBe(e.filter === undefined ? undefined : names[e.filter]);
    });
    expect(bp.entities.some((o) => (o as { mirror?: boolean }).mirror)).toBe(true);
    expect(bp.entities.some((o) => (o as { filter?: unknown }).filter)).toBe(true);
  });
});
