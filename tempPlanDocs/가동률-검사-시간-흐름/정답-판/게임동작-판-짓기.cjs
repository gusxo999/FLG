// 정답 판 — 진짜 게임(2.0 · 에디터 모드)에서 사용자가 결과를 본 작은 판 넷(2026-11-04). 새 가동률 검사가 게임과 같은 답을 내나 맞춰 보는 데 쓴다
//   (계획 폴더 `가동률-검사-시간-흐름` · 2026-11-05 — 처음엔 배치 2 를 게임 동작으로 유도하려고 지었다. 그 유도는 거뒀다).
//   node 게임동작-판-짓기.cjs   →  게임동작-판.txt(블루프린트 책 하나) · 게임동작-판-A ~ D.txt(따로) · 게임동작-판-A ~ D.json(앱 · CLI 의 놓기 파일)
//   톱니바퀴(0.5 초 · 철판 2 → 1) · 운송 벨트(0.5 초 · 철판 1 + 톱니바퀴 1 → 2). 조립기계 1 · 2 · 3 의 제작 속도 0.5 · 0.75 · 1.25.
//   그래서 톱니바퀴를 조립기계 1 은 1/s, 2 는 1.5/s 만들고, 운송 벨트를 조립기계 1 은 톱니바퀴 1/s, 2 는 1.5/s, 3 은 2.5/s 써서 만든다.
//   노란 벨트 한 레인은 7.5/s. 인서터는 다 고속 인서터(손 크기 1 이면 상자 ↔ 머신 2.31/s) — 철판 넣기 · 물건 빼기는 모자라지 않게 둘 · 셋을 둔다.
// 무한 상자(철판 공급 · 회수)와 전기 에너지 인터페이스가 들어 있어 에디터 모드에서 붙인다.
// 인서터의 방향은 집는 쪽이다(앱 · 게임 규약). 벨트의 방향은 흐르는 쪽. 위치는 엔티티의 위 왼쪽 칸이고, 블루프린트에는 가운데로 옮겨 싣는다.
'use strict';
const fs = require('fs'), path = require('path');
const pako = require(path.join(__dirname, '../../../node_modules/pako'));

const DIR = { N: 0, E: 4, S: 8, W: 12 };
const SIZE = { 'assembling-machine-1': 3, 'assembling-machine-2': 3, 'assembling-machine-3': 3, substation: 2, 'electric-energy-interface': 2 };
const POWERED = new Set(['assembling-machine-1', 'assembling-machine-2', 'assembling-machine-3', 'fast-inserter']);
const VERSION = 562949953421312; // 2.0 — 앱의 내보내기와 같다

function board() {
  const ents = [];
  const add = (name, x, y, extra = {}) => { ents.push({ name, x, y, ...extra }); };
  return {
    ents,
    machine: (tier, x, y, recipe) => add(`assembling-machine-${tier}`, x, y, { recipe }),
    ins: (x, y, pick) => add('fast-inserter', x, y, { dir: pick }),
    supply: (x, y) => add('infinity-chest', x, y, { infinity: { remove_unfiltered_items: false, filters: [{ name: 'iron-plate', count: 100, mode: 'at-least', index: 1 }] } }),
    sink: (x, y, item) => add('infinity-chest', x, y, { infinity: { remove_unfiltered_items: true, filters: [{ name: item, count: 0, mode: 'at-most', index: 1 }] } }),
    chest: (x, y) => add('iron-chest', x, y),
    belt: (x0, y0, x1, y1, dir) => {
      const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
      for (let x = x0, y = y0; ; x += dx, y += dy) { add('transport-belt', x, y, { dir }); if (x === x1 && y === y1) break; }
    },
    power: (x, y) => { add('substation', x, y); add('electric-energy-interface', x + 2, y); },
  };
}

// ── 판 A — 싣는 팔 나눔 · 막힌 몫 돌리기 ──
function boardA() {
  const b = board();
  for (const [k, oy] of [[1, 0], [2, 6]]) {
    b.supply(0, oy); b.ins(1, oy, 'W'); b.supply(0, oy + 1); b.ins(1, oy + 1, 'W');
    b.machine(2, 2, oy, 'iron-gear-wheel');
    b.ins(5, oy, 'W'); b.belt(6, oy, 9, oy, 'E');           // 위 팔 → 벨트 1
    b.ins(5, oy + 2, 'W'); b.belt(6, oy + 2, 9, oy + 2, 'E'); // 아래 팔 → 벨트 2
    if (k === 1) { b.ins(10, oy, 'W'); b.chest(11, oy); }    // 위 판: 두 벨트 다 상자로
    b.ins(10, oy + 2, 'W'); b.chest(11, oy + 2);             // 아래 판: 벨트 1 은 끝이 막혀 있다
  }
  b.power(6, 3);
  return { label: '판 A — 싣는 팔 나눔 · 막힌 몫 돌리기', ents: b.ents,
    description: '위: 조립기계 2(톱니바퀴 1.5/s) 하나가 팔 둘로 두 벨트에 싣고, 두 벨트는 다 철 상자로 간다. 몇 분 뒤 두 상자의 톱니바퀴 수를 본다 — 비슷한가, 한쪽으로 쏠리나.\n아래: 같은 머신인데 위쪽 벨트는 끝이 막혀 있다. 그 벨트가 꽉 찬 뒤에도 머신이 계속 작동 중인가(출력 가득 참이 뜨나), 아래 상자가 위 판의 두 상자를 합친 만큼 느나를 본다.' };
}

// ── 판 B — 받는 팔 메우기 · 남은 것은 줄 끝으로 ──
function boardB() {
  const b = board();
  // 왼쪽 벨트(아래로 흐른다): 조립기계 1(1/s) · 조립기계 2(1.5/s)가 싣는다 → 가운데 조립기계 3 이 지나며 집고 → 끝의 조립기계 1 이 받는다
  b.supply(2, 0); b.ins(3, 0, 'W'); b.supply(2, 1); b.ins(3, 1, 'W'); b.machine(1, 4, 0, 'iron-gear-wheel'); b.ins(7, 1, 'W');
  b.supply(2, 4); b.ins(3, 4, 'W'); b.supply(2, 5); b.ins(3, 5, 'W'); b.machine(2, 4, 4, 'iron-gear-wheel'); b.ins(7, 5, 'W');
  b.belt(8, 1, 8, 14, 'S');
  // 가운데: 조립기계 3 운송 벨트(톱니바퀴 2.5/s) — 왼쪽 벨트에서 하나, 오른쪽 벨트의 끝에서 하나
  b.machine(3, 10, 8, 'transport-belt');
  b.supply(10, 6); b.ins(10, 7, 'N'); b.supply(11, 6); b.ins(11, 7, 'N');
  b.ins(9, 9, 'W');   // 왼쪽 벨트에서
  b.ins(13, 9, 'E');  // 오른쪽 벨트의 끝에서
  for (const x of [10, 11, 12]) { b.ins(x, 11, 'N'); b.sink(x, 12, 'transport-belt'); }
  // 오른쪽 벨트(아래로 흐른다): 조립기계 1(1/s) 하나만 싣고, 가운데 조립기계 3 이 끝이다
  b.machine(1, 16, 4, 'iron-gear-wheel'); b.supply(20, 4); b.ins(19, 4, 'E'); b.supply(20, 5); b.ins(19, 5, 'E'); b.ins(15, 5, 'E');
  b.belt(14, 5, 14, 9, 'S');
  // 왼쪽 벨트의 끝: 조립기계 1 운송 벨트(톱니바퀴 1/s)
  b.machine(1, 4, 13, 'transport-belt'); b.supply(2, 14); b.ins(3, 14, 'W'); b.ins(7, 14, 'E');
  for (const x of [4, 5]) { b.ins(x, 16, 'N'); b.sink(x, 17, 'transport-belt'); }
  b.power(10, 2); b.power(10, 14);
  return { label: '판 B — 받는 팔 메우기 · 남은 것은 줄 끝으로', ents: b.ents,
    description: '가운데 조립기계 3(운송 벨트 · 톱니바퀴 2.5/s)은 오른쪽 벨트(조립기계 1 하나 · 1/s)의 끝이고, 왼쪽 벨트(조립기계 1 · 2 · 합 2.5/s)에서도 받는다. 왼쪽 벨트의 끝은 아래 조립기계 1(톱니바퀴 1/s). 양은 딱 맞다(1 + 2.5 = 2.5 + 1).\n볼 것: 다섯 머신이 다 계속 작동 중인가 · 오른쪽 벨트가 밀리나(오른쪽 조립기계 1 에 출력 가득 참이 뜨나) · 아래 조립기계 1 에 재료 없음이 뜨나.' };
}

// ── 판 C — 빈자리 차례 · 꽉 찬 줄 ──
function boardC() {
  const b = board();
  // 위: 두 머신(각 1.5/s)이 한 레인에 싣고, 벨트 끝의 머신은 1.5/s 만 쓴다
  for (const x0 of [2, 7]) { b.supply(x0, 0); b.ins(x0, 1, 'N'); b.supply(x0 + 1, 0); b.ins(x0 + 1, 1, 'N'); b.machine(2, x0, 2, 'iron-gear-wheel'); b.ins(x0 + 1, 5, 'N'); }
  b.belt(3, 6, 12, 6, 'E');
  b.machine(2, 14, 5, 'transport-belt'); b.ins(13, 6, 'W'); b.supply(15, 3); b.ins(15, 4, 'N');
  for (const x of [14, 15]) { b.ins(x, 8, 'N'); b.sink(x, 9, 'transport-belt'); }
  b.power(9, 7);
  // 아래: 다섯 머신(각 1.5/s)이 노란 벨트 한 레인(7.5/s)을 딱 채우고, 끝에서 고속 인서터 여섯이 다 걷어 간다
  const oy = 12;
  for (const x0 of [2, 7, 12, 17, 22]) {
    b.supply(x0, oy); b.ins(x0, oy + 1, 'N'); b.supply(x0 + 1, oy); b.ins(x0 + 1, oy + 1, 'N');
    b.machine(2, x0, oy + 2, 'iron-gear-wheel'); b.ins(x0 + 1, oy + 5, 'N');
  }
  b.belt(3, oy + 6, 33, oy + 6, 'E');
  for (let x = 27; x <= 32; x++) { b.ins(x, oy + 7, 'N'); b.sink(x, oy + 8, 'iron-gear-wheel'); }
  b.power(5, oy + 7); b.power(25, oy + 2);
  return { label: '판 C — 빈자리 차례 · 꽉 찬 줄', ents: b.ents,
    description: '위: 두 조립기계 2(톱니바퀴 각 1.5/s)가 한 벨트의 한 레인에 싣고, 벨트 끝의 조립기계 2(운송 벨트)는 톱니바퀴를 1.5/s 만 쓴다 — 벨트가 밀린다. 어느 머신에 출력 가득 참이 뜨나를 본다(왼쪽 = 상류 · 오른쪽 = 출구 쪽 · 둘 다 번갈아).\n아래: 다섯 조립기계 2(각 1.5/s)가 노란 벨트 한 레인(7.5/s)을 딱 채우고, 끝에서 고속 인서터 여섯이 다 걷어 간다. 다섯이 다 계속 작동 중인가, 출력 가득 참이 뜨는 머신이 있으면 어느 것(왼쪽부터 몇째)인가를 본다.' };
}

// ── 판 D — 받는 팔 나눔(두 줄 다 넉넉할 때) · 2026-11-04 거울 판을 유도하다 드러난 동작 ──
function boardD() {
  const b = board();
  // 왼쪽 벨트 · 오른쪽 벨트(아래로 흐른다)마다 조립기계 1(톱니바퀴 1/s) 하나가 싣고, 가운데 조립기계 2(운송 벨트 · 톱니바퀴 1.5/s)가 두 벨트의 끝에서 팔 하나씩으로 받는다
  b.supply(2, 0); b.ins(3, 0, 'W'); b.supply(2, 1); b.ins(3, 1, 'W'); b.machine(1, 4, 0, 'iron-gear-wheel'); b.ins(7, 1, 'W');
  b.belt(8, 1, 8, 5, 'S');
  b.machine(1, 16, 0, 'iron-gear-wheel'); b.supply(20, 0); b.ins(19, 0, 'E'); b.supply(20, 1); b.ins(19, 1, 'E'); b.ins(15, 1, 'E');
  b.belt(14, 1, 14, 5, 'S');
  b.machine(2, 10, 4, 'transport-belt');
  b.supply(10, 2); b.ins(10, 3, 'N'); b.supply(11, 2); b.ins(11, 3, 'N');
  b.ins(9, 5, 'W'); b.ins(13, 5, 'E');
  for (const x of [10, 11]) { b.ins(x, 7, 'N'); b.sink(x, 8, 'transport-belt'); }
  b.power(2, 4); b.power(16, 4);
  return { label: '판 D — 받는 팔 나눔(두 줄 다 넉넉할 때)', ents: b.ents,
    description: '두 조립기계 1(톱니바퀴 각 1/s)이 따로 두 벨트에 싣고, 가운데 조립기계 2(운송 벨트 · 톱니바퀴 1.5/s)가 두 벨트의 끝에서 팔 하나씩으로 받는다. 대는 양(2/s)이 쓰는 양(1.5/s)보다 많아 두 벨트가 다 밀린다 — 받는 머신의 두 팔 앞에 늘 물건이 있다.\n볼 것: 두 생산 머신 가운데 출력 가득 참이 뜨는 쪽 — 둘 다(번갈아라도) 뜨나, 한쪽만 뜨나(어느 쪽).' };
}

// ── 검사 — 겹침 · 인서터가 집고 넣는 칸 · 벨트 · 전기 ──
function check(bd) {
  const at = new Map(), key = (x, y) => `${x},${y}`;
  for (const e of bd.ents) {
    const s = SIZE[e.name] ?? 1;
    for (let dx = 0; dx < s; dx++) for (let dy = 0; dy < s; dy++) {
      const k = key(e.x + dx, e.y + dy);
      if (at.has(k)) throw new Error(`${bd.label}: 겹침 ${k} — ${at.get(k).name} · ${e.name}`);
      at.set(k, e);
    }
  }
  const vec = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const kinds = [];
  for (const e of bd.ents) {
    if (e.name !== 'fast-inserter') continue;
    const [vx, vy] = vec[e.dir];
    const pick = at.get(key(e.x + vx, e.y + vy)), drop = at.get(key(e.x - vx, e.y - vy));
    if (!pick || !drop) throw new Error(`${bd.label}: 인서터 (${e.x},${e.y}) 가 집거나 넣을 곳이 비었다`);
    kinds.push(`${pick.name}→${drop.name}`);
  }
  for (const e of bd.ents) {
    if (e.name !== 'transport-belt') continue;
    const [vx, vy] = vec[Object.keys(DIR).find((d) => d === e.dir)];
    const next = at.get(key(e.x + vx, e.y + vy));
    if (next && next.name !== 'transport-belt' && next.name !== 'fast-inserter') throw new Error(`${bd.label}: 벨트 (${e.x},${e.y}) 가 ${next.name} 로 들이민다`);
  }
  const poles = bd.ents.filter((e) => e.name === 'substation').map((e) => ({ cx: e.x + 1, cy: e.y + 1 }));
  for (const e of bd.ents) {
    if (!POWERED.has(e.name)) continue;
    const s = SIZE[e.name] ?? 1;
    const ok = poles.some((p) => e.x + s > p.cx - 9 && e.x < p.cx + 9 && e.y + s > p.cy - 9 && e.y < p.cy + 9);
    if (!ok) throw new Error(`${bd.label}: 전기가 안 닿는다 ${e.name} (${e.x},${e.y})`);
  }
  const count = {}; for (const k of kinds) count[k] = (count[k] ?? 0) + 1;
  return count;
}

function toBlueprint(bd) {
  return {
    item: 'blueprint', label: bd.label, description: bd.description, version: VERSION,
    icons: [{ signal: { type: 'item', name: 'fast-inserter' }, index: 1 }],
    entities: bd.ents.map((e, i) => {
      const s = SIZE[e.name] ?? 1;
      return {
        entity_number: i + 1, name: e.name, position: { x: e.x + s / 2, y: e.y + s / 2 },
        ...(e.dir ? { direction: DIR[e.dir] } : {}),
        ...(e.recipe ? { recipe: e.recipe } : {}),
        ...(e.infinity ? { infinity_settings: e.infinity } : {}),
      };
    }),
  };
}
const encode = (obj) => '0' + Buffer.from(pako.deflate(new TextEncoder().encode(JSON.stringify(obj)), { level: 9 })).toString('base64');

const boards = [boardA(), boardB(), boardC()];
for (const bd of boards) console.log(bd.label, '— 엔티티', bd.ents.length, '· 인서터', JSON.stringify(check(bd)));
const book = { blueprint_book: { item: 'blueprint-book', label: '게임 동작 확인 판(2026-11-04)', description: '배치 2 를 게임 동작으로 유도할 때 쓰는 동작을 보는 판 셋. 에디터 모드에서 붙인다(무한 상자 · 전기 에너지 인터페이스).', active_index: 0, version: VERSION,
  blueprints: boards.map((bd, i) => ({ index: i, blueprint: toBlueprint(bd) })) } };
fs.writeFileSync(path.join(__dirname, '게임동작-판.txt'), encode(book));
boards.forEach((bd, i) => fs.writeFileSync(path.join(__dirname, `게임동작-판-${'ABC'[i]}.txt`), encode({ blueprint: toBlueprint(bd) })));
// 판 D 는 판 셋을 본 뒤에 더했다(2026-11-04) — 책은 그대로 두고 따로 쓴다
const d = boardD();
console.log(d.label, '— 엔티티', d.ents.length, '· 인서터', JSON.stringify(check(d)));
fs.writeFileSync(path.join(__dirname, '게임동작-판-D.txt'), encode({ blueprint: toBlueprint(d) }));
console.log('씀 — 게임동작-판.txt(책 — A · B · C) · 게임동작-판-A.txt · -B.txt · -C.txt · -D.txt');

// ── 놓기 파일 — 같은 판을 앱의 가동률 검사에 넣는다(줄 기록 가동률 검사의 풀이를 게임 결과에 맞춰 보는 데 · 2026-11-04) ──
// 프로토타입은 게임(2.0)의 값: 조립기계 1 · 2 · 3 제작 속도 0.5 · 0.75 · 1.25 · 노란 벨트 15/s(레인 7.5) · 고속 인서터는 손 크기 1 의 2.31/s.
// 철 상자는 회수 상자로 바꾼다 — 게임에서는 보는 동안 차오르기만 했고(막히지 않았다), 가동률 검사는 보통 상자를 차면 막히는 중계로 본다.
// 전기(변전소 · 전기 에너지 인터페이스)는 가동률 검사가 안 보므로 뺀다.
const protos = {
  entities: [
    ...[1, 2, 3].map((t, i) => ({ id: 100 + t, name: `assembling-machine-${t}`, localised_name: `assembling-machine-${t}`, type: 'assembling-machine', tile_width: 3, tile_height: 3, crafting_speed: [0.5, 0.75, 1.25][i], crafting_categories: ['crafting'] })),
    { id: 110, name: 'fast-inserter', localised_name: 'fast-inserter', type: 'inserter', tile_width: 1, tile_height: 1, inserter_pickup_position: { x: 0, y: -1 }, inserter_drop_position: { x: 0, y: 1.2 }, inserter_rotation_speed: 0.04 },
    { id: 111, name: 'transport-belt', localised_name: 'transport-belt', type: 'transport-belt', tile_width: 1, tile_height: 1, belt_speed: 0.03125 },
    { id: 112, name: 'infinity-chest', localised_name: 'infinity-chest', type: 'infinity-container', tile_width: 1, tile_height: 1 },
  ],
  recipes: [
    { id: 120, name: 'iron-gear-wheel', localised_name: 'iron-gear-wheel', category: 'crafting', energy_required: 0.5, enabled: true, ingredients: [{ name: 'iron-plate', amount: 2, type: 'item' }], products: [{ name: 'iron-gear-wheel', amount: 1, type: 'item' }] },
    { id: 121, name: 'transport-belt', localised_name: 'transport-belt', category: 'crafting', energy_required: 0.5, enabled: true, ingredients: [{ name: 'iron-plate', amount: 1, type: 'item' }, { name: 'iron-gear-wheel', amount: 1, type: 'item' }], products: [{ name: 'transport-belt', amount: 2, type: 'item' }] },
  ],
};
function toPlace(bd) {
  const place = [];
  for (const e of bd.ents) {
    if (e.name === 'substation' || e.name === 'electric-energy-interface') continue;
    if (e.name === 'iron-chest') { place.push({ x: e.x, y: e.y, name: 'infinity-chest', sink: true }); continue; }
    if (e.name === 'infinity-chest') {
      place.push(e.infinity.remove_unfiltered_items ? { x: e.x, y: e.y, name: 'infinity-chest', sink: true } : { x: e.x, y: e.y, name: 'infinity-chest', supply: ['iron-plate'] });
      continue;
    }
    place.push({ x: e.x, y: e.y, name: e.name, ...(e.dir ? { dir: e.dir } : {}), ...(e.recipe ? { recipe: e.recipe } : {}) });
  }
  return { title: bd.label, ...protos, inserterOverrides: { 'fast-inserter': { throughput: 2.31 } }, place };
}
[...boards, d].forEach((bd, i) => fs.writeFileSync(path.join(__dirname, `게임동작-판-${'ABCD'[i]}.json`), JSON.stringify(toPlace(bd), null, 1)));
console.log('씀 — 게임동작-판-A.json · -B.json · -C.json · -D.json(놓기 파일 — 앱의 가동률 검사로)');
