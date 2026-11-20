// 줄의 양이 계획으로 하나로 정해지지 않는 판 — 기본값(부모 3 대 × 12/s · 자식 3 대 × 12/s · 줄 상한 15/s · 줄 셋)
//   node 줄의-양이-안-정해지는-판-짓기.cjs   →  줄의-양이-안-정해지는-판.json
//   줄 1: { child: 1 to 2, parent: 1 to 2 } · 줄 2: { child: 3 to 2, parent: 3 to 2 } · 줄 3: { child: 2, parent: 2 }
//   자식 2 와 부모 2 가 세 줄에 함께 걸친다. 자식 2 가 줄마다 싣는 양을 a · b · c 라 하면 부모 2 도 줄마다 a · b · c 를 받고,
//   머신마다의 식은 a + b + c = 12 하나라 a · b 를 정하는 식이 없다(줄 상한이 범위만 정한다 — a ≤ 3 · b ≤ 3).
// 자식 기둥은 왼쪽(x 4 ~ 6), 부모 기둥은 오른쪽(x 20 ~ 22). 자식 주는 면의 세로줄은 x 8, 부모 받는 면의 세로줄은 x 18.
// 줄 1 · 2 는 자식 2 · 부모 2 를 줄 끝(벨트가 가장 나중에 지나는 자리)에 둔다. 땅속 없이 서로 안 건너게 놓았다.
// 인서터의 dir 은 집는 쪽이다. 꼴은 ../../split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/U11-짓기.cjs 를 따랐다.
'use strict';
const fs = require('fs'), path = require('path');
const recipes = [
  { id: 411, name: 'e-자식', localised_name: 'e-자식', category: 'test', energy_required: 1, enabled: true, ingredients: [{ name: 'plate', amount: 1, type: 'item' }], products: [{ name: 'e-품목', amount: 12, type: 'item' }] },
  { id: 412, name: 'e-부모', localised_name: 'e-부모', category: 'test', energy_required: 1, enabled: true, ingredients: [{ name: 'e-품목', amount: 12, type: 'item' }], products: [{ name: 'e-완', amount: 1, type: 'item' }] },
];
const run = (x0, y0, x1, y1, d) => { const out = []; const sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0); for (let x = x0, y = y0; ; x += sx, y += sy) { out.push([x, y, d]); if (x === x1 && y === y1) break; } return out; };
const place = [], names = [];
// 자식 1 — 벨트 세로줄(x 8)의 오른쪽(x 10 ~ 12)에 둔다. 왼쪽에서 아래로 흐르는 벨트에 싣는 인서터는 먼 레인(동쪽 = 왼 레인)에 놓고,
//   줄 끝인 자식 2 의 위 행은 동쪽으로 꺾이는 칸에 뒤에서 실어 오른 레인에 놓는다. 자식 1 을 오른쪽에 두면 그 12 도 서쪽 = 오른 레인에 올라
//   줄 1 이 레인 하나만 쓴다(줄 하나 = 레인 하나 · 줄 상한 15). 왼쪽에 두면 줄 1 이 레인 둘을 써 상한이 30 이 된다 — flow 로 확인했다.
place.push({ x: 10, y: 0, name: 'plant', recipe: 'e-자식' }, { x: 9, y: 1, name: 'inserter', dir: 'E' }, { x: 13, y: 1, name: 'inserter', dir: 'E' }, { x: 14, y: 1, name: 'infinity-chest', supply: ['plate'] });
names.push({ x: 11, y: 1, text: '자식 1 · 12/s' });
// 자식 2 · 3 — 머신 위 칸 y, 주는 인서터의 행(0 · 1 · 2)
[[3, [0, 1, 2], 2], [6, [1], 3]].forEach(([y, rows, n]) => {
  place.push({ x: 4, y, name: 'plant', recipe: 'e-자식' }, { x: 3, y: y + 1, name: 'inserter', dir: 'W' }, { x: 2, y: y + 1, name: 'infinity-chest', supply: ['plate'] });
  for (const r of rows) place.push({ x: 7, y: y + r, name: 'inserter', dir: 'W' });
  names.push({ x: 5, y: y + 1, text: `자식 ${n} · 12/s` });
});
// 부모 — 같은 높이
[[0, [1]], [3, [0, 1, 2]], [6, [1]]].forEach(([y, rows], i) => {
  place.push({ x: 20, y, name: 'plant', recipe: 'e-부모' }, { x: 23, y: y + 1, name: 'inserter', dir: 'W' }, { x: 24, y: y + 1, name: 'infinity-chest', sink: true });
  for (const r of rows) place.push({ x: 19, y: y + r, name: 'inserter', dir: 'W' });
  names.push({ x: 21, y: y + 1, text: `부모 ${i + 1} · 12/s` });
});
const lines = [
  // 줄 1 — 자식 1(y 1) → 자식 2 의 위 행(y 3, 줄 끝) → 위로 돌아 부모 1(y 1) → 부모 2 의 위 행(y 3, 줄 끝)
  [...run(8, 1, 8, 2, 'S'), ...run(8, 3, 15, 3, 'E'), ...run(16, 3, 16, 2, 'N'), ...run(16, 1, 17, 1, 'E'), ...run(18, 1, 18, 2, 'S'), [18, 3, 'E']],
  // 줄 2 — 자식 3(y 7) → 자식 2 의 아래 행(y 5, 줄 끝) → 아래로 돌아 부모 3(y 7) → 부모 2 의 아래 행(y 5, 줄 끝)
  [...run(8, 7, 8, 6, 'N'), ...run(8, 5, 15, 5, 'E'), ...run(16, 5, 16, 6, 'S'), ...run(16, 7, 17, 7, 'E'), ...run(18, 7, 18, 6, 'N'), [18, 5, 'E']],
  // 줄 3 — 자식 2 의 가운데 행(y 4) → 부모 2 의 가운데 행(y 4)
  run(8, 4, 18, 4, 'E'),
];
for (const ln of lines) for (const [x, y, d] of ln) place.push({ x, y, name: 'belt', dir: d });
const steps = [
  { x: 8, y: 1, text: '줄 1 — child: 자식 1 → 자식 2 · parent: 부모 1 → 부모 2. 자식 1 이 빈 벨트에 12 를 싣고, 줄 끝의 자식 2 가 a 를 더 싣는다. 줄 1 = 12 + a' },
  { x: 18, y: 1, text: '부모 1 은 줄 1 에서만 받으니 12 를 다 받는다. 줄 끝의 부모 2 가 남은 a 를 받는다' },
  { x: 8, y: 7, text: '줄 2 — child: 자식 3 → 자식 2 · parent: 부모 3 → 부모 2. 줄 1 과 같은 꼴로 줄 2 = 12 + b, 부모 2 가 b 를 받는다' },
  { x: 8, y: 4, text: '줄 3 — child: 자식 2 · parent: 부모 2. 자식 2 의 나머지 c = 12 − a − b 를 싣고 부모 2 가 다 받는다' },
  { x: 7, y: 4, text: '머신마다의 식 — 자식 2: a + b + c = 12 · 부모 2: a + b + c = 12. 두 식이 같은 식이라 a · b 를 정하는 식이 없다. 그래서 a 를 1 늘리고 c 를 1 줄여도(자식 2 가 줄 1 에 1 더 · 줄 3 에 1 덜 싣고, 부모 2 가 줄 1 에서 1 더 · 줄 3 에서 1 덜 받아도) 여섯 머신이 주고받는 합은 모두 그대로고, 줄 1 과 줄 3 의 양만 바뀐다' },
  { x: 12, y: 3, text: '줄 상한이 정하는 것은 범위뿐 — 줄 1 = 12 + a ≤ 15 라 a ≤ 3, 같은 까닭으로 b ≤ 3, 그래서 c ≥ 6. range of Amount: 줄 1 · 2 는 12 초과 ~ 15, 줄 3 은 6 ~ 12 미만' },
  { x: 12, y: 4, text: '게임에서는 놓인 자리가 하나를 고른다 — 자식 2 와 부모 2 가 줄 1 · 2 의 끝에 서서, 자식 2 는 남은 자리만큼(3) 싣고 부모 2 는 남은 물건만큼(3) 받는다. 그래서 a = 3 · b = 3 · c = 6, 줄 1 · 2 = 15 · 줄 3 = 6 — range of Amount 의 한 끝이다. 가동률 검사 세 셈(지금 검사 · 양 · 낱개) 모두 여섯 대 100%' },
  { x: 9, y: 1, text: '자식 1 을 벨트 오른쪽에 둔 까닭 — 줄 하나는 레인 하나다(줄 상한 15). 아래로 흐르는 벨트에 왼쪽에서 실으면 먼 레인(동쪽)에, 동쪽으로 꺾이는 칸에 뒤에서 실으면 오른 레인(남쪽)에 놓인다. 자식 1 이 왼쪽에 있으면 자식 1 의 12 와 자식 2 의 몫이 서로 다른 레인에 올라 줄 1 이 레인 둘을 쓴다' },
];
const out = {
  title: '줄의 양이 계획으로 하나로 정해지지 않는 판 — 자식 2 와 부모 2 가 세 줄에 함께 걸친다(기본값 · 줄 셋)',
  prototypes: '../../split-belt-문제와-도달-가능-영역-배열-문제-정리/놓기/kit.json',
  recipes, inserterOverrides: { inserter: { throughput: 100 } }, place, labels: [...steps, ...names],
};
fs.writeFileSync(path.join(__dirname, '줄의-양이-안-정해지는-판.json'), JSON.stringify(out, null, 1));
console.log('씀 — 줄의-양이-안-정해지는-판.json');
