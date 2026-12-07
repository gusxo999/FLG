// 6/s 판 — 자식 3 · 부모 3 · 모두 한 대 6/s · 줄 둘(계획한 양 9 · 9 · 범위 (6, 12)).
//   줄 1 — 자식 [1, 2] → 부모 [1, 2] · x 9(긴 인서터가 놓는다) → y 9 동쪽 → x 18 남쪽
//   줄 2 — 자식 [1, 3] → 부모 [3, 2] · x 8(보통 인서터가 놓는다) → y 10 동쪽 → x 17 남쪽
//   자식 1 은 두 줄의 첫 머신, 부모 2 는 두 줄의 끝 머신.
//   node 육-판-짓기.cjs  →  놓기/육-빠름.json · 놓기/육-부모2줄1팔2.json
//   그다음(저장소 뿌리에서) node factoriolayoutgen.mjs place <놓기 파일> --as <이름> → flow <이름> compare · npx vite-node <이 폴더>/팔-모두.ts items 120 120 <이름…>
//   물음 (가)의 단계 4(두 끝 셈)를 시간 셈(잣대)에 대 보려고 지었다(2026-12-05). 다섯-단계.ts 의 SIM 이 그 값이다.
'use strict';
const fs = require('fs'), path = require('path');
const kitPath = path.join(__dirname, '..', 'split-belt-문제와-도달-가능-영역-배열-문제-정리', '놓기', 'kit.json');
const outDir = path.join(__dirname, '놓기');
const kit = JSON.parse(fs.readFileSync(kitPath, 'utf8'));
const copy = (name, id) => ({ ...kit.entities.find((e) => e.name === name), id, name: `${name}-b`, localised_name: `${name}-b` });
const run = (x0, y0, x1, y1, d) => { const out = []; const sx = Math.sign(x1 - x0), sy = Math.sign(y1 - y0); for (let x = x0, y = y0; ; x += sx, y += sy) { out.push([x, y, d]); if (x === x1 && y === y1) break; } return out; };

function build(slowArm) {
  const place = [], labels = [];
  for (let i = 0; i < 3; i++) {
    const y = 3 * i;
    place.push({ x: 4, y, name: 'plant', recipe: '육-자식' }, { x: 3, y: y + 1, name: 'inserter-b', dir: 'W' }, { x: 2, y: y + 1, name: 'infinity-chest', supply: ['plate'] });
    if (i !== 1) place.push({ x: 7, y, name: 'inserter-b', dir: 'W' });               // 줄 2(x 8) — 자식 1 · 3
    if (i !== 2) place.push({ x: 7, y: y + 2, name: 'long-handed-inserter-b', dir: 'W' }); // 줄 1(x 9) — 자식 1 · 2
    labels.push({ x: 5, y: y + 1, text: `자식 ${i + 1} · 6/s` });
  }
  const parent = (y, ins) => { place.push({ x: 20, y, name: 'plant', recipe: '육-부모' }, ...ins, { x: 23, y: y + 1, name: 'inserter-b', dir: 'W' }, { x: 24, y: y + 1, name: 'infinity-chest', sink: true }); };
  parent(11, [{ x: 19, y: 11, name: 'inserter-b', dir: 'W' }]);                        // 부모 1 — 줄 1(x 18)
  parent(14, [{ x: 19, y: 14, name: 'long-handed-inserter-b', dir: 'W' }]);            // 부모 3 — 줄 2(x 17)
  parent(17, [{ x: 19, y: 17, name: slowArm ? 'inserter' : 'inserter-b', dir: 'W' },   // 부모 2 — 줄 1
              { x: 19, y: 18, name: 'long-handed-inserter-b', dir: 'W' }]);           //          줄 2
  labels.push({ x: 21, y: 12, text: '부모 1 · 6/s' }, { x: 21, y: 15, text: '부모 3 · 6/s' }, { x: 21, y: 18, text: '부모 2 · 6/s' });
  const line1 = [...run(9, 0, 9, 8, 'S'), ...run(9, 9, 17, 9, 'E'), ...run(18, 9, 18, 19, 'S')];
  const line2 = [...run(8, 0, 8, 9, 'S'), ...run(8, 10, 16, 10, 'E'), ...run(17, 10, 17, 19, 'S')];
  for (const [x, y, d] of [...line1, ...line2]) place.push({ x, y, name: 'belt', dir: d });
  labels.push({ x: 9, y: 0, text: '줄 1 — 자식 [1, 2] → 부모 [1, 2]' }, { x: 8, y: 0, text: '줄 2 — 자식 [1, 3] → 부모 [3, 2]' });
  return {
    title: `6/s 판 — 자식 1 은 두 줄의 첫 머신 · 부모 2 는 두 줄의 끝 머신${slowArm ? ' · 부모 2 의 줄 1 팔 2/s' : ''}`,
    prototypes: path.relative(outDir, kitPath).replace(/\\/g, '/'),
    entities: [copy('inserter', 101), copy('long-handed-inserter', 102)],
    recipes: [
      { id: 331, name: '육-자식', localised_name: '육-자식', category: 'test', energy_required: 1, enabled: true, ingredients: [{ name: 'plate', amount: 1, type: 'item' }], products: [{ name: '육-품목', amount: 6, type: 'item' }] },
      { id: 332, name: '육-부모', localised_name: '육-부모', category: 'test', energy_required: 1, enabled: true, ingredients: [{ name: '육-품목', amount: 6, type: 'item' }], products: [{ name: '육-완', amount: 1, type: 'item' }] },
    ],
    inserterOverrides: { inserter: { throughput: 2 }, 'inserter-b': { throughput: 100 }, 'long-handed-inserter-b': { throughput: 100 } },
    place, labels,
  };
}
fs.writeFileSync(path.join(outDir, '육-빠름.json'), JSON.stringify(build(false), null, 1));
fs.writeFileSync(path.join(outDir, '육-부모2줄1팔2.json'), JSON.stringify(build(true), null, 1));
console.log('씀 — 육-빠름.json · 육-부모2줄1팔2.json');
