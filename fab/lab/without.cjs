/**
 * 셀 수 있는 조건 하나를 빼면 제 양을 못 내는 배치가 몇이나 되나: node lab/without.cjs <단계> <깊이> <한 배치를 돌릴 게임 시간(분)> [조건들]
 * 바닐라 대신 지어낸 일감으로: node lab/without.cjs fuzz <처음> <끝> [조건들]. `WIRING=rule` 이면 묶음 밖을 찾지 않고 규칙으로 짓는다
 * 조건 하나만 뺀 사본을 만들어 바닐라 모든 레시피를 짓고, 사본은 지운다. `none` 은 아무것도 안 뺀 것이고 `all` 은 다 뺀 것이다.
 */
const fs = require('fs'), path = require('path'), { spawnSync } = require('child_process');
const [tier, depth, minutes, only] = process.argv.slice(2), root = `lab/tmp-without-${process.pid}`;
const cuts = {
  none: [],
  // 채울 여유
  spare: [['src/layout/face.ts', 'export const SPARE = 1.04;', 'export const SPARE = 1;']],
  // 레인이 찰수록 늦어지는 것
  drop: [['src/layout/face.ts', '(arm > 0 && gap > 0 ? (arm * gap) / (arm + gap) : 0)', '(arm > 0 && gap > 0 ? Math.min(arm, gap) : 0)'], ['src/layout/face.ts', 'const gap = arm === Infinity ? rate / 2 : (arm * rate) / (2 * arm - rate);', 'const gap = rate / 2;']],
  // 손을 채우며 기다리는 것
  hand: [['src/layout/face.ts', '(arm / hand) * (Math.min(hand, 1.5 * lot) + (n - 1) * Math.min(hand, Math.max(1, 0.75 * lot)))', 'n * arm'], ['src/layout/face.ts', 'arm > 0 ? hand / (hand / arm + Math.max(0, hand - 4 * lanes) / ((lanes * belt) / 2)) : 0', 'arm > 0 ? arm : 0']],
  // 분배기가 먼저 채울 갈래
  prefer: [['src/layout/route.ts', '      if (!(first ? pin.first : pin.last)) return;', '      return;']],
  // 두 물건을 번갈아 나르는 팔
  turns: [['src/layout/face.ts', '((l.b !== null && least[i] < 2) || ', '(']],
  // 남는 칸에 더 세우는 팔
  slack: [['src/layout/face.ts', 'let spare = slots - least.reduce((a, b) => a + b, 0);', 'let spare = 0;']],
  // 함께 나오는 물건 — 같은 묶음이 같은 곳에 대는 것과, 넘칠 때 나갈 길
  pair: [['src/layout/cut.ts', 'even.over <= tight.over + EPS ? even : tight', 'tight'], ['src/layout/cut.ts', '    if (most(wet) > most(dry)) soak();\n', ''], ['src/layout/cut.ts', 'if (out.length < 2 || ', 'if (true || ']],
};
cuts.all = Object.values(cuts).flat();
for (const k of only ? only.split(',') : Object.keys(cuts)) {
  const to = path.join(root, k); fs.cpSync('src', path.join(to, 'src'), { recursive: true }); fs.mkdirSync(path.join(to, 'lab'), { recursive: true });
  for (const f of ['all.ts', 'all.sh', 'par.sh', 'fuzz.ts', 'fuzz.sh']) fs.copyFileSync(`lab/${f}`, path.join(to, 'lab', f));
  for (const [f, a, b] of cuts[k]) { const p = path.join(to, f), s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) throw new Error(`${k}: 바꿀 곳이 없다 ${a}`); fs.writeFileSync(p, s.replace(a, () => b)); }
  if (tier === 'fuzz') {
    const r = spawnSync('bash', ['lab/fuzz.sh', depth, minutes], { cwd: to, env: { ...process.env, T: '6000', ROOM: '5900' }, encoding: 'utf8' }), bad = r.stdout.split('\n').filter((l) => l && !/^(좋음|합)/.test(l));
    console.log(`${k} 지어낸 것 ${depth}~${minutes}: ${bad.length}개 모자람 — ${bad.slice(0, 16).map((l) => l.split(/[ :]+/).slice(0, 2).join(' ')).join(' · ')}`);
    continue;
  }
  const out = path.resolve(`lab/out/without-${k}-${tier}-${depth}.jsonl`); fs.rmSync(out, { force: true });
  const r = spawnSync('bash', ['lab/all.sh', tier, depth, depth === 'one' ? '6' : '25', out.replace(/\\/g, '/')], { cwd: to, env: { ...process.env, MIN: minutes, T: '6000' }, encoding: 'utf8' });
  const rows = fs.readFileSync(out, 'utf8').trim().split('\n').map((l) => JSON.parse(l)), bad = rows.filter((x) => x.state !== '좋음');
  console.log(`${k} ${tier}/${depth}: ${rows.length}개 가운데 ${bad.length}개 모자람 — ${bad.slice(0, 12).map((x) => `${x.recipe} ${x.got === undefined ? x.state : `${(x.got * 100).toFixed(0)}%${x.filling ? '+' : ''}`}`).join(' · ')}${r.status ? ' 오류 ' + r.stderr.slice(0, 300) : ''}`);
}
fs.rmSync(root, { recursive: true, force: true });
