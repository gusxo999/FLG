import type { Belt, Inserter, Machine, Pipe, Pole } from './catalog';

/**
 * 바닐라 2.0.77 의 기계 · 벨트 · 인서터 · 전봇대.
 * 값은 모두 설치된 게임의 `data/base/prototypes/entity/*.lua` 에서 옮겼다. `ko` 는 게임의 한국어 이름을 못 찾을 때만 쓴다.
 *
 * 유체 연결(`ports`)의 `x` 는 기계를 북쪽으로 놓았을 때 가운데에서 몇 칸 옆인가, `side` 는 어느 면인가다.
 * 배열의 차례가 레시피의 유체 상자 번호(입력과 출력을 따로 1부터)다 — `fluidbox_index` 가 이 번호를 가리킨다.
 */
export const MACHINES: Machine[] = [
  { name: 'assembling-machine-1', ko: '조립기계 1', w: 3, h: 3, speed: 0.5, categories: ['basic-crafting', 'crafting', 'advanced-crafting'], ports: [], electric: true },
  { name: 'assembling-machine-2', ko: '조립기계 2', w: 3, h: 3, speed: 0.75, categories: ['basic-crafting', 'crafting', 'advanced-crafting', 'crafting-with-fluid'], ports: [{ role: 'in', side: 'n', x: 0 }, { role: 'out', side: 's', x: 0 }], electric: true },
  { name: 'assembling-machine-3', ko: '조립기계 3', w: 3, h: 3, speed: 1.25, categories: ['basic-crafting', 'crafting', 'advanced-crafting', 'crafting-with-fluid'], ports: [{ role: 'in', side: 'n', x: 0 }, { role: 'out', side: 's', x: 0 }], electric: true },
  { name: 'stone-furnace', ko: '돌 용광로', w: 2, h: 2, speed: 1, categories: ['smelting'], ports: [], electric: false, auto: true, burn: 90e3 },
  { name: 'steel-furnace', ko: '강철 용광로', w: 2, h: 2, speed: 2, categories: ['smelting'], ports: [], electric: false, auto: true, burn: 90e3 },
  { name: 'electric-furnace', ko: '전기 용광로', w: 3, h: 3, speed: 2, categories: ['smelting'], ports: [], electric: true, auto: true },
  {
    name: 'chemical-plant', ko: '화학 플랜트', w: 3, h: 3, speed: 1, categories: ['chemistry'], electric: true,
    ports: [{ role: 'in', side: 'n', x: -1 }, { role: 'in', side: 'n', x: 1 }, { role: 'out', side: 's', x: -1 }, { role: 'out', side: 's', x: 1 }],
  },
  {
    name: 'oil-refinery', ko: '정유 공장', w: 5, h: 5, speed: 1, categories: ['oil-processing'], electric: true,
    ports: [{ role: 'in', side: 's', x: -1 }, { role: 'in', side: 's', x: 1 }, { role: 'out', side: 'n', x: -2 }, { role: 'out', side: 'n', x: 0 }, { role: 'out', side: 'n', x: 2 }],
  },
  { name: 'centrifuge', ko: '원심 분리기', w: 3, h: 3, speed: 1, categories: ['centrifuging'], ports: [], electric: true },
];

export const BELTS: Belt[] = [
  { name: 'transport-belt', ko: '운송 벨트', speed: 0.03125, underground: 'underground-belt', reach: 5, splitter: 'splitter', color: '#d9a92e' },
  { name: 'fast-transport-belt', ko: '고속 운송 벨트', speed: 0.0625, underground: 'fast-underground-belt', reach: 7, splitter: 'fast-splitter', color: '#d2483f' },
  { name: 'express-transport-belt', ko: '특급 운송 벨트', speed: 0.09375, underground: 'express-underground-belt', reach: 9, splitter: 'express-splitter', color: '#3f9bd2' },
];

export const INSERTERS: Inserter[] = [
  { name: 'inserter', ko: '인서터', reach: 1, rotation: 0.014, stack: 1, bulk: false, color: '#e0b23a' },
  { name: 'fast-inserter', ko: '빠른 인서터', reach: 1, rotation: 0.04, stack: 1, bulk: false, color: '#4e8fd0' },
  { name: 'bulk-inserter', ko: '대량 인서터', reach: 1, rotation: 0.04, stack: 2, bulk: true, color: '#7bc04e' },
  { name: 'long-handed-inserter', ko: '긴팔 인서터', reach: 2, rotation: 0.02, stack: 1, bulk: false, color: '#d0533f' },
];

export const POLES: Pole[] = [
  { name: 'medium-electric-pole', ko: '중형 전봇대', supply: 3.5, wire: 9 },
];

export const PIPES: Pipe[] = [{ name: 'pipe', ko: '파이프', underground: 'pipe-to-ground', reach: 10 }];

/** 캐거나 긷는 것 */
export const RAW = ['iron-ore', 'copper-ore', 'coal', 'stone', 'water', 'crude-oil', 'wood', 'uranium-ore', 'raw-fish'];
