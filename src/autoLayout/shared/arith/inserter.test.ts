/**
 * 인서터 처리량 모델 — **게임에서 잰 값 + 식의 성질.**
 *
 * `items/s = 묶음 × 60 ÷ (2 × ⌊0.5 ÷ rotation_speed⌋)` 은 인서터 운반량 측정기로 2.0.77 에서 잰 넷에
 * 맞춘 식이다(2026-11-19 · 머리말은 inserter.ts). 옛 식 `60 × rotation_speed × stack` 은 회전 속도를
 * 연속으로 써서 넷 가운데 셋이 틀렸다(인서터 2.52 vs 잰 2.57 · 빠른 7.2 vs 7.5 · 벌크 28.8 vs 30).
 *
 * **왜 이 파일이 필요한가.** 예전 K(≈16.67)는 "bulk 12스택 = 8/s" 라는 **틀린 앵커** 하나에서
 * 나왔고, 그래서 모든 인서터가 3~3.5배 느렸다. 그 값이 팔 수를 세는 식([armsFor](../gamedata/spec.ts))
 * 으로 흘러 **어떤 머신으로도 kr-glass 를 못 짓게** 만들었다(2026-07-16 실측). 앵커가 조용히
 * 틀리는 걸 여기서 막는다 — 지금 앵커는 게임에서 잰 값이다.
 *
 * **회전 속도의 범위는 넓다** — 모드 인서터·고급 인서터·스택 보너스. 그래서 잰 값 말고도 **식의
 * 성질**(단조·묶음에 선형·0 처리)을 못 박는다. 사용자: "K값의 범위가 넓어도 안정적으로 상황을
 * 처리하는 것이 중요하다"(2026-07-16).
 */
import { describe, it, expect } from 'vitest';
import { inserterThroughput, defaultInserterThroughput, inserterReach, inserterCycleTicks } from './inserter';
import type { Entity } from '../../../UI/store/gameDataStore';

const ins = (rot: number | undefined, pickup?: { x: number; y: number }): Entity =>
  ({
    name: 'x',
    type: 'inserter',
    inserter_rotation_speed: rot,
    inserter_pickup_position: pickup,
  }) as unknown as Entity;

describe('inserterThroughput — 게임에서 잰 값(2.0.77 · 상자에서 상자로 · 2026-11-19)', () => {
  // 회전 속도 · 묶음 · 측정기의 결과(100 분의 1 개/초) · 한 번 오가는 틱.
  // 결과는 읽는 순간에 따라 한 손 분량만큼 흔들린다 — 1% 안을 본다.
  const measured: [string, number, number, number, number][] = [
    ['inserter', 0.014, 3, 257, 70],
    ['long-handed-inserter', 0.02, 3, 361, 50],
    ['fast-inserter', 0.04, 3, 750, 24],
    ['bulk-inserter', 0.04, 12, 3000, 24],
  ];

  for (const [name, rot, stack, r, ticks] of measured) {
    it(`${name}: 회전 ${rot} · 묶음 ${stack} → 잰 ${r / 100}/s 와 1% 안 · ${ticks}틱`, () => {
      expect(inserterCycleTicks(ins(rot))).toBe(ticks);
      const got = inserterThroughput(ins(rot), { stackSize: stack });
      expect(Math.abs(got - r / 100) / (r / 100), `${got} vs ${r / 100}`).toBeLessThan(0.01);
    });
  }

  it('반 바퀴가 딱 떨어지는 회전 속도는 그 틱 그대로 — 소수 표현으로 하나 내려가지 않는다(긴팔 50틱)', () => {
    expect(inserterCycleTicks(ins(0.02))).toBe(50);
    expect(inserterCycleTicks(ins(0.019999999552965164))).toBe(50); // 게임의 float 값을 double 로 읽은 꼴
  });
});

describe('inserterThroughput — 식의 성질 (회전 속도의 범위가 넓어도 안정)', () => {
  it('묶음에 선형 — 한 번에 12개면 12배', () => {
    expect(inserterThroughput(ins(0.04), { stackSize: 12 })).toBeCloseTo(
      inserterThroughput(ins(0.04)) * 12,
    );
  });

  it('단조 — 회전이 빠르면 처리량이 줄지 않는다 (모드 값이 어디 있든)', () => {
    const rots = [0.001, 0.013, 0.014, 0.02, 0.04, 0.06, 0.5, 5];
    const tps = rots.map((r) => inserterThroughput(ins(r)));
    for (let i = 1; i < tps.length; i++) expect(tps[i]).toBeGreaterThanOrEqual(tps[i - 1]);
  });

  it('반 바퀴는 적어도 1틱 — 아주 빠른 모드 인서터도 유한하다', () => {
    expect(inserterCycleTicks(ins(5))).toBe(2);
    expect(inserterThroughput(ins(5))).toBe(30);
  });

  it('아주 느린 모드 인서터도 0 이 아니다 — 0 이면 소비처가 나눗셈에서 무한대를 본다', () => {
    expect(inserterThroughput(ins(0.001))).toBeGreaterThan(0);
  });

  it('데이터가 없으면 0 — 지어내지 않는다', () => {
    expect(inserterThroughput(undefined)).toBe(0);
    expect(inserterThroughput(ins(undefined))).toBe(0);
    expect(inserterThroughput(ins(0))).toBe(0);
    expect(inserterCycleTicks(ins(-1))).toBe(0);
  });

  it('override throughput 이 최우선 — stack 은 무시된다', () => {
    expect(inserterThroughput(ins(0.04), { throughput: 99, stackSize: 12 })).toBe(99);
    // 0 이하 override 는 무시하고 추정으로 되돌아간다.
    expect(inserterThroughput(ins(0.04), { throughput: 0 })).toBeCloseTo(2.5);
  });

  it('defaultInserterThroughput = 묶음 1 추정(placeholder 표시용)', () => {
    expect(defaultInserterThroughput(ins(0.04))).toBeCloseTo(2.5);
    expect(defaultInserterThroughput(ins(0.014))).toBeCloseTo(60 / 70);
  });
});

describe('inserterReach — 프로토타입이 정한다(이름 무관)', () => {
  it('pickup 좌표의 최대 절대성분 반올림 — 일반 1, 긴팔 2', () => {
    expect(inserterReach(ins(0.04, { x: 0, y: -1 }))).toBe(1);
    expect(inserterReach(ins(0.02, { x: 0, y: -2 }))).toBe(2);
  });

  it('데이터가 없으면 1', () => {
    expect(inserterReach(ins(0.04))).toBe(1);
    expect(inserterReach(undefined)).toBe(1);
  });
});

// education/auto-layout/common/entity-roles-교육.md 3 장의 보기 — 수가 바뀌면 그 글도 고친다(education/CLAUDE.md)
describe('education/auto-layout/common/entity-roles-교육.md — 한 번에 3 개를 집는 기본 · 고속 인서터', () => {
  it('기본 0.014 → 70 틱 · 약 2.57/s, 고속 0.04 → 24 틱 · 7.5/s', () => {
    expect([inserterCycleTicks(ins(0.014)), inserterCycleTicks(ins(0.04))]).toEqual([70, 24]);
    expect(inserterThroughput(ins(0.014), { stackSize: 3 })).toBeCloseTo(2.571, 3);
    expect(inserterThroughput(ins(0.04), { stackSize: 3 })).toBe(7.5);
  });
});
