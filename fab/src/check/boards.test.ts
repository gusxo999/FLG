import { describe, expect, it } from 'vitest';
import type { Ent } from '../layout/block';
import type { Dir, Task } from '../layout/work';
import { decode } from '../out/blueprint';
import boards from './boards.json';
import { simulate, type SimResult } from './sim';

/**
 * 게임에서 결과를 본 판 — 시뮬레이터가 게임과 같은 답을 내나.
 *
 * 판과 결과는 기존 저장소의 기록에서 왔다(2026-11-04 에 사람이 게임에서 보았다). 블루프린트를 그대로 읽어 돌린다.
 */
const PLATE = 0, GEAR = 1, BELT = 2;
const SPEED: Record<string, number> = { 'assembling-machine-1': 0.5, 'assembling-machine-2': 0.75, 'assembling-machine-3': 1.25 };

function run(which: keyof typeof boards): { r: SimResult; mills: Ent[]; boxes: { x: number; y: number; chest: boolean }[] } {
  const bp = decode(boards[which]), tasks: Task[] = [], cycle: number[] = [], ents: Ent[] = [], boxes: { x: number; y: number; gives?: number; chest: boolean }[] = [];
  for (const e of bp.entities) {
    const x = Math.floor(e.position.x), y = Math.floor(e.position.y), dir = ((e.direction ?? 0) / 4) as Dir;
    if (e.name.startsWith('assembling')) {
      const per = SPEED[e.name] / 0.5, gear = e.recipe === 'iron-gear-wheel';
      tasks.push({ w: 3, h: 3, ports: [], powered: true, takes: gear ? [{ good: PLATE, rate: 2 * per }] : [{ good: PLATE, rate: per }, { good: GEAR, rate: per }], gives: [gear ? { good: GEAR, rate: per } : { good: BELT, rate: 2 * per }] });
      cycle.push(60 / per);
      ents.push({ kind: 'machine', x: x - 1, y: y - 1, w: 3, h: 3, dir: 0, task: tasks.length - 1 });
    } else if (e.name === 'fast-inserter') ents.push({ kind: 'arm', x, y, w: 1, h: 1, dir: ((dir + 2) & 3) as Dir });
    else if (e.name === 'transport-belt') ents.push({ kind: 'belt', x, y, w: 1, h: 1, dir });
    else if (e.name.endsWith('chest')) {
      const f = (e as unknown as { infinity_settings?: { remove_unfiltered_items: boolean } }).infinity_settings;
      boxes.push({ x, y, chest: e.name === 'iron-chest', ...(f && !f.remove_unfiltered_items ? { gives: PLATE } : {}) });
    }
  }
  const arm = { ticks: 24, stack: 1 };
  const r = simulate({ ents, gates: [], work: { tasks, fluid: [false, false, false] }, belt: 15, arms: [arm, arm], cycle, beltHop: 5, pipeHop: 10 }, { ticks: 60 * 600, window: 60 * 120, boxes });
  return { r, mills: ents.filter((e) => e.kind === 'machine'), boxes };
}
const got = (r: SimResult, b: { x: number; y: number }) => [...(r.taken.get(`${b.x},${b.y}`)?.values() ?? [])].reduce((a, v) => a + v, 0) / 120;

describe('게임에서 결과를 본 판', () => {
  it('A — 팔 둘이 두 벨트에 똑같이 나누고, 한쪽이 막히면 다른 쪽이 다 가져간다', () => {
    const { r, mills, boxes } = run('A'), chests = boxes.filter((b) => b.chest).sort((a, b) => a.y - b.y);
    expect(got(r, chests[0])).toBeCloseTo(0.75, 1);
    expect(got(r, chests[1])).toBeCloseTo(0.75, 1);
    expect(got(r, chests[2])).toBeCloseTo(1.5, 1);
    for (const m of mills) expect(r.use.get(m)).toBeGreaterThan(0.98);
  });
  it('B — 다섯 기계가 다 계속 돈다', () => {
    const { r, mills } = run('B');
    expect(mills).toHaveLength(5);
    for (const m of mills) expect(r.use.get(m)).toBeGreaterThan(0.98);
  });
  it('C — 한 레인에 둘이 실으면 출구 쪽만 밀리고, 다섯이 딱 채우면 다 돈다', () => {
    const { r, mills } = run('C'), top = mills.filter((m) => m.y < 10).sort((a, b) => a.x - b.x), low = mills.filter((m) => m.y > 10);
    expect(low).toHaveLength(5);
    for (const m of low) expect(r.use.get(m)).toBeGreaterThan(0.98);
    expect(r.use.get(top[0])).toBeGreaterThan(0.98);
    expect(r.blocked.get(top[1])).toBeGreaterThan(0.5);
    expect(r.use.get(top[2])).toBeGreaterThan(0.98);
  });
  it('D — 두 벨트에서 받는 기계는 둘에서 고르게 가져온다', () => {
    const { r, mills } = run('D'), feed = mills.filter((m) => m.y < 3), take = mills.find((m) => m.y > 3)!;
    expect(r.use.get(take)).toBeGreaterThan(0.98);
    for (const m of feed) { expect(r.use.get(m)).toBeCloseTo(0.75, 1); expect(r.blocked.get(m)).toBeGreaterThan(0.15); }
  });
});
