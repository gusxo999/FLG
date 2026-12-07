// 지나가는 줄이 둘인 The child — The Small Share Rule 1 이 지우는 경우가 게임에서 서나(2026-12-03 · 사용자 물음)
//   node 지나가는-줄-둘-짓기.cjs   →  지나가는-줄-둘-{가,나,다}-<판>.json · 지나가는-줄-둘-{라,마,바,사,아}.json
// 판 — 자식 3 대 × 8/s · 부모 2 대 × 12/s(합 24 · 남는 몫 0) · 줄 하나 15/s(키트 벨트의 레인 하나).
//   가 — 줄 1 · 줄 2 가 다 자식 [1, 2, 3] 을 들른다. 자식 1 · 2 는 두 줄을 다 지나가고, 자식 3 은 두 줄의 마지막이다.
//   나 — 가 의 짝. 줄 2 는 자식 [1, 2] 만 들른다(자식 3 의 줄 2 인서터를 뺐다 — 벨트 길은 같다). 자식 3 은 줄 1 에만 싣는다.
//   다 — 가 에서 줄 2 만 거꾸로 흘린다: 줄 2 는 자식 [3, 2, 1](옛 계획 작은-몫-규칙-고치기 Step 2 의 첫 시험 · tempPlanDocs/The-Share-Deviation-Rule/조건.md §9).
//        자식 2 는 두 줄을 다 지나가고, 어느 머신도 두 줄의 마지막이 아니다 — 줄 1 의 넘침은 자식 3 이, 줄 2 의 넘침은 자식 1 이 받아 낸다(예측).
//        느린 팔은 자식 2 에만 둔다. 받아 내는 머신(자식 1 · 3)의 팔을 느리게 두면 팔 운반량(R9)을 재게 된다(가 · 줄1팔1.5).
//   부모 쪽은 둘 다 줄 1 → 부모 1 · 줄 2 → 부모 2(부모는 걸치지 않는다).
// 손 계산(AI) — 가 는 자식 1 · 2 가 줄 1 에 실은 합이 4 ~ 12 면 어떻게 나누든 모두 100%(어긋남을 두 줄의 마지막인 자식 3 이 받아 낸다).
//   나 는 그 합이 꼭 4 여야 한다(줄 1 = 4 + 자식 3 의 8 = 12) — 넘으면 줄 1 이 밀려 자식 3 이 막히고 부모 2 가 모자란다.
// 나눔을 어긋나게 하는 법 — 세 셈은 팔이 머신보다 빠르면 같은 머신의 팔을 번갈아 집는다(simulate.ts 머리 · 지금 검사는 결함 #7).
//   그래서 자식 1 · 2 의 한 팔을 머신의 반(4/s)보다 느리게 둬 그 팔이 운반량만큼만 옮기게 한다. 남은 몫은 다른 팔로 간다(게임 사실 · 사용자 2026-11-01).
//   자식 1 · 2 의 줄 1 팔은 inserter, 줄 2 팔은 long-handed-inserter 이고, 운반량을 판마다 바꾼다.
//   나머지 팔(자식 3 의 두 팔 · 재료 넣는 팔 · 부모의 팔)은 이름을 따로 둔 같은 팔(inserter-b · long-handed-inserter-b)로 늘 100/s 다.
// 자식 기둥 x 4 ~ 6 · 부모 기둥 x 20 ~ 22. 줄 1 은 x 8(보통 인서터), 줄 2 는 x 9(긴 인서터)로 내려가고 서로 안 건넌다.
// 라 · 마 · 바 — 팔이 다 빠른 판(옛 계획 작은-몫-규칙-고치기 Step 2 의 둘째 시험 · tempPlanDocs/The-Share-Deviation-Rule/조건.md §11). 느린 팔 없이, 줄마다 받는 양을 달리해 반 나눔이 계획 범위의 끝에 오게 한다.
//   자식 3 대 × 6/s(줄 하나에 부모 둘이 들어가게). 모든 팔은 100/s(inserter-b · long-handed-inserter-b).
//   라 — 줄 1 → 부모 1 · 부모 2(6/s), 줄 2 → 부모 3(6/s). 자식 셋이 다 두 줄에 싣는다 — 반이면 자식 3 이 줄 2 에 싣는 몫 0.
//   마 — 라 에서 자식 1 이 줄 2 에만 싣는다(줄 2 의 맨 위). 바 — 부모 9/s 둘(줄마다 하나), 자식 2 가 줄 2 에만 싣는다(줄 2 의 가운데).
//   사 — 라 의 머신 · 부모에 다 의 줄 2(거꾸로, 자식 [3, 2, 1]). 자식 3 이 붐빔 때문에 줄 2 로 치우치면 넘침이 자식 1 을 넘어 자식 2 에 늘 닿는다.
//   아 — 바 에서 줄 1 만 거꾸로(자식 [3, 1]). 자식 1 자리에서 줄 1 이 붐벼(위에서 자식 3 이 싣는다) 자식 1 이 줄 2 로 치우치면,
//        넘침이 받아 내는 자식 3(줄 2 몫 0)을 넘어 줄 2 가운데의 자식 2(줄 하나)에 닿는다(조건.md §11 의 넷째 시험). 줄 1 을 위로 빼려고 자식을 한 칸 내렸다.
'use strict';
const fs = require('fs'), path = require('path');
const kit = JSON.parse(fs.readFileSync(path.join(__dirname, 'kit.json'), 'utf8'));
const copy = (name, id) => ({ ...kit.entities.find((e) => e.name === name), id, name: `${name}-b`, localised_name: `${name}-b` });
const entities = [copy('inserter', 101), copy('long-handed-inserter', 102)];
const recipes = [
  { id: 321, name: '지나감-자식', localised_name: '지나감-자식', category: 'test', energy_required: 1, enabled: true, ingredients: [{ name: 'plate', amount: 1, type: 'item' }], products: [{ name: '지나감-품목', amount: 8, type: 'item' }] },
  { id: 322, name: '지나감-부모', localised_name: '지나감-부모', category: 'test', energy_required: 1, enabled: true, ingredients: [{ name: '지나감-품목', amount: 12, type: 'item' }], products: [{ name: '지나감-완', amount: 1, type: 'item' }] },
];
const run = (x0, y0, x1, y1, d) => { const out = []; const sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0); for (let x = x0, y = y0; ; x += sx, y += sy) { out.push([x, y, d]); if (x === x1 && y === y1) break; } return out; };

function build(pair, [arm1, arm2]) {
  const place = [], labels = [];
  for (let i = 0; i < 3; i++) {
    const y = 3 * i, tested = pair === '다' ? i === 1 : i < 2;
    place.push({ x: 4, y, name: 'plant', recipe: '지나감-자식' }, { x: 3, y: y + 1, name: 'inserter-b', dir: 'W' }, { x: 2, y: y + 1, name: 'infinity-chest', supply: ['plate'] });
    place.push({ x: 7, y, name: tested ? 'inserter' : 'inserter-b', dir: 'W' }); // 줄 1
    if (pair !== '나' || tested) place.push({ x: 7, y: y + 2, name: tested ? 'long-handed-inserter' : 'long-handed-inserter-b', dir: 'W' }); // 줄 2
    labels.push({ x: 5, y: y + 1, text: `자식 ${i + 1} · 8/s` });
  }
  place.push({ x: 20, y: 10, name: 'plant', recipe: '지나감-부모' }, { x: 19, y: 10, name: 'inserter-b', dir: 'W' }, { x: 23, y: 11, name: 'inserter-b', dir: 'W' }, { x: 24, y: 11, name: 'infinity-chest', sink: true });
  place.push({ x: 20, y: 6, name: 'plant', recipe: '지나감-부모' }, { x: 19, y: 8, name: 'inserter-b', dir: 'W' }, { x: 23, y: 7, name: 'inserter-b', dir: 'W' }, { x: 24, y: 7, name: 'infinity-chest', sink: true });
  labels.push({ x: 21, y: 11, text: '부모 1 · 12/s' }, { x: 21, y: 7, text: '부모 2 · 12/s' });
  const line1 = [...run(8, 0, 8, 9, 'S'), ...run(8, 10, 18, 10, 'E')];
  // 다 — 줄 2 는 x 9 를 거꾸로(북쪽으로) 올라가 자식 3 → 2 → 1 을 지나고(자식 1 의 줄 2 팔은 y 2 에 놓는다), y 0 에서 동쪽으로 꺾어 x 17 로 내려와 부모 2 에 닿는다. 줄 1 과 안 건넌다.
  const line2 = pair === '다'
    ? [...run(9, 8, 9, 1, 'N'), ...run(9, 0, 16, 0, 'E'), ...run(17, 0, 17, 7, 'S'), ...run(17, 8, 18, 8, 'E')]
    : [...run(9, 0, 9, 8, 'S'), ...run(9, 9, 16, 9, 'E'), [17, 9, 'N'], ...run(17, 8, 18, 8, 'E')];
  for (const [x, y, d] of [...line1, ...line2]) place.push({ x, y, name: 'belt', dir: d });
  labels.push(
    { x: 8, y: 0, text: '줄 1 — 자식 [1, 2, 3] → 부모 [1]' },
    { x: 9, y: 0, text: {
      가: '줄 2 — 자식 [1, 2, 3] → 부모 [2]. 자식 1 · 2 는 두 줄을 다 지나간다(The Small Share Rule 1 이 지우는 경우)',
      나: '줄 2 — 자식 [1, 2] → 부모 [2]. 자식 3 은 줄 2 에 싣지 않는다(짝)',
      다: '줄 2 — 자식 [3, 2, 1] → 부모 [2]. 자식 2 는 두 줄을 다 지나간다(The Small Share Rule 1 이 지우는 경우) · 두 줄을 다 마지막으로 들르는 머신이 없다',
    }[pair] },
    { x: 7, y: pair === '다' ? 4 : 1, text: `${pair === '다' ? '자식 2' : '자식 1 · 2'} 의 팔 운반량 — 줄 1 의 팔 ${arm1}/s · 줄 2 의 팔 ${arm2}/s. 다른 팔은 모두 100/s` },
  );
  const title = {
    가: `지나가는 줄 둘 — 가: 두 줄이 다 자식 [1, 2, 3] (자식 1 · 2 의 팔 ${arm1} · ${arm2})`,
    나: `지나가는 줄 둘 — 나(짝): 줄 2 는 자식 [1, 2] (자식 1 · 2 의 팔 ${arm1} · ${arm2})`,
    다: `지나가는 줄 둘 — 다: 줄 2 를 거꾸로, 자식 [3, 2, 1] (자식 2 의 팔 ${arm1} · ${arm2})`,
  }[pair];
  return {
    title, prototypes: 'kit.json', entities, recipes,
    inserterOverrides: { inserter: { throughput: arm1 }, 'long-handed-inserter': { throughput: arm2 }, 'inserter-b': { throughput: 100 }, 'long-handed-inserter-b': { throughput: 100 } },
    place, labels,
  };
}

// 판 — 이름: [자식 1 · 2 의 줄 1 팔, 줄 2 팔]. 자식 1 · 2 가 줄 1 에 싣는 합(손 계산)을 함께 적는다.
const CASES = {
  가: { 같음: [100, 100] /* 8 */, 줄1팔3: [3, 100] /* 6 */, 줄2팔3: [100, 3] /* 10 */, 줄1팔2: [2, 100] /* 4 — 경계 */, '줄1팔1.5': [1.5, 100] /* 3 — 넘음 */ },
  나: { 같음: [100, 100] /* 8 */, 줄1팔3: [3, 100] /* 6 */, 줄2팔3: [100, 3] /* 10 */, 줄1팔2: [2, 100] /* 4 — 계획한 몫 */ },
  // 다 — 이름: [자식 2 의 줄 1 팔, 줄 2 팔]. 자식 2 의 나눔(줄 1 · 줄 2)과 받아 내는 머신을 함께 적는다.
  다: {
    같음: [100, 100] /* 4 · 4 — 어긋남 없음 */,
    줄1팔3: [3, 100] /* 3 · 5 — 줄 2 넘침 1 → 자식 1 */, 줄1팔2: [2, 100] /* 2 · 6 → 자식 1 */, 줄1팔1: [1, 100] /* 1 · 7 → 자식 1 */,
    줄2팔3: [100, 3] /* 5 · 3 — 줄 1 넘침 1 → 자식 3 */, 줄2팔2: [100, 2] /* 6 · 2 → 자식 3 */, 줄2팔1: [100, 1] /* 7 · 1 → 자식 3 */,
  },
};
// 라 · 마 · 바 — 팔이 다 빠른 판. 부모가 줄 1 에 둘인 판(라 · 마)은 줄 1 을 x 18 에서 남쪽으로 이어 부모 1 → 부모 2 를 들른다.
function buildFast(board) {
  const one = { 마: 0, 바: 1 }[board]; // 줄 2 에만 싣는 자식(0 부터) — 라 는 없다
  const place = [], labels = [];
  for (let i = 0; i < 3; i++) {
    const y = 3 * i;
    place.push({ x: 4, y, name: 'plant', recipe: '흔들림-자식' }, { x: 3, y: y + 1, name: 'inserter-b', dir: 'W' }, { x: 2, y: y + 1, name: 'infinity-chest', supply: ['plate'] });
    if (i !== one) place.push({ x: 7, y, name: 'inserter-b', dir: 'W' }); // 줄 1
    place.push({ x: 7, y: y + 2, name: 'long-handed-inserter-b', dir: 'W' }); // 줄 2
    labels.push({ x: 5, y: y + 1, text: `자식 ${i + 1} · 6/s${i === one ? ' · 줄 2 에만' : ''}` });
  }
  const three = board !== '바';
  const parent = three ? '흔들림-부모6' : '흔들림-부모9', rate = three ? 6 : 9;
  place.push({ x: 20, y: 10, name: 'plant', recipe: parent }, { x: 19, y: 10, name: 'inserter-b', dir: 'W' }, { x: 23, y: 11, name: 'inserter-b', dir: 'W' }, { x: 24, y: 11, name: 'infinity-chest', sink: true });
  place.push({ x: 20, y: 6, name: 'plant', recipe: parent }, { x: 19, y: 8, name: 'inserter-b', dir: 'W' }, { x: 23, y: 7, name: 'inserter-b', dir: 'W' }, { x: 24, y: 7, name: 'infinity-chest', sink: true });
  if (three) place.push({ x: 20, y: 13, name: 'plant', recipe: parent }, { x: 19, y: 14, name: 'inserter-b', dir: 'W' }, { x: 23, y: 14, name: 'inserter-b', dir: 'W' }, { x: 24, y: 14, name: 'infinity-chest', sink: true });
  labels.push({ x: 21, y: 11, text: `부모 1 · ${rate}/s` }, { x: 21, y: 7, text: three ? '부모 3 · 6/s' : '부모 2 · 9/s' });
  if (three) labels.push({ x: 21, y: 14, text: '부모 2 · 6/s' });
  const line1 = three ? [...run(8, 0, 8, 9, 'S'), ...run(8, 10, 17, 10, 'E'), ...run(18, 10, 18, 15, 'S')] : [...run(8, 0, 8, 9, 'S'), ...run(8, 10, 18, 10, 'E')];
  const line2 = board === '사'
    ? [...run(9, 8, 9, 1, 'N'), ...run(9, 0, 16, 0, 'E'), ...run(17, 0, 17, 7, 'S'), ...run(17, 8, 18, 8, 'E')]
    : [...run(9, 0, 9, 8, 'S'), ...run(9, 9, 16, 9, 'E'), [17, 9, 'N'], ...run(17, 8, 18, 8, 'E')];
  for (const [x, y, d] of [...line1, ...line2]) place.push({ x, y, name: 'belt', dir: d });
  const text = {
    라: ['줄 1 — 자식 [1, 2, 3] → 부모 [1, 2]', '줄 2 — 자식 [1, 2, 3] → 부모 [3]. 반이면 자식 3 이 줄 2 에 싣는 몫 0(범위의 끝)'],
    마: ['줄 1 — 자식 [2, 3] → 부모 [1, 2]', '줄 2 — 자식 [1, 2, 3] → 부모 [3]. 자식 1 은 줄 2 에만(맨 위)'],
    바: ['줄 1 — 자식 [1, 3] → 부모 [1]', '줄 2 — 자식 [1, 2, 3] → 부모 [2]. 자식 2 는 줄 2 에만(가운데) · 반이면 자식 3 이 줄 2 에 싣는 몫 0'],
    사: ['줄 1 — 자식 [1, 2, 3] → 부모 [1, 2]', '줄 2 — 자식 [3, 2, 1] → 부모 [3]. 반이면 자식 1 이 줄 2 에 싣는 몫 0 · 자식 3 이 줄 2 로 치우치면 넘침이 자식 2 까지'],
  }[board];
  labels.push({ x: 8, y: 0, text: text[0] }, { x: 9, y: 0, text: text[1] });
  return {
    title: `지나가는 줄 둘 — ${board}: 팔이 다 빠른 판(${{ 라: '자식 셋 다 두 줄', 마: '자식 1 은 줄 2 맨 위에만', 바: '자식 2 는 줄 2 가운데에만', 사: '줄 2 를 거꾸로' }[board]})`,
    prototypes: 'kit.json', entities,
    recipes: [
      ...recipes,
      { id: 323, name: '흔들림-자식', localised_name: '흔들림-자식', category: 'test', energy_required: 1, enabled: true, ingredients: [{ name: 'plate', amount: 1, type: 'item' }], products: [{ name: '지나감-품목', amount: 6, type: 'item' }] },
      { id: 324, name: '흔들림-부모6', localised_name: '흔들림-부모6', category: 'test', energy_required: 1, enabled: true, ingredients: [{ name: '지나감-품목', amount: 6, type: 'item' }], products: [{ name: '지나감-완', amount: 1, type: 'item' }] },
      { id: 325, name: '흔들림-부모9', localised_name: '흔들림-부모9', category: 'test', energy_required: 1, enabled: true, ingredients: [{ name: '지나감-품목', amount: 9, type: 'item' }], products: [{ name: '지나감-완', amount: 1, type: 'item' }] },
    ],
    inserterOverrides: { 'inserter-b': { throughput: 100 }, 'long-handed-inserter-b': { throughput: 100 } },
    place, labels,
  };
}

// 아 — 바 의 머신 · 부모. 줄 1 을 거꾸로(자식 3 → 자식 1 → 부모 1) 해 자식 1 자리의 줄 1 을 붐비게 한다.
// 자식을 y 1 · 4 · 7 로 한 칸 내리고, 줄 1 은 x 8 을 북쪽으로 올라 y 0 에서 동쪽 · x 18 에서 남쪽으로 부모 1(20, 2)에, 줄 2 는 x 9 를 남쪽으로 내려 y 11 에서 동쪽으로 부모 2(20, 10)에 닿는다.
function buildLean() {
  const place = [], labels = [];
  for (let i = 0; i < 3; i++) {
    const y = 3 * i + 1;
    place.push({ x: 4, y, name: 'plant', recipe: '흔들림-자식' }, { x: 3, y: y + 1, name: 'inserter-b', dir: 'W' }, { x: 2, y: y + 1, name: 'infinity-chest', supply: ['plate'] });
    if (i !== 1) place.push({ x: 7, y, name: 'inserter-b', dir: 'W' }); // 줄 1
    place.push({ x: 7, y: y + 2, name: 'long-handed-inserter-b', dir: 'W' }); // 줄 2
    labels.push({ x: 5, y: y + 1, text: `자식 ${i + 1} · 6/s${i === 1 ? ' · 줄 2 에만' : ''}` });
  }
  place.push({ x: 20, y: 2, name: 'plant', recipe: '흔들림-부모9' }, { x: 19, y: 3, name: 'inserter-b', dir: 'W' }, { x: 23, y: 3, name: 'inserter-b', dir: 'W' }, { x: 24, y: 3, name: 'infinity-chest', sink: true });
  place.push({ x: 20, y: 10, name: 'plant', recipe: '흔들림-부모9' }, { x: 19, y: 11, name: 'inserter-b', dir: 'W' }, { x: 23, y: 11, name: 'inserter-b', dir: 'W' }, { x: 24, y: 11, name: 'infinity-chest', sink: true });
  labels.push({ x: 21, y: 3, text: '부모 1 · 9/s' }, { x: 21, y: 11, text: '부모 2 · 9/s' });
  const line1 = [...run(8, 8, 8, 1, 'N'), ...run(8, 0, 17, 0, 'E'), ...run(18, 0, 18, 3, 'S')];
  const line2 = [...run(9, 2, 9, 10, 'S'), ...run(9, 11, 18, 11, 'E')];
  for (const [x, y, d] of [...line1, ...line2]) place.push({ x, y, name: 'belt', dir: d });
  labels.push({ x: 8, y: 8, text: '줄 1 — 자식 [3, 1] → 부모 [1](거꾸로)' }, { x: 9, y: 2, text: '줄 2 — 자식 [1, 2, 3] → 부모 [2]. 자식 2 는 줄 2 에만(가운데) · 반이면 자식 3 이 줄 2 에 싣는 몫 0 · 자식 1 은 줄 1 이 붐벼 줄 2 로 치우칠 것' });
  const base = buildFast('바');
  return { ...base, title: '지나가는 줄 둘 — 아: 바 에서 줄 1 을 거꾸로(자식 1 이 줄 2 로 치우친다)', place, labels };
}

const written = [];
for (const board of ['라', '마', '바', '사']) {
  const n = `지나가는-줄-둘-${board}.json`;
  fs.writeFileSync(path.join(__dirname, n), JSON.stringify(buildFast(board), null, 1));
  written.push(n);
}
fs.writeFileSync(path.join(__dirname, '지나가는-줄-둘-아.json'), JSON.stringify(buildLean(), null, 1));
written.push('지나가는-줄-둘-아.json');
for (const [pair, cases] of Object.entries(CASES)) for (const [k, s] of Object.entries(cases)) {
  const n = `지나가는-줄-둘-${pair}-${k}.json`;
  fs.writeFileSync(path.join(__dirname, n), JSON.stringify(build(pair, s), null, 1));
  written.push(n);
}
console.log(`씀 — ${written.join(' · ')}`);
